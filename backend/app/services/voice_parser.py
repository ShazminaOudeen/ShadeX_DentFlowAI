"""Voice-to-FDI charting & Dental NLP engine (Module M2).

Pipeline:
1. Audio -> Text via Groq Whisper (whisper-large-v3-turbo) if audio uploaded & GROQ_API_KEY set.
2. Transcript -> Strict JSON via Google AI Studio Gemini Flash (8s timeout) if GEMINI_API_KEY set.
3. Automatic deterministic regex/keyword fallback if LLM key missing, times out, or returns invalid JSON.
4. Low-confidence guardrail: sets low_confidence=True if no findings mapped or any confidence < 0.75.
"""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path
from typing import Any

import httpx
from pydantic import ValidationError

from app.core.config import settings
from app.core.db import db
from app.core.schemas import VALID_FDI_TEETH, ToothFindingParsed, VoiceParseResponse

logger = logging.getLogger("dentflow.voice")

CONFIDENCE_THRESHOLD = 0.75
GEMINI_TIMEOUT_SECONDS = 5.0
GROQ_TIMEOUT_SECONDS = 25.0

GEMINI_MODELS = (
    "gemini-flash-lite-latest",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
)
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
GROQ_CHAT_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
GROQ_LLM_MODELS = (
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
)
GROQ_TRANSCRIPTION_ENDPOINT = "https://api.groq.com/openai/v1/audio/transcriptions"

SAMPLE_CLIPS_PATH = Path(__file__).resolve().parent / "sample_clips.json"

SYSTEM_PROMPT = """You are a dental charting extraction engine for Sri Lankan private dental clinics.
Convert the dentist's spoken clinical note (in English, Sinhala, Tamil, or mixed Singlish/Tanglish) into a STRICT JSON array of findings.
NOTE: Browser speech-to-text often makes phonetic typos for dental terms in Sinhala/Tamil, e.g.:
- "RCT" may appear as "ආසිටි", "ආශ්‍රිටි", "ஆசிட்", "ஆர் சி டி", "RC 10", "r c t"
- "Zirconia Crown" may appear as "සර්කෝනියක් රවුම්", "සර් කෝණයක් රවුන්", "ජයකෝණයක් රවුම්", "செல்பொனியார்", "ஜெர்கானிக்", "சிர்கோனியா கிரீடம்"
- "Scaling" may appear as "ස්කේලින්", "ටාටාර්", "கேளிங்", "ஸ்கேட்டிங்", "ஸ்கேலிங்", "கல் படிவு", "லேசான கல் படிவு"
- "Composite Filling" may appear as "කොම්පොසිට් පිරවුමක්", "පිරවුමක්", "காம்போசிட் நிரப்புதல்", "நிரப்புதல்", "பல் நிரப்புதல்"
- "Deep caries" may appear as "ගැඹුරු ක්ෂය වීමක්", "ஆழமான சிதைவு", "சிதைவு", "பல் சிதைவு"
- "Upper left" may appear as "ඉහළ වම්", "ඉහල වම්", "மேல் இடது", "மேல இடது"
- Tamil ordinals like "6-ஆம்" = 6, "7-ஆம்" = 7, "1-ஆம்" = 1.
- When both quadrant and tooth number are explicitly stated (e.g. "மேல் வலது 6-ஆம் பல்லில்" = 16, "கீழ் இடது 7-ஆம் பல்லுக்கு" = 37, "கீழ் இடது 1-ஆம் பல்லில்" = 31, "மேல் இடது 6-ஆம் பல்லில்" = 26), map that exact FDI number cleanly with confidence >= 0.90.
- Do NOT output a separate "CAR" procedure on a tooth that already has "RCT", "CRN", "FIL", "EXT", or "CBU". Caries ("சிதைவு" / "ක්ෂය වීමක්") is the diagnosis, not a second billable line.
- "Upper right" may appear as "ඉහළ දකුණු", "ඉහල දකුණා", "ඒ හාලා දකුණු", "மேல வலது", "மேல வழுத்து"
- "Lower left" may appear as "පහළ වම්", "පහළවම්", "lower F", "கீழ் இடது", "கீழே எடுத்து", "கீழே ஏதாவது"
Use clinical context to recover the dentist's true intent, while using confidence < 0.75 whenever a tooth number is genuinely unclear.

Return ONLY raw JSON array (no markdown fences, no commentary).

Each array item MUST contain these exact keys:
- "tooth_fdi": integer in FDI notation (11-18, 21-28, 31-38, 41-48)
  Mapping guide (English / Sinhala / Tamil):
  * "upper right 1..8" / "UR1..8" / "ඉහළ දකුණු 1..8" / "උඩ දකුණු 1..8" / "மேல் வலது 1..8" -> 11..18 (e.g., upper right 6 = 16)
  * "upper left 1..8"  / "UL1..8" / "ඉහළ වම් 1..8"  / "උඩ වම් 1..8"  / "மேல் இடது 1..8"  -> 21..28 (e.g., upper left 1 = 21)
  * "lower left 1..8"  / "LL1..8" / "පහළ වම් 1..8"  / "යට වම් 1..8"  / "கீழ் இடது 1..8"  -> 31..38 (e.g., lower left 7 = 37)
  * "lower right 1..8" / "LR1..8" / "පහළ දකුණු 1..8" / "යට දකුණු 1..8" / "கீழ் வலது 1..8" -> 41..48 (e.g., lower right 6 = 46)
- "surface": one of "distal", "mesial", "occlusal", "buccal", "lingual", "palatal", "incisal", "full"
- "condition": short English clinical phrase (e.g., "deep caries", "mild calculus", "post-rct crown")
- "procedure_code": one of "CAR", "RCT", "CRN", "SCL", "FIL", "EXT", "CBU", "XRAY"
- "confidence": float between 0.0 and 1.0 (use < 0.75 whenever tooth number or procedure is ambiguous)

If no valid FDI tooth number can be identified, return an empty JSON array: [].
Never invent teeth that were not mentioned or strongly implied by quadrant + tooth number.
"""

