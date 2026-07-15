from __future__ import annotations

from agents.base import Recommendation, baseline_recommendation
from analytics.models import evaluate_registry, supplier_score, synthetic_training_rows, train_local_models
from data_store import battery_soh, seed_state


def test_seed_covers_all_modules_and_roles() -> None:
    state = seed_state()
    assert len(state["users"]) == 15
    assert len(state["vehicles"]) == 150
    assert len(state["recommendations"]) == 18


def test_battery_soh_is_monotonic_under_more_cycles() -> None:
    low_cycles, _ = battery_soh(100, 35, 0.8, 0.5)
    high_cycles, _ = battery_soh(900, 35, 0.8, 0.5)
    assert high_cycles <= low_cycles


def test_supplier_score_is_deterministic() -> None:
    supplier = {"quality_score": 0.9, "esg_score": 0.8, "financial_health_score": 0.7, "political_risk_score": 0.2}
    assert supplier_score(supplier) == supplier_score(supplier)


def test_recommendation_contract_is_complete() -> None:
    rec = baseline_recommendation("Battery Agent", "battery", "pack-001", 0.8)
    assert isinstance(rec, Recommendation)
    assert rec.reasoning
    assert rec.evidence
    assert rec.alternatives
    assert rec.financial_impact["estimated_savings_usd"] > 0


def test_model_training_and_evaluation_gate() -> None:
    metrics = train_local_models(synthetic_training_rows(rows=900))
    assert metrics["battery_mae"] < 1.2
    assert evaluate_registry()["passed"] is True
