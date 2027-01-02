from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, status

from app.core.db import db
from app.core.schemas import QuoteContextOut, QuoteCreate, QuoteOut

router = APIRouter(prefix="/quotes", tags=["Quotes"])


def _parse_iso_seconds(value: str | None) -> float | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


def _dedupe_findings(rows: list[dict]) -> list[dict]:
    """Remove exact duplicate rows saved by legacy pre-fix quote updates."""
    seen: set[tuple[int, str, int, int]] = set()
    unique: list[dict] = []
    for row in rows:
        key = (
            int(row.get("tooth_fdi") or 0),
            str(row.get("procedure_code") or "").upper(),
            int(row.get("visit_stage") or 1),
            int(row.get("fee_lkr") or 0),
        )
        if key in seen:
            continue
        seen.add(key)
        unique.append(row)
    return unique


def _match_consultation_for_quote(
    quote: dict,
    consultations: list[dict],
    findings_by_cid: dict[str, list[dict]],
) -> dict | None:
    if not consultations:
        return None

    quote_ts = _parse_iso_seconds(quote.get("approved_at"))
    # 1. Match consultation created within 10s of this quote approval (exact snapshot written by POST /quotes)
    if quote_ts is not None:
        closest = min(
            consultations,
            key=lambda c: abs((_parse_iso_seconds(c.get("created_at")) or 0.0) - quote_ts),
        )
        closest_ts = _parse_iso_seconds(closest.get("created_at"))
        if closest_ts is not None and abs(closest_ts - quote_ts) <= 10.0:
            return closest

    # 2. Otherwise match by exact gross fee sum against stored consultation findings (handles seeded/legacy quotes)
    expected_gross = int(quote.get("total_lkr") or 0) + int(quote.get("adjustment_lkr") or 0)
    for c in consultations:
        c_sum = sum(int(f.get("fee_lkr") or 0) for f in findings_by_cid.get(c["id"], []))
        if c_sum == expected_gross:
            return c

    # 3. Final fallback: closest earlier consultation, else latest
    if quote_ts is not None:
        earlier = [
            c
            for c in consultations
            if (_parse_iso_seconds(c.get("created_at")) or 0.0) <= quote_ts
        ]
        if earlier:
            return earlier[-1]
    return consultations[-1]


@router.get("/{patient_id}", response_model=QuoteContextOut)
def get_quote_context(
    patient_id: str,
    quote_id: str | None = Query(default=None),
):
    """Fetch patient info, consultation findings, and latest (or specified quote_id) quote."""
    patient = db.get_row("patients", "id", patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{patient_id}' not found.",
        )

    consultations = sorted(
        db.list_rows("consultations", {"patient_id": patient_id}),
        key=lambda r: r.get("created_at") or "",
    )
    quotes = sorted(
        db.list_rows("quotes", {"patient_id": patient_id}),
        key=lambda r: r.get("approved_at") or "",
    )

    selected_quote = None
    if quote_id:
        selected_quote = next((q for q in quotes if q["id"] == quote_id), None)
        if not selected_quote:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Quote '{quote_id}' not found for patient '{patient_id}'.",
            )
    elif quotes:
        selected_quote = quotes[-1]

    all_findings = db.list_rows("tooth_findings")
    findings_by_cid: dict[str, list[dict]] = {}
    for row in all_findings:
        cid = row.get("consultation_id")
        if cid:
            findings_by_cid.setdefault(cid, []).append(row)

    matched_consultation = (
        _match_consultation_for_quote(selected_quote, consultations, findings_by_cid)
        if selected_quote
        else (consultations[-1] if consultations else None)
    )

    findings = []
    elapsed_seconds = 0
    if matched_consultation:
        elapsed_seconds = int(matched_consultation.get("elapsed_seconds", 0))
        findings = _dedupe_findings(findings_by_cid.get(matched_consultation["id"], []))

    return {
        "patient": patient,
        "quote": selected_quote,
        "findings": findings,
        "elapsed_seconds": elapsed_seconds,
    }


@router.post("", response_model=QuoteOut, status_code=status.HTTP_201_CREATED)
def create_or_lock_quote(payload: QuoteCreate):
    """Save and lock an approved LKR quote snapshot and register multi-visit follow-up."""
    patient = db.get_row("patients", "id", payload.patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{payload.patient_id}' not found.",
        )

    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    quote_row = {
        "id": f"q_{uuid4().hex[:6]}",
        "patient_id": payload.patient_id,
        "total_lkr": payload.total_lkr,
        "adjustment_lkr": payload.adjustment_lkr,
        "installment_split": payload.installment_split,
        "visit1_lkr": payload.visit1_lkr,
        "visit2_lkr": payload.visit2_lkr,
        "visit3_lkr": payload.visit3_lkr,
        "is_locked": payload.is_locked,
        "approved_at": now_iso if payload.is_locked else None,
    }
    saved_quote = db.insert_row("quotes", quote_row)

    # Create a fresh consultation snapshot so old findings never mix/duplicate into the new quote
    if payload.items:
        consultation_id = f"c_{uuid4().hex[:6]}"
        db.insert_row(
            "consultations",
            {
                "id": consultation_id,
                "patient_id": payload.patient_id,
                "raw_transcript": "",
                "elapsed_seconds": payload.elapsed_seconds or 0,
                "created_at": now_iso,
            },
        )

        finding_rows = [
            {
                "id": f"f_{uuid4().hex[:6]}",
                "consultation_id": consultation_id,
                "tooth_fdi": item.tooth_fdi,
                "surface": item.surface,
                "condition": item.condition,
                "procedure_code": item.procedure_code,
                "fee_lkr": item.fee_lkr,
                "visit_stage": item.visit_stage,
                "confidence": item.confidence,
                "confirmed": item.confirmed,
            }
            for item in payload.items
        ]
        db.upsert_rows("tooth_findings", "id", finding_rows)

    # Auto-create follow-up entry for multi-visit plans (Visit 2 or Visit 3 > 0)
    if payload.is_locked and (payload.visit2_lkr > 0 or payload.visit3_lkr > 0):
        next_stage = 2 if payload.visit2_lkr > 0 else 3
        next_items = [i for i in payload.items if i.visit_stage == next_stage]
        label = (
            f"Visit {next_stage}: {next_items[0].procedure_code} (Tooth {next_items[0].tooth_fdi})"
            if next_items
            else f"Visit {next_stage}: Scheduled Follow-Up"
        )
        db.insert_row(
            "follow_ups",
            {
                "id": f"fu_{uuid4().hex[:6]}",
                "patient_id": payload.patient_id,
                "quote_id": saved_quote["id"],
                "status": "advised",
                "next_visit_label": label,
                "last_reminded_at": None,
            },
        )

    # Advance patient queue status to completed when a quote is approved & locked
    if payload.is_locked and patient.get("status") != "completed":
        db.update_row("patients", "id", payload.patient_id, {"status": "completed"})

    return saved_quote
