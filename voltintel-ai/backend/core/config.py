from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from pydantic import BaseModel
import os


class Settings(BaseModel):
    app_name: str = "VoltIntel AI"
    api_prefix: str = "/api/v1"
    secret_key: str = os.getenv("VOLTINTEL_SECRET_KEY", "local-dev-change-me")
    access_token_minutes: int = 15
    data_dir: Path = Path(os.getenv("VOLTINTEL_DATA_DIR", "local_data"))
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://voltintel:voltintel@localhost:5432/voltintel_ai",
    )
    copilot_llm_enabled: bool = False


@lru_cache
def get_settings() -> Settings:
    return Settings()

