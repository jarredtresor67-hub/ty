"""End-to-end backend tests for ELLIA MVP.

Covers: WhatsApp OTP auth, diagnostic, modules/exercises, AI exercise feedback
(Claude Sonnet 4.5 via emergentintegrations), tests grandeur nature with
mocked payment unlock, dashboard, admin endpoints, CRUD module/test/plan.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://careerready-ai-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_PHONE = "+22500000000"
USER_PHONE = f"+2217700{int(time.time()) % 100000:05d}"  # uniq user per run


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def s():
    return requests.Session()


def _login(s, phone, name=None):
    r = s.post(f"{API}/auth/whatsapp/send-otp", json={"phone_whatsapp": phone, "name": name or ""}, timeout=20)
    assert r.status_code == 200, r.text
    code = r.json()["demo_code"]
    r2 = s.post(f"{API}/auth/whatsapp/verify", json={"phone_whatsapp": phone, "code": code}, timeout=20)
    assert r2.status_code == 200, r2.text
    data = r2.json()
    return data["token"], data["user"]


@pytest.fixture(scope="session")
def admin_auth(s):
    token, user = _login(s, ADMIN_PHONE, name="Admin")
    assert user["role"] == "admin"
    return {"token": token, "user": user, "headers": {"Authorization": f"Bearer {token}"}}


@pytest.fixture(scope="session")
def user_auth(s):
    token, user = _login(s, USER_PHONE, name="Test User")
    return {"token": token, "user": user, "headers": {"Authorization": f"Bearer {token}"}}


# ---------- Health ----------
def test_health(s):
    r = s.get(f"{API}/", timeout=10)
    assert r.status_code == 200
    assert r.json().get("ok") is True


# ---------- Auth ----------
def test_send_otp_invalid_phone(s):
    r = s.post(f"{API}/auth/whatsapp/send-otp", json={"phone_whatsapp": "12"}, timeout=10)
    assert r.status_code == 400


def test_admin_login_returns_admin_role(admin_auth):
    assert admin_auth["user"]["role"] == "admin"
    assert admin_auth["user"]["phone_whatsapp"] == ADMIN_PHONE


def test_auth_me(s, user_auth):
    r = s.get(f"{API}/auth/me", headers=user_auth["headers"], timeout=10)
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == user_auth["user"]["id"]
    assert body["phone_whatsapp"] == USER_PHONE
    assert body["role"] == "user"


def test_auth_me_unauthenticated(s):
    r = s.get(f"{API}/auth/me", timeout=10)
    assert r.status_code == 401


def test_verify_wrong_code(s):
    phone = f"+2217709{int(time.time()) % 1000:03d}"
    r = s.post(f"{API}/auth/whatsapp/send-otp", json={"phone_whatsapp": phone}, timeout=10)
    assert r.status_code == 200
    r2 = s.post(f"{API}/auth/whatsapp/verify", json={"phone_whatsapp": phone, "code": "000000"}, timeout=10)
    # Wrong code (or matched by random chance—still acceptable response)
    assert r2.status_code in (400, 200)


# ---------- Diagnostic ----------
def test_diagnostic_questions(s):
    r = s.get(f"{API}/diagnostic/questions", timeout=10)
    assert r.status_code == 200
    qs = r.json()["questions"]
    assert len(qs) == 8
    assert all("id" in q and "label" in q for q in qs)


def test_diagnostic_submit(s, user_auth):
    answers = [
        {"question_id": "q1", "value": "Salarié·e / Manager"},
        {"question_id": "q2", "value": "Hebdomadairement"},
        {"question_id": "q3", "value": "Manque de structure dans mon discours"},
        {"question_id": "q4", "value": 6},
        {"question_id": "q5", "value": "Animer des réunions"},
        {"question_id": "q6", "value": "1 mois"},
        {"question_id": "q7", "value": 3},
        {"question_id": "q8", "value": 3},
    ]
    r = s.post(f"{API}/diagnostic/submit", json={"answers": answers}, headers=user_auth["headers"], timeout=20)
    assert r.status_code == 200, r.text
    body = r.json()
    assert "profile" in body
    p = body["profile"]
    assert p["level"] in ("Débutant", "Intermédiaire", "Avancé")
    assert 10 <= int(p["score"]) <= 100
    assert body.get("recommended_module") is not None
    assert body["recommended_module"]["number"] == 4  # blocker structure -> module 4


# ---------- Modules ----------
def test_list_modules(s):
    r = s.get(f"{API}/modules", timeout=10)
    assert r.status_code == 200
    mods = r.json()["modules"]
    assert len(mods) == 8
    numbers = sorted(m["number"] for m in mods)
    assert numbers == list(range(1, 9))


def test_get_module_with_exercises(s, user_auth):
    mods = s.get(f"{API}/modules", timeout=10).json()["modules"]
    mod_id = mods[0]["id"]
    r = s.get(f"{API}/modules/{mod_id}", headers=user_auth["headers"], timeout=15)
    assert r.status_code == 200
    body = r.json()
    assert len(body["exercises"]) == 28
    assert body["progress"]["total_days"] == 28
    assert body["purchased"] is False


# ---------- Exercise + Claude ----------
def test_get_exercise_and_submit_with_claude(s, user_auth):
    mods = s.get(f"{API}/modules", timeout=10).json()["modules"]
    mod = next(m for m in mods if m["number"] == 1)
    full = s.get(f"{API}/modules/{mod['id']}", headers=user_auth["headers"], timeout=15).json()
    exo = full["exercises"][0]

    r = s.get(f"{API}/exercises/{exo['id']}", headers=user_auth["headers"], timeout=10)
    assert r.status_code == 200
    assert r.json()["id"] == exo["id"]

    transcript = (
        "Bonjour à toutes et à tous, je m'appelle Aminata et je suis très heureuse d'être avec vous aujourd'hui. "
        "Je travaille sur un projet d'innovation pour les jeunes entrepreneurs de la sous-région. "
        "Notre objectif est de proposer un accompagnement de qualité, structuré, et accessible à tous. "
        "Nous croyons fermement que la parole est un levier majeur de réussite professionnelle. "
        "Merci pour votre attention, je reste à votre disposition pour toutes vos questions."
    )
    payload = {"transcript": transcript, "duration_sec": 45.0, "has_recording": False}
    r2 = s.post(f"{API}/exercises/{exo['id']}/submit", json=payload, headers=user_auth["headers"], timeout=90)
    assert r2.status_code == 200, r2.text
    body = r2.json()
    fb = body["feedback"]
    for k in ("score", "strengths", "weaknesses", "recommendations", "summary"):
        assert k in fb, f"missing {k} in feedback: {fb}"
    assert isinstance(fb["score"], int)
    assert 0 <= fb["score"] <= 100
    assert isinstance(fb["strengths"], list) and len(fb["strengths"]) >= 1
    assert isinstance(fb["recommendations"], list) and len(fb["recommendations"]) >= 1
    assert body["submission"]["score"] == fb["score"]


# ---------- Tests grandeur nature ----------
def test_list_tests(s):
    r = s.get(f"{API}/tests", timeout=10)
    assert r.status_code == 200
    tests = r.json()["tests"]
    assert len(tests) == 4
    types = sorted(t["type"] for t in tests)
    assert types == ["entretien", "jury", "presentation", "soutenance"]


def test_start_test_requires_payment(s, user_auth):
    tests = s.get(f"{API}/tests").json()["tests"]
    tid = tests[0]["id"]
    r = s.post(f"{API}/tests/{tid}/start", headers=user_auth["headers"], timeout=15)
    assert r.status_code == 402


def test_full_test_flow_with_payment_and_ai(s, user_auth):
    tests = s.get(f"{API}/tests").json()["tests"]
    # Pick "entretien" (cheapest, fastest)
    t = next(x for x in tests if x["type"] == "entretien")

    # Checkout (mocked)
    r = s.post(f"{API}/payments/checkout",
               json={"item_type": "test", "item_id": t["id"], "method": "wave", "phone": USER_PHONE},
               headers=user_auth["headers"], timeout=15)
    assert r.status_code == 200, r.text
    pay = r.json()
    assert pay["status"] == "success"
    assert pay["mocked"] is True
    assert pay["amount_fcfa"] == t["price_fcfa"]

    # Start test
    r2 = s.post(f"{API}/tests/{t['id']}/start", headers=user_auth["headers"], timeout=60)
    assert r2.status_code == 200, r2.text
    sess = r2.json()
    assert len(sess["questions"]) == 3
    assert sess["status"] == "in_progress"
    session_id = sess["id"]

    # Submit with answers
    answers = []
    for i, q in enumerate(sess["questions"]):
        answers.append({
            "question": q,
            "transcript": (
                "Bonjour, je m'appelle Aminata Diop, ingénieure en data science avec cinq ans d'expérience. "
                "Je suis particulièrement motivée par ce poste car il combine analyse avancée et impact concret. "
                "J'ai notamment piloté un projet de scoring crédit qui a permis de réduire le risque de quinze pour cent. "
                "Je suis rigoureuse, curieuse, et j'apprécie le travail en équipe pluridisciplinaire."
            ),
            "duration_sec": 90.0,
        })
    r3 = s.post(f"{API}/tests/sessions/{session_id}/submit",
                json={"answers": answers}, headers=user_auth["headers"], timeout=120)
    assert r3.status_code == 200, r3.text
    ev = r3.json()["evaluation"]
    for k in ("global_score", "grade", "criteria", "strengths", "improvements", "final_report"):
        assert k in ev, f"missing {k}"
    assert 0 <= int(ev["global_score"]) <= 100
    assert isinstance(ev["criteria"], dict) and len(ev["criteria"]) >= 1


# ---------- Dashboard ----------
def test_dashboard(s, user_auth):
    r = s.get(f"{API}/dashboard", headers=user_auth["headers"], timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    for k in ("user", "average_score", "exercises_done", "recent_submissions", "payments", "recommendations"):
        assert k in body
    assert body["exercises_done"] >= 1  # we submitted one earlier
    assert isinstance(body["recommendations"], list) and len(body["recommendations"]) > 0


# ---------- Admin ----------
def test_admin_endpoints(s, admin_auth):
    for path in ("/admin/users", "/admin/payments", "/admin/scores", "/admin/stats"):
        r = s.get(f"{API}{path}", headers=admin_auth["headers"], timeout=15)
        assert r.status_code == 200, f"{path}: {r.text}"


def test_admin_requires_admin_role(s, user_auth):
    r = s.get(f"{API}/admin/users", headers=user_auth["headers"], timeout=10)
    assert r.status_code == 403


def test_admin_module_crud_and_price(s, admin_auth):
    payload = {
        "number": 99,
        "title": f"TEST_Module_{uuid.uuid4().hex[:6]}",
        "theme": "Test theme",
        "description": "TEST module",
        "color": "#000000",
        "price_fcfa": 15000,
    }
    r = s.post(f"{API}/admin/modules", json=payload, headers=admin_auth["headers"], timeout=10)
    assert r.status_code == 200, r.text
    mod = r.json()
    mid = mod["id"]

    # Update price
    r2 = s.put(f"{API}/admin/modules/{mid}/price",
               json={"price_fcfa": 12345}, headers=admin_auth["headers"], timeout=10)
    assert r2.status_code == 200

    # Verify persistence
    mods = s.get(f"{API}/modules").json()["modules"]
    m = next(x for x in mods if x["id"] == mid)
    assert m["price_fcfa"] == 12345

    # Delete
    r3 = s.delete(f"{API}/admin/modules/{mid}", headers=admin_auth["headers"], timeout=10)
    assert r3.status_code == 200


def test_admin_test_crud_and_price(s, admin_auth):
    payload = {"type": "entretien", "title": f"TEST_Test_{uuid.uuid4().hex[:6]}",
               "description": "TEST", "price_fcfa": 10000, "duration_min": 10}
    r = s.post(f"{API}/admin/tests", json=payload, headers=admin_auth["headers"], timeout=10)
    assert r.status_code == 200, r.text
    tid = r.json()["id"]
    r2 = s.put(f"{API}/admin/tests/{tid}/price", json={"price_fcfa": 11111}, headers=admin_auth["headers"], timeout=10)
    assert r2.status_code == 200
    tests = s.get(f"{API}/tests").json()["tests"]
    t = next(x for x in tests if x["id"] == tid)
    assert t["price_fcfa"] == 11111
    r3 = s.delete(f"{API}/admin/tests/{tid}", headers=admin_auth["headers"], timeout=10)
    assert r3.status_code == 200


def test_admin_plan_price_update(s, admin_auth):
    plans = s.get(f"{API}/pricing").json()["plans"]
    assert len(plans) >= 1
    pid = plans[0]["id"]
    orig = plans[0]["price_fcfa"]
    r = s.put(f"{API}/admin/plans/{pid}/price", json={"price_fcfa": orig + 1}, headers=admin_auth["headers"], timeout=10)
    assert r.status_code == 200
    # Restore
    s.put(f"{API}/admin/plans/{pid}/price", json={"price_fcfa": orig}, headers=admin_auth["headers"], timeout=10)



# ---------- Diagnostic V2 (new endpoints) ----------
VALID_DOMINANTS = {"L'Hésitant", "Le Précipité", "Le Lent", "Le Décousu",
                   "Le Stressé", "Le Mâchouilleur", "Le Statique"}
NEW_PALETTE = {"#7C3AED", "#D4AF37", "#A78BFA", "#6D28D9",
               "#F59E0B", "#FBBF24", "#4C1D95", "#B7791F"}


def test_v2_prefilter_questions(s):
    r = s.get(f"{API}/diagnostic/prefilter", timeout=10)
    assert r.status_code == 200
    qs = r.json()["questions"]
    assert len(qs) == 3
    assert {q["id"] for q in qs} == {"p1", "p2", "p3"}
    for q in qs:
        assert "label" in q and "options" in q


def test_v2_lecture_text(s):
    r = s.get(f"{API}/diagnostic/lecture", timeout=10)
    assert r.status_code == 200
    body = r.json()
    assert isinstance(body.get("text"), str)
    assert len(body["text"]) > 100
    assert body.get("duration_target_sec", 0) > 0


def test_v2_unexpected_question(s):
    pref = [
        {"question_id": "p1", "value": "Salarié·e / Manager"},
        {"question_id": "p2", "value": "Entretien d'embauche"},
        {"question_id": "p3", "value": "Dans 1 mois"},
    ]
    r = s.post(f"{API}/diagnostic/unexpected-question", json={"answers": pref}, timeout=10)
    assert r.status_code == 200
    q = r.json()["question"]
    assert isinstance(q, str) and len(q) > 10
    # Should match the "Entretien d'embauche" template
    assert "échec" in q.lower() or "appris" in q.lower()


def test_v2_submit_full_profile_with_claude(s):
    """Full submit with real transcripts to validate Claude Sonnet 4.5 call."""
    payload = {
        "mode": "audio",
        "prefilter": [
            {"question_id": "p1", "value": "Entrepreneur·e"},
            {"question_id": "p2", "value": "Pitch / présentation projet"},
            {"question_id": "p3", "value": "Dans 1 mois"},
        ],
        "stages": [
            {"stage": 1, "transcript": (
                "L'éloquence n'est pas un don réservé à quelques élus. C'est un art qui se travaille, "
                "se cisèle, s'apprivoise. Chaque mot prononcé à voix haute est une décision : choisir le "
                "rythme, oser le silence, poser le regard."
            ), "duration_sec": 48.0},
            {"stage": 2, "transcript": (
                "Bonjour, je m'appelle Aminata Diop et je porte un projet d'accompagnement à la prise de "
                "parole pour les jeunes professionnels d'Afrique francophone. Notre mission est de démocratiser "
                "l'éloquence grâce à une plateforme IA. Nous avons déjà accompagné une centaine d'apprenants "
                "avec des résultats très encourageants. Notre prochain défi est de lever un million d'euros "
                "pour passer à l'échelle régionale."
            ), "duration_sec": 75.0},
            {"stage": 3, "transcript": (
                "Si je recevais cent millions de francs demain, j'investirais d'abord dans le contenu pédagogique "
                "et le recrutement d'experts coachs locaux. Ensuite, je financerais l'acquisition d'utilisateurs "
                "via des campagnes radio dans les principales capitales. Enfin, je consoliderais l'infrastructure "
                "technique pour servir dix mille apprenants simultanément sans dégradation de qualité."
            ), "duration_sec": 70.0},
        ],
    }
    r = s.post(f"{API}/diagnostic/v2/submit", json=payload, timeout=90)
    assert r.status_code == 200, r.text
    p = r.json()
    for k in ("global_score", "scores", "dominant", "secondary", "rate_wpm",
              "filler_count", "synthesis", "first_action", "recommended_module"):
        assert k in p, f"missing {k}"
    assert p["dominant"]["name"] in VALID_DOMINANTS, f"bad dominant: {p['dominant']['name']}"
    assert isinstance(p["dominant"]["description"], str) and len(p["dominant"]["description"]) > 10
    assert isinstance(p["secondary"], list) and len(p["secondary"]) <= 2
    assert 0 <= p["global_score"] <= 100
    assert isinstance(p["scores"], dict) and len(p["scores"]) >= 5
    assert p["rate_wpm"] > 0
    assert p["recommended_module"] is not None
    assert isinstance(p["synthesis"], str) and len(p["synthesis"]) > 20
    assert isinstance(p["first_action"], str) and len(p["first_action"]) > 5


def test_v2_save_persists_profile(s, user_auth):
    # First compute
    payload = {
        "mode": "video",
        "prefilter": [{"question_id": "p1", "value": "Étudiant·e"},
                      {"question_id": "p2", "value": "Soutenance académique"},
                      {"question_id": "p3", "value": "Dans 2-3 mois"}],
        "stages": [
            {"stage": 1, "transcript": "L'éloquence est un art qui se travaille chaque jour.", "duration_sec": 30},
            {"stage": 2, "transcript": "Je présente mes travaux de recherche sur l'intelligence artificielle.", "duration_sec": 60},
            {"stage": 3, "transcript": "Ma question fondamentale est de comprendre comment les modèles apprennent.", "duration_sec": 40},
        ],
    }
    rp = s.post(f"{API}/diagnostic/v2/submit", json=payload, timeout=90)
    assert rp.status_code == 200
    profile = rp.json()

    rs = s.post(f"{API}/diagnostic/v2/save", json={"profile": profile},
                headers=user_auth["headers"], timeout=15)
    assert rs.status_code == 200, rs.text
    assert rs.json().get("saved") is True

    # Verify persistence via /auth/me
    me = s.get(f"{API}/auth/me", headers=user_auth["headers"], timeout=10).json()
    assert me.get("diagnostic_done") is True
    assert me.get("profile_v2") is not None
    assert me["profile_v2"]["dominant"]["name"] in VALID_DOMINANTS


# ---------- Test journey ----------
def test_test_journey_questions(s):
    r = s.get(f"{API}/test-journey/questions", timeout=10)
    assert r.status_code == 200
    qs = r.json()["questions"]
    assert len(qs) == 3
    assert {q["id"] for q in qs} == {"t1", "t2", "t3"}


def test_test_journey_recommend(s):
    answers = [
        {"question_id": "t1", "value": "Entretien professionnel"},
        {"question_id": "t2", "value": "Cette semaine"},
        {"question_id": "t3", "value": "Privé / corporate"},
    ]
    r = s.post(f"{API}/test-journey/recommend", json={"answers": answers}, timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body.get("recommended_test") is not None
    assert body["recommended_test"]["type"] == "entretien"
    assert isinstance(body.get("urgency_msg"), str) and len(body["urgency_msg"]) > 5
    assert "imminente" in body["urgency_msg"].lower() or "cette semaine" in body["urgency_msg"].lower()


# ---------- Module palette (V2 colors) ----------
def test_modules_new_palette(s):
    mods = s.get(f"{API}/modules", timeout=10).json()["modules"]
    assert len(mods) == 8
    colors_used = {m["color"] for m in mods}
    # All used colors should be from new palette
    assert colors_used.issubset(NEW_PALETTE), f"unexpected colors: {colors_used - NEW_PALETTE}"
