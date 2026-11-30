import os
from pathlib import Path

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
ROOT_ENV_LOCAL_FILE = Path(__file__).resolve().parents[2] / ".env.local"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(BACKEND_ENV_FILE, ROOT_ENV_LOCAL_FILE),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    API_PREFIX: str = "/api"
    DEBUG: bool = False

    DATABASE_URL: str | None = None
    DATABASE_URL_UNPOOLED: str | None = None

    ALLOWED_ORIGINS: str = ""

    OPENAI_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.8-flash"
    IMAGE_PROVIDER: str = "gemini"
    IMAGE_MODEL: str = "gemini-2.5-flash-image"
    DEEPSEEK_API_KEY: str | None = None

    # Neon Object Storage (S3-compatible)
    AWS_ACCESS_KEY_ID: str | None = None
    AWS_SECRET_ACCESS_KEY: str | None = None
    AWS_ENDPOINT_URL_S3: str | None = None
    AWS_REGION: str = "us-east-1"
    NEON_STORAGE_BUCKET: str = "uploads"

    @field_validator("GEMINI_API_KEY", mode="before")
    @classmethod
    def strip_gemini_key(cls, value: str | None) -> str | None:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped or None
        return value

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug(cls, value: bool | str) -> bool | str:
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"release", "production", "prod"}:
                return False
            if normalized in {"debug", "development", "dev"}:
                return True
        return value

    @model_validator(mode="after")
    def populate_database_url(self) -> "Settings":
        if self.DATABASE_URL:
            if self.DATABASE_URL.startswith("postgres://"):
                self.DATABASE_URL = self.DATABASE_URL.replace("postgres://", "postgresql://", 1)
            return self

        db_user = os.getenv("DB_USER")
        db_password = os.getenv("DB_PASSWORD")
        db_host = os.getenv("DB_HOST")
        db_port = os.getenv("DB_PORT")
        db_name = os.getenv("DB_NAME")

        if all([db_user, db_password, db_host, db_port, db_name]):
            self.DATABASE_URL = (
                f"postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
            )
            return self

        raise ValueError(
            "DATABASE_URL must be set directly or provided via DB_USER, DB_PASSWORD, "
            "DB_HOST, DB_PORT, and DB_NAME."
        )

    @property
    def allowed_origins(self) -> list[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.ALLOWED_ORIGINS.split(",")
            if origin.strip()
        ]
        if not origins:
            return [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
            ]
        return origins


settings = Settings()
