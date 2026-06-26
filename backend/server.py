"""ELLIA Backend — FastAPI server.

Provides authentication (WhatsApp OTP — mocked), diagnostic flow, learning modules,
exercises with AI feedback (Claude Sonnet 4.5), grandeur-nature tests, payments
(mocked mobile money), user dashboard, and admin management.
"""

from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form, Header, Query, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import random
import uuid
import json
import re
import tempfile
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
import jwt

from storage import init_storage, put_object, get_object, APP_NAME
from gamification import (
    LEVELS, BADGES, level_from_xp, xp_from_score,
    evaluate_badges, compute_streak, encouragement_message,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
JWT_EXP_DAYS = 30
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

app = FastAPI(title="ELLIA API")
api = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s - %(message)s")
log = logging.getLogger("ellia")


# ---------- Helpers ----------
def now_utc():
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def make_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": now_utc() + timedelta(days=JWT_EXP_DAYS),
        "iat": now_utc(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Dict[str, Any]:
    if not creds:
        raise HTTPException(401, "Non authentifié")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Token invalide")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "Utilisateur introuvable")
    return user


async def require_admin(user: Dict = Depends(get_current_user)) -> Dict:
    if user.get("role") != "admin":
        raise HTTPException(403, "Accès admin requis")
    return user


# ---------- Models ----------
class OTPRequest(BaseModel):
    phone_whatsapp: str
    name: Optional[str] = None


class OTPVerify(BaseModel):
    phone_whatsapp: str
    code: str


class DiagnosticAnswers(BaseModel):
    answers: List[Dict[str, Any]]  # [{question_id, value}]


class PrefilterAnswers(BaseModel):
    answers: List[Dict[str, Any]]


class DiagnosticFullSubmit(BaseModel):
    mode: str  # "audio" | "video"
    prefilter: List[Dict[str, Any]] = []
    stages: List[Dict[str, Any]]  # [{stage:1|2|3, transcript, duration_sec}]


class TestContext(BaseModel):
    answers: List[Dict[str, Any]]  # [{question_id, value}]


class ExerciseSubmit(BaseModel):
    transcript: str = ""
    duration_sec: float = 0
    has_recording: bool = False
    recording_mime: Optional[str] = None
    self_notes: Optional[str] = None


class TestStart(BaseModel):
    test_id: str


class TestSubmit(BaseModel):
    transcript: str
    duration_sec: float
    has_recording: bool = False
    recording_mime: Optional[str] = None


class PaymentCreate(BaseModel):
    item_type: str  # "module" | "test" | "plan"
    item_id: str
    method: str = "mobile_money"  # orange_money | wave | mtn
    phone: Optional[str] = None


class ModuleCreate(BaseModel):
    number: int
    title: str
    theme: str
    description: str
    color: str = "#C2410C"
    price_fcfa: int = 20000


class ExerciseCreate(BaseModel):
    module_id: str
    day: int
    title: str
    objective: str
    warmup: str
    prompt: str
    duration_min: int = 25
    difficulty: int = 1


class TestCRUD(BaseModel):
    type: str
    title: str
    description: str
    price_fcfa: int
    duration_min: int = 15


class PriceUpdate(BaseModel):
    price_fcfa: int


# ---------- Auth (WhatsApp OTP - mocked) ----------
@api.post("/auth/whatsapp/send-otp")
async def send_otp(req: OTPRequest):
    phone = req.phone_whatsapp.strip()
    if not phone or len(phone) < 6:
        raise HTTPException(400, "Numéro invalide")
    code = f"{random.randint(0, 999999):06d}"
    expires = now_utc() + timedelta(minutes=10)
    await db.otp_codes.update_one(
        {"phone_whatsapp": phone},
        {"$set": {"phone_whatsapp": phone, "code": code, "expires_at": iso(expires), "name": req.name or ""}},
        upsert=True,
    )
    # MOCKED: in production, send via WhatsApp Business API. For demo, return the code.
    log.info(f"OTP for {phone}: {code}")
    return {"sent": True, "demo_code": code, "message": "Code envoyé sur WhatsApp (mode démo : le code est affiché)"}


@api.post("/auth/whatsapp/verify")
async def verify_otp(req: OTPVerify):
    phone = req.phone_whatsapp.strip()
    rec = await db.otp_codes.find_one({"phone_whatsapp": phone}, {"_id": 0})
    if not rec:
        raise HTTPException(400, "Aucun code envoyé pour ce numéro")
    if datetime.fromisoformat(rec["expires_at"]) < now_utc():
        raise HTTPException(400, "Code expiré")
    if rec["code"] != req.code.strip():
        raise HTTPException(400, "Code incorrect")
    user = await db.users.find_one({"phone_whatsapp": phone}, {"_id": 0})
    if not user:
        user = {
            "id": new_id(),
            "phone_whatsapp": phone,
            "name": rec.get("name") or f"Utilisateur {phone[-4:]}",
            "role": "user",
            "profile": None,
            "diagnostic_done": False,
            "recommended_module_id": None,
            "purchased_modules": [],
            "purchased_tests": [],
            "created_at": iso(now_utc()),
        }
        await db.users.insert_one(user.copy())
    await db.otp_codes.delete_one({"phone_whatsapp": phone})
    token = make_token(user["id"], user["role"])
    user.pop("_id", None)
    return {"token": token, "user": user}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    user.pop("_id", None)
    return user


# ---------- Diagnostic ----------
DIAGNOSTIC_QUESTIONS = [
    {"id": "q1", "label": "Quelle est votre situation professionnelle ?", "type": "single",
     "options": ["Étudiant·e", "Jeune diplômé·e", "En recherche d'emploi", "Entrepreneur·e", "Salarié·e / Manager"]},
    {"id": "q2", "label": "À quelle fréquence prenez-vous la parole en public ?", "type": "single",
     "options": ["Jamais", "Quelques fois par an", "Mensuellement", "Hebdomadairement", "Quotidiennement"]},
    {"id": "q3", "label": "Quel est votre principal blocage ?", "type": "single",
     "options": ["Le stress / le trac", "Articulation / diction", "Manque de structure dans mon discours", "Vocabulaire limité", "Présence corporelle / regard"]},
    {"id": "q4", "label": "Comment évalueriez-vous votre niveau actuel ?", "type": "scale",
     "min": 1, "max": 10},
    {"id": "q5", "label": "Quel est votre objectif principal ?", "type": "single",
     "options": ["Réussir un entretien", "Préparer une soutenance", "Pitcher un projet / une startup", "Animer des réunions", "Progresser globalement"]},
    {"id": "q6", "label": "Échéance pour atteindre cet objectif ?", "type": "single",
     "options": ["Moins de 2 semaines", "1 mois", "2 à 3 mois", "Pas d'échéance précise"]},
    {"id": "q7", "label": "Pendant un exposé, j'utilise souvent des 'euh', 'donc', 'voilà'.", "type": "scale",
     "min": 1, "max": 5},
    {"id": "q8", "label": "Je sais structurer un discours en introduction / développement / conclusion.", "type": "scale",
     "min": 1, "max": 5},
]


def compute_profile(answers: List[Dict]) -> Dict:
    a = {x["question_id"]: x["value"] for x in answers}
    level_self = int(a.get("q4", 5))
    fillers = int(a.get("q7", 3))
    structure = int(a.get("q8", 3))
    score = (level_self * 10) - (fillers * 4) + (structure * 6)
    score = max(10, min(100, score + 20))
    if score < 40:
        level, label = "Débutant", "Vous démarrez votre parcours. Beaucoup à construire, mais d'énormes progrès en perspective."
    elif score < 70:
        level, label = "Intermédiaire", "Vous avez les bases. Il faut consolider et structurer."
    else:
        level, label = "Avancé", "Vous maîtrisez les fondamentaux. Place au raffinement et à l'impact."
    blocker = a.get("q3", "")
    blocker_to_module = {
        "Articulation / diction": 1,
        "Le stress / le trac": 8,
        "Manque de structure dans mon discours": 4,
        "Vocabulaire limité": 5,
        "Présence corporelle / regard": 7,
    }
    rec_num = blocker_to_module.get(blocker, 4)
    return {"level": level, "score": score, "label": label, "primary_blocker": blocker, "recommended_module_number": rec_num}


@api.get("/diagnostic/questions")
async def diagnostic_questions():
    return {"questions": DIAGNOSTIC_QUESTIONS}


# ---------- Recordings upload (Object Storage) ----------
@api.post("/recordings/upload")
async def upload_recording(
    file: UploadFile = File(...),
    context: str = Form("exercise"),  # "exercise" | "diagnostic_stage1" | etc.
    user=Depends(get_current_user),
):
    """Upload a recording (audio or video). Returns storage_path that can be referenced later."""
    raw = await file.read()
    if len(raw) > 50 * 1024 * 1024:
        raise HTTPException(413, "Fichier trop volumineux (max 50 Mo)")
    ext = (file.filename or "rec.webm").rsplit(".", 1)[-1].lower()
    if ext not in ("webm", "mp4", "mp3", "ogg", "wav", "m4a"):
        ext = "webm"
    rec_id = new_id()
    path = f"{APP_NAME}/recordings/{user['id']}/{rec_id}.{ext}"
    result = put_object(path, raw, file.content_type or "video/webm")
    if not result:
        raise HTTPException(503, "Stockage indisponible")
    doc = {
        "id": rec_id,
        "user_id": user["id"],
        "storage_path": result["path"],
        "content_type": file.content_type or "video/webm",
        "size_bytes": result.get("size", len(raw)),
        "context": context,
        "is_deleted": False,
        "created_at": iso(now_utc()),
    }
    await db.recordings.insert_one(doc.copy())
    return {"id": rec_id, "storage_path": result["path"], "size_bytes": result.get("size", len(raw))}


@api.get("/recordings/{rec_id}")
async def get_recording(rec_id: str, auth: Optional[str] = Query(None), user=Depends(get_current_user)):
    rec = await db.recordings.find_one({"id": rec_id, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Enregistrement introuvable")
    # Authorize: owner or admin
    if rec["user_id"] != user["id"] and user.get("role") != "admin":
        raise HTTPException(403, "Accès refusé")
    fetched = get_object(rec["storage_path"])
    if not fetched:
        raise HTTPException(503, "Stockage indisponible")
    data, ct = fetched
    return Response(content=data, media_type=rec.get("content_type") or ct)


# ---------- Video analysis (Gemini 3 Flash multimodal) ----------
async def analyze_video_with_gemini(file_path: str, transcript: str, context: str) -> Dict:
    """Send a short video to Gemini multimodal for posture/regard/gestures analysis."""
    from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
    sys_msg = (
        "Tu es Jana, experte coach IA en prise de parole. À partir d'une courte vidéo (30-90s) "
        "d'un utilisateur en exercice, tu évalues sa COMMUNICATION NON VERBALE : posture, regard "
        "(contact caméra), gestuelle, présence générale, expressivité du visage. "
        "Réponds STRICTEMENT en JSON : "
        "{\"non_verbal\": {\"posture\": int 0-20, \"regard\": int 0-20, \"gestuelle\": int 0-20, "
        "\"presence\": int 0-20, \"expressivite\": int 0-20}, "
        "\"observations\": [\"...\", \"...\", \"...\"], "
        "\"recommendations\": [\"...\", \"...\"], "
        "\"summary\": \"1 phrase de synthèse non verbale\"}. "
        "Sois bienveillante mais lucide. Pas de texte hors JSON."
    )
    user_text = (
        f"CONTEXTE : {context}\n"
        f"TRANSCRIPTION (pour info uniquement, concentre-toi sur le NON VERBAL) :\n{transcript[:400]}\n\n"
        "Analyse la vidéo et donne un retour précis sur la communication non verbale."
    )
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"vid-{new_id()}", system_message=sys_msg).with_model("gemini", "gemini-3-flash")
    res = await chat.send_message(UserMessage(
        text=user_text,
        file_contents=[FileContentWithMimeType(file_path=file_path, mime_type="video/webm")],
    ))
    text = res.content if hasattr(res, "content") else str(res)
    return parse_ai_json(text)


@api.post("/recordings/{rec_id}/analyze-video")
async def analyze_video(rec_id: str, payload: Dict[str, Any], user=Depends(get_current_user)):
    rec = await db.recordings.find_one({"id": rec_id, "is_deleted": False, "user_id": user["id"]}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Enregistrement introuvable")
    fetched = get_object(rec["storage_path"])
    if not fetched:
        raise HTTPException(503, "Stockage indisponible")
    data, _ = fetched
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        tmp.write(data); tmp_path = tmp.name
    try:
        analysis = await asyncio.wait_for(
            analyze_video_with_gemini(tmp_path, payload.get("transcript", ""), payload.get("context", "exercise")),
            timeout=90,
        )
    except Exception as e:
        log.warning(f"Video analysis failed: {e}")
        analysis = {
            "non_verbal": {"posture": 12, "regard": 11, "gestuelle": 10, "presence": 11, "expressivite": 11},
            "observations": ["Analyse vidéo indisponible — réessayez plus tard."],
            "recommendations": ["Travaillez votre posture et votre regard caméra à chaque exercice."],
            "summary": "Analyse non verbale en mode dégradé.",
        }
    finally:
        try: os.unlink(tmp_path)
        except: pass
    await db.recordings.update_one({"id": rec_id}, {"$set": {"video_analysis": analysis}})
    return analysis


# ---------- Gamification ----------
@api.get("/gamification/me")
async def gamification_me(user=Depends(get_current_user)):
    submissions = await db.exercise_submissions.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    test_sessions = await db.test_sessions.find({"user_id": user["id"], "status": "completed"}, {"_id": 0}).to_list(100)
    submission_dates = [s["created_at"] for s in submissions]
    streak = compute_streak(submission_dates)
    total_xp = user.get("xp", 0)
    stats = {
        "submissions": submissions,
        "diagnostic_done": user.get("diagnostic_done", False),
        "test_completed": len(test_sessions) > 0,
        "streak": streak,
    }
    current_badges = user.get("badges", [])
    new_badges = evaluate_badges(stats, current_badges)
    if new_badges:
        await db.users.update_one({"id": user["id"]}, {"$addToSet": {"badges": {"$each": new_badges}}})
        current_badges = current_badges + new_badges
    level_info = level_from_xp(total_xp)
    all_badges = [{**b, "earned": b["id"] in current_badges} for b in BADGES]
    return {
        "xp": total_xp,
        "level": level_info,
        "all_levels": LEVELS,
        "badges": all_badges,
        "new_badges": new_badges,
        "streak": streak,
        "exercises_done": len(submissions),
        "tests_done": len(test_sessions),
        "encouragement": encouragement_message(
            submissions[0].get("score", 0) if submissions else 0,
            streak,
        ),
    }


async def award_xp(user_id: str, amount: int, reason: str) -> Dict:
    """Add XP. Returns {old_level, new_level, level_up: bool, new_xp}."""
    u = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not u: return {"level_up": False}
    old_xp = u.get("xp", 0)
    old_level = level_from_xp(old_xp)["current"]["level"]
    new_xp = old_xp + amount
    new_level = level_from_xp(new_xp)["current"]["level"]
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"xp": new_xp},
         "$push": {"xp_history": {"$each": [{"amount": amount, "reason": reason, "at": iso(now_utc())}], "$slice": -50}}},
    )
    return {"old_level": old_level, "new_level": new_level, "level_up": new_level > old_level, "new_xp": new_xp}


# ---------- Diagnostic V2 (3-stage with dominant + secondary profiles) ----------
PREFILTER_QUESTIONS = [
    {
        "id": "p1",
        "label": "Quelle est votre situation actuelle ?",
        "type": "single",
        "options": ["Étudiant·e", "Jeune diplômé·e", "En recherche d'emploi", "Entrepreneur·e", "Salarié·e / Manager"],
    },
    {
        "id": "p2",
        "label": "Pour quel type d'oral souhaitez-vous progresser ?",
        "type": "single",
        "options": ["Entretien d'embauche", "Soutenance académique", "Pitch / présentation projet", "Concours / oral de jury", "Progression globale"],
    },
    {
        "id": "p3",
        "label": "Quelle est votre échéance ?",
        "type": "single",
        "options": ["Moins de 2 semaines", "Dans 1 mois", "Dans 2-3 mois", "Pas d'échéance précise"],
    },
]

TEST_CONTEXT_QUESTIONS = [
    {
        "id": "t1",
        "label": "Quel type d'oral devez-vous préparer ?",
        "type": "single",
        "options": ["Entretien professionnel", "Soutenance académique", "Pitch / présentation projet", "Concours / oral de jury"],
    },
    {
        "id": "t2",
        "label": "Quelle est votre échéance ?",
        "type": "single",
        "options": ["Cette semaine", "Dans 2 semaines", "Dans 1 mois", "Plus tard"],
    },
    {
        "id": "t3",
        "label": "Dans quel secteur / contexte ?",
        "type": "single",
        "options": ["Privé / corporate", "Public / administration", "Académique / recherche", "Startup / innovation", "Autre"],
    },
]

LECTURE_TEXT = (
    "L'éloquence n'est pas un don réservé à quelques élus. C'est un art qui se travaille, "
    "se cisèle, s'apprivoise. Chaque mot prononcé à voix haute est une décision : choisir le "
    "rythme, oser le silence, poser le regard. Aujourd'hui, vous franchissez le premier pas. "
    "Lisez ce texte comme si vous parliez à une personne qui compte pour vous — calmement, "
    "distinctement, avec la conviction que votre voix a quelque chose à dire."
)

DIAG_STAGE_QUESTION_TEMPLATES = {
    "Entretien d'embauche": "Quel a été votre plus grand échec professionnel, et qu'en avez-vous appris ?",
    "Soutenance académique": "Si votre mémoire devait répondre à une seule question fondamentale, laquelle serait-elle, et pourquoi ?",
    "Pitch / présentation projet": "Si je vous donne 100 millions de FCFA demain, qu'en faites-vous pour votre projet ?",
    "Concours / oral de jury": "Quelle est, selon vous, la qualité humaine la plus indispensable au métier que vous visez ?",
    "Progression globale": "Décrivez en 90 secondes votre journée idéale, dans 10 ans.",
}


@api.get("/diagnostic/prefilter")
async def diagnostic_prefilter_questions():
    return {"questions": PREFILTER_QUESTIONS}


@api.get("/diagnostic/lecture")
async def diagnostic_lecture():
    return {"text": LECTURE_TEXT, "duration_target_sec": 50}


@api.post("/diagnostic/unexpected-question")
async def diagnostic_unexpected_question(payload: PrefilterAnswers):
    """Returns a randomized unexpected question based on the user's prefilter answers."""
    a = {x["question_id"]: x["value"] for x in payload.answers}
    template = DIAG_STAGE_QUESTION_TEMPLATES.get(a.get("p2", ""), DIAG_STAGE_QUESTION_TEMPLATES["Progression globale"])
    return {"question": template}


def compute_v2_profile(prefilter: List[Dict], stages: List[Dict], mode: str) -> Dict:
    """Computes dominant + 2 secondary profiles from the 3-stage diagnostic.

    Profiles bank (dominant / secondaire):
      L'Hésitant, Le Précipité, Le Monocorde, Le Décousu, Le Stressé,
      Le Statique, Tic verbal, Respiration courte, Voix éteinte, Vocabulaire pauvre.
    """
    pf = {x["question_id"]: x["value"] for x in prefilter}
    stage_data = {s["stage"]: s for s in stages}
    lecture = stage_data.get(1, {})
    presentation = stage_data.get(2, {})
    unexpected = stage_data.get(3, {})

    def words(s): return len((s or {}).get("transcript", "").split())
    def dur(s): return float((s or {}).get("duration_sec", 0))
    def fillers(s):
        return len(re.findall(r"\b(euh|hum|donc|voilà|du coup|ben|en fait|bah)\b", (s or {}).get("transcript", "").lower()))

    lecture_words = words(lecture)
    pres_words = words(presentation)
    unexp_words = words(unexpected)
    total_fillers = fillers(lecture) + fillers(presentation) + fillers(unexpected)
    total_dur = dur(lecture) + dur(presentation) + dur(unexpected)
    total_words = lecture_words + pres_words + unexp_words
    rate = (total_words / total_dur * 60) if total_dur > 0 else 0  # words per minute

    scores = {
        "diction": min(100, max(20, 40 + (lecture_words * 1.5 - dur(lecture) * 0.5))),
        "structure": min(100, max(20, 40 + pres_words * 0.6 - total_fillers * 4)),
        "stress_management": min(100, max(15, 40 + unexp_words * 0.7 - fillers(unexpected) * 6)),
        "fluency": min(100, max(15, 80 - total_fillers * 5)),
        "rhythm": min(100, max(20, 100 - abs(rate - 140))),  # ideal ~140 wpm
        "presence": 60 if mode == "video" else 50,
    }
    global_score = round(sum(scores.values()) / len(scores))

    # Determine dominant profile by lowest score
    dominant_map = {
        "fluency": ("L'Hésitant", "Votre discours est freiné par les hésitations et les mots parasites. Vous ne manquez pas d'idées, mais perdez en assurance au moment de les formuler.", ["Tic verbal", "Respiration courte"]),
        "rhythm": ("Le Précipité" if rate > 170 else "Le Lent", "Votre débit ne sert pas votre propos : trop rapide, l'auditoire décroche ; trop lent, l'énergie retombe.", ["Respiration courte", "Tic verbal"]),
        "structure": ("Le Décousu", "Vos idées sont là, mais elles s'enchaînent sans fil conducteur. L'auditoire perd le cap.", ["L'Hésitant", "Vocabulaire pauvre"]),
        "stress_management": ("Le Stressé", "Sous pression, vous perdez vos moyens. Votre voix tremble, vos pensées s'embrouillent.", ["Respiration courte", "L'Hésitant"]),
        "diction": ("Le Mâchouilleur", "Vos consonnes s'écrasent, vos voyelles se brouillent. L'auditoire fait l'effort de comprendre — il ne devrait pas.", ["Respiration courte", "Voix éteinte"]),
        "presence": ("Le Statique", "Votre corps ne parle pas. Le regard fuit, la posture s'efface, les gestes manquent.", ["Voix éteinte", "L'Hésitant"]),
    }

    weakest_key = min(scores, key=scores.get)
    dom_name, dom_desc, sec_candidates = dominant_map.get(weakest_key, dominant_map["structure"])

    # Pick secondary profiles (max 2) based on next lowest scores
    sorted_keys = sorted(scores, key=scores.get)[1:3]
    secondary_names = []
    for k in sorted_keys:
        if k in dominant_map:
            n = dominant_map[k][0]
            if n != dom_name and n not in secondary_names:
                secondary_names.append(n)
    if not secondary_names:
        secondary_names = sec_candidates[:2]

    # Recommended modules based on dominant
    dominant_to_module = {
        "L'Hésitant": 8,           # stress / improvisation
        "Le Précipité": 3,          # rythme / silence
        "Le Lent": 3,
        "Le Décousu": 4,            # structure
        "Le Stressé": 8,
        "Le Mâchouilleur": 1,       # diction
        "Le Statique": 7,           # présence non-verbale
    }
    rec_num = dominant_to_module.get(dom_name, 4)

    return {
        "global_score": global_score,
        "scores": {k: round(v) for k, v in scores.items()},
        "dominant": {"name": dom_name, "description": dom_desc},
        "secondary": secondary_names[:2],
        "rate_wpm": round(rate),
        "filler_count": total_fillers,
        "mode": mode,
        "recommended_module_number": rec_num,
    }


@api.post("/diagnostic/v2/submit")
async def diagnostic_v2_submit(payload: DiagnosticFullSubmit):
    """Public endpoint: takes the full 3-stage diagnostic and returns a profile.
    Users can later save it via /diagnostic/v2/save once authenticated.
    """
    # Optional auth — we try to read token if provided
    profile = compute_v2_profile(payload.prefilter, payload.stages, payload.mode)

    # AI textual analysis (optional, best-effort)
    if EMERGENT_LLM_KEY:
        try:
            transcripts_block = "\n".join(
                [f"Étape {s['stage']} ({s.get('duration_sec',0):.0f}s) : {s.get('transcript','')[:400]}" for s in payload.stages]
            )
            sys = (
                "Tu es Jana, coach IA experte en prise de parole. À partir d'un diagnostic en 3 étapes "
                "(lecture imposée, présentation libre, question imprévue), tu rédiges une SYNTHESE TEXTUELLE "
                "courte et personnalisée (4-6 phrases, français professionnel). Tu adresses l'utilisateur "
                "directement (tutoiement/vouvoiement = vouvoiement). Réponds en JSON : "
                "{\"synthesis\": \"...\", \"first_action\": \"une action concrète à faire dès demain\"}."
            )
            up = f"Profil calculé : {profile['dominant']['name']} (secondaires : {', '.join(profile['secondary'])}).\n\n{transcripts_block}"
            text = await asyncio.wait_for(claude_evaluate(sys, up), timeout=30)
            data = parse_ai_json(text)
            profile["synthesis"] = data.get("synthesis") or ""
            profile["first_action"] = data.get("first_action") or ""
        except Exception as e:
            log.warning(f"v2 synth error: {e}")

    if not profile.get("synthesis"):
        profile["synthesis"] = (
            f"Votre profil dominant est {profile['dominant']['name'].lower()}. {profile['dominant']['description']} "
            "Le programme va cibler en priorité ce frein avant de consolider les axes secondaires."
        )
        profile["first_action"] = "Enregistrez-vous 60 secondes demain matin sur une question simple — sans préparation."

    rec_mod = await db.modules.find_one({"number": profile["recommended_module_number"]}, {"_id": 0})
    profile["recommended_module"] = rec_mod

    return profile


@api.post("/diagnostic/v2/save")
async def diagnostic_v2_save(payload: Dict[str, Any], user=Depends(get_current_user)):
    """Save a previously-computed v2 profile to the authenticated user record."""
    profile = payload.get("profile") or {}
    rec_id = profile.get("recommended_module", {}).get("id") if profile.get("recommended_module") else None
    await db.diagnostics.insert_one({
        "id": new_id(),
        "user_id": user["id"],
        "profile_v2": profile,
        "recommended_module_id": rec_id,
        "created_at": iso(now_utc()),
    })
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {
            "profile": {"level": profile.get("dominant", {}).get("name", "—"), "score": profile.get("global_score", 0)},
            "profile_v2": profile,
            "diagnostic_done": True,
            "recommended_module_id": rec_id,
        }},
    )
    return {"saved": True}


