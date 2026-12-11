"""Event model and its category vocabulary."""

from __future__ import annotations

import enum
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.clock import utcnow
from app.core.database import Base, UTCDateTime, enum_column

if TYPE_CHECKING:
    from app.modules.bookings.models import Booking


class Category(enum.StrEnum):
    CONCERT = "concert"
    CONFERENCE = "conference"
    SPORTS = "sports"
    THEATRE = "theatre"
    COMEDY = "comedy"
    FESTIVAL = "festival"


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint("seats_available >= 0", name="ck_events_seats_non_negative"),
        CheckConstraint("ticket_price >= 0", name="ck_events_price_non_negative"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    venue: Mapped[str] = mapped_column(String(120))
    category: Mapped[Category] = mapped_column(enum_column(Category), index=True)
    starts_at: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    ticket_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    seats_available: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    bookings: Mapped[list[Booking]] = relationship(
        back_populates="event", cascade="all, delete-orphan", passive_deletes=True
    )