# Word -> tooth position (1..8) — English, Sinhala, Tamil & Chrome transliterations
WORD_TO_POS: dict[str, int] = {
    "1": 1, "one": 1, "first": 1, "central": 1,
    "එක": 1, "පළමු": 1, "පළවෙනි": 1, "වන්": 1, "ஒன்று": 1, "முதல்": 1,
    "2": 2, "two": 2, "second": 2, "lateral": 2,
    "දෙක": 2, "දෙවන": 2, "දෙවෙනි": 2, "ටූ": 2, "இரண்டு": 2, "இரண்டாம்": 2,
    "3": 3, "three": 3, "third": 3, "canine": 3,
    "තුන": 3, "තුන්වන": 3, "තුන්වෙනි": 3, "ත්‍රී": 3, "மூன்று": 3, "மூன்றாம்": 3,
    "4": 4, "four": 4, "fourth": 4,
    "හතර": 4, "හතරවන": 4, "හතරවෙනි": 4, "ෆෝ": 4, "நான்கு": 4, "நான்காம்": 4,
    "5": 5, "five": 5, "fifth": 5,
    "පහ": 5, "පස්වන": 5, "පස්වෙනි": 5, "ෆයිව්": 5, "ஐந்து": 5, "ஐந்தாம்": 5,
    "6": 6, "six": 6, "sixth": 6,
    "හය": 6, "හයවන": 6, "හයවෙනි": 6, "සික්ස්": 6, "ஆறு": 6, "ஆறாம்": 6,
    "7": 7, "seven": 7, "seventh": 7,
    "හත": 7, "හත්වන": 7, "හත්වෙනි": 7, "සෙවන්": 7, "සවන්": 7, "ஏழு": 7, "ஏழாம்": 7,
    "8": 8, "eight": 8, "eighth": 8, "wisdom": 8,
    "අට": 8, "අටවන": 8, "අටවෙනි": 8, "එයිට්": 8, "எட்டு": 8, "எட்டாம்": 8,
}

# Quadrant prefix mapping
QUADRANT_TO_BASE: dict[tuple[str, str], int] = {
    ("upper", "right"): 10,
    ("top", "right"): 10,
    ("maxillary", "right"): 10,
    ("upper", "left"): 20,
    ("top", "left"): 20,
    ("maxillary", "left"): 20,
    ("lower", "left"): 30,
    ("bottom", "left"): 30,
    ("mandibular", "left"): 30,
    ("lower", "right"): 40,
    ("bottom", "right"): 40,
    ("mandibular", "right"): 40,
}

