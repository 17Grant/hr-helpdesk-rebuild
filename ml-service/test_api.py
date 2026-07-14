"""Tests for HR Helpdesk ML Service FastAPI endpoints."""
import sys
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent))


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(tmp_path))
    # Import after env var set so MODEL_DIR is picked up
    import importlib
    import main as main_module
    importlib.reload(main_module)
    return TestClient(main_module.app)


def _sample_csv() -> str:
    rows = []
    samples = [
        ("Missing overtime pay", "My salary payment is incorrect this month", "Payroll"),
        ("Salary not credited", "Bank transfer for salary did not happen", "Payroll"),
        ("Wrong tax deduction", "Tax was deducted incorrectly from my pay", "Payroll"),
        ("Annual leave balance wrong", "My leave balance does not match my contract", "Leave"),
        ("Sick leave exhausted", "I have no sick days left this year", "Leave"),
        ("Maternity leave policy", "I need details on maternity leave entitlements", "Leave"),
        ("Cannot access company email", "I cannot log into my work email account", "IT Support"),
        ("VPN connection issue", "VPN authentication keeps failing for me", "IT Support"),
        ("Password reset locked out", "I am locked out after failed login attempts", "IT Support"),
        ("Health insurance renewal", "My insurance card needs to be renewed", "Benefits"),
        ("Dental coverage query", "I want to know if dental work is covered", "Benefits"),
        ("Gym membership benefit", "Does the company subsidize gym memberships", "Benefits"),
    ]
    rows.append("title,description,category")
    for t, d, c in samples * 2:
        rows.append(f'"{t}","{d}",{c}')
    return "\n".join(rows)


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert "status" in resp.json()


def test_predict_before_training_returns_503(client):
    resp = client.post("/predict", json={"title": "test", "description": "test desc"})
    assert resp.status_code == 503


def test_retrain_with_csv_then_predict(client):
    csv_data = _sample_csv()
    resp = client.post("/retrain", json={"csv_data": csv_data})
    assert resp.status_code == 200
    body = resp.json()
    assert body["samples"] == 24
    assert 0.0 <= body["accuracy"] <= 1.0

    # Now predict should work
    pred = client.post("/predict", json={
        "title": "Salary issue",
        "description": "My salary payment did not arrive this month bank transfer",
    })
    assert pred.status_code == 200
    pred_body = pred.json()
    assert pred_body["category"] in {"Payroll", "Leave", "IT Support", "Benefits"}
    assert 0.0 <= pred_body["confidence"] <= 1.0


def test_retrain_rejects_invalid_csv(client):
    resp = client.post("/retrain", json={"csv_data": "not,valid\nrow,without,category"})
    assert resp.status_code == 400


def test_model_info_after_training(client):
    csv_data = _sample_csv()
    client.post("/retrain", json={"csv_data": csv_data})

    resp = client.get("/model-info")
    assert resp.status_code == 200
    body = resp.json()
    assert body["trained"] is True
    assert "accuracy" in body
    assert "categories" in body
