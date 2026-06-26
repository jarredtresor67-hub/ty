"""Generate the 8 panther mascot states via Gemini Nano Banana.
Run once: `python /app/backend/generate_mascot.py`
Outputs to /app/frontend/public/mascot/*.png
"""
import asyncio
import os
import base64
import sys
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

from emergentintegrations.llm.chat import LlmChat, UserMessage

OUT = Path("/app/frontend/public/mascot")
OUT.mkdir(parents=True, exist_ok=True)

BASE_DESCRIPTION = (
    "A cute, modern, premium, feminine violet panther mascot named 'Layla'. "
    "Stylized vector illustration, flat design with soft gradients. "
    "Violet/purple fur (#7C3AED main, #A78BFA highlights), warm gold accents (#D4AF37) for collar/earrings, "
    "expressive emerald eyes with long eyelashes, "
    "elegant feminine posture, subtle gold sparkles around her, "
    "clean transparent background, head-and-shoulders portrait composition, "
    "no text, no border. Premium edtech app mascot, professional yet warm. "
    "Style: modern flat illustration with subtle 3D shading, similar to Duolingo's mascot quality but original."
)

STATES = [
    ("welcome", "smiling warmly with one paw raised in a friendly wave, eyes bright with welcoming energy, slight head tilt, very approachable"),
    ("encouragement", "fist paw raised in a 'you can do it' gesture, determined kind expression, slight smile, golden sparkle in one eye"),
    ("success", "celebrating with both paws up in victory, eyes closed in joyful smile, gold confetti and stars around, glowing with achievement"),
    ("error", "concerned but kind expression, one paw on chin, head tilted in gentle 'oops, let's try again' posture, no shame, just understanding"),
    ("reflection", "thoughtful pose, paw on chin, looking up slightly, gentle smile with closed mouth, ideas/lightbulb subtly hovering above"),
    ("celebration", "fully exuberant, jumping with arms outstretched, golden crown floating above head, big joyful smile, gold sparkles bursting around"),
    ("alert", "alert and attentive expression, one paw raised in 'pay attention' gesture, eyes wide and focused, ears slightly perked, no fear just attention"),
    ("recommendation", "holding a small glowing book or scroll in paws, gentle wise smile, presenting it forward, gold sparkles emanating from the object"),
]


async def gen(state_name: str, state_desc: str):
    key = os.environ["EMERGENT_LLM_KEY"]
    chat = LlmChat(api_key=key, session_id=f"mascot-{state_name}", system_message="You generate consistent character illustrations.")
    chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])
    prompt = f"{BASE_DESCRIPTION}\n\nPOSE & EMOTION : {state_desc}"
    print(f"[{state_name}] generating…")
    text, images = await chat.send_message_multimodal_response(UserMessage(text=prompt))
    if not images:
        print(f"[{state_name}] ❌ no image returned. Text: {text[:150]}")
        return False
    img = images[0]
    out = OUT / f"{state_name}.png"
    out.write_bytes(base64.b64decode(img["data"]))
    print(f"[{state_name}] ✅ saved {out} ({out.stat().st_size//1024}KB)")
    return True


async def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    targets = [(n, d) for n, d in STATES if (not only or n == only)]
    # Sequential to avoid rate limits and maintain character consistency
    ok = 0
    for n, d in targets:
        try:
            if await gen(n, d):
                ok += 1
        except Exception as e:
            print(f"[{n}] ❌ error: {e}")
    print(f"\nDone: {ok}/{len(targets)}")


if __name__ == "__main__":
    asyncio.run(main())
