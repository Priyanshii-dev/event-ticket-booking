"""Booking request/response contracts."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, Field, StrictInt, computed_field

from app.core.clock import utcnow
from app.core.schemas import ORMModel
from app.modules.bookings.models import BookingStatus
from app.modules.events.schemas import EventOut, Money


class BookRequest(BaseModel):
    tickets: Annotated[StrictInt, Field(ge=1)]


class BookingOut(ORMModel):
    id: int
    event: EventOut
    tickets: int
    unit_price: Money
    total_price: Money
    status: BookingStatus
    booked_at: datetime
    cancelled_at: datetime | None

    @computed_field
    @property
    def can_cancel(self) -> bool:
        return self.status == BookingStatus.CONFIRMED and self.event.starts_at > utcnow()
