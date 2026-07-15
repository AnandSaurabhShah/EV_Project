from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

FEATURES = ["cycles", "temperature_c", "depth_of_discharge", "fast_charge_ratio"]


def registry_dir() -> Path:
    root = Path(__file__).resolve().parents[1] / "model_registry"
    root.mkdir(parents=True, exist_ok=True)
    return root


def synthetic_training_rows(seed: int = 4317, rows: int = 900) -> list[dict[str, Any]]:
    rng = np.random.default_rng(seed)
    output = []
    for _ in range(rows):
        cycles = int(rng.integers(40, 1400))
        temp = float(rng.uniform(18, 52))
        dod = float(rng.uniform(0.25, 0.96))
        fast = float(rng.uniform(0.0, 0.9))
        soh = 100 - (0.00018 * np.exp((temp - 25) / 22) + 0.00011 * cycles * dod**2 + 0.00011 * cycles * dod**2 * (1 + fast * 1.8)) * 100
        output.append({"cycles": cycles, "temperature_c": temp, "depth_of_discharge": dod, "fast_charge_ratio": fast, "soh": float(max(60, soh))})
    return output


def train_local_models(rows: list[dict[str, Any]]) -> dict[str, Any]:
    x = np.array([[row[name] for name in FEATURES] for row in rows], dtype=float)
    y = np.array([row["soh"] for row in rows], dtype=float)
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=4317)
    try:
        from xgboost import XGBRegressor

        battery = XGBRegressor(
            n_estimators=120,
            max_depth=3,
            learning_rate=0.08,
            subsample=0.95,
            colsample_bytree=0.95,
            random_state=4317,
            objective="reg:squarederror",
        )
    except Exception:
        battery = RandomForestRegressor(n_estimators=120, random_state=4317, min_samples_leaf=2)
    battery.fit(x_train, y_train)
    pred = battery.predict(x_test)
    anomaly = IsolationForest(random_state=4317, contamination=0.08)
    anomaly.fit(x_train)
    metrics = {"battery_mae": float(mean_absolute_error(y_test, pred)), "rows": len(rows), "feature_schema": FEATURES}
    try:
        import joblib

        joblib.dump(battery, registry_dir() / "battery_degradation.joblib")
        joblib.dump(anomaly, registry_dir() / "anomaly_detector.joblib")
    except Exception:
        metrics["artifact_warning"] = "joblib unavailable; metadata written only"
    (registry_dir() / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    (registry_dir() / "model_card.json").write_text(
        json.dumps({"version": "local-v1", "seed": 4317, "models": ["battery_degradation", "anomaly_detector", "supplier_scorer", "charging_optimizer"], "open_source_only": True}, indent=2),
        encoding="utf-8",
    )
    return metrics


def evaluate_registry(max_battery_mae: float = 1.2) -> dict[str, Any]:
    metrics_path = registry_dir() / "metrics.json"
    if not metrics_path.exists():
        raise FileNotFoundError("Run train_models before evaluate_models")
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    passed = metrics["battery_mae"] <= max_battery_mae and metrics["feature_schema"] == FEATURES
    result = {"passed": passed, "thresholds": {"battery_mae": max_battery_mae}, "metrics": metrics}
    (registry_dir() / "evaluation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    if not passed:
        raise RuntimeError(f"Model gates failed: {result}")
    return result


def supplier_score(supplier: dict[str, float]) -> float:
    return round(
        supplier["quality_score"] * 0.35
        + supplier["esg_score"] * 0.2
        + supplier["financial_health_score"] * 0.25
        + (1 - supplier["political_risk_score"]) * 0.2,
        6,
    )
