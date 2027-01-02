"""Follow-up & retention tracker endpoints (Module M6 — Screen 5)."""

from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query, status

from app.core.db import db
from app.core.schemas import (
    FollowUpOut,
    FollowUpStatusCounts,
    FollowUpSummaryOut,
    FollowUpUpdate,
)

router = APIRouter(prefix="/follow-ups", tags=["Follow-Ups"])

# Conservative lower bound of the 2–10 min manual charting baseline documented in README.md
BASELINE_MANUAL_SECONDS = 120
# Exclude abandoned/idle browser sessions longer than 5 minutes from the chairside average
MAX_ACTIVE_CHARTING_SECONDS = 300


def _now_iso_z() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _build_lookup_maps() -> tuple[
    dict[str, dict[str, Any]],
    dict[str, dict[str, Any]],
    dict[str, dict[str, Any]],
    dict[str, list[dict[str, Any]]],
    list[dict[str, Any]],
]:
    patients = {r["id"]: r for r in db.list_rows("patients")}
    quotes = {r["id"]: r for r in db.list_rows("quotes")}
    all_consultations = db.list_rows("consultations")

    latest_consultation_by_patient: dict[str, dict[str, Any]] = {}
    for row in all_consultations:
        pid = row.get("patient_id")
        if not pid:
            continue
        existing = latest_consultation_by_patient.get(pid)
        if not existing or (row.get("created_at") or "") >= (existing.get("created_at") or ""):
            latest_consultation_by_patient[pid] = row

    findings_by_consultation: dict[str, list[dict[str, Any]]] = {}
    for finding in db.list_rows("tooth_findings"):
        cid = finding.get("consultation_id")
        if cid:
            findings_by_consultation.setdefault(cid, []).append(finding)

    return patients, quotes, latest_consultation_by_patient, findings_by_consultation, all_consultations


def _summarize_findings(
    findings: list[dict[str, Any]], fallback_label: str
) -> str:
    if not findings:
        return fallback_label
    parts: list[str] = []
    for f in findings:
        tooth = f.get("tooth_fdi")
        code = f.get("procedure_code")
        if tooth and code:
            parts.append(f"#{tooth} {code}")
        elif code:
            parts.append(str(code))
    return ", ".join(parts) if parts else fallback_label