# ---------- Test journey (context-based recommendation) ----------
@api.get("/test-journey/questions")
async def test_journey_questions():
    return {"questions": TEST_CONTEXT_QUESTIONS}


@api.post("/test-journey/recommend")
async def test_journey_recommend(payload: TestContext):
    a = {x["question_id"]: x["value"] for x in payload.answers}
    type_map = {
        "Entretien professionnel": "entretien",
        "Soutenance académique": "soutenance",
        "Pitch / présentation projet": "presentation",
        "Concours / oral de jury": "jury",
    }
    test_type = type_map.get(a.get("t1", ""), "entretien")
    tests = await db.tests.find({"type": test_type}, {"_id": 0}).to_list(10)
    test = tests[0] if tests else None
    urgency = a.get("t2", "")
    urgency_msg = {
        "Cette semaine": "Échéance imminente — concentrez-vous sur ce test, faites-le 2 fois cette semaine.",
        "Dans 2 semaines": "Bon timing — combinez ce test avec un module ciblé sur votre point faible.",
        "Dans 1 mois": "Vous avez le temps de combiner ce test avec 14 jours de module dédié.",
        "Plus tard": "Profitez du temps pour faire d'abord un module complet de 28 jours, puis ce test.",
    }.get(urgency, "")
    return {"recommended_test": test, "urgency_msg": urgency_msg, "context": a}