SHORTHAND_QUADRANT_TO_BASE: dict[str, int] = {
    "ur": 10,
    "ul": 20,
    "ll": 30,
    "lr": 40,
}

ARCH_ALIASES: dict[str, str] = {
    "upper": "upper", "top": "upper", "maxillary": "upper",
    "ihala": "upper", "uda": "upper",
    "ඉහළ": "upper", "ඉහල": "upper", "උඩ": "upper", "மேல்": "upper",
    "lower": "lower", "bottom": "lower", "mandibular": "lower",
    "pahala": "lower", "yata": "lower",
    "පහළ": "lower", "පහල": "lower", "යට": "lower", "கீழ்": "lower",
}

SIDE_ALIASES: dict[str, str] = {
    "right": "right", "dakunu": "right",
    "දකුණු": "right", "දකුණ": "right", "දකුණා": "right", "வலது": "right",
    "left": "left", "wam": "left",
    "වම්": "left", "වම": "left", "இடது": "left",
}

_POS_PATTERN = "|".join(sorted((re.escape(k) for k in WORD_TO_POS.keys()), key=len, reverse=True))

SPOKEN_TOOTH_RE = re.compile(
    r"(?P<arch>upper|top|maxillary|lower|bottom|mandibular|ihala|uda|pahala|yata|ඉහළ|ඉහල|උඩ|පහළ|පහල|යට|மேல்|கீழ்)\s*"
    r"(?P<side>right|left|dakunu|wam|දකුණු|දකුණ|දකුණා|වම්|වම|வலது|இடது)\s*"
    rf"(?P<pos>{_POS_PATTERN})",
    re.IGNORECASE,
)

SHORTHAND_TOOTH_RE = re.compile(r"\b(?P<quad>ur|ul|ll|lr)\s*(?P<pos>[1-8])\b", re.IGNORECASE)

DIRECT_FDI_RE = re.compile(
    r"(?:tooth|#|fdi)?\s*\b(?P<fdi>1[1-8]|2[1-8]|3[1-8]|4[1-8])\b",
    re.IGNORECASE,
)

SURFACES = ("distal", "mesial", "occlusal", "buccal", "lingual", "palatal", "incisal")

# Ordered procedure rules (English + Sinhala + Tamil + Chrome ASR variants)
PROCEDURE_RULES: list[tuple[str, re.Pattern[str], str, str, float]] = [
    ("RCT", re.compile(r"\b(rct|root\s*canal)\b|මූල\s*නාල|வேர்\s*கால்வாய்", re.IGNORECASE), "distal", "deep caries", 0.91),
    ("CBU", re.compile(r"\b(core\s*build[\s-]*up|post[\s-]*rct\s*build)\b|මූල\s*ශක්තිමත්|மைய\s*கட்டமைப்பு", re.IGNORECASE), "occlusal", "post-rct reinforcement", 0.87),
    ("CRN", re.compile(r"\b(zirconia|crown|cap|pfm)\b|සර්කෝනිය|ක්‍රවුන්|රවුම්|කිරීට|சிர்கோனியா|கிரீடம்", re.IGNORECASE), "full", "post-rct crown", 0.89),
    ("SCL", re.compile(r"\b(scaling|scale|calculus|polish(?:ing)?|clean(?:ing)?|tartar)\b|ස්කේලින්|ටාටාර්|පිරිසිදු|ஸ்கேலிங்|சுத்தம்|கல்\s*படிவு", re.IGNORECASE), "buccal", "mild calculus", 0.88),
    ("FIL", re.compile(r"\b(composite|filling|fill|restoration|gic)\b|ෆිලින්|පිරවුම|පිරවීම|நிரப்புதல்|காம்போசிட்", re.IGNORECASE), "occlusal", "caries restoration", 0.86),
    ("EXT", re.compile(r"\b(extract(?:ion)?|remove|removal|pull)\b|ගැලවීම|ගලවන්න|எடுத்தல்|அகற்று", re.IGNORECASE), "full", "non-restorable tooth", 0.88),
    ("XRAY", re.compile(r"\b(x[\s-]*ray|xray|radiograph|periapical)\b|එක්ස්[\s-]*රේ|எக்ஸ்[\s-]*ரே", re.IGNORECASE), "full", "diagnostic radiograph", 0.85),
    ("CAR", re.compile(r"\b(caries|decay|cavity|carious)\b|ක්ෂය|දත්\s*දිරා|சிதைவு", re.IGNORECASE), "occlusal", "dental caries", 0.80),
]


