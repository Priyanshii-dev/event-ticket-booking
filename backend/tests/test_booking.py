"""Booking tickets: validation, seat accounting, price snapshot and the booking record."""

from datetime import timedelta
from decimal import Decimal

import pytest

from app.core.clock import utcnow


def book(client, headers, event_id, tickets):
    return client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)


def seats_left(client, headers, event_id) -> int:
    events = client.get("/api/events", headers=headers).json()
    return next(e["seats_available"] for e in events if e["id"] == event_id)


class TestSuccessfulBooking:
    def test_creates_a_confirmed_booking_with_the_total_price(
        self, client, user, user_headers, make_event
    ):
        event = make_event(ticket_price=Decimal("499.50"), seats_available=10)

        response = book(client, user_headers, event.id, 3)

        assert response.status_code == 201
        booking = response.json()
        assert booking["status"] == "confirmed"
        assert booking["tickets"] == 3
        assert booking["unit_price"] == 499.5
        assert booking["total_price"] == 1498.5
        assert booking["event"]["id"] == event.id
        assert booking["booked_at"]
        assert booking["can_cancel"] is True

    def test_reduces_seats_by_exactly_the_tickets_booked(self, client, user_headers, make_event):
        event = make_event(seats_available=10)

        book(client, user_headers, event.id, 4)

        assert seats_left(client, user_headers, event.id) == 6

    def test_the_last_seats_can_be_booked_and_the_event_sells_out(
        self, client, user_headers, make_event
    ):
        event = make_event(seats_available=2)

        assert book(client, user_headers, event.id, 2).status_code == 201

        sold_out = client.get("/api/events", headers=user_headers).json()[0]
        assert sold_out["seats_available"] == 0
        assert sold_out["is_sold_out"] is True

    def test_price_is_locked_in_when_the_ticket_price_changes_later(
        self, client, user_headers, admin_headers, make_event
    ):
        event = make_event(ticket_price=Decimal("100"))
        booking_id = book(client, user_headers, event.id, 2).json()["id"]

        client.put(f"/api/events/{event.id}", json={"ticket_price": "900"}, headers=admin_headers)

        mine = client.get("/api/bookings/me", headers=user_headers).json()
        assert mine[0]["id"] == booking_id
        assert mine[0]["total_price"] == 200


class TestRejectedBooking:
    @pytest.mark.parametrize("tickets", [0, -1, 1.5, "2", None, True])
    def test_ticket_count_must_be_a_whole_number_of_at_least_one(
        self, client, user_headers, make_event, tickets
    ):
        event = make_event(seats_available=10)

        response = book(client, user_headers, event.id, tickets)

        assert response.status_code == 422
        assert "tickets" in response.json()["detail"]
        assert seats_left(client, user_headers, event.id) == 10

    def test_more_tickets_than_seats_is_rejected_and_seats_do_not_change(
        self, client, user_headers, make_event
    ):
        event = make_event(seats_available=3)

        response = book(client, user_headers, event.id, 4)

        assert response.status_code == 409
        assert "3" in response.json()["detail"]
        assert seats_left(client, user_headers, event.id) == 3

    def test_sold_out_event_says_so(self, client, user_headers, make_event):
        event = make_event(seats_available=0)

        response = book(client, user_headers, event.id, 1)

        assert response.status_code == 409
        assert "sold out" in response.json()["detail"].lower()

    def test_past_events_cannot_be_booked(self, client, user_headers, make_event):
        event = make_event(starts_at=utcnow() - timedelta(minutes=1), seats_available=10)

        response = book(client, user_headers, event.id, 1)

        assert response.status_code == 409
        assert "already started" in response.json()["detail"]

    def test_unknown_event_returns_404(self, client, user_headers):
        assert book(client, user_headers, 9999, 1).status_code == 404

    def test_requires_authentication(self, client, make_event):
        response = client.post(f"/api/events/{make_event().id}/book", json={"tickets": 1})

        assert response.status_code == 401

    def test_two_users_cannot_oversell_the_last_seats(
        self, client, user_headers, other_user_headers, make_event
    ):
        event = make_event(seats_available=3)

        first = book(client, user_headers, event.id, 2)
        second = book(client, other_user_headers, event.id, 2)

        assert (first.status_code, second.status_code) == (201, 409)
        assert seats_left(client, user_headers, event.id) == 1


class TestMyBookings:
    def test_lists_only_my_bookings_newest_first(
        self, client, user_headers, other_user_headers, make_event
    ):
        first, second = make_event(), make_event()
        book(client, user_headers, first.id, 1)
        book(client, other_user_headers, first.id, 1)
        book(client, user_headers, second.id, 2)

        response = client.get("/api/bookings/me", headers=user_headers)

        assert response.status_code == 200
        mine = response.json()
        assert [b["event"]["id"] for b in mine] == [second.id, first.id]
        assert [b["tickets"] for b in mine] == [2, 1]

    def test_is_empty_for_a_user_with_no_bookings(self, client, user_headers):
        assert client.get("/api/bookings/me", headers=user_headers).json() == []

    def test_requires_authentication(self, client):
        assert client.get("/api/bookings/me").status_code == 401