@api.post("/diagnostic/submit")
async def submit_diagnostic(data: DiagnosticAnswers, user=Depends(get_current_user)):
    profile = compute_profile(data.answers)
    rec_mod = await db.modules.find_one({"number": profile["recommended_module_number"]}, {"_id": 0})
    rec_id = rec_mod["id"] if rec_mod else None
    rec = {
        "id": new_id(),
        "user_id": user["id"],
        "answers": data.answers,
        "profile": profile,
        "recommended_module_id": rec_id,
        "created_at": iso(now_utc()),
    }
    await db.diagnostics.insert_one(rec.copy())
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"profile": profile, "diagnostic_done": True, "recommended_module_id": rec_id}},
    )
    rec.pop("_id", None)
    return {"profile": profile, "recommended_module": rec_mod}


# ---------- Modules & Exercises ----------
@api.get("/modules")
async def list_modules():
    mods = await db.modules.find({}, {"_id": 0}).sort("number", 1).to_list(100)
    return {"modules": mods}


@api.get("/modules/{module_id}")
async def get_module(module_id: str, user=Depends(get_current_user)):
    mod = await db.modules.find_one({"id": module_id}, {"_id": 0})
    if not mod:
        raise HTTPException(404, "Module introuvable")
    exos = await db.exercises.find({"module_id": module_id}, {"_id": 0}).sort("day", 1).to_list(100)
    # progress
    submissions = await db.exercise_submissions.find(
        {"user_id": user["id"], "module_id": module_id}, {"_id": 0}
    ).to_list(200)
    done_days = {s["day"] for s in submissions}
    mod["exercises"] = exos
    mod["progress"] = {
        "completed_days": sorted(done_days),
        "current_day": (max(done_days) + 1) if done_days else 1,
        "total_days": len(exos),
        "average_score": round(sum(s.get("score", 0) for s in submissions) / max(1, len(submissions)), 1),
    }
    mod["purchased"] = module_id in user.get("purchased_modules", [])
    return mod


