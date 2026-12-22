from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    MODEL_DIR: str = "models"
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    ENV: str = "development"

    @property
    def allowed_origins_list(self) -> list[str]:
        origins = [url.strip().rstrip("/") for url in self.ALLOWED_ORIGINS.split(",") if url.strip()]
        for origin in origins:
            url = urlsplit(origin)
            if (
                not url.hostname or "*" in origin or url.username is not None
                or url.path or url.query or url.fragment
                or url.scheme not in {"https", "http"}
                or (self.ENV == "production" and url.scheme != "https")
            ):
                raise ValueError("ALLOWED_ORIGINS requires exact origins with HTTPS in production.")
        if not origins:
            raise ValueError("Configure at least one frontend origin.")
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
