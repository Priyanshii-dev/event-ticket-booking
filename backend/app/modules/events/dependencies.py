"""Event dependencies."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Query

from app.core.dependencies import DbSession
from app.modules.events.schemas import EventSearchParams
from app.modules.events.service import EventService


def get_event_service(db: DbSession) -> EventService:
    return EventService(db)


EventServiceDep = Annotated[EventService, Depends(get_event_service)]
SearchParams = Annotated[EventSearchParams, Query()]