@api.get("/exercises/{exercise_id}")
async def get_exercise(exercise_id: str, user=Depends(get_current_user)):
    exo = await db.exercises.find_one({"id": exercise_id}, {"_id": 0})
    if not exo:
        raise HTTPException(404, "Exercice introuvable")
    return exo


async def claude_evaluate(system_prompt: str, user_prompt: str) -> str:
    """Call Claude Sonnet 4.5 via emergentintegrations. Returns raw text."""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    chat = (
        LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"ellia-{new_id()}", system_message=system_prompt)
        .with_model("anthropic", "claude-sonnet-4-5-20250929")
    )
    msg = UserMessage(text=user_prompt)
    res = await chat.send_message(msg)
    if hasattr(res, "content"):
        return res.content
    return str(res)


def parse_ai_json(text: str) -> Dict:
    try:
        return json.loads(text)
    except Exception:
        pass
    m = re.search(r"\{.*\}", text, re.S)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    return {}


@api.post("/exercises/{exercise_id}/submit")
async def submit_exercise(exercise_id: str, payload: ExerciseSubmit, user=Depends(get_current_user)):
    exo = await db.exercises.find_one({"id": exercise_id}, {"_id": 0})
    if not exo:
        raise HTTPException(404, "Exercice introuvable")
    mod = await db.modules.find_one({"id": exo["module_id"]}, {"_id": 0})

    transcript = payload.transcript.strip()
    sys = (
        "Tu es Jana, coach IA experte en prise de parole en public (français, marché Afrique francophone). "
        "Tu évalues un exercice d'entraînement court. Sois bienveillante mais exigeante. "
        "Réponds STRICTEMENT en JSON valide avec les clés: "
        "score (entier 0-100), strengths (liste 2-3 phrases), weaknesses (liste 2-3 phrases), "
        "recommendations (liste 2-3 actions concrètes), filler_words_detected (entier), "
        "summary (1 phrase). Pas de texte hors JSON."
    )
    fillers_count = len(re.findall(r"\b(euh|hum|donc|voilà|du coup|ben)\b", transcript.lower()))
    user_prompt = (
        f"MODULE : {mod['title']} (thème : {mod['theme']})\n"
        f"JOUR : {exo['day']} — {exo['title']}\n"
        f"CONSIGNE : {exo['prompt']}\n"
        f"DURÉE ENREGISTRÉE : {payload.duration_sec:.1f} secondes\n"
        f"DURÉE ATTENDUE : ~{exo.get('duration_min', 25)*60//5} secondes pour la prise de parole\n\n"
        f"TRANSCRIPTION DE L'UTILISATEUR :\n\"\"\"\n{transcript or '(pas de transcription fournie)'}\n\"\"\"\n\n"
        f"Évalue cet exercice. Si la transcription est vide ou trop courte (<10 mots), donne un score bas (15-30) "
        f"et indique qu'il faut refaire l'exercice avec une vraie prise de parole."
    )

    ai_text = ""
    feedback = {}
    if EMERGENT_LLM_KEY and transcript:
        try:
            ai_text = await asyncio.wait_for(claude_evaluate(sys, user_prompt), timeout=45)
            feedback = parse_ai_json(ai_text)
        except Exception as e:
            log.warning(f"Claude error: {e}")
    if not feedback:
        words = len(transcript.split())
        base = min(85, max(20, words * 2))
        feedback = {
            "score": base,
            "strengths": ["Vous avez tenté l'exercice — c'est le premier pas." if words > 5 else "Engagement initial."],
            "weaknesses": ["Pas d'analyse IA disponible — réessayez avec une transcription plus complète."],
            "recommendations": ["Réenregistrer en parlant plus distinctement.", "Activez la transcription du navigateur."],
            "filler_words_detected": fillers_count,
            "summary": "Évaluation en mode dégradé (IA indisponible).",
        }

    score = int(feedback.get("score", 0))
    sub = {
        "id": new_id(),
        "user_id": user["id"],
        "exercise_id": exercise_id,
        "module_id": exo["module_id"],
        "day": exo["day"],
        "transcript": transcript,
        "duration_sec": payload.duration_sec,
        "has_recording": payload.has_recording,
        "recording_mime": payload.recording_mime,
        "ai_feedback": feedback,
        "score": score,
        "created_at": iso(now_utc()),
    }
    await db.exercise_submissions.insert_one(sub.copy())
    sub.pop("_id", None)
    # Award XP & evaluate badges
    xp_gained = xp_from_score(score)
    xp_result = await award_xp(user["id"], xp_gained, f"exercise_day_{exo['day']}")
    # Evaluate badges
    submissions = await db.exercise_submissions.find({"user_id": user["id"]}, {"_id": 0}).to_list(500)
    test_sessions = await db.test_sessions.find({"user_id": user["id"], "status": "completed"}, {"_id": 0}).to_list(100)
    streak = compute_streak([s["created_at"] for s in submissions])
    current_badges = user.get("badges", [])
    new_badges = evaluate_badges(
        {"submissions": submissions, "diagnostic_done": user.get("diagnostic_done", False),
         "test_completed": len(test_sessions) > 0, "streak": streak},
        current_badges,
    )
    if new_badges:
        await db.users.update_one({"id": user["id"]}, {"$addToSet": {"badges": {"$each": new_badges}}})
    return {
        "submission": sub,
        "feedback": feedback,
        "xp_gained": xp_gained,
        "level_up": xp_result.get("level_up", False),
        "new_xp": xp_result.get("new_xp", 0),
        "new_badges": [b for b in BADGES if b["id"] in new_badges],
        "streak": streak,
    }


