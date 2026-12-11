"""Application settings, read once from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DATABASE_URL = f"sqlite:///{(BACKEND_DIR / 'ticket_booking.db').as_posix()}"
DEV_JWT_SECRET = "dev-only-secret-change-me-before-deploying-0123456789"


def _as_bool(raw: str | None, default: bool) -> bool:
    return default if raw is None else raw.strip().lower() in {"1", "true", "yes", "on"}


def _normalise_database_url(url: str) -> str:
    """Hosting providers hand out `postgres://`; SQLAlchemy + psycopg 3 want `postgresql+psycopg://`."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix) :]
    return url


@dataclass(frozen=True, slots=True)
class Settings:
    """Immutable configuration. Defaults give a zero-setup local run on SQLite."""

    database_url: str = DEFAULT_DATABASE_URL
    jwt_secret: str = DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60 * 12
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")
    admin_email: str | None = "admin@example.com"
    admin_password: str | None = "Admin@12345"
    admin_name: str = "Box Office Admin"
    seed_demo_data: bool = True

    @classmethod
    def from_env(cls) -> Settings:
        defaults = cls()
        origins = os.getenv("CORS_ORIGINS")
        return cls(
            database_url=_normalise_database_url(os.getenv("DATABASE_URL", defaults.database_url)),
            jwt_secret=os.getenv("JWT_SECRET", defaults.jwt_secret),
            access_token_minutes=int(
                os.getenv("ACCESS_TOKEN_MINUTES", defaults.access_token_minutes)
            ),
            cors_origins=tuple(o.strip() for o in origins.split(",") if o.strip())
            if origins
            else defaults.cors_origins,
            admin_email=os.getenv("ADMIN_EMAIL", defaults.admin_email) or None,
            admin_password=os.getenv("ADMIN_PASSWORD", defaults.admin_password) or None,
            admin_name=os.getenv("ADMIN_NAME", defaults.admin_name),
            seed_demo_data=_as_bool(os.getenv("SEED_DEMO_DATA"), defaults.seed_demo_data),
        )
