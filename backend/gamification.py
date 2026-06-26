"""ELLIA — Gamification engine (XP, levels, badges, streaks)."""
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Tuple, Optional

# Levels — 10 levels named after speech evolution
LEVELS = [
    {"level": 1, "name": "Murmure", "xp_required": 0,   "icon": "🌱"},
    {"level": 2, "name": "Voix", "xp_required": 100, "icon": "💬"},
    {"level": 3, "name": "Souffle", "xp_required": 300, "icon": "🌬️"},
    {"level": 4, "name": "Verbe", "xp_required": 600, "icon": "✍️"},
    {"level": 5, "name": "Présence", "xp_required": 1000, "icon": "👁️"},
    {"level": 6, "name": "Aura", "xp_required": 1500, "icon": "✨"},
    {"level": 7, "name": "Charisme", "xp_required": 2200, "icon": "🌟"},
    {"level": 8, "name": "Maîtrise", "xp_required": 3000, "icon": "👑"},
    {"level": 9, "name": "Mentor", "xp_required": 4000, "icon": "🏛️"},
    {"level": 10, "name": "Orateur", "xp_required": 5500, "icon": "🦁"},
]


def level_from_xp(xp: int) -> Dict:
    current = LEVELS[0]
    next_l = None
    for i, lvl in enumerate(LEVELS):
        if xp >= lvl["xp_required"]:
            current = lvl
            next_l = LEVELS[i + 1] if i + 1 < len(LEVELS) else None
        else:
            break
    progress_in_level = 0
    if next_l:
        span = next_l["xp_required"] - current["xp_required"]
        progress_in_level = round(100 * (xp - current["xp_required"]) / max(1, span))
    else:
        progress_in_level = 100
    return {
        "current": current,
        "next": next_l,
        "xp": xp,
        "progress_pct": progress_in_level,
        "xp_to_next": (next_l["xp_required"] - xp) if next_l else 0,
    }


BADGES = [
    {"id": "first_step", "name": "Premier pas", "desc": "Premier exercice réalisé", "icon": "🌱"},
    {"id": "diagnostic_done", "name": "Auto-conscience", "desc": "Diagnostic complet réalisé", "icon": "🔍"},
    {"id": "streak_3", "name": "Régulier", "desc": "3 jours d'affilée", "icon": "🔥"},
    {"id": "streak_7", "name": "Discipliné", "desc": "7 jours d'affilée", "icon": "🔥🔥"},
    {"id": "streak_14", "name": "Inarrêtable", "desc": "14 jours d'affilée", "icon": "💎"},
    {"id": "score_70", "name": "Bon", "desc": "Score 70+ sur un exercice", "icon": "🎯"},
    {"id": "score_85", "name": "Excellent", "desc": "Score 85+ sur un exercice", "icon": "⭐"},
    {"id": "score_95", "name": "Légendaire", "desc": "Score 95+ sur un exercice", "icon": "👑"},
    {"id": "j14", "name": "Mi-parcours", "desc": "Mini-test J14 réussi", "icon": "🌗"},
    {"id": "j28", "name": "Champion·ne", "desc": "Évaluation finale J28 réussie", "icon": "🏆"},
    {"id": "test_done", "name": "Sous pression", "desc": "Premier test grandeur nature", "icon": "🎤"},
    {"id": "no_filler", "name": "Sans hésitation", "desc": "0 tic verbal sur un exercice", "icon": "💫"},
]


def xp_from_score(score: int) -> int:
    """XP gain rules from exercise score."""
    if score < 40: return 10
    if score < 60: return 25
    if score < 75: return 50
    if score < 90: return 80
    return 120


def evaluate_badges(user_stats: Dict, current_badges: List[str]) -> List[str]:
    """Returns NEW badges earned (not in current_badges)."""
    new = []
    submissions = user_stats.get("submissions", [])
    if submissions and "first_step" not in current_badges:
        new.append("first_step")
    if user_stats.get("diagnostic_done") and "diagnostic_done" not in current_badges:
        new.append("diagnostic_done")
    streak = user_stats.get("streak", 0)
    for thr, bid in [(3, "streak_3"), (7, "streak_7"), (14, "streak_14")]:
        if streak >= thr and bid not in current_badges:
            new.append(bid)
    best = max((s.get("score", 0) for s in submissions), default=0)
    for thr, bid in [(70, "score_70"), (85, "score_85"), (95, "score_95")]:
        if best >= thr and bid not in current_badges:
            new.append(bid)
    # j14, j28
    for s in submissions:
        if s.get("day") == 14 and s.get("score", 0) >= 70 and "j14" not in current_badges:
            new.append("j14")
        if s.get("day") == 28 and s.get("score", 0) >= 70 and "j28" not in current_badges:
            new.append("j28")
    if user_stats.get("test_completed") and "test_done" not in current_badges:
        new.append("test_done")
    # no_filler
    for s in submissions:
        if s.get("ai_feedback", {}).get("filler_words_detected", 1) == 0 and "no_filler" not in current_badges:
            new.append("no_filler")
            break
    return new


def compute_streak(submission_dates: List[str]) -> int:
    """Computes the current streak in days. submission_dates are ISO strings sorted desc."""
    if not submission_dates:
        return 0
    days = sorted({datetime.fromisoformat(d).date() for d in submission_dates}, reverse=True)
    if not days:
        return 0
    today = datetime.now(timezone.utc).date()
    streak = 0
    # the streak is from today (or yesterday) backwards
    expected = today
    if days[0] < today - timedelta(days=1):
        return 0
    if days[0] == today - timedelta(days=1):
        expected = today - timedelta(days=1)
    for d in days:
        if d == expected:
            streak += 1
            expected = expected - timedelta(days=1)
        elif d < expected:
            break
    return streak


def encouragement_message(score: int, streak: int, just_leveled_up: bool = False) -> str:
    if just_leveled_up:
        return "🌟 Vous changez de palier ! Votre voix gagne en autorité."
    if score >= 90:
        return f"Exceptionnel. Vous êtes sur une dynamique rare — gardez le cap. (streak {streak} 🔥)" if streak >= 3 else "Exceptionnel. Continuez sur cette lancée."
    if score >= 75:
        return f"Solide. Encore quelques sessions et vous franchirez un palier. (streak {streak} 🔥)" if streak >= 3 else "Solide. Encore quelques sessions et vous franchirez un palier."
    if score >= 55:
        return "Progression réelle. Travaillez maintenant le point faible identifié par Jana."
    return "Bravo d'avoir essayé. Le plus dur est fait — recommencez avec ce que Layla vous propose."