# ---------- Tests Grandeur Nature ----------
@api.get("/tests")
async def list_tests():
    tests = await db.tests.find({}, {"_id": 0}).to_list(100)
    return {"tests": tests}


@api.get("/tests/{test_id}")
async def get_test(test_id: str):
    t = await db.tests.find_one({"id": test_id}, {"_id": 0})
    if not t:
        raise HTTPException(404, "Test introuvable")
    return t


@api.post("/tests/{test_id}/start")
async def start_test(test_id: str, user=Depends(get_current_user)):
    t = await db.tests.find_one({"id": test_id}, {"_id": 0})
    if not t:
        raise HTTPException(404, "Test introuvable")
    if test_id not in user.get("purchased_tests", []):
        raise HTTPException(402, "Veuillez régler ce test avant de le démarrer")

    sys = (
        "Tu es Jana, examinatrice IA d'un test 'grandeur nature' (simulation d'évaluation pro en français). "
        f"Type de test : {t['type']}. Tu poses 3 questions de mise en situation, professionnelles, "
        "qui correspondent au type. Réponds strictement en JSON : {\"questions\": [\"...\", \"...\", \"...\"]}."
    )
    user_prompt = f"Génère 3 questions pour ce test : {t['title']}. Contexte : {t['description']}."
    try:
        ai_text = await asyncio.wait_for(claude_evaluate(sys, user_prompt), timeout=30) if EMERGENT_LLM_KEY else ""
        data = parse_ai_json(ai_text)
        questions = data.get("questions") or []
    except Exception as e:
        log.warning(f"Test gen error: {e}")
        questions = []
    if not questions or len(questions) < 3:
        questions = {
            "entretien": [
                "Présentez-vous en 2 minutes et expliquez pourquoi ce poste vous intéresse.",
                "Décrivez une situation professionnelle difficile et comment vous l'avez gérée.",
                "Où vous voyez-vous dans 5 ans, et comment ce poste s'inscrit dans ce projet ?",
            ],
            "soutenance": [
                "Présentez votre problématique de recherche et sa pertinence.",
                "Quelle méthodologie avez-vous adoptée et pourquoi ?",
                "Quels sont les principaux résultats et leurs limites ?",
            ],
            "presentation": [
                "Présentez votre projet en 3 minutes.",
                "Quelle est la proposition de valeur unique ?",
                "Comment comptez-vous mesurer le succès ?",
            ],
            "jury": [
                "Présentez votre parcours et votre motivation.",
                "Pourquoi ce concours / cette opportunité ?",
                "Quel projet professionnel défendez-vous devant ce jury ?",
            ],
        }.get(t["type"], ["Présentez-vous.", "Qu'est-ce qui vous motive ?", "Quel est votre prochain défi ?"])

    sess = {
        "id": new_id(),
        "user_id": user["id"],
        "test_id": test_id,
        "test_type": t["type"],
        "test_title": t["title"],
        "questions": questions,
        "status": "in_progress",
        "answers": [],
        "created_at": iso(now_utc()),
    }
    await db.test_sessions.insert_one(sess.copy())
    sess.pop("_id", None)
    return sess


@api.post("/tests/sessions/{session_id}/submit")
async def submit_test_session(session_id: str, payload: Dict[str, Any], user=Depends(get_current_user)):
    sess = await db.test_sessions.find_one({"id": session_id, "user_id": user["id"]}, {"_id": 0})
    if not sess:
        raise HTTPException(404, "Session introuvable")
    answers = payload.get("answers", [])  # [{question, transcript, duration_sec}]
    sys = (
        "Tu es Jana, examinatrice IA experte. Tu évalues une simulation 'grandeur nature' en français. "
        "Réponds en JSON valide avec : "
        "global_score (0-100), grade (mention : 'Insuffisant'/'Passable'/'Bien'/'Très bien'/'Excellent'), "
        "criteria (objet avec : clarte, structure, vocabulaire, presence, gestion_stress — chacun 0-20), "
        "strengths (liste 3-4), improvements (liste 3-4), final_report (texte 5-8 phrases en français, professionnel)."
    )
    transcripts_block = "\n\n".join(
        [f"Q{i+1}: {a.get('question','')}\nRéponse ({a.get('duration_sec',0):.0f}s):\n{a.get('transcript','')}" for i, a in enumerate(answers)]
    )
    user_prompt = (
        f"Test : {sess['test_title']} (type : {sess['test_type']})\n\n"
        f"{transcripts_block}\n\n"
        "Évalue rigoureusement comme un jury professionnel africain francophone."
    )
    evaluation = {}
    if EMERGENT_LLM_KEY and transcripts_block.strip():
        try:
            text = await asyncio.wait_for(claude_evaluate(sys, user_prompt), timeout=60)
            evaluation = parse_ai_json(text)
        except Exception as e:
            log.warning(f"Test eval error: {e}")
    if not evaluation:
        total_words = sum(len(a.get("transcript", "").split()) for a in answers)
        score = min(85, max(20, total_words))
        evaluation = {
            "global_score": score,
            "grade": "Passable" if score < 60 else "Bien",
            "criteria": {"clarte": 12, "structure": 11, "vocabulaire": 12, "presence": 10, "gestion_stress": 12},
            "strengths": ["Engagement dans l'exercice", "Réponses fournies pour chaque question"],
            "improvements": ["Approfondir le contenu", "Travailler la structure", "Activer l'IA pour un retour complet"],
            "final_report": "Évaluation en mode dégradé. Réessayez avec l'IA activée pour un rapport complet.",
        }
    await db.test_sessions.update_one(
        {"id": session_id},
        {"$set": {"answers": answers, "evaluation": evaluation, "status": "completed", "completed_at": iso(now_utc())}},
    )
    return {"evaluation": evaluation, "session_id": session_id}


