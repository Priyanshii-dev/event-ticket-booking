"""Application factory. Run with: uvicorn app.main:create_app --factory --reload"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings
from app.core.database import Base, build_engine, build_session_factory
from app.core.errors import register_exception_handlers
from app.migrations import migrate_legacy_enum_values
from app.modules import register_modules
from app.seed import seed_database


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    engine = build_engine(settings.database_url)
    session_factory = build_session_factory(engine)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        Base.metadata.create_all(engine)
        migrate_legacy_enum_values(engine)
        with session_factory() as session:
            seed_database(session, settings)
        yield
        engine.dispose()

    app = FastAPI(title="Event Ticket Booking API", version="1.0.0", lifespan=lifespan)
    app.state.settings = settings
    app.state.session_factory = session_factory

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_exception_handlers(app)
    register_modules(app)

    @app.get("/api/health", tags=["system"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
