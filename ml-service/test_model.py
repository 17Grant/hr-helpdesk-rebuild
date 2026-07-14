"""Tests for HR Helpdesk ML Service."""
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).parent))

from model import HRTicketClassifier


@pytest.fixture
def sample_df():
    """Small but valid training dataset covering 3 categories."""
    data = {
        "title": [
            "Missing overtime pay", "Salary not credited", "Wrong tax deduction",
            "Annual leave balance wrong", "Sick leave exhausted", "Maternity leave policy",
            "Cannot access company email", "VPN connection issue", "Password reset locked out",
            "Health insurance renewal", "Dental coverage query", "Gym membership benefit",
        ] * 2,
        "description": [
            "My salary payment is incorrect this month",
            "Bank transfer for salary did not happen",
            "Tax was deducted incorrectly from my pay",
            "My leave balance does not match my contract",
            "I have no sick days left this year",
            "I need details on maternity leave entitlements",
            "I cannot log into my work email account",
            "VPN authentication keeps failing for me",
            "I am locked out after failed login attempts",
            "My insurance card needs to be renewed",
            "I want to know if dental work is covered",
            "Does the company subsidize gym memberships",
        ] * 2,
        "category": [
            "Payroll", "Payroll", "Payroll",
            "Leave", "Leave", "Leave",
            "IT Support", "IT Support", "IT Support",
            "Benefits", "Benefits", "Benefits",
        ] * 2,
    }
    return pd.DataFrame(data)


def test_train_returns_metrics(tmp_path, sample_df):
    clf = HRTicketClassifier(model_dir=str(tmp_path))
    result = clf.train(sample_df)

    assert "accuracy" in result
    assert "f1_score" in result
    assert result["samples"] == len(sample_df)
    assert clf.is_trained is True
    assert set(result["categories"]) == {"Payroll", "Leave", "IT Support", "Benefits"}


def test_predict_returns_valid_category(tmp_path, sample_df):
    clf = HRTicketClassifier(model_dir=str(tmp_path))
    clf.train(sample_df)

    category, confidence, all_scores = clf.predict("My salary payment did not arrive this month")

    assert category in {"Payroll", "Leave", "IT Support", "Benefits"}
    assert 0.0 <= confidence <= 1.0
    assert set(all_scores.keys()) == {"Payroll", "Leave", "IT Support", "Benefits"}
    assert abs(sum(all_scores.values()) - 1.0) < 1e-6


def test_predict_before_training_raises(tmp_path):
    clf = HRTicketClassifier(model_dir=str(tmp_path))
    with pytest.raises(RuntimeError):
        clf.predict("some text")


def test_save_and_load_roundtrip(tmp_path, sample_df):
    clf = HRTicketClassifier(model_dir=str(tmp_path))
    clf.train(sample_df)
    clf.save()

    clf2 = HRTicketClassifier(model_dir=str(tmp_path))
    clf2.load()

    assert clf2.is_trained is True
    cat1, conf1, _ = clf.predict("My salary was not paid")
    cat2, conf2, _ = clf2.predict("My salary was not paid")
    assert cat1 == cat2
    assert abs(conf1 - conf2) < 1e-9


def test_payroll_ticket_predicts_payroll(tmp_path, sample_df):
    clf = HRTicketClassifier(model_dir=str(tmp_path))
    clf.train(sample_df)

    category, confidence, _ = clf.predict("Missing overtime payment salary not credited bank transfer")
    assert category == "Payroll"