@api.get("/tests/sessions/{session_id}")
async def get_test_session(session_id: str, user=Depends(get_current_user)):
    sess = await db.test_sessions.find_one({"id": session_id, "user_id": user["id"]}, {"_id": 0})
    if not sess:
        raise HTTPException(404, "Session introuvable")
    return sess


# ---------- Payments (MOCKED Mobile Money) ----------
@api.post("/payments/checkout")
async def checkout(payload: PaymentCreate, user=Depends(get_current_user)):
    if payload.item_type == "module":
        item = await db.modules.find_one({"id": payload.item_id}, {"_id": 0})
    elif payload.item_type == "test":
        item = await db.tests.find_one({"id": payload.item_id}, {"_id": 0})
    elif payload.item_type == "plan":
        item = await db.plans.find_one({"id": payload.item_id}, {"_id": 0})
    else:
        raise HTTPException(400, "item_type invalide")
    if not item:
        raise HTTPException(404, "Article introuvable")
    amount = item.get("price_fcfa", 0)
    payment = {
        "id": new_id(),
        "user_id": user["id"],
        "item_type": payload.item_type,
        "item_id": payload.item_id,
        "item_title": item.get("title") or item.get("name", ""),
        "amount_fcfa": amount,
        "method": payload.method,
        "phone": payload.phone,
        "status": "success",  # MOCKED — always success in MVP
        "mocked": True,
        "created_at": iso(now_utc()),
    }
    await db.payments.insert_one(payment.copy())
    # unlock item
    if payload.item_type == "module":
        await db.users.update_one({"id": user["id"]}, {"$addToSet": {"purchased_modules": payload.item_id}})
    elif payload.item_type == "test":
        await db.users.update_one({"id": user["id"]}, {"$addToSet": {"purchased_tests": payload.item_id}})
    elif payload.item_type == "plan":
        await db.users.update_one({"id": user["id"]}, {"$set": {"plan_id": payload.item_id}})
    payment.pop("_id", None)
    return payment


@api.get("/payments/me")
async def my_payments(user=Depends(get_current_user)):
    payments = await db.payments.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"payments": payments}


# ---------- Dashboard ----------
@api.get("/dashboard")
async def dashboard(user=Depends(get_current_user)):
    user_id = user["id"]
    submissions = await db.exercise_submissions.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(500)
    payments = await db.payments.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    test_sessions = await db.test_sessions.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)

    # Current module = recommended OR first purchased
    rec_id = user.get("recommended_module_id")
    purchased = user.get("purchased_modules", [])
    current_mod = None
    if rec_id:
        current_mod = await db.modules.find_one({"id": rec_id}, {"_id": 0})
    elif purchased:
        current_mod = await db.modules.find_one({"id": purchased[0]}, {"_id": 0})

    progress = None
    next_exercise = None
    if current_mod:
        exos = await db.exercises.find({"module_id": current_mod["id"]}, {"_id": 0}).sort("day", 1).to_list(100)
        done_days = {s["day"] for s in submissions if s["module_id"] == current_mod["id"]}
        current_day = (max(done_days) + 1) if done_days else 1
        mod_subs = [s for s in submissions if s["module_id"] == current_mod["id"]]
        avg = round(sum(s.get("score", 0) for s in mod_subs) / max(1, len(mod_subs)), 1)
        progress = {
            "module_id": current_mod["id"],
            "module_title": current_mod["title"],
            "module_theme": current_mod["theme"],
            "completed_days": sorted(done_days),
            "current_day": current_day,
            "total_days": len(exos),
            "average_score": avg,
            "percent": round(100 * len(done_days) / max(1, len(exos))),
        }
        next_exercise = next((e for e in exos if e["day"] == current_day), None)

    avg_global = round(sum(s.get("score", 0) for s in submissions) / max(1, len(submissions)), 1) if submissions else 0

    # AI-generated recommendations (cached daily-ish)
    recommendations = user.get("ai_recommendations") or []
    last_reco_at = user.get("ai_recommendations_at")
    needs_refresh = (
        not recommendations
        or not last_reco_at
        or (now_utc() - datetime.fromisoformat(last_reco_at)).total_seconds() > 24 * 3600
    )
    if needs_refresh and submissions and EMERGENT_LLM_KEY:
        try:
            recent = submissions[:5]
            sys = (
                "Tu es Jana, coach IA. Sur la base des 5 derniers exercices d'un apprenant, "
                "renvoie EXACTEMENT un JSON : {\"recommendations\": [\"...\", \"...\", \"...\"]} avec "
                "3 conseils personnalisés, concrets, en français, courts (1-2 phrases chacun)."
            )
            up = "Exercices récents :\n" + "\n".join(
                [f"- Jour {s['day']} ({s['module_id']}) score {s['score']}/100 — feedback : {s.get('ai_feedback', {}).get('summary', '')}" for s in recent]
            )
            text = await asyncio.wait_for(claude_evaluate(sys, up), timeout=30)
            data = parse_ai_json(text)
            recs = data.get("recommendations") or []
            if recs:
                recommendations = recs
                await db.users.update_one(
                    {"id": user_id},
                    {"$set": {"ai_recommendations": recs, "ai_recommendations_at": iso(now_utc())}},
                )
        except Exception as e:
            log.warning(f"Reco AI error: {e}")
    if not recommendations:
        recommendations = [
            "Commencez par votre diagnostic pour personnaliser votre parcours.",
            "Faites un exercice par jour, même court : la régularité bat l'intensité.",
            "Réécoutez vos enregistrements une fois par semaine pour mesurer vos progrès.",
        ]

    user_safe = {k: v for k, v in user.items() if k != "_id"}
    return {
        "user": user_safe,
        "progress": progress,
        "next_exercise": next_exercise,
        "average_score": avg_global,
        "exercises_done": len(submissions),
        "recent_submissions": submissions[:10],
        "payments": payments[:10],
        "test_sessions": test_sessions[:5],
        "recommendations": recommendations,
    }


# ---------- Pricing ----------
@api.get("/pricing")
async def pricing():
    plans = await db.plans.find({}, {"_id": 0}).sort("price_fcfa", 1).to_list(20)
    return {"plans": plans}


# ---------- Admin ----------
@api.get("/admin/users")
async def admin_users(_=Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"users": users}


@api.get("/admin/payments")
async def admin_payments(_=Depends(require_admin)):
    payments = await db.payments.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"payments": payments}


@api.get("/admin/scores")
async def admin_scores(_=Depends(require_admin)):
    subs = await db.exercise_submissions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"submissions": subs}


@api.post("/admin/modules")
async def admin_create_module(m: ModuleCreate, _=Depends(require_admin)):
    doc = m.model_dump()
    doc["id"] = new_id()
    doc["created_at"] = iso(now_utc())
    await db.modules.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/admin/modules/{module_id}")
async def admin_update_module(module_id: str, m: ModuleCreate, _=Depends(require_admin)):
    await db.modules.update_one({"id": module_id}, {"$set": m.model_dump()})
    doc = await db.modules.find_one({"id": module_id}, {"_id": 0})
    return doc


