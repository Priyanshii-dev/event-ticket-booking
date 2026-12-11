"""Guards that only fire when two requests collide. Each test stages the collision deliberately."""

import pytest
from sqlalchemy import update

from app.core.errors import ConflictError
from app.modules.auth.models import Role
from app.modules.auth.schemas import RegisterRequest
from app.modules.auth.service import AuthService
from app.modules.bookings.models import Booking, BookingStatus
from app.modules.bookings.service import BookingService
from app.modules.events.models import Event
from app.modules.events.schemas import EventCreate, EventUpdate
from app.modules.events.service import EventService
from tests.conftest import TEST_SETTINGS


def test_two_simultaneous_signups_with_one_email_yield_a_clean_conflict(db, monkeypatch, make_user):
    existing = make_user(Role.USER)
    service = AuthService(db, TEST_SETTINGS)
    # Both requests passed the "is the email free?" check before either committed.
    monkeypatch.setattr(service, "_find_by_email", lambda _email: None)
    request = RegisterRequest(name="Clone", email=existing.email, password="Password123")

    with pytest.raises(ConflictError, match="already exists"):
        service.register(request)


def test_two_simultaneous_event_creations_with_one_code_yield_a_clean_conflict(
    db, monkeypatch, make_event
):
    existing = make_event(code="SAME-CODE")
    service = EventService(db)
    monkeypatch.setattr(service, "_ensure_code_is_free", lambda *_args, **_kwargs: None)
    payload = EventCreate(
        code=existing.code,
        name="Duplicate",
        venue="Anywhere",
        category="concert",
        starts_at=existing.starts_at,
        ticket_price=10,
        seats_available=5,
    )

    with pytest.raises(ConflictError, match="SAME-CODE"):
        service.create(payload)


def test_seats_taken_between_the_check_and_the_update_are_not_oversold(db, app, user, make_event):
    event = make_event(seats_available=5)
    db.get(Event, event.id)  # this session now holds a stale "5 seats" view of the event
    with app.state.session_factory() as rival:
        rival.execute(update(Event).where(Event.id == event.id).values(seats_available=1))
        rival.commit()

    with pytest.raises(ConflictError, match="just taken"):
        BookingService(db).book(user, event.id, 3)

    db.expire_all()
    assert db.get(Event, event.id).seats_available == 1


def test_a_double_click_on_cancel_returns_the_seats_only_once(db, app, user, make_event):
    event = make_event(seats_available=10)
    booking = BookingService(db).book(user, event.id, 4)
    db.get(Booking, booking.id)  # stale view: still "confirmed"
    with app.state.session_factory() as rival:
        rival.execute(
            update(Booking).where(Booking.id == booking.id).values(status=BookingStatus.CANCELLED)
        )
        rival.commit()

    with pytest.raises(ConflictError, match="already cancelled"):
        BookingService(db).cancel(user, booking.id)

    db.expire_all()
    assert db.get(Event, event.id).seats_available == 6  # not restored a second time


def test_an_update_may_not_blank_out_a_field(client, admin_headers, make_event):
    event = make_event()

    response = client.put(f"/api/events/{event.id}", json={"name": None}, headers=admin_headers)

    assert response.status_code == 422
    assert "name cannot be empty" in response.json()["detail"]


def test_event_update_model_accepts_an_empty_payload():
    assert EventUpdate().model_fields_set == set()
