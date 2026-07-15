from __future__ import annotations

from dataclasses import dataclass


ROLES = [
    "Administrator",
    "Executive",
    "Fleet Manager",
    "Plant Manager",
    "Operations Manager",
    "Maintenance Manager",
    "Supply Chain Manager",
    "Manufacturing Manager",
    "Quality Engineer",
    "Battery Engineer",
    "Sustainability Officer",
    "Procurement Officer",
    "Analyst",
    "Technician",
    "Viewer",
]

MODULES = [
    ("dashboard", "Enterprise Dashboard", "enterprise health overview"),
    ("fleet", "Fleet Intelligence", "utilization, availability, and route efficiency"),
    ("digital-twin", "Digital Twin Center", "live vehicle state and replay history"),
    ("battery", "Battery Intelligence", "SOH, SOC, degradation, thermal risk, and RUL"),
    ("maintenance", "Predictive Maintenance", "failure prediction and work orders"),
    ("electrification", "Fleet Electrification Planner", "diesel-to-EV ROI and TCO"),
    ("procurement", "Procurement Intelligence", "supplier ranking and purchase guidance"),
    ("charging", "Charging Infrastructure Intelligence", "station utilization and queues"),
    ("manufacturing", "Manufacturing Intelligence", "SPC, yield, and root-cause analysis"),
    ("supply-chain", "Supply Chain Intelligence", "supplier graph and disruption risk"),
    ("carbon", "Carbon Intelligence", "Scope 1/2/3 and net-zero progress"),
    ("sustainability", "Sustainability Intelligence", "ESG score and renewable mix"),
    ("executive", "Executive Decision Center", "board-level synthesis"),
    ("copilot", "AI Copilot", "natural-language orchestration over local agents"),
    ("reports", "Reports & Analytics", "PDF, CSV, and XLSX exports"),
    ("simulation", "Simulation Engine Console", "time control and scenario injection"),
    ("admin", "Administration", "RBAC, audit logs, and org settings"),
    ("settings", "Settings", "preferences, notifications, and themes"),
]

ROLE_MODULES = {
    "Administrator": [slug for slug, _, _ in MODULES],
    "Executive": ["dashboard", "executive", "carbon", "sustainability", "copilot", "reports"],
    "Fleet Manager": ["dashboard", "fleet", "digital-twin", "battery", "maintenance", "charging", "carbon", "copilot", "reports"],
    "Plant Manager": ["dashboard", "manufacturing", "supply-chain", "procurement", "reports"],
    "Operations Manager": ["dashboard", "fleet", "charging", "maintenance", "simulation"],
    "Maintenance Manager": ["dashboard", "maintenance", "digital-twin", "battery", "reports"],
    "Supply Chain Manager": ["dashboard", "supply-chain", "procurement", "manufacturing", "copilot"],
    "Manufacturing Manager": ["dashboard", "manufacturing", "supply-chain", "reports"],
    "Quality Engineer": ["manufacturing", "battery", "reports"],
    "Battery Engineer": ["battery", "digital-twin", "maintenance", "simulation"],
    "Sustainability Officer": ["carbon", "sustainability", "fleet", "reports"],
    "Procurement Officer": ["procurement", "supply-chain", "maintenance", "reports"],
    "Analyst": ["dashboard", "fleet", "battery", "carbon", "reports", "copilot"],
    "Technician": ["maintenance", "digital-twin", "battery"],
    "Viewer": ["dashboard", "fleet", "carbon"],
}


@dataclass(frozen=True)
class ModuleSpec:
    slug: str
    name: str
    purpose: str


def module_specs() -> list[ModuleSpec]:
    return [ModuleSpec(*module) for module in MODULES]