def load_sample_clips() -> list[dict[str, Any]]:
    """Return bundled static sample voice transcripts for zero-mic judge testing."""
    with SAMPLE_CLIPS_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _get_fee_map() -> dict[str, dict[str, Any]]:
    rows = db.list_rows("fee_schedule")
    return {str(r["code"]).upper(): r for r in rows}


def _enrich_finding(
    tooth_fdi: int,
    surface: str,
    condition: str,
    procedure_code: str,
    confidence: float,
    fee_map: dict[str, dict[str, Any]],
) -> ToothFindingParsed | None:
    if tooth_fdi not in VALID_FDI_TEETH:
        return None
    code = procedure_code.strip().upper()
    fee_row = fee_map.get(code)
    if not fee_row:
        fee_row = fee_map.get("CAR", {"code": "CAR", "default_fee_lkr": 3500, "default_visit_stage": 1})
        code = "CAR"
        confidence = min(confidence, 0.70)

    visit_stage = int(fee_row.get("default_visit_stage", 1))
    if visit_stage not in (1, 2, 3):
        visit_stage = 1

    try:
        return ToothFindingParsed(
            tooth_fdi=tooth_fdi,
            surface=(surface or "full").strip().lower(),
            condition=(condition or "clinical finding").strip(),
            procedure_code=code,
            fee_lkr=int(fee_row.get("default_fee_lkr", 0)),
            visit_stage=visit_stage,  # type: ignore[arg-type]
            confidence=round(max(0.0, min(1.0, float(confidence))), 2),
        )
    except ValidationError:
        return None


def _compute_low_confidence(findings: list[ToothFindingParsed]) -> bool:
    if not findings:
        return True
    return any(f.confidence < CONFIDENCE_THRESHOLD for f in findings)


def _extract_surface(clause: str, fallback: str) -> str:
    lower = clause.lower()
    for surf in SURFACES:
        if surf in lower:
            return surf
    return fallback


def _extract_condition(clause: str, fallback: str) -> str:
    lower = clause.lower()
    if "deep" in lower and ("caries" in lower or "decay" in lower):
        if "distal" in lower:
            return "deep distal caries"
        if "mesial" in lower:
            return "deep mesial caries"
        return "deep caries"
    if "mild" in lower and "calculus" in lower:
        return "mild calculus"
    if "caries" in lower or "decay" in lower or "cavity" in lower:
        return "caries"
    if "calculus" in lower or "tartar" in lower:
        return "calculus"
    return fallback


def _extract_teeth_from_clause(clause: str) -> list[int]:
    found: list[int] = []

    for match in SPOKEN_TOOTH_RE.finditer(clause):
        raw_arch = match.group("arch").lower()
        raw_side = match.group("side").lower()
        arch = ARCH_ALIASES.get(raw_arch, raw_arch)
        side = SIDE_ALIASES.get(raw_side, raw_side)
        pos_word = match.group("pos").lower()
        base = QUADRANT_TO_BASE.get((arch, side))
        pos = WORD_TO_POS.get(pos_word)
        if base and pos:
            fdi = base + pos
            if fdi in VALID_FDI_TEETH and fdi not in found:
                found.append(fdi)

    for match in SHORTHAND_TOOTH_RE.finditer(clause):
        base = SHORTHAND_QUADRANT_TO_BASE.get(match.group("quad").lower())
        pos = int(match.group("pos"))
        if base:
            fdi = base + pos
            if fdi in VALID_FDI_TEETH and fdi not in found:
                found.append(fdi)

    # Ignore bare currency-like numbers by checking for "lkr" right before match
    for match in DIRECT_FDI_RE.finditer(clause):
        prefix = clause[max(0, match.start() - 6) : match.start()].lower()
        if "lkr" in prefix or "rs" in prefix:
            continue
        fdi = int(match.group("fdi"))
        if fdi in VALID_FDI_TEETH and fdi not in found:
            found.append(fdi)

    return found


