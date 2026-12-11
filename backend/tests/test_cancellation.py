"""Cancelling bookings: ownership, timing, seat restoration and idempotency rules."""

from datetime import timedelta

from app.core.clock import utcnow
from app.modules.events.models import Event


def book(client, headers, event_id, tickets=2) -> dict:
    response = client.post(
        f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers
    )
    assert response.status_code == 201, response.text
    return response.json()


def cancel(client, headers, booking_id):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)


def seats_left(client, headers, event_id) -> int:
    events = client.get("/api/events", headers=headers).json()
    return next(e["seats_available"] for e in events if e["id"] == event_id)


def test_owner_cancels_and_the_tickets_return_to_the_event(client, user_headers, make_event):
    event = make_event(seats_available=10)
    booking = book(client, user_headers, event.id, 4)
    assert seats_left(client, user_headers, event.id) == 6

    response = cancel(client, user_headers, booking["id"])

    assert response.status_code == 200
    cancelled = response.json()
    assert cancelled["status"] == "cancelled"
    assert cancelled["cancelled_at"]
    assert cancelled["can_cancel"] is False
    assert seats_left(client, user_headers, event.id) == 10


def test_cancelled_bookings_stay_in_my_history(client, user_headers, make_event):
    booking = book(client, user_headers, make_event().id)

    cancel(client, user_headers, booking["id"])

    mine = client.get("/api/bookings/me", headers=user_headers).json()
    assert [b["status"] for b in mine] == ["cancelled"]


def test_a_booking_cannot_be_cancelled_twice_and_seats_are_returned_once(
    client, user_headers, make_event
):
    event = make_event(seats_available=10)
    booking = book(client, user_headers, event.id, 3)
    cancel(client, user_headers, booking["id"])

    again = cancel(client, user_headers, booking["id"])

    assert again.status_code == 409
    assert "already cancelled" in again.json()["detail"]
    assert seats_left(client, user_headers, event.id) == 10


def test_only_the_user_who_booked_can_cancel(
    client, user_headers, other_user_headers, admin_headers, make_event
):
    event = make_event(seats_available=10)
    booking = book(client, user_headers, event.id, 2)

    for intruder in (other_user_headers, admin_headers):
        response = cancel(client, intruder, booking["id"])
        assert response.status_code == 403

    assert seats_left(client, user_headers, event.id) == 8


def test_cannot_cancel_once_the_event_has_started(client, db, user_headers, make_event):
    event = make_event(seats_available=10)
    booking = book(client, user_headers, event.id, 2)
    stored = db.get(Event, event.id)
    stored.starts_at = utcnow() - timedelta(minutes=5)
    db.commit()

    response = cancel(client, user_headers, booking["id"])

    assert response.status_code == 409
    assert "already started" in response.json()["detail"]
    mine = client.get("/api/bookings/me", headers=user_headers).json()
    assert mine[0]["status"] == "confirmed"
    assert mine[0]["can_cancel"] is False


def test_unknown_booking_returns_404(client, user_headers):
    assert cancel(client, user_headers, 9999).status_code == 404


def test_requires_authentication(client):
    assert client.post("/api/bookings/1/cancel").status_code == 401
