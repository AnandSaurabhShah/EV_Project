from __future__ import annotations

import asyncio

from simulation.engine import SimulationEngine


def main() -> None:
    asyncio.run(SimulationEngine().run())


if __name__ == "__main__":
    main()

