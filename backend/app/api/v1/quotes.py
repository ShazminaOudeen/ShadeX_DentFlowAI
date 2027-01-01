from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, status

from app.core.db import db
from app.core.schemas import QuoteContextOut, QuoteCreate, QuoteOut

router = APIRouter(prefix="/quotes", tags=["Quotes"])


@router.get("/{patient_id}", response_model=QuoteContextOut)
def get_quote_context(patient_id: str):
    """Fetch patient info, latest consultation findings, and any existing quote."""
    patient = db.get_row("patients", "id", patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{patient_id}' not found.",
        )

    consultations = db.list_rows("consultations", {"patient_id": patient_id})
    latest_consultation = consultations[-1] if consultations else None

    findings = []
    elapsed_seconds = 0
    if latest_consultation:
        elapsed_seconds = int(latest_consultation.get("elapsed_seconds", 0))
        findings = db.list_rows(
            "tooth_findings", {"consultation_id": latest_consultation["id"]}
        )

    quotes = db.list_rows("quotes", {"patient_id": patient_id})
    latest_quote = quotes[-1] if quotes else None

    return {
        "patient": patient,
        "quote": latest_quote,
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

    # Save/update consultation & findings snapshot if line items were provided
    if payload.items:
        consultations = db.list_rows("consultations", {"patient_id": payload.patient_id})
        if consultations:
            consultation_id = consultations[-1]["id"]
            if payload.elapsed_seconds is not None:
                db.update_row(
                    "consultations",
                    "id",
                    consultation_id,
                    {"elapsed_seconds": payload.elapsed_seconds},
                )
        else:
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
                "id": item.id or f"f_{uuid4().hex[:6]}",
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

    return saved_quote