def _split_into_tooth_clauses(transcript: str) -> list[str]:
    """Split on punctuation, AND also before each new spoken tooth mention for run-on mic transcripts."""
    base_clauses = [c.strip() for c in re.split(r"[.;\n]+", transcript) if c.strip()]
    result: list[str] = []
    for clause in base_clauses:
        starts = [m.start() for m in SPOKEN_TOOTH_RE.finditer(clause)]
        if len(starts) <= 1:
            result.append(clause)
            continue
        for idx, start in enumerate(starts):
            end = starts[idx + 1] if idx + 1 < len(starts) else len(clause)
            segment = clause[start:end].strip()
            if segment:
                result.append(segment)
    return result


def parse_with_regex(transcript: str) -> VoiceParseResponse:
    """Deterministic regex/keyword fallback parser (works 100% offline)."""
    fee_map = _get_fee_map()
    clauses = _split_into_tooth_clauses(transcript)
    findings: list[ToothFindingParsed] = []
    seen_keys: set[tuple[int, str]] = set()

    for clause in clauses:
        teeth = _extract_teeth_from_clause(clause)
        if not teeth:
            continue

        matched_procedures: list[tuple[str, str, str, float]] = []
        for code, pattern, default_surface, default_condition, base_conf in PROCEDURE_RULES:
            if pattern.search(clause):
                matched_procedures.append((code, default_surface, default_condition, base_conf))

        # Avoid emitting standalone CAR when a definitive restorative/endo procedure is already paired
        definitive_codes = {"RCT", "FIL", "CRN", "EXT", "CBU"}
        has_definitive = any(code in definitive_codes for code, *_ in matched_procedures)
        if has_definitive:
            matched_procedures = [p for p in matched_procedures if p[0] != "CAR"]

        if not matched_procedures:
            # Tooth was mapped, but procedure was vague -> low-confidence guardrail triggers
            for tooth_fdi in teeth:
                item = _enrich_finding(
                    tooth_fdi=tooth_fdi,
                    surface=_extract_surface(clause, "full"),
                    condition="unspecified finding",
                    procedure_code="CAR",
                    confidence=0.60,
                    fee_map=fee_map,
                )
                if item and (item.tooth_fdi, item.procedure_code) not in seen_keys:
                    seen_keys.add((item.tooth_fdi, item.procedure_code))
                    findings.append(item)
            continue

        for tooth_fdi in teeth:
            for code, default_surface, default_condition, base_conf in matched_procedures:
                # Preserve crown's "full" surface instead of inheriting "distal" from caries in same sentence
                surface = "full" if code == "CRN" else _extract_surface(clause, default_surface)
                condition = (
                    "post-rct crown"
                    if code == "CRN"
                    else _extract_condition(clause, default_condition)
                )
                item = _enrich_finding(
                    tooth_fdi=tooth_fdi,
                    surface=surface,
                    condition=condition,
                    procedure_code=code,
                    confidence=base_conf,
                    fee_map=fee_map,
                )
                if item and (item.tooth_fdi, item.procedure_code) not in seen_keys:
                    seen_keys.add((item.tooth_fdi, item.procedure_code))
                    findings.append(item)

    # Clinically, caries is the diagnosis — do not double-charge standalone CAR
    # on a tooth that already has a definitive procedure (RCT, FIL, CRN, EXT, CBU).
    definitive_teeth = {
        f.tooth_fdi
        for f in findings
        if f.procedure_code in {"RCT", "FIL", "CRN", "EXT", "CBU"}
    }
    findings = [
        f
        for f in findings
        if not (f.procedure_code == "CAR" and f.tooth_fdi in definitive_teeth)
    ]

    low_conf = _compute_low_confidence(findings)
    message = (
        "Could not confidently map a tooth number or procedure. Please re-speak or tap a tooth manually."
        if low_conf
        else None
    )
    return VoiceParseResponse(
        engine="regex-fallback",
        low_confidence=low_conf,
        transcript=transcript.strip(),
        message=message,
        findings=findings,
    )


