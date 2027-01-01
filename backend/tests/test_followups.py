"""Unit & API tests for Module M6 follow-up tracker endpoints."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.db import db  # noqa: E402
from app.core.seed import build_memory_store  # noqa: E402
from main import app  # noqa: E402

client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_memory_db(monkeypatch):
    monkeypatch.setattr(db, "db_mode", "memory")
    monkeypatch.setattr(db, "_memory", build_memory_store())


def test_list_followups_all_and_filtered():
    res = client.get("/api/v1/follow-ups")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 3

    kasun = next(r for r in data if r["id"] == "fu_001")
    assert kasun["patient_name"] == "Kasun Perera"
    assert kasun["preferred_lang"] == "si"
    assert kasun["allergy_note"] == "Penicillin"
    assert kasun["total_lkr"] == 53000
    assert kasun["is_multi_visit"] is True
    assert kasun["elapsed_seconds"] == 38
    assert "#16 RCT" in kasun["procedure_summary"]

    advised = client.get("/api/v1/follow-ups?status=advised")
    assert advised.status_code == 200
    assert [r["id"] for r in advised.json()] == ["fu_001"]

    scheduled = client.get("/api/v1/follow-ups?status=scheduled")
    assert scheduled.status_code == 200
    assert [r["id"] for r in scheduled.json()] == ["fu_003"]

    completed = client.get("/api/v1/follow-ups?status=completed")
    assert completed.status_code == 200
    assert [r["id"] for r in completed.json()] == ["fu_002"]


def test_followup_summary_metrics():
    res = client.get("/api/v1/follow-ups/summary")
    assert res.status_code == 200
    summary = res.json()
    assert summary["active_multi_visit_plans"] == 1
    assert summary["active_total_plans"] == 2
    assert summary["multi_visit_lkr_pipeline"] == 53000
    assert summary["remaining_visits_lkr"] == 30500
    # Seeded consultations: (38 + 29 + 24) / 3 = 30.3s
    assert summary["avg_charting_seconds"] == 30.3
    assert summary["baseline_manual_seconds"] == 120
    assert summary["avg_time_saved_seconds"] == 89.7
    assert summary["counts"] == {
        "all": 3,
        "advised": 1,
        "scheduled": 1,
        "completed": 1,
    }


def test_get_followup_by_id_and_404():
    res = client.get("/api/v1/follow-ups/fu_001")
    assert res.status_code == 200
    assert res.json()["id"] == "fu_001"

    missing = client.get("/api/v1/follow-ups/fu_missing")
    assert missing.status_code == 404


def test_patch_followup_status_and_mark_reminded():
    res = client.patch(
        "/api/v1/follow-ups/fu_001",
        json={"status": "scheduled", "mark_reminded": True},
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["status"] == "scheduled"
    assert updated["last_reminded_at"] is not None
    assert updated["last_reminded_at"].endswith("Z")

    # Confirm persisted in session
    fetched = client.get("/api/v1/follow-ups/fu_001").json()
    assert fetched["status"] == "scheduled"
    assert fetched["last_reminded_at"] == updated["last_reminded_at"]


def test_patch_followup_empty_body_returns_400():
    res = client.patch("/api/v1/follow-ups/fu_001", json={})
    assert res.status_code == 400


def test_patch_followup_missing_returns_404():
    res = client.patch("/api/v1/follow-ups/fu_missing", json={"status": "completed"})
    assert res.status_code == 404


def test_invalid_status_returns_422():
    bad_query = client.get("/api/v1/follow-ups?status=invalid_status")
    assert bad_query.status_code == 422

    bad_patch = client.patch(
        "/api/v1/follow-ups/fu_001",
        json={"status": "invalid_status"},
    )
    assert bad_patch.status_code == 422
