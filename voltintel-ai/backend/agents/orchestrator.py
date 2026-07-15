from __future__ import annotations

from agents.base import Recommendation, baseline_recommendation


AGENT_BY_MODULE = {
    "fleet": "Fleet Agent",
    "battery": "Battery Agent",
    "maintenance": "Maintenance Agent",
    "charging": "Charging Agent",
    "supply-chain": "Supply Chain Agent",
    "manufacturing": "Manufacturing Agent",
    "procurement": "Procurement Agent",
    "carbon": "Carbon Agent",
    "executive": "Executive Agent",
    "simulation": "Simulation Agent",
    "digital-twin": "Digital Twin Agent",
    "reports": "Reporting Agent",
    "copilot": "Enterprise Copilot Agent",
    "dashboard": "Notification Agent",
    "sustainability": "Knowledge Graph Agent",
    "electrification": "Financial Agent",
}


class Orchestrator:
    def analyze_module(self, module_slug: str, subject_id: str, risk_score: float) -> Recommendation:
        return baseline_recommendation(AGENT_BY_MODULE.get(module_slug, "Local Agent"), module_slug, subject_id, risk_score)

    def answer(self, question: str, recommendations: list[Recommendation]) -> dict:
        ordered = sorted(recommendations, key=lambda item: item.risk["score"], reverse=True)
        top = ordered[0] if ordered else baseline_recommendation("Enterprise Copilot Agent", "enterprise", "overview", 0.5)
        return {
            "answer": (
                f"Local Copilot found the strongest signal in {top.subject_type}: "
                f"{top.recommendation}. Confidence {top.confidence:.0%}. "
                f"Estimated savings ${top.financial_impact['estimated_savings_usd']:,.0f}."
            ),
            "question": question,
            "sources": [item.model_dump() for item in ordered[:4]],
            "llm_enabled": False,
        }