def _strip_json_fences(raw: str) -> str:
    cleaned = raw.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _parse_with_gemini(transcript: str) -> VoiceParseResponse | None:
    """Call Google AI Studio Gemini Flash; return None on any error/timeout/invalid JSON."""
    if not settings.has_gemini:
        return None

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": transcript}]}],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }

    try:
        body: dict[str, Any] | None = None
        last_err: Exception | None = None
        with httpx.Client(timeout=GEMINI_TIMEOUT_SECONDS) as client:
            for model in GEMINI_MODELS:
                try:
                    # Pass key in header (never in URL query string) so it never leaks into logs
                    res = client.post(
                        f"{GEMINI_BASE_URL}/{model}:generateContent",
                        headers={"x-goog-api-key": settings.GEMINI_API_KEY},
                        json=payload,
                    )
                    if res.status_code >= 400:
                        logger.warning(
                            "Gemini model %s failed: HTTP %d — %s",
                            model,
                            res.status_code,
                            res.text[:250],
                        )
                        last_err = RuntimeError(f"HTTP {res.status_code}")
                        continue
                    body = res.json()
                    break
                except Exception as model_exc:
                    last_err = model_exc
                    logger.warning("Gemini model %s failed (%s).", model, model_exc)

        if body is None:
            raise last_err or RuntimeError("All Gemini models failed.")

        text = body["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(_strip_json_fences(text))
        if not isinstance(parsed, list):
            logger.warning("Gemini response was not a JSON array — using regex fallback.")
            return None

        fee_map = _get_fee_map()
        findings: list[ToothFindingParsed] = []
        for entry in parsed:
            if not isinstance(entry, dict):
                continue
            item = _enrich_finding(
                tooth_fdi=int(entry.get("tooth_fdi", 0)),
                surface=str(entry.get("surface", "full")),
                condition=str(entry.get("condition", "clinical finding")),
                procedure_code=str(entry.get("procedure_code", "CAR")),
                confidence=float(entry.get("confidence", 0.5)),
                fee_map=fee_map,
            )
            if item:
                findings.append(item)

        # Clinically, caries is the diagnosis — do not double-charge standalone CAR
        # on a tooth that already has a definitive procedure (RCT, FIL, CRN, EXT, CBU).
        definitive_teeth = {
            f.tooth_fdi
            for f in findings
            if f.procedure_code in {"RCT", "FIL", "CRN", "EXT", "CBU"}
        }
        deduped: list[ToothFindingParsed] = []
        seen_pairs: set[tuple[int, str]] = set()
        for f in findings:
            if f.procedure_code == "CAR" and f.tooth_fdi in definitive_teeth:
                continue
            pair = (f.tooth_fdi, f.procedure_code)
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)
            deduped.append(f)
        findings = deduped

        low_conf = _compute_low_confidence(findings)
        message = (
            "Some findings have low confidence or no tooth could be mapped. Please re-speak or tap a tooth manually."
            if low_conf
            else None
        )
        return VoiceParseResponse(
            engine="gemini-flash",
            low_confidence=low_conf,
            transcript=transcript.strip(),
            message=message,
            findings=findings,
        )
    except Exception as exc:
        logger.warning("Gemini Flash parse failed (%s) — falling back to regex parser.", exc)
        return None


def transcribe_audio_with_groq(
    audio_bytes: bytes,
    filename: str = "dictation.webm",
    content_type: str = "audio/webm",
) -> tuple[str | None, str | None]:
    """Transcribe uploaded audio using Groq Whisper (whisper-large-v3-turbo).

    Returns (transcript_text, error_message).
    """
    if not settings.has_groq:
        return (
            None,
            "GROQ_API_KEY is not configured. Please use the Browser Web Speech API or enter/select a text transcript.",
        )
    if not audio_bytes:
        return None, "Uploaded audio file was empty."

    try:
        with httpx.Client(timeout=GROQ_TIMEOUT_SECONDS) as client:
            res = client.post(
                GROQ_TRANSCRIPTION_ENDPOINT,
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
                data={"model": "whisper-large-v3-turbo", "language": "en"},
                files={"file": (filename, audio_bytes, content_type or "audio/webm")},
            )
            res.raise_for_status()
            text = res.json().get("text", "").strip()
            if not text:
                return None, "Groq Whisper returned an empty transcript. Please re-speak clearly."
            return text, None
    except Exception as exc:
        logger.warning("Groq Whisper transcription failed: %s", exc)
        return (
            None,
            "Audio transcription failed temporarily. Please use Browser Web Speech API or paste a transcript.",
        )


