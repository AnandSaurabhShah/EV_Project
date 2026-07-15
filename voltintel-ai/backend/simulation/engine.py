from __future__ import annotations

import asyncio
import random
from dataclasses import dataclass

from data_store import battery_soh, now_iso, store


@dataclass
class SimulationEngine:
    seed: int = 4317
    speed_multiplier: int = 12
    running: bool = True

    async def tick(self) -> dict:
        rng = random.Random(self.seed + int(asyncio.get_running_loop().time()))
        state = store.load()
        if state["meta"].get("simulation_status") == "paused":
            return {"status": "paused", "at": now_iso()}
        vehicle = rng.choice(state["vehicles"])
        vehicle["soc"] = round(max(4, min(100, vehicle["soc"] + rng.uniform(-2.5, 1.4))), 1)
        vehicle["temperature_c"] = round(max(18, min(58, vehicle["temperature_c"] + rng.uniform(-0.8, 0.9))), 1)
        vehicle["soh"], vehicle["dominant_degradation_term"] = battery_soh(int((100 - vehicle["soh"]) * 42), vehicle["temperature_c"], 0.74, 0.34)
        vehicle["risk_score"] = round(max(0.02, min(0.99, vehicle["risk_score"] + rng.uniform(-0.012, 0.018))), 3)
        state["digital_twin_snapshots"].append({"digital_twin_id": f"twin-{vehicle['id'].split('-')[-1]}", "vehicle_id": vehicle["id"], "captured_at": now_iso(), "state": {"soc": vehicle["soc"], "risk_score": vehicle["risk_score"]}})
        state["meta"]["last_tick_at"] = now_iso()
        store.save(state)
        return {"status": "running", "vehicle_id": vehicle["id"], "risk_score": vehicle["risk_score"]}

    async def run(self) -> None:
        while self.running:
            result = await self.tick()
            print(result)
            await asyncio.sleep(max(0.2, 5 / self.speed_multiplier))

