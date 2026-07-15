from __future__ import annotations

from data_store import store


def main() -> None:
    state = store.reset()
    print(f"Seeded VoltIntel demo data: {len(state['vehicles'])} vehicles, {len(state['users'])} users, {len(state['suppliers'])} suppliers")


if __name__ == "__main__":
    main()

