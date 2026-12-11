"""Booking rules: never oversell, snapshot the price, cancel only before the event starts."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.modules.auth.models import User
from app.modules.bookings.models import Booking, BookingStatus
from app.modules.events.models import Event

_CENTS = Decimal("0.01")


class BookingService:
    def __init__(self, db: Session) -> None:
        self._db = db

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        event = self._db.get(Event, event_id)
        if event is None:
            raise NotFoundError("Event not found.")
        if event.starts_at <= utcnow():
            raise ConflictError("This event has already started and can no longer be booked.")
        if event.seats_available == 0:
            raise ConflictError("This event is sold out.")
        if tickets > event.seats_available:
            left = event.seats_available
            raise ConflictError(f"Only {left} seat(s) left. Choose {left} or fewer.")

        # The WHERE clause is the real guard: it fails if another booking took the seats first.
        claimed = self._db.execute(
            update(Event)
            .where(Event.id == event.id, Event.seats_available >= tickets)
            .values(seats_available=Event.seats_available - tickets)
            .execution_options(synchronize_session=False)
        )
        if claimed.rowcount == 0:
            self._db.rollback()
            raise ConflictError("Those seats were just taken. Please refresh and try again.")

        booking = Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            unit_price=event.ticket_price,
            total_price=(event.ticket_price * tickets).quantize(_CENTS),
        )
        self._db.add(booking)
        self._db.commit()
        self._db.refresh(event)
        return booking

    def list_for_user(self, user: User) -> list[Booking]:
        query = (
            select(Booking)
            .where(Booking.user_id == user.id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self._db.scalars(query).unique())

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self._db.get(Booking, booking_id)
        if booking is None:
            raise NotFoundError("Booking not found.")
        if booking.user_id != user.id:
            raise ForbiddenError("You can only cancel your own bookings.")
        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("This booking is already cancelled.")
        now = utcnow()
        if booking.event.starts_at <= now:
            raise ConflictError(
                "This event has already started, so the booking can't be cancelled."
            )

        # Flip the status only if it is still confirmed, so a double click returns seats once.
        flipped = self._db.execute(
            update(Booking)
            .where(Booking.id == booking.id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED, cancelled_at=now)
            .execution_options(synchronize_session=False)
        )
        if flipped.rowcount == 0:
            self._db.rollback()
            raise ConflictError("This booking is already cancelled.")
        self._db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
            .execution_options(synchronize_session=False)
        )
        self._db.commit()
        self._db.refresh(booking)
        self._db.refresh(booking.event)
        return booking
