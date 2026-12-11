"""Event request/response contracts and search filters."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import (
    AwareDatetime,
    BaseModel,
    Field,
    PlainSerializer,
    StrictInt,
    StringConstraints,
    computed_field,
    field_validator,
    model_validator,
)

from app.core.clock import utcnow
from app.core.schemas import ORMModel
from app.modules.events.models import Category

# Prices live in the database as exact decimals and travel over JSON as plain numbers.
Money = Annotated[
    Decimal,
    Field(ge=0, max_digits=10, decimal_places=2),
    PlainSerializer(float, return_type=float, when_used="json"),
]
EventCode = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z0-9][A-Za-z0-9-]{2,31}$"
    ),
]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
WholeNumber = Annotated[StrictInt, Field(ge=0)]


class EventCreate(BaseModel):
    code: EventCode
    name: Title
    venue: Title
    category: Category
    starts_at: AwareDatetime
    ticket_price: Money
    seats_available: WholeNumber

    @field_validator("starts_at")
    @classmethod
    def _must_be_in_the_future(cls, value: datetime) -> datetime:
        if value <= utcnow():
            raise ValueError("Event date and time must be in the future.")
        return value


class EventUpdate(BaseModel):
    """Partial update: send only the fields that change. Seats are changed via add-seats."""

    code: EventCode | None = None
    name: Title | None = None
    venue: Title | None = None
    category: Category | None = None
    starts_at: AwareDatetime | None = None
    ticket_price: Money | None = None

    @model_validator(mode="after")
    def _sent_fields_must_have_values(self) -> EventUpdate:
        blank = [name for name in self.model_fields_set if getattr(self, name) is None]
        if blank:
            raise ValueError(f"{', '.join(sorted(blank))} cannot be empty.")
        return self


class AddSeatsRequest(BaseModel):
    seats: Annotated[StrictInt, Field(ge=1)]


class EventOut(ORMModel):
    id: int
    code: str
    name: str
    venue: str
    category: Category
    starts_at: datetime
    ticket_price: Money
    seats_available: int

    @computed_field
    @property
    def has_started(self) -> bool:
        return self.starts_at <= utcnow()

    @computed_field
    @property
    def is_sold_out(self) -> bool:
        return self.seats_available == 0


class EventSearchParams(BaseModel):
    """Query-string filters; every provided filter must match (logical AND)."""

    q: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=100)] = None
    category: Category | None = None
    date_from: AwareDatetime | None = None
    date_to: AwareDatetime | None = None
    min_price: Annotated[Decimal | None, Field(ge=0)] = None
    max_price: Annotated[Decimal | None, Field(ge=0)] = None
    upcoming_only: bool = True

    @model_validator(mode="after")
    def _ranges_must_be_ordered(self) -> EventSearchParams:
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("date_from must not be after date_to.")
        prices = (self.min_price, self.max_price)
        if None not in prices and self.min_price > self.max_price:
            raise ValueError("min_price must not be greater than max_price.")
        return self
