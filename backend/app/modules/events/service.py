"""Event business rules: unique codes, search, and atomic seat top-ups."""

from __future__ import annotations

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.errors import ConflictError, NotFoundError
from app.modules.events.models import Event
from app.modules.events.schemas import EventCreate, EventSearchParams, EventUpdate


class EventService:
    def __init__(self, db: Session) -> None:
        self._db = db

    def create(self, data: EventCreate) -> Event:
        self._ensure_code_is_free(data.code)
        event = Event(**data.model_dump())
        self._db.add(event)
        self._commit_unique(event.code)
        return event

    def get(self, event_id: int) -> Event:
        event = self._db.get(Event, event_id)
        if event is None:
            raise NotFoundError("Event not found.")
        return event

    def search(self, params: EventSearchParams) -> list[Event]:
        query = select(Event).order_by(Event.starts_at, Event.id)
        if params.upcoming_only:
            query = query.where(Event.starts_at > utcnow())
        if params.q:
            query = query.where(
                Event.name.icontains(params.q, autoescape=True)
                | Event.venue.icontains(params.q, autoescape=True)
                | Event.code.icontains(params.q, autoescape=True)
            )
        if params.category:
            query = query.where(Event.category == params.category)
        if params.date_from:
            query = query.where(Event.starts_at >= params.date_from)
        if params.date_to:
            query = query.where(Event.starts_at <= params.date_to)
        if params.min_price is not None:
            query = query.where(Event.ticket_price >= params.min_price)
        if params.max_price is not None:
            query = query.where(Event.ticket_price <= params.max_price)
        return list(self._db.scalars(query))

    def update(self, event_id: int, data: EventUpdate) -> Event:
        event = self.get(event_id)
        changes = data.model_dump(exclude_unset=True)
        if "code" in changes:
            self._ensure_code_is_free(changes["code"], excluding_id=event.id)
        for field, value in changes.items():
            setattr(event, field, value)
        self._commit_unique(changes.get("code", event.code))
        return event

    def delete(self, event_id: int) -> None:
        event = self.get(event_id)
        self._db.delete(event)  # bookings go with it (ON DELETE CASCADE)
        self._db.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        event = self.get(event_id)
        # Increment in SQL so two admins adding seats at once never overwrite each other.
        self._db.execute(
            update(Event)
            .where(Event.id == event.id)
            .values(seats_available=Event.seats_available + seats)
            .execution_options(synchronize_session=False)
        )
        self._db.commit()
        self._db.refresh(event)
        return event

    def _ensure_code_is_free(self, code: str, excluding_id: int | None = None) -> None:
        query = select(Event.id).where(Event.code == code)
        if excluding_id is not None:
            query = query.where(Event.id != excluding_id)
        if self._db.scalar(query) is not None:
            raise ConflictError(f"An event with code {code} already exists.")

    def _commit_unique(self, code: str) -> None:
        try:
            self._db.commit()
        except IntegrityError:  # lost a race with another request using the same code
            self._db.rollback()
            raise ConflictError(f"An event with code {code} already exists.") from None