def _build_response_from_llm_json(
    raw_text: str,
    transcript: str,
    engine: str,
) -> VoiceParseResponse | None:
    parsed = json.loads(_strip_json_fences(raw_text))
    # Support JSON object wrapper like {"findings": [...]} just in case
    if isinstance(parsed, dict) and isinstance(parsed.get("findings"), list):
        parsed = parsed["findings"]
    if not isinstance(parsed, list):
        logger.warning("%s response was not a JSON array — trying next parser.", engine)
        return None

    fee_map = _get_fee_map()
    findings: list[ToothFindingParsed] = []
    for entry in parsed:
        if not isinstance(entry, dict):
            continue
        item = _enrich_finding(
            tooth_fdi=int(entry.get("tooth_fdi", 0)),
            surface=str(entry.get("surface", "full")),
            condition=str(entry.get("condition", "clinical finding")),
            procedure_code=str(entry.get("procedure_code", "CAR")),
            confidence=float(entry.get("confidence", 0.5)),
            fee_map=fee_map,
        )
        if item:
            findings.append(item)

    # Clinically, caries is the diagnosis — do not double-charge standalone CAR
    # on a tooth that already has a definitive procedure (RCT, FIL, CRN, EXT, CBU).
    definitive_teeth = {
        f.tooth_fdi
        for f in findings
        if f.procedure_code in {"RCT", "FIL", "CRN", "EXT", "CBU"}
    }
    findings = [
        f
        for f in findings
        if not (f.procedure_code == "CAR" and f.tooth_fdi in definitive_teeth)
    ]

    low_conf = _compute_low_confidence(findings)
    message = (
        "Some findings have low confidence or no tooth could be mapped. Please re-speak or tap a tooth manually."
        if low_conf
        else None
    )
    return VoiceParseResponse(
        engine=engine,  # type: ignore[arg-type]
        low_confidence=low_conf,
        transcript=transcript.strip(),
        message=message,
        findings=findings,
    )


def _parse_with_groq_llm(transcript: str) -> VoiceParseResponse | None:
    """Call Groq hosted open models (free tier) for fast multilingual EN/SI/TA JSON extraction."""
    if not settings.has_groq:
        return None

    try:
        with httpx.Client(timeout=GEMINI_TIMEOUT_SECONDS) as client:
            for model in GROQ_LLM_MODELS:
                payload = {
                    "model": model,
                    "temperature": 0.1,
                    "messages": [
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": transcript},
                    ],
                }
                res = client.post(
                    GROQ_CHAT_ENDPOINT,
                    headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
                    json=payload,
                )
                if res.status_code >= 400:
                    logger.warning(
                        "Groq model %s failed: HTTP %d — %s",
                        model,
                        res.status_code,
                        res.text[:200],
                    )
                    continue
                body = res.json()
                text = body["choices"][0]["message"]["content"]
                result = _build_response_from_llm_json(text, transcript, "groq-llm")
                if result is not None:
                    return result
        return None
    except Exception as exc:
        logger.warning("Groq LLM parse failed (%s) — falling back to regex parser.", exc)
        return None


def parse_clinical_transcript(transcript: str) -> VoiceParseResponse:
    """Try Gemini Flash -> Groq LLM -> deterministic regex fallback."""
    cleaned = transcript.strip()
    if not cleaned:
        return VoiceParseResponse(
            engine="regex-fallback",
            low_confidence=True,
            transcript="",
            message="Empty transcript received. Please speak or select a sample voice note.",
            findings=[],
        )

    gemini_result = _parse_with_gemini(cleaned)
    if gemini_result is not None:
        return gemini_result

    groq_result = _parse_with_groq_llm(cleaned)
    if groq_result is not None:
        return groq_result

    return parse_with_regex(cleaned)
