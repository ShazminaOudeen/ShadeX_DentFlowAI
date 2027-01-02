from datetime import datetime, timezone
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, status

from app.core.db import db
from app.core.schemas import PatientCreate, PatientOut, PatientStatusUpdate

router = APIRouter(prefix="/queue", tags=["Queue"])


def _patients_with_quote_ids() -> set[str]:
    return {
        q["patient_id"]
        for q in db.list_rows("quotes")
        if q.get("patient_id")
    }


def _attach_has_quote(patient: dict, quoted_ids: set[str] | None = None) -> dict:
    ids = quoted_ids if quoted_ids is not None else _patients_with_quote_ids()
    return {**patient, "has_quote": patient.get("id") in ids}


@router.get("", response_model=list[PatientOut])
def list_queue(
    status_filter: Literal["all", "in_chair", "waiting", "completed"] = Query(
        default="all", alias="status"
    ),
):
    """List clinic queue patients filtered by status (all | in_chair | waiting | completed)."""
    rows = (
        db.list_rows("patients")
        if status_filter == "all"
        else db.list_rows("patients", {"status": status_filter})
    )
    quoted_ids = _patients_with_quote_ids()
    return [_attach_has_quote(r, quoted_ids) for r in rows]


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: str):
    """Fetch a single patient record by ID."""
    patient = db.get_row("patients", "id", patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{patient_id}' not found.",
        )
    return _attach_has_quote(patient)


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_walk_in(payload: PatientCreate):
    """Register a quick walk-in patient (defaults status to 'waiting')."""
    new_patient = {
        "id": f"p_{uuid4().hex[:6]}",
        "full_name": payload.full_name.strip(),
        "phone": payload.phone.strip() if payload.phone else None,
        "preferred_lang": payload.preferred_lang,
        "allergy_note": payload.allergy_note.strip() if payload.allergy_note else None,
        "status": "waiting",
        "chair_id": payload.chair_id.strip() or "Chair 01",
        "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    saved = db.insert_row("patients", new_patient)
    return {**saved, "has_quote": False}


@router.patch("/{patient_id}/status", response_model=PatientOut)
def update_patient_status(patient_id: str, payload: PatientStatusUpdate):
    """Update a patient's queue status (waiting | in_chair | completed)."""
    updated = db.update_row("patients", "id", patient_id, {"status": payload.status})
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{patient_id}' not found.",
        )
    return _attach_has_quote(updated)
