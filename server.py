import hashlib
import json
import logging
import os
import re
import tempfile
import uuid
from datetime import date, timedelta
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from emergentintegrations.llm.chat import LlmChat, UserMessage  # noqa: E402
from emergentintegrations.llm.openai import OpenAISpeechToText, OpenAITextToSpeech  # noqa: E402

EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("spendwise")

app = FastAPI()


@app.get("/health", include_in_schema=False)
@app.head("/health", include_in_schema=False)
async def health():
    return {"status": "ok"}


api_router = APIRouter(prefix="/api")

CATEGORIES = [
    "Food & Dining", "Groceries", "Travel & Transport", "Shopping", "Education",
    "Bills & Utilities", "Entertainment", "Health", "Other",
]

STT_PROMPT = (
    "Indian personal expense note in Hindi, English or Hinglish. Words like rupees, rupaye, "
    "hazaar, sau, lunch, chai, coffee, petrol, groceries, sabzi, auto, recharge, kharcha, maine, kiya."
)

# Privacy: nothing here is persisted. Audio/text is processed in memory and discarded.
TTS_CACHE: dict[str, bytes] = {}


@api_router.get("/")
async def root():
    return {"message": "SpendWise API"}


@api_router.post("/transcribe")
async def transcribe(audio: UploadFile = File(...), language: str = Form("auto")):
    data = await audio.read()
    if len(data) < 2000:
        return {"text": "", "reason": "too_short"}
    suffix = os.path.splitext(audio.filename or "")[1] or ".m4a"
    lang = {"hi": "hi", "en": "en"}.get(language)
    prompt = STT_PROMPT
    if language == "hinglish":
        prompt = STT_PROMPT + " Write Hindi words in Roman script (Hinglish), e.g. 'aaj maine 150 ka lunch kiya'."
    stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
    with tempfile.NamedTemporaryFile(suffix=suffix) as tmp:
        tmp.write(data)
        tmp.flush()
        try:
            with open(tmp.name, "rb") as f:
                kwargs = dict(file=f, model="gpt-4o-mini-transcribe", response_format="json", prompt=prompt, temperature=0)
                if lang:
                    kwargs["language"] = lang
                resp = await stt.transcribe(**kwargs)
        except Exception as e:
            logger.error("transcribe failed: %s", e)
            raise HTTPException(status_code=502, detail="Transcription failed. Please try again.")
    return {"text": (getattr(resp, "text", "") or "").strip(), "reason": None}


class ParseRequest(BaseModel):
    text: str
    language: str = "auto"
    today: Optional[str] = None


def build_system(today: str) -> str:
    d = date.fromisoformat(today)
    return f"""You are SpendWise, a friendly Indian expense assistant. Today is {today} (yesterday = {(d - timedelta(days=1)).isoformat()}).
Extract every expense from the user's sentence (Hindi, English or Hinglish; Devanagari or Roman).
Understand Indian money expressions: 50 rupaye, 100 rupees, 1 hazaar = 1000, 1.5k = 1500, 2 thousand = 2000, do sau = 200, dedh sau = 150, dhai sau = 250, 1 lakh = 100000, "500 ka petrol", "200 ki shopping".
"kal" in past tense (pi thi, kiya tha, liya) means yesterday; "parso" = 2 days ago; default date = today.
Category MUST be exactly one of: {", ".join(CATEGORIES)}. Coffee/tea/snacks/lunch/dinner -> Food & Dining. Vegetables/milk/ration -> Groceries. Petrol/auto/cab/metro -> Travel & Transport. Recharge/electricity/rent -> Bills & Utilities.
Description: short Title Case English noun (e.g. "Lunch", "Coffee", "Petrol").
NEVER invent an amount. If an item has no clear amount, set amount to null.
Reply: one short, warm sentence (max 25 words) summarising what you found and asking the user to confirm, in the SAME language/style the user spoke: Hindi -> Devanagari Hindi, Hinglish -> Roman Hinglish, English -> English. If nothing understood, politely ask them to repeat or type the amount.
Return ONLY JSON: {{"expenses":[{{"amount":number|null,"description":string,"category":string,"date":"YYYY-MM-DD"}}],"language":"hi"|"en"|"hinglish","reply":string}}"""


@api_router.post("/parse")
async def parse_expenses(req: ParseRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")
    today = req.today or date.today().isoformat()
    hint = "" if req.language == "auto" else f"\n(User's preferred language: {req.language})"
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()), system_message=build_system(today)).with_model("openai", "gpt-5.4-mini")
    try:
        raw = await chat.send_message(UserMessage(text=text + hint))
        match = re.search(r"\{.*\}", raw, re.S)
        data = json.loads(match.group(0)) if match else {}
    except Exception as e:
        logger.error("parse failed: %s", e)
        raise HTTPException(status_code=502, detail="AI parsing failed")
    expenses = []
    for item in data.get("expenses", []) or []:
        amt = item.get("amount")
        try:
            amt = float(amt) if amt is not None else None
            if amt is not None and amt <= 0:
                amt = None
        except (TypeError, ValueError):
            amt = None
        cat = item.get("category") if item.get("category") in CATEGORIES else "Other"
        dt = str(item.get("date") or today)
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", dt):
            dt = today
        expenses.append({"amount": amt, "description": str(item.get("description") or "Expense")[:60], "category": cat, "date": dt})
    return {"expenses": expenses, "language": data.get("language", "en"), "reply": str(data.get("reply", ""))[:400], "source": "ai"}


class TTSRequest(BaseModel):
    text: str
    language: str = "en"


def clean_for_tts(text: str) -> str:
    text = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", "", text)
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"[*_#>~|`]", "", text)
    text = text.replace("₹", " rupees ")
    return re.sub(r"\s+", " ", text).strip()


@api_router.post("/tts")
async def tts(req: TTSRequest):
    text = clean_for_tts(req.text)[:1000]
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")
    instructions = (
        "Speak like a warm, friendly young Indian assistant with a natural Indian accent. "
        "Clear, upbeat and concise. Pronounce Hindi and Hinglish words naturally."
    )
    key = hashlib.sha256(f"{text}|coral|gpt-4o-mini-tts|mp3|{instructions}".encode()).hexdigest()[:32]
    if key not in TTS_CACHE:
        engine = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        try:
            audio = await engine.generate_speech(text=text, model="gpt-4o-mini-tts", voice="coral", instructions=instructions)
        except Exception as e:
            logger.error("tts gpt-4o-mini-tts failed, falling back to tts-1: %s", e)
            try:
                audio = await engine.generate_speech(text=text, model="tts-1", voice="coral")
            except Exception as e2:
                logger.error("tts fallback failed: %s", e2)
                raise HTTPException(status_code=502, detail="Voice reply failed")
        if len(TTS_CACHE) > 100:
            TTS_CACHE.pop(next(iter(TTS_CACHE)))
        TTS_CACHE[key] = audio
    return {"url": f"/api/tts/{key}.mp3"}


@api_router.get("/tts/{key}.mp3")
async def get_tts(key: str):
    audio = TTS_CACHE.get(key)
    if audio is None:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(content=audio, media_type="audio/mpeg", headers={"Cache-Control": "public, max-age=86400"})


app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
