from __future__ import annotations

import json
import math
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from core.config import get_settings
from domain import ROLE_MODULES, ROLES, module_specs


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class LocalStore:
    def __init__(self) -> None:
        self.root = Path(__file__).resolve().parent / get_settings().data_dir
        self.root.mkdir(parents=True, exist_ok=True)
        self.path = self.root / "voltintel_store.json"

    def load(self) -> dict[str, Any]:
        if not self.path.exists():
            return seed_state()
        return json.loads(self.path.read_text(encoding="utf-8"))

    def save(self, state: dict[str, Any]) -> dict[str, Any]:
        self.root.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(state, indent=2), encoding="utf-8")
        return state

    def reset(self) -> dict[str, Any]:
        return self.save(seed_state())


def _id(prefix: str, index: int) -> str:
    return f"{prefix}-{index:03d}"


def battery_soh(cycles: int, temp_c: float, dod: float, fast_charge_ratio: float) -> tuple[float, str]:
    calendar = 0.00018 * math.exp((temp_c - 25) / 22)
    cycle = 0.00011 * cycles * (dod**2)
    fast = cycle * (1 + fast_charge_ratio * 1.8)
    loss = min(38.0, (calendar + cycle + fast) * 100)
    dominant = max({"calendar": calendar, "cycle": cycle, "fast_charge": fast}, key=lambda key: {"calendar": calendar, "cycle": cycle, "fast_charge": fast}[key])
    return round(max(62.0, 100.0 - loss), 2), dominant


