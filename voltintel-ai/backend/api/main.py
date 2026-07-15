from __future__ import annotations

import asyncio
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from agents.orchestrator import Orchestrator
from core.envelope import ok
from data_store import battery_soh, now_iso, store
from domain import ROLE_MODULES, ROLES, module_specs
from security.auth import create_token, current_user, require_module

app = FastAPI(title="VoltIntel AI Local API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):[0-9]+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
orchestrator = Orchestrator()


class LoginRequest(BaseModel):
    email: str
    password: str


class CopilotRequest(BaseModel):
    question: str = Field(min_length=3)


class SimulationControl(BaseModel):
    action: str
    speed_multiplier: int | None = Field(default=None, ge=1, le=100)


def dashboard_payload(state: dict[str, Any]) -> dict[str, Any]:
    vehicles = state["vehicles"]
    critical = [item for item in vehicles if item["risk_score"] >= 0.82]
    return {
        "kpis": [
            {"label": "Fleet availability", "value": f"{100 - len(critical) / len(vehicles) * 100:.1f}%", "trend": "+2.4%", "confidence": 0.91},
            {"label": "Average battery SOH", "value": f"{sum(v['soh'] for v in vehicles) / len(vehicles):.1f}%", "trend": "-0.3%", "confidence": 0.88},
            {"label": "Open AI actions", "value": len(state["recommendations"]), "trend": "+5", "confidence": 0.86},
            {"label": "Carbon intensity", "value": "0.41 kg/kWh", "trend": "-4.8%", "confidence": 0.84},
        ],
        "alerts": state["alerts"],
        "recommendations": state["recommendations"][:6],
        "simulation": state["meta"],
    }


def module_payload(slug: str, state: dict[str, Any]) -> dict[str, Any]:
    vehicles = sorted(state["vehicles"], key=lambda item: item["risk_score"], reverse=True)
    suppliers = sorted(
        state["suppliers"],
        key=lambda item: item["quality_score"] * 0.35 + item["esg_score"] * 0.2 + item["financial_health_score"] * 0.25 - item["political_risk_score"] * 0.2,
        reverse=True,
    )
    rec = orchestrator.analyze_module(slug, vehicles[0]["id"], vehicles[0]["risk_score"]).model_dump()
    common = {"module": slug, "generated_at": now_iso(), "recommendation": rec}
    mapping = {
        "dashboard": dashboard_payload(state),
        "fleet": {"vehicles": vehicles[:25], "fleets": state["fleets"], "utilization_avg": round(sum(v["utilization"] for v in vehicles) / len(vehicles), 3)},
        "digital-twin": {"twins": state["digital_twins"][:30], "flagged": state["digital_twins"][16], "replay_points": state["digital_twin_snapshots"][:120]},
        "battery": {"health": state["battery_health_snapshots"][-120:], "at_risk": vehicles[:12]},
        "maintenance": {"jobs": state["maintenance_jobs"], "predictions": [{"vehicle_id": v["id"], "probability": v["risk_score"], "component": "battery_pack"} for v in vehicles[:20]]},
        "electrification": {"candidates": vehicles[-12:], "roi_months": 31, "diesel_replacement_savings_usd": 420000},
        "procurement": {"ranked_suppliers": suppliers, "purchase_recommendations": [{"material": "cell", "supplier": suppliers[0]["name"], "quantity": 1400}]},
        "charging": {"stations": state["charging_stations"], "queue_minutes_avg": 18, "optimized_peak_kw": 1240},
        "manufacturing": {"plants": state["manufacturing"], "spc": [{"hour": i, "cpk": round(1.33 + (i % 5 - 2) * 0.03, 2)} for i in range(24)]},
        "supply-chain": {"nodes": suppliers, "edges": [{"source": suppliers[i]["id"], "target": suppliers[(i + 1) % len(suppliers)]["id"], "risk": suppliers[i]["political_risk_score"]} for i in range(len(suppliers))]},
        "carbon": {"records": state["carbon"], "forecast_kg": 1284000, "target_gap_kg": 94000},
        "sustainability": {"esg_score": 82, "renewable_mix": 0.46, "credits": 18000},
        "executive": {"brief": "Battery risk, supplier delay, and quality drift are linked in the guided demo path.", "decisions": state["recommendations"][:5]},
        "copilot": {"suggested_questions": ["Which vehicle is least efficient this week?", "What caused the battery risk?", "Which supplier should replace CobaltBridge?"]},
        "reports": {"available": ["Executive Brief", "Fleet Health", "Battery Risk", "Carbon Summary"], "formats": ["pdf", "csv", "xlsx"]},
        "simulation": {"status": state["meta"], "scenarios": ["battery-failure-in-progress", "supplier-disruption", "manufacturing-quality-drift"]},
        "admin": {"roles": state["roles"], "audit_logs": state["audit_logs"][-25:]},
        "settings": {"theme": "dark", "notifications": True, "simulation_speed": state["meta"]["speed_multiplier"]},
    }
    return common | mapping.get(slug, {})


@app.get("/health")
def health() -> dict[str, Any]:
    return ok({"status": "ok", "local_only": True, "external_ai": False})


@app.post("/api/v1/auth/login")
def login(payload: LoginRequest) -> dict[str, Any]:
    state = store.load()
    for user in state["users"]:
        if user["email"].lower() == payload.email.lower() and payload.password == user["password"]:
            token = create_token(user)
            state["audit_logs"].append({"id": f"audit-{len(state['audit_logs']) + 1:03d}", "action": "login", "resource_type": "user", "created_at": now_iso(), "metadata": {"email": user["email"]}})
            store.save(state)
            return ok({"access_token": token, "token_type": "bearer", "user": {k: user[k] for k in ["id", "email", "full_name", "role"]}, "modules": ROLE_MODULES[user["role"]]})
    raise HTTPException(status_code=401, detail="Invalid email or password")


@app.post("/api/v1/auth/demo-login")
def demo_login(role: str = "Fleet Manager") -> dict[str, Any]:
    state = store.load()
    selected_role = role if role in ROLES else "Fleet Manager"
    user = next(item for item in state["users"] if item["role"] == selected_role)
    return ok({"access_token": create_token(user), "token_type": "bearer", "user": {k: user[k] for k in ["id", "email", "full_name", "role"]}, "modules": ROLE_MODULES[user["role"]]})


@app.get("/api/v1/me")
def me(user: dict = Depends(current_user)) -> dict[str, Any]:
    return ok({"user": {k: user[k] for k in ["id", "email", "full_name", "role"]}, "modules": ROLE_MODULES[user["role"]]})


@app.get("/api/v1/modules")
def modules(user: dict = Depends(current_user)) -> dict[str, Any]:
    allowed = set(ROLE_MODULES[user["role"]])
    return ok([spec.__dict__ for spec in module_specs() if spec.slug in allowed])


@app.get("/api/v1/dashboard")
def dashboard(user: dict = Depends(require_module("dashboard"))) -> dict[str, Any]:
    return ok(module_payload("dashboard", store.load()), {"role": user["role"]})


for _slug, _name, _purpose in [(spec.slug, spec.name, spec.purpose) for spec in module_specs() if spec.slug != "dashboard"]:
    async def endpoint(slug: str = _slug, user: dict = Depends(require_module(_slug))) -> dict[str, Any]:
        return ok(module_payload(slug, store.load()), {"role": user["role"]})

    app.get(f"/api/v1/{_slug}", name=f"get_{_slug.replace('-', '_')}")(endpoint)


@app.get("/api/v1/digital-twin/{vehicle_id}/history")
def twin_history(vehicle_id: str, user: dict = Depends(require_module("digital-twin"))) -> dict[str, Any]:
    points = [item for item in store.load()["digital_twin_snapshots"] if item["vehicle_id"] == vehicle_id]
    return ok(points, {"vehicle_id": vehicle_id, "role": user["role"]})


@app.get("/api/v1/battery/{pack_id}/health")
def battery_health(pack_id: str, user: dict = Depends(require_module("battery"))) -> dict[str, Any]:
    points = [item for item in store.load()["battery_health_snapshots"] if item["battery_pack_id"] == pack_id]
    return ok(points, {"pack_id": pack_id, "role": user["role"]})


@app.post("/api/v1/ai/copilot/query")
def copilot(payload: CopilotRequest, user: dict = Depends(require_module("copilot"))) -> dict[str, Any]:
    state = store.load()
    recs = [orchestrator.analyze_module(item["module"], item["subject_id"], min(0.95, item["confidence"])) for item in state["recommendations"]]
    return ok(orchestrator.answer(payload.question, recs), {"role": user["role"]})


@app.post("/api/v1/simulation/control")
def simulation_control(payload: SimulationControl, user: dict = Depends(require_module("simulation"))) -> dict[str, Any]:
    state = store.load()
    if payload.action in {"pause", "resume", "restart"}:
        state["meta"]["simulation_status"] = "paused" if payload.action == "pause" else "running"
    if payload.speed_multiplier:
        state["meta"]["speed_multiplier"] = payload.speed_multiplier
    state["audit_logs"].append({"id": f"audit-{len(state['audit_logs']) + 1:03d}", "action": f"simulation_{payload.action}", "resource_type": "simulation", "created_at": now_iso(), "metadata": {"user": user["email"]}})
    store.save(state)
    return ok(state["meta"])


@app.post("/api/v1/simulation/inject")
def simulation_inject(event_type: str = "battery_overheat", user: dict = Depends(require_module("simulation"))) -> dict[str, Any]:
    state = store.load()
    vehicle = max(state["vehicles"], key=lambda item: item["risk_score"])
    vehicle["temperature_c"] += 3.5
    vehicle["soh"], vehicle["dominant_degradation_term"] = battery_soh(1200, vehicle["temperature_c"], 0.9, 0.8)
    vehicle["risk_score"] = min(0.99, vehicle["risk_score"] + 0.08)
    state["alerts"].insert(0, {"id": f"alert-{len(state['alerts']) + 1:03d}", "severity": "critical", "source_module": "simulation", "subject_id": vehicle["id"], "message": f"Injected {event_type} on {vehicle['vin']}", "is_read": False})
    store.save(state)
    return ok({"event_type": event_type, "vehicle": vehicle, "injected_by": user["email"]})


@app.post("/api/v1/reports/generate")
def generate_report(format: str = "csv", user: dict = Depends(require_module("reports"))) -> dict[str, Any]:
    reports_dir = Path(__file__).resolve().parents[1] / "local_data" / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    suffix = format if format in {"csv", "xlsx", "pdf"} else "csv"
    report_path = reports_dir / f"voltintel_report.{suffix}"
    if suffix == "csv":
        report_path.write_text("metric,value\nfleet_availability,94.7\nbattery_soh,87.2\n", encoding="utf-8")
    else:
        report_path.write_text("VoltIntel AI local report\nFleet availability: 94.7\nBattery SOH: 87.2\n", encoding="utf-8")
    return ok({"job_id": "local-report-001", "file": str(report_path), "download_url": f"/api/v1/reports/download/{report_path.name}", "generated_by": user["email"]})


@app.get("/api/v1/reports/download/{file_name}")
def download_report(file_name: str, user: dict = Depends(require_module("reports"))) -> FileResponse:
    path = Path(__file__).resolve().parents[1] / "local_data" / "reports" / file_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Report not found")
    return FileResponse(path)


@app.websocket("/ws/live")
async def live(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        for tick in range(600):
            state = store.load()
            await websocket.send_json({"type": "snapshot" if tick == 0 else "diff", "channel": "dashboard", "data": dashboard_payload(state), "sent_at": now_iso()})
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        return
