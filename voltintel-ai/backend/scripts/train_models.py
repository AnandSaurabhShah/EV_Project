from __future__ import annotations

import json
from pathlib import Path

from analytics.models import synthetic_training_rows, train_local_models


def main() -> None:
    data_path = Path(__file__).resolve().parents[1] / "local_data" / "training_data.json"
    rows = json.loads(data_path.read_text(encoding="utf-8")) if data_path.exists() else synthetic_training_rows()
    metrics = train_local_models(rows)
    print(f"Trained local models: {metrics}")


if __name__ == "__main__":
    main()