@api.delete("/admin/modules/{module_id}")
async def admin_delete_module(module_id: str, _=Depends(require_admin)):
    await db.modules.delete_one({"id": module_id})
    await db.exercises.delete_many({"module_id": module_id})
    return {"deleted": True}


@api.post("/admin/exercises")
async def admin_create_exercise(e: ExerciseCreate, _=Depends(require_admin)):
    doc = e.model_dump()
    doc["id"] = new_id()
    doc["created_at"] = iso(now_utc())
    await db.exercises.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/admin/exercises/{exercise_id}")
async def admin_update_exercise(exercise_id: str, e: ExerciseCreate, _=Depends(require_admin)):
    await db.exercises.update_one({"id": exercise_id}, {"$set": e.model_dump()})
    doc = await db.exercises.find_one({"id": exercise_id}, {"_id": 0})
    return doc


@api.delete("/admin/exercises/{exercise_id}")
async def admin_delete_exercise(exercise_id: str, _=Depends(require_admin)):
    await db.exercises.delete_one({"id": exercise_id})
    return {"deleted": True}


@api.put("/admin/modules/{module_id}/price")
async def admin_update_module_price(module_id: str, p: PriceUpdate, _=Depends(require_admin)):
    await db.modules.update_one({"id": module_id}, {"$set": {"price_fcfa": p.price_fcfa}})
    return {"updated": True}


@api.put("/admin/tests/{test_id}/price")
async def admin_update_test_price(test_id: str, p: PriceUpdate, _=Depends(require_admin)):
    await db.tests.update_one({"id": test_id}, {"$set": {"price_fcfa": p.price_fcfa}})
    return {"updated": True}


@api.put("/admin/plans/{plan_id}/price")
async def admin_update_plan_price(plan_id: str, p: PriceUpdate, _=Depends(require_admin)):
    await db.plans.update_one({"id": plan_id}, {"$set": {"price_fcfa": p.price_fcfa}})
    return {"updated": True}


@api.post("/admin/tests")
async def admin_create_test(t: TestCRUD, _=Depends(require_admin)):
    doc = t.model_dump()
    doc["id"] = new_id()
    doc["created_at"] = iso(now_utc())
    await db.tests.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.delete("/admin/tests/{test_id}")
async def admin_delete_test(test_id: str, _=Depends(require_admin)):
    await db.tests.delete_one({"id": test_id})
    return {"deleted": True}


@api.get("/admin/stats")
async def admin_stats(_=Depends(require_admin)):
    total_users = await db.users.count_documents({})
    total_payments = await db.payments.count_documents({"status": "success"})
    payments = await db.payments.find({"status": "success"}, {"_id": 0}).to_list(1000)
    revenue = sum(p.get("amount_fcfa", 0) for p in payments)
    total_submissions = await db.exercise_submissions.count_documents({})
    total_tests = await db.test_sessions.count_documents({"status": "completed"})
    return {
        "users": total_users,
        "payments_count": total_payments,
        "revenue_fcfa": revenue,
        "exercises_completed": total_submissions,
        "tests_completed": total_tests,
    }


# ---------- Health ----------
@api.get("/")
async def root():
    return {"ok": True, "service": "ELLIA"}


# ---------- Seed data ----------
MODULES_SEED = [
    {"number": 1, "title": "Diction & Articulation", "theme": "Diction/Articulation",
     "description": "Travail des consonnes, voyelles, virelangues et lecture expressive pour une parole nette.",
     "color": "#7C3AED", "price_fcfa": 20000},
    {"number": 2, "title": "Respiration & Voix", "theme": "Respiration/Voix",
     "description": "Maîtriser le souffle diaphragmatique et poser sa voix pour gagner en autorité.",
     "color": "#D4AF37", "price_fcfa": 20000},
    {"number": 3, "title": "Rythme & Silence", "theme": "Rythme/Silence",
     "description": "Utiliser les pauses, varier le débit, créer du suspense par le silence.",
     "color": "#A78BFA", "price_fcfa": 20000},
    {"number": 4, "title": "Structure du Discours", "theme": "Structure du discours",
     "description": "Construire un message clair : accroche, développement, conclusion impactante.",
     "color": "#6D28D9", "price_fcfa": 20000},
    {"number": 5, "title": "Vocabulaire & Clarté", "theme": "Vocabulaire/Clarté",
     "description": "Enrichir son lexique professionnel et éliminer le jargon inutile.",
     "color": "#F59E0B", "price_fcfa": 20000},
    {"number": 6, "title": "Intonation & Énergie", "theme": "Intonation/Énergie",
     "description": "Donner du relief à sa voix, transmettre des émotions, capter l'audience.",
     "color": "#FBBF24", "price_fcfa": 20000},
    {"number": 7, "title": "Présence Non-Verbale", "theme": "Présence non-verbale",
     "description": "Posture, regard, gestuelle : occuper l'espace et imposer son leadership.",
     "color": "#4C1D95", "price_fcfa": 20000},
    {"number": 8, "title": "Stress & Improvisation", "theme": "Stress/Improvisation",
     "description": "Gérer le trac, répondre aux imprévus, improviser avec assurance.",
     "color": "#B7791F", "price_fcfa": 20000},
]

EX_TEMPLATES = {
    1: [  # Diction
        ("Articulation : voyelles ouvertes", "Distinguer A, E, I, O, U avec énergie",
         "Échauffement labial 30s puis exercice", "Lisez à voix haute : 'Les chaussettes de l'archiduchesse sont-elles sèches, archi-sèches ?' 3 fois, lentement puis rapidement."),
        ("Consonnes plosives P/T/K", "Précision des plosives",
         "Massez les mâchoires, baillez",
         "Répétez : 'Petit pot de petit pois pousse'. Puis 'Trois tortues trottaient sur trois toits très étroits'."),
        ("Virelangue progressif", "Augmenter la vitesse sans perdre la clarté",
         "Vocalises ma-me-mi-mo-mu",
         "Enregistrez-vous : 'Si six scies scient six cyprès, six cent six scies scient six cent six cyprès' à vitesse croissante."),
    ],
    2: [
        ("Respiration diaphragmatique", "Activer le souffle profond",
         "Allongez-vous mentalement, main sur le ventre",
         "Inspirez 4s, retenez 4s, expirez 6s. Faites 10 cycles puis lisez un paragraphe d'actualité."),
        ("Pose de voix", "Trouver son médium",
         "Bourdonnez 'mmmm' grave puis aigu",
         "Présentez-vous en 1 minute en gardant une voix posée et grave, sans monter dans les aigus."),
        ("Projection vocale", "Parler fort sans crier",
         "Respiration costale", "Imaginez parler à 10 personnes au fond d'une salle. Lisez un texte court avec projection."),
    ],
    3: [
        ("Pause silence 2s", "Apprendre à se taire stratégiquement",
         "Vocaliser doucement", "Présentez un sujet pendant 2 min en plaçant exactement 4 silences de 2 secondes."),
        ("Variation de débit", "Alterner lent et rapide",
         "Échauffement labial", "Racontez une anecdote en variant 3 fois le rythme : lent (passages clés), rapide (transitions)."),
        ("Rythme tactique", "Mettre le mot juste en valeur",
         "Respiration", "Lisez un discours et marquez d'une pause AVANT chaque mot important."),
    ],
    4: [
        ("Structure A.D.C.", "Accroche / Développement / Conclusion",
         "Recentrage", "Préparez une intervention de 2 min sur un sujet libre, avec une accroche forte, 3 arguments, une conclusion mémorable."),
        ("Règle des 3", "Organiser ses idées par triade",
         "Notes rapides", "Présentez votre projet avec EXACTEMENT 3 points clés, chacun illustré d'un exemple concret."),
        ("Storytelling pro", "Raconter une histoire qui démontre une compétence",
         "Réflexion 1min", "Racontez en 2 min une situation où vous avez surmonté un défi pro (situation/action/résultat)."),
    ],
    5: [
        ("Synonymie", "Élargir son champ lexical",
         "Vocab du jour", "Présentez un sujet en évitant les mots 'chose', 'truc', 'faire'. Utilisez 5 synonymes précis à la place."),
        ("Concision", "Dire plus avec moins de mots",
         "Recentrage", "Présentez un projet en 30 secondes maximum. Refaites-le en 60s, puis en 2 min, en gardant l'essentiel."),
        ("Niveau de langue", "Adapter son registre",
         "Vocab", "Présentez le même sujet à : un enfant de 10 ans, puis à un cadre dirigeant."),
    ],
    6: [
        ("Mélodie de la phrase", "Monter / descendre / souligner",
         "Vocalises", "Lisez une phrase avec 3 intonations différentes : neutre, enthousiaste, grave."),
        ("Émotion contrôlée", "Transmettre sans surjouer",
         "Échauffement", "Racontez une réussite en transmettant fierté ET humilité."),
        ("Énergie d'ouverture", "Démarrer fort",
         "Posture", "Faites 5 ouvertures différentes (1 phrase chacune) pour le même sujet. Choisissez la meilleure."),
    ],
    7: [
        ("Regard panoramique", "Engager toute l'audience",
         "Posture droite", "Pendant 2 min de présentation, balayez visuellement 3 zones (gauche/centre/droite) à intervalles réguliers."),
        ("Posture d'ancrage", "Pieds plantés, épaules ouvertes",
         "Posture", "Présentez-vous en restant immobile (pas de balancement) avec une posture d'ancrage. Mains visibles."),
        ("Gestuelle ouverte", "Gestes qui appuient le propos",
         "Activation", "Présentez un sujet en utilisant 5 gestes intentionnels (et pas plus). Pas de gestes parasites."),
    ],
    8: [
        ("Question piège", "Réagir sous pression",
         "Respiration", "Préparez une réponse de 60s à : 'Quelle est votre plus grande faiblesse ?'. Soyez authentique."),
        ("Improvisation pure", "Parler 90s sur un sujet imposé",
         "Recentrage", "Choisissez un mot au hasard (ex : 'pluie', 'autobus', 'leadership') et parlez-en 90s sans préparation."),
        ("Gestion du blanc", "Que faire quand on perd le fil",
         "Pause", "Présentez un sujet et provoquez volontairement un 'blanc' de 3s. Reprenez avec assurance."),
    ],
}


