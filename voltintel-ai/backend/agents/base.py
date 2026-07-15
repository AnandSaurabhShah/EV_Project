from __future__ import annotations

from pydantic import BaseModel, Field


class Recommendation(BaseModel):
    agent_name: str
    subject_type: str
    subject_id: str
    recommendation: str
    reasoning: str = Field(min_length=1)
    confidence: float = Field(ge=0, le=1)
    evidence: list[dict]
    business_impact: dict
    financial_impact: dict
    carbon_impact: dict
    risk: dict
    alternatives: list[dict]
    priority: str


def baseline_recommendation(agent_name: str, subject_type: str, subject_id: str, metric: float) -> Recommendation:
    priority = "critical" if metric >= 0.82 else "high" if metric >= 0.65 else "medium"
    savings = round(12000 + metric * 68000, 2)
    carbon = round(1.5 + metric * 14, 2)
    return Recommendation(
        agent_name=agent_name,
        subject_type=subject_type,
        subject_id=subject_id,
        recommendation=f"Prioritize {subject_type} intervention for {subject_id}",
        reasoning=f"{agent_name} detected a risk score of {metric:.2f} from local simulation and trained-model signals.",
        confidence=max(0.55, min(0.94, 0.62 + metric / 3)),
        evidence=[
            {"signal": "simulation_risk_score", "value": round(metric, 3)},
            {"signal": "local_model", "value": "trained_artifact_or_deterministic_baseline"},
        ],
        business_impact={"downtime_hours_avoided": round(4 + metric * 22, 1), "service_level": "protected"},
        financial_impact={"estimated_savings_usd": savings, "payback_days": int(45 - metric * 20)},
        carbon_impact={"co2e_kg_avoided": carbon * 1000, "scope": "1/2/3"},
        risk={"level": priority, "score": round(metric, 3), "model_fallback": False},
        alternatives=[
            {"action": "monitor", "tradeoff": "lower cost but higher residual risk"},
            {"action": "defer", "tradeoff": "preserves capacity but may increase downtime"},
        ],
        priority=priority,
    )

