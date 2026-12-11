"""Feature modules. Each owns its models, schemas, service, dependencies and router."""

from fastapi import FastAPI

# Importing the models here guarantees every table is registered before `create_all`.
from app.modules.auth import models as _auth_models  # noqa: F401
from app.modules.auth.router import router as auth_router
from app.modules.bookings import models as _booking_models  # noqa: F401
from app.modules.bookings.router import router as bookings_router
from app.modules.events import models as _event_models  # noqa: F401
from app.modules.events.router import router as events_router


def register_modules(app: FastAPI) -> None:
    app.include_router(auth_router)
    app.include_router(events_router)
    app.include_router(bookings_router)