async def seed_data():
    if await db.modules.count_documents({}) == 0:
        for m in MODULES_SEED:
            doc = {**m, "id": new_id(), "created_at": iso(now_utc())}
            await db.modules.insert_one(doc.copy())
        log.info("Modules seeded")
    else:
        # migrate module colors to new violet/gold palette
        for m in MODULES_SEED:
            await db.modules.update_one(
                {"number": m["number"]},
                {"$set": {"color": m["color"]}},
            )

    # ensure exercises (28 days each)
    modules = await db.modules.find({}, {"_id": 0}).sort("number", 1).to_list(100)
    for mod in modules:
        existing = await db.exercises.count_documents({"module_id": mod["id"]})
        if existing >= 28:
            continue
        await db.exercises.delete_many({"module_id": mod["id"]})
        templates = EX_TEMPLATES.get(mod["number"], EX_TEMPLATES[1])
        for day in range(1, 29):
            t = templates[(day - 1) % len(templates)]
            if day == 14:
                title = f"J14 — Mini-test {mod['title']}"
                objective = "Évaluation intermédiaire (seuil 70/100)"
                prompt = f"MINI-TEST : Réalisez une prise de parole de 3 min mobilisant TOUT ce que vous avez appris en {mod['theme']}. Pas de notes."
                difficulty = 4
                kind = "mini_test"
            elif day == 28:
                title = f"J28 — Évaluation finale {mod['title']}"
                objective = "Validation finale du module (seuil 70/100)"
                prompt = f"ÉVALUATION FINALE : Simulation grandeur nature de 5 min en {mod['theme']}. Vous devez démontrer une maîtrise complète."
                difficulty = 5
                kind = "final_test"
            else:
                base_title, base_obj, base_warm, base_prompt = t
                title = f"Jour {day} — {base_title}"
                objective = base_obj
                prompt = base_prompt
                difficulty = min(5, 1 + (day // 6))
                kind = "exercise"
            exo = {
                "id": new_id(),
                "module_id": mod["id"],
                "module_number": mod["number"],
                "day": day,
                "title": title,
                "objective": objective,
                "warmup": t[2],
                "prompt": prompt,
                "duration_min": 25,
                "difficulty": difficulty,
                "kind": kind,
            }
            await db.exercises.insert_one(exo.copy())
        log.info(f"Exercises seeded for module {mod['number']}")

    if await db.tests.count_documents({}) == 0:
        tests = [
            {"id": new_id(), "type": "entretien", "title": "Entretien Professionnel",
             "description": "Simulation complète d'entretien d'embauche : présentation, questions comportementales, projet pro.",
             "price_fcfa": 20000, "duration_min": 15},
            {"id": new_id(), "type": "soutenance", "title": "Soutenance Académique",
             "description": "Simulation de soutenance (mémoire, thèse) avec questions de jury rigoureuses.",
             "price_fcfa": 25000, "duration_min": 20},
            {"id": new_id(), "type": "presentation", "title": "Présentation Orale / Pitch",
             "description": "Pitch de projet ou de startup devant un jury IA — vente de l'idée, objections, conclusion.",
             "price_fcfa": 20000, "duration_min": 12},
            {"id": new_id(), "type": "jury", "title": "Simulation de Jury (concours)",
             "description": "Préparation au grand oral, concours administratifs, oral d'admission.",
             "price_fcfa": 30000, "duration_min": 20},
        ]
        for t in tests:
            t["created_at"] = iso(now_utc())
            await db.tests.insert_one(t.copy())
        log.info("Tests seeded")

    if await db.plans.count_documents({}) == 0:
        plans = [
            {"id": new_id(), "name": "Diagnostic Audio", "price_fcfa": 0, "highlight": False,
             "features": ["Diagnostic 8 questions", "Profil personnalisé", "Recommandation IA d'un module"],
             "cta": "Commencer", "type": "diagnostic"},
            {"id": new_id(), "name": "Diagnostic Vidéo", "price_fcfa": 5000, "highlight": False,
             "features": ["Tout du diagnostic Audio", "Analyse posture + regard (vidéo)", "Rapport détaillé"],
             "cta": "Choisir", "type": "diagnostic"},
            {"id": new_id(), "name": "1 Module (28 jours)", "price_fcfa": 20000, "highlight": True,
             "features": ["1 module complet 28 jours", "Exercices quotidiens 25 min", "Feedback IA chaque jour", "Évaluations J14 & J28"],
             "cta": "Recommandé", "type": "module"},
            {"id": new_id(), "name": "Pack 2 Modules", "price_fcfa": 35000, "highlight": False,
             "features": ["2 modules au choix", "Économie 5 000 FCFA", "Feedback IA illimité"],
             "cta": "Choisir", "type": "pack"},
            {"id": new_id(), "name": "Premium OKANI", "price_fcfa": 80000, "highlight": False,
             "features": ["Parcours guidé complet", "Coaching humain à J14 et J28", "Certification OKANI", "Suivi personnalisé"],
             "cta": "Premium", "type": "premium"},
        ]
        for p in plans:
            p["created_at"] = iso(now_utc())
            await db.plans.insert_one(p.copy())
        log.info("Plans seeded")

    # admin user
    admin = await db.users.find_one({"phone_whatsapp": "+22500000000"}, {"_id": 0})
    if not admin:
        admin = {
            "id": new_id(),
            "phone_whatsapp": "+22500000000",
            "name": "Admin ELLIA",
            "role": "admin",
            "profile": None,
            "diagnostic_done": False,
            "recommended_module_id": None,
            "purchased_modules": [],
            "purchased_tests": [],
            "created_at": iso(now_utc()),
        }
        await db.users.insert_one(admin.copy())
        log.info("Admin user seeded")


@app.on_event("startup")
async def on_startup():
    init_storage()  # eager init for object storage
    await seed_data()


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown():
    client.close()
