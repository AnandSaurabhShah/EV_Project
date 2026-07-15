from __future__ import annotations

import json
from pathlib import Path

from analytics.models import synthetic_training_rows


def main() -> None:
    path = Path(__file__).resolve().parents[1] / "local_data" / "training_data.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = synthetic_training_rows()
    path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"Generated {len(rows)} deterministic training rows at {path}")


if __name__ == "__main__":
    main()

