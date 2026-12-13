from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import dotenv_values

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"


def _as_bool(raw: str | None) -> bool:
    return raw is not None and raw.strip().lower() in {"1", "true", "yes", "on"}


def _normalise_database_url(url: str) -> str:
    """Hosting providers hand out `postgres://`; SQLAlchemy + psycopg 3 want `postgresql+psycopg://`."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix) :]
    return url


def _require(env: dict[str, str | None], name: str) -> str:
    raw = env.get(name)
    if raw is None or not raw.strip():
        raise ValueError(f"{name} must be set.")
    return raw.strip()


def _optional(env: dict[str, str | None], name: str) -> str | None:
    raw = env.get(name)
    return raw.strip() if raw and raw.strip() else None


@dataclass(frozen=True, slots=True)
class Settings:
    """Immutable configuration loaded explicitly from the .env file."""

    jwt_secret: str
    database_url: str
    jwt_algorithm: str
    access_token_minutes: int
    cors_origins: tuple[str, ...]
    admin_email: str | None
    admin_password: str | None
    admin_name: str
    seed_demo_data: bool

    @classmethod
    def from_env(cls) -> Settings:
        env: dict[str, str | None] = {**os.environ, **dotenv_values(ENV_FILE)}
        jwt_secret = _require(env, "JWT_SECRET")
        database_url = _normalise_database_url(_require(env, "DATABASE_URL"))
        jwt_algorithm = _require(env, "JWT_ALGORITHM")
        access_token_minutes = int(_require(env, "ACCESS_TOKEN_MINUTES"))
        origins = env.get("CORS_ORIGINS")
        admin_name = _require(env, "ADMIN_NAME")
        return cls(
            jwt_secret=jwt_secret,
            database_url=database_url,
            jwt_algorithm=jwt_algorithm,
            access_token_minutes=access_token_minutes,
            cors_origins=tuple(o.strip() for o in origins.split(",") if o.strip())
            if origins
            else (),
            admin_email=_optional(env, "ADMIN_EMAIL"),
            admin_password=_optional(env, "ADMIN_PASSWORD"),
            admin_name=admin_name,
            seed_demo_data=_as_bool(env.get("SEED_DEMO_DATA")),
        )
