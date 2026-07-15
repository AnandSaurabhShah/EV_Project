from __future__ import annotations

from analytics.models import evaluate_registry


def main() -> None:
    result = evaluate_registry()
    print(f"Model gates passed: {result}")


if __name__ == "__main__":
    main()