def _enrich_followup(
    row: dict[str, Any],
    patients: dict[str, dict[str, Any]],
    quotes: dict[str, dict[str, Any]],
    latest_consultations: dict[str, dict[str, Any]],
    findings_by_consultation: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    patient = patients.get(row.get("patient_id", "")) or {}
    quote = quotes.get(row.get("quote_id", "")) or {}
    consultation = latest_consultations.get(row.get("patient_id", "")) or {}
    findings = findings_by_consultation.get(consultation.get("id", ""), [])

    visit1_lkr = int(quote.get("visit1_lkr") or 0)
    visit2_lkr = int(quote.get("visit2_lkr") or 0)
    visit3_lkr = int(quote.get("visit3_lkr") or 0)
    total_lkr = int(quote.get("total_lkr") or (visit1_lkr + visit2_lkr + visit3_lkr))
    is_multi_visit = visit2_lkr > 0 or visit3_lkr > 0 or bool(quote.get("installment_split"))

    elapsed_raw = consultation.get("elapsed_seconds")
    elapsed_seconds = int(elapsed_raw) if isinstance(elapsed_raw, (int, float)) else None

    return {
        "id": row["id"],
        "patient_id": row["patient_id"],
        "quote_id": row["quote_id"],
        "status": row.get("status", "advised"),
        "next_visit_label": row.get("next_visit_label") or "",
        "last_reminded_at": row.get("last_reminded_at"),
        "patient_name": patient.get("full_name"),
        "patient_phone": patient.get("phone"),
        "preferred_lang": patient.get("preferred_lang"),
        "allergy_note": patient.get("allergy_note"),
        "chair_id": patient.get("chair_id"),
        "total_lkr": total_lkr,
        "visit1_lkr": visit1_lkr,
        "visit2_lkr": visit2_lkr,
        "visit3_lkr": visit3_lkr,
        "installment_split": bool(quote.get("installment_split")),
        "is_multi_visit": is_multi_visit,
        "procedure_summary": _summarize_findings(findings, row.get("next_visit_label") or ""),
        "elapsed_seconds": elapsed_seconds,
    }


@router.get("", response_model=list[FollowUpOut])
def list_followups(
    status_filter: Literal["all", "advised", "scheduled", "completed"] = Query(
        default="all", alias="status"
    ),
):
    """List follow-up tracker rows filtered by status, enriched with patient & quote data."""
    rows = (
        db.list_rows("follow_ups")
        if status_filter == "all"
        else db.list_rows("follow_ups", {"status": status_filter})
    )
    patients, quotes, latest_consultations, findings_by_consultation, _ = _build_lookup_maps()
    return [
        _enrich_followup(row, patients, quotes, latest_consultations, findings_by_consultation)
        for row in rows
    ]


@router.get("/summary", response_model=FollowUpSummaryOut)
def get_followup_summary():
    """Return dynamic KPI summary metrics for Screen 5 (/follow-up)."""
    all_rows = db.list_rows("follow_ups")
    patients, quotes, latest_consultations, findings_by_consultation, all_consultations = _build_lookup_maps()
    enriched = [
        _enrich_followup(row, patients, quotes, latest_consultations, findings_by_consultation)
        for row in all_rows
    ]

    counts = FollowUpStatusCounts(
        all=len(enriched),
        advised=sum(1 for r in enriched if r["status"] == "advised"),
        scheduled=sum(1 for r in enriched if r["status"] == "scheduled"),
        completed=sum(1 for r in enriched if r["status"] == "completed"),
    )

    active_plans = [r for r in enriched if r["status"] in ("advised", "scheduled")]
    active_multi_visit = [r for r in active_plans if r["is_multi_visit"]]

    multi_visit_lkr_pipeline = sum(r["total_lkr"] for r in active_multi_visit)
    remaining_visits_lkr = sum(r["visit2_lkr"] + r["visit3_lkr"] for r in active_multi_visit)

    elapsed_values = [
        int(c["elapsed_seconds"])
        for c in all_consultations
        if isinstance(c.get("elapsed_seconds"), (int, float))
        and 0 < c["elapsed_seconds"] <= MAX_ACTIVE_CHARTING_SECONDS
    ]
    avg_charting_seconds = (
        round(sum(elapsed_values) / len(elapsed_values), 1) if elapsed_values else None
    )
    avg_time_saved_seconds = (
        round(max(0.0, BASELINE_MANUAL_SECONDS - avg_charting_seconds), 1)
        if avg_charting_seconds is not None
        else None
    )

    return FollowUpSummaryOut(
        active_multi_visit_plans=len(active_multi_visit),
        active_total_plans=len(active_plans),
        avg_charting_seconds=avg_charting_seconds,
        baseline_manual_seconds=BASELINE_MANUAL_SECONDS,
        avg_time_saved_seconds=avg_time_saved_seconds,
        multi_visit_lkr_pipeline=multi_visit_lkr_pipeline,
        remaining_visits_lkr=remaining_visits_lkr,
        counts=counts,
    )


@router.get("/{followup_id}", response_model=FollowUpOut)
def get_followup(followup_id: str):
    """Fetch a single enriched follow-up record by ID."""
    row = db.get_row("follow_ups", "id", followup_id)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Follow-up '{followup_id}' not found.",
        )
    patients, quotes, latest_consultations, findings_by_consultation, _ = _build_lookup_maps()
    return _enrich_followup(row, patients, quotes, latest_consultations, findings_by_consultation)


@router.patch("/{followup_id}", response_model=FollowUpOut)
def update_followup(followup_id: str, payload: FollowUpUpdate):
    """Update follow-up status, next visit label, and/or reminder timestamp."""
    patch: dict[str, Any] = {}
    if payload.status is not None:
        patch["status"] = payload.status
    if payload.next_visit_label is not None:
        patch["next_visit_label"] = payload.next_visit_label.strip()
    if payload.last_reminded_at is not None:
        patch["last_reminded_at"] = payload.last_reminded_at.strip() or None
    elif payload.mark_reminded:
        patch["last_reminded_at"] = _now_iso_z()

    if not patch:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update (status, next_visit_label, last_reminded_at, or mark_reminded).",
        )

    updated = db.update_row("follow_ups", "id", followup_id, patch)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Follow-up '{followup_id}' not found.",
        )

    patients, quotes, latest_consultations, findings_by_consultation, _ = _build_lookup_maps()
    return _enrich_followup(updated, patients, quotes, latest_consultations, findings_by_consultation)