def seed_state(seed: int = 4317) -> dict[str, Any]:
    rng = random.Random(seed)
    generated_at = now_iso()
    roles = [{"id": _id("role", i), "name": role, "permissions": [f"{module}:read" for module in ROLE_MODULES[role]]} for i, role in enumerate(ROLES, 1)]
    users = [
        {
            "id": _id("user", i),
            "email": f"{role.lower().replace(' ', '.')}@voltintel.local",
            "password": "demo123",
            "full_name": f"Demo {role}",
            "role": role,
            "is_active": True,
        }
        for i, role in enumerate(ROLES, 1)
    ]
    fleets = [{"id": _id("fleet", i), "name": f"Industrial Fleet {i}", "region": region, "operator_type": operator} for i, (region, operator) in enumerate([("West", "Port"), ("North", "Mine"), ("South", "Industrial Park")], 1)]
    vehicles = []
    twins = []
    battery_snapshots = []
    twin_snapshots = []
    for i in range(1, 151):
        fleet = fleets[(i - 1) % len(fleets)]
        cycles = rng.randint(90, 980)
        temp = rng.uniform(22, 47)
        dod = rng.uniform(0.35, 0.92)
        fast_ratio = rng.uniform(0.05, 0.72)
        soh, dominant = battery_soh(cycles, temp, dod, fast_ratio)
        risk = round(max(0.05, min(0.98, (100 - soh) / 40 + (temp - 25) / 80 + fast_ratio / 6)), 3)
        vehicle_id = _id("veh", i)
        vehicles.append(
            {
                "id": vehicle_id,
                "fleet_id": fleet["id"],
                "vin": f"VOLT{i:014d}",
                "model": ["VT-40 Hauler", "VX-90 Yard Tractor", "VC-12 Cargo Van", "VM-70 Mine Carrier"][i % 4],
                "status": "maintenance" if risk > 0.82 else "charging" if i % 6 == 0 else "active",
                "region": fleet["region"],
                "battery_capacity_kwh": [84, 132, 210, 360][i % 4],
                "risk_score": risk,
                "soh": soh,
                "soc": round(rng.uniform(18, 98), 1),
                "temperature_c": round(temp, 1),
                "dominant_degradation_term": dominant,
                "utilization": round(rng.uniform(0.48, 0.96), 2),
            }
        )
        twins.append(
            {
                "id": _id("twin", i),
                "vehicle_id": vehicle_id,
                "lat": round(19.07 + rng.uniform(-0.12, 0.12), 5),
                "lng": round(72.87 + rng.uniform(-0.12, 0.12), 5),
                "current_state": {"speed_kph": rng.randint(0, 62), "load_pct": rng.randint(18, 98), "soc": vehicles[-1]["soc"], "soh": soh},
                "predicted_state": {"rul_days": int(420 - risk * 260), "failure_probability": risk},
                "risk_score": risk,
                "updated_at": generated_at,
            }
        )
        for h in range(12):
            stamp = (datetime.now(timezone.utc) - timedelta(hours=12 - h)).isoformat()
            battery_snapshots.append({"battery_pack_id": f"pack-{i:03d}", "recorded_at": stamp, "soc": max(8, vehicles[-1]["soc"] - 12 + h), "soh": round(soh + (12 - h) * 0.015, 3), "temperature_c": round(temp + math.sin(h) * 2, 2), "degradation_rate": round((100 - soh) / max(1, cycles), 5)})
            twin_snapshots.append({"digital_twin_id": _id("twin", i), "vehicle_id": vehicle_id, "captured_at": stamp, "state": {"soc": max(8, vehicles[-1]["soc"] - 12 + h), "risk_score": round(max(0.02, risk - 0.04 + h * 0.004), 3)}})
    suppliers = [
        {"id": _id("sup", i), "name": name, "country": country, "lead_time_days": lead, "quality_score": quality, "esg_score": esg, "financial_health_score": fin, "political_risk_score": pol}
        for i, (name, country, lead, quality, esg, fin, pol) in enumerate(
            [
                ("LithiumWorks", "Chile", 42, 0.91, 0.78, 0.86, 0.22),
                ("NickelGrid", "Indonesia", 55, 0.86, 0.65, 0.81, 0.34),
                ("CathodeOne", "India", 24, 0.88, 0.82, 0.79, 0.18),
                ("CellForge", "South Korea", 31, 0.94, 0.74, 0.9, 0.12),
                ("PackAxis", "Germany", 36, 0.9, 0.88, 0.92, 0.08),
                ("CobaltBridge", "DRC", 64, 0.77, 0.48, 0.62, 0.57),
                ("GraphenePort", "Japan", 28, 0.92, 0.81, 0.88, 0.1),
                ("ModuleMitra", "India", 19, 0.84, 0.76, 0.75, 0.16),
            ],
            1,
        )
    ]
    recommendations = []
    for module in module_specs():
        vehicle = max(vehicles, key=lambda item: item["risk_score"] + rng.random() / 100)
        recommendations.append(
            {
                "id": str(uuid.uuid4()),
                "module": module.slug,
                "agent_name": f"{module.name} Agent",
                "subject_id": vehicle["id"],
                "recommendation": f"Review {vehicle['vin']} for {module.purpose}",
                "confidence": round(0.68 + vehicle["risk_score"] / 5, 2),
                "reasoning": f"Simulation shows risk {vehicle['risk_score']} and SOH {vehicle['soh']}%.",
                "status": "open",
            }
        )
    return {
        "meta": {"seed": seed, "generated_at": generated_at, "simulation_status": "running", "speed_multiplier": 12},
        "roles": roles,
        "users": users,
        "fleets": fleets,
        "vehicles": vehicles,
        "digital_twins": twins,
        "digital_twin_snapshots": twin_snapshots,
        "battery_health_snapshots": battery_snapshots,
        "suppliers": suppliers,
        "maintenance_jobs": [
            {"id": _id("job", i), "vehicle_id": vehicles[i * 3]["id"], "status": ["scheduled", "in_progress", "queued"][i % 3], "job_type": "Battery inspection", "predicted_by_ai": True, "scheduled_at": now_iso()}
            for i in range(1, 31)
        ],
        "charging_stations": [{"id": _id("chg", i), "name": f"Depot Charger {i}", "capacity_kw": [120, 180, 240, 360][i % 4], "status": "offline" if i == 4 else "online", "utilization": round(rng.uniform(0.36, 0.94), 2)} for i in range(1, 13)],
        "manufacturing": [{"plant": "Navi Mumbai Pack Plant", "yield_rate": 0.942, "cpk": 1.28, "defects": 7}, {"plant": "Pune Vehicle Assembly", "yield_rate": 0.967, "cpk": 1.41, "defects": 4}],
        "carbon": [{"scope": "1", "co2_kg": 184000}, {"scope": "2", "co2_kg": 261000}, {"scope": "3", "co2_kg": 912000}],
        "alerts": [
            {"id": "alert-001", "severity": "critical", "source_module": "battery", "subject_id": "veh-017", "message": "Battery pack trending toward thermal inspection threshold", "is_read": False},
            {"id": "alert-002", "severity": "high", "source_module": "supply-chain", "subject_id": "sup-006", "message": "CobaltBridge disruption risk increased", "is_read": False},
            {"id": "alert-003", "severity": "medium", "source_module": "manufacturing", "subject_id": "plant-001", "message": "EWMA quality drift detected on battery installation stage", "is_read": False},
        ],
        "recommendations": recommendations,
        "audit_logs": [{"id": "audit-001", "action": "seed_demo_data", "resource_type": "system", "created_at": generated_at, "metadata": {"seed": seed}}],
    }


store = LocalStore()

