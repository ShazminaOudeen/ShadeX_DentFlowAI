"""Unit & API tests for Module M2 (Voice-to-FDI Charting & Dental NLP)."""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

# Ensure backend/ is on sys.path when pytest runs from backend/ or repo root
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.schemas import VALID_FDI_TEETH  # noqa: E402
from app.services.voice_parser import (  # noqa: E402
    load_sample_clips,
    parse_with_regex,
)
from main import app  # noqa: E402

client = TestClient(app)


def test_primary_demo_sentence_regex_mapping():
    transcript = (
        "Upper right 6 deep distal caries, advise RCT and zirconia crown. "
        "Lower left 7 mild calculus, schedule scaling."
    )
    res = parse_with_regex(transcript)

    assert res.engine == "regex-fallback"
    assert res.low_confidence is False
    assert len(res.findings) == 3

    by_key = {(f.tooth_fdi, f.procedure_code): f for f in res.findings}
    assert (16, "RCT") in by_key
    assert (16, "CRN") in by_key
    assert (37, "SCL") in by_key

    assert by_key[(16, "RCT")].surface == "distal"
    assert by_key[(16, "RCT")].fee_lkr == 18000
    assert by_key[(16, "CRN")].surface == "full"
    assert by_key[(16, "CRN")].fee_lkr == 24000
    assert by_key[(37, "SCL")].fee_lkr == 4500


def test_sri_lankan_quadrant_phrases_and_shorthand():
    cases = [
        ("upper left 1 caries", 21, "CAR"),
        ("lower right 6 extraction", 46, "EXT"),
        ("UR6 root canal", 16, "RCT"),
        ("LL7 scaling", 37, "SCL"),
        ("Tooth 24 composite filling", 24, "FIL"),
    ]
    for phrase, expected_tooth, expected_code in cases:
        res = parse_with_regex(phrase)
        assert res.findings, f"No findings parsed for: {phrase}"
        assert res.findings[0].tooth_fdi == expected_tooth
        assert res.findings[0].procedure_code == expected_code
        assert res.findings[0].tooth_fdi in VALID_FDI_TEETH


def test_currency_numbers_not_mistaken_for_fdi_teeth():
    res = parse_with_regex("Patient asked about LKR 18000 or Rs 24 fee, nothing else.")
    assert res.findings == []
    assert res.low_confidence is True


def test_ambiguous_input_triggers_low_confidence():
    res = parse_with_regex(
        "Patient says something hurts near the back tooth, maybe needs a filling or checkup."
    )
    assert res.low_confidence is True
    assert res.findings == []
    assert res.message


def test_tooth_without_procedure_triggers_low_confidence():
    res = parse_with_regex("Upper right 6 looks slightly sensitive today.")
    assert res.low_confidence is True
    assert len(res.findings) == 1
    assert res.findings[0].tooth_fdi == 16
    assert res.findings[0].confidence < 0.75


def test_bundled_sample_clips_match_expectations():
    clips = load_sample_clips()
    assert len(clips) == 3
    for clip in clips:
        res = parse_with_regex(clip["transcript"])
        assert res.low_confidence is clip["expected_low_confidence"], clip["id"]


def test_voice_samples_endpoint():
    response = client.get("/api/v1/voice/samples")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 3
    assert any(c["expected_low_confidence"] is True for c in data)


def test_voice_parse_json_endpoint_uses_fallback_safely(monkeypatch):
    from app.core.config import settings

    # Force regex fallback regardless of local .env keys
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")

    response = client.post(
        "/api/v1/voice/parse",
        json={
            "patient_id": "p_001",
            "transcript": "Upper right 6 deep distal caries, advise RCT and zirconia crown.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["engine"] == "regex-fallback"
    assert data["low_confidence"] is False
    assert {f["procedure_code"] for f in data["findings"]} == {"RCT", "CRN"}
    assert all(f["tooth_fdi"] == 16 for f in data["findings"])


def test_voice_parse_multipart_without_groq_key_graceful(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "GROQ_API_KEY", "")

    response = client.post(
        "/api/v1/voice/parse",
        files={"audio": ("sample.webm", b"fake-audio-bytes", "audio/webm")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["low_confidence"] is True
    assert data["findings"] == []
    assert "GROQ_API_KEY" in (data["message"] or "")


def test_sinhala_dictation_regex_mapping():
    transcript = (
        "ඉහළ දකුණු 6 දතේ ගැඹුරු දත් ක්ෂය වීමක් තියෙනවා, RCT සහ සර්කෝනියා කිරීටයක් නිර්දේශ කරන්න. "
        "පහළ වම් 7 දතේ මෘදු ටාටාර් තියෙනවා, ස්කේලින් දාන්න."
    )
    res = parse_with_regex(transcript)
    assert res.low_confidence is False
    keys = {(f.tooth_fdi, f.procedure_code) for f in res.findings}
    assert (16, "RCT") in keys
    assert (16, "CRN") in keys
    assert (37, "SCL") in keys


def test_tamil_dictation_regex_mapping():
    transcript = (
        "மேல் வலது 6-ஆம் பல்லில் ஆழமான பல் சிதைவு உள்ளது, RCT மற்றும் சிர்கோனியா கிரீடம் பரிந்துரைக்கவும். "
        "கீழ் இடது 7-ஆம் பல்லில் லேசான கல் படிவு உள்ளது, ஸ்கேலிங் திட்டமிடவும்."
    )
    res = parse_with_regex(transcript)
    assert res.low_confidence is False
    keys = {(f.tooth_fdi, f.procedure_code) for f in res.findings}
    assert (16, "RCT") in keys
    assert (16, "CRN") in keys
    assert (37, "SCL") in keys


def test_real_chrome_sinhala_run_on_transcript():
    """Regression test from actual Chrome si-LK mic output (no periods, joined arch+side, transliterated numbers)."""
    transcript = (
        "ඉහළ දකුණා සික්ස් වෙනි දත්ත ගහරු දත් ක්ෂය වෙමක් තියනවා ඒ නිසා rct එකක් සහ "
        "සර්කෝනියක් රවුම් එකක් එකමන් කරන පහළවම් සවන් වැනි දත්ත මල් තට්ටක් තියෙනවා ඒ නිසා ස්කේලින් කරන්න"
    )
    res = parse_with_regex(transcript)
    assert res.low_confidence is False
    keys = {(f.tooth_fdi, f.procedure_code) for f in res.findings}
    assert keys == {(16, "RCT"), (16, "CRN"), (37, "SCL")}
