"""Patient visit history & EHR timeline endpoint (/api/v1/patients/{patient_id}/history)."""

from fastapi import APIRouter, HTTPException, status

from app.core.db import db
from app.core.schemas import PatientHistoryOut

router = APIRouter(prefix="/patients", tags=["Patient Records"])


@router.get("/{patient_id}/history", response_model=PatientHistoryOut)
def get_patient_history(patient_id: str):
    """Return a patient's profile, past consultations with findings, quotes, and follow-ups."""
    patient = db.get_row("patients", "id", patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient '{patient_id}' not found.",
        )

    consultations = sorted(
        db.list_rows("consultations", {"patient_id": patient_id}),
        key=lambda r: r.get("created_at") or "",
        reverse=True,
    )

    all_findings = db.list_rows("tooth_findings")
    findings_by_cid: dict[str, list[dict]] = {}
    seen_by_cid: dict[str, set[tuple[int, str, int, int]]] = {}
    for row in all_findings:
        cid = row.get("consultation_id")
        if not cid:
            continue
        key = (
            int(row.get("tooth_fdi") or 0),
            str(row.get("procedure_code") or "").upper(),
            int(row.get("visit_stage") or 1),
            int(row.get("fee_lkr") or 0),
        )
        seen = seen_by_cid.setdefault(cid, set())
        if key in seen:
            continue
        seen.add(key)
        findings_by_cid.setdefault(cid, []).append(row)

    consultation_items = [
        {
            "id": c["id"],
            "patient_id": c["patient_id"],
            "raw_transcript": c.get("raw_transcript") or "",
            "elapsed_seconds": int(c.get("elapsed_seconds") or 0),
            "created_at": c.get("created_at") or "",
            "findings": findings_by_cid.get(c["id"], []),
        }
        for c in consultations
    ]

    quotes = sorted(
        db.list_rows("quotes", {"patient_id": patient_id}),
        key=lambda r: r.get("approved_at") or "",
        reverse=True,
    )

    follow_ups = db.list_rows("follow_ups", {"patient_id": patient_id})

    return {
        "patient": patient,
        "consultations": consultation_items,
        "quotes": quotes,
        "follow_ups": follow_ups,
    }
