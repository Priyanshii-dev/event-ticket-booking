"""Event CRUD, access control and the unique event-code rule."""

from datetime import timedelta

import pytest

from app.core.clock import utcnow


def event_payload(**overrides) -> dict:
    payload = {
        "code": "RAGA-2027",
        "name": "Raga Nights",
        "venue": "Sabarmati Riverfront",
        "category": "concert",
        "starts_at": (utcnow() + timedelta(days=30)).isoformat(),
        "ticket_price": "1250.50",
        "seats_available": 120,
    }
    return {**payload, **overrides}


class TestCreateEvent:
    def test_admin_creates_an_event(self, client, admin_headers):
        response = client.post("/api/events", json=event_payload(), headers=admin_headers)

        assert response.status_code == 201
        body = response.json()
        assert body["id"]
        assert body["code"] == "RAGA-2027"
        assert body["ticket_price"] == 1250.5
        assert body["seats_available"] == 120
        assert body["is_sold_out"] is False
        assert body["has_started"] is False

    def test_event_code_is_normalised_to_upper_case(self, client, admin_headers):
        response = client.post(
            "/api/events", json=event_payload(code=" raga-2027 "), headers=admin_headers
        )

        assert response.json()["code"] == "RAGA-2027"

    def test_regular_user_is_forbidden(self, client, user_headers):
        response = client.post("/api/events", json=event_payload(), headers=user_headers)

        assert response.status_code == 403

    def test_anonymous_request_is_unauthorised(self, client):
        assert client.post("/api/events", json=event_payload()).status_code == 401

    def test_duplicate_event_code_is_rejected_with_a_clear_error(self, client, admin_headers):
        client.post("/api/events", json=event_payload(), headers=admin_headers)

        response = client.post(
            "/api/events", json=event_payload(code="raga-2027", name="Other"), headers=admin_headers
        )

        assert response.status_code == 409
        assert "RAGA-2027" in response.json()["detail"]
        assert "already" in response.json()["detail"]

    @pytest.mark.parametrize(
        "overrides",
        [
            {"code": "A B"},
            {"name": ""},
            {"category": "bake-sale"},
            {"ticket_price": "-1"},
            {"ticket_price": "10.999"},
            {"seats_available": -1},
            {"seats_available": 1.5},
            {"starts_at": "2030-01-01T10:00:00"},  # no timezone
            {"starts_at": "2001-01-01T10:00:00Z"},  # in the past
        ],
    )
    def test_invalid_payloads_are_rejected(self, client, admin_headers, overrides):
        response = client.post(
            "/api/events", json=event_payload(**overrides), headers=admin_headers
        )

        assert response.status_code == 422
        assert response.json()["detail"]


class TestListEvents:
    def test_returns_upcoming_events_soonest_first_and_hides_past_ones(
        self, client, user_headers, make_event
    ):
        later = make_event(name="Later", starts_at=utcnow() + timedelta(days=9))
        sooner = make_event(name="Sooner", starts_at=utcnow() + timedelta(days=2))
        make_event(name="Gone", starts_at=utcnow() - timedelta(hours=1))

        response = client.get("/api/events", headers=user_headers)

        assert response.status_code == 200
        assert [e["id"] for e in response.json()] == [sooner.id, later.id]

    def test_requires_authentication(self, client):
        assert client.get("/api/events").status_code == 401


class TestUpdateEvent:
    def test_admin_updates_event_details(self, client, admin_headers, make_event):
        event = make_event()

        response = client.put(
            f"/api/events/{event.id}",
            json={"name": "Renamed", "ticket_price": "99.00"},
            headers=admin_headers,
        )

        assert response.status_code == 200
        assert response.json()["name"] == "Renamed"
        assert response.json()["ticket_price"] == 99
        assert response.json()["venue"] == "Test Arena"  # untouched fields stay as they were

    def test_keeping_its_own_code_is_not_a_duplicate(self, client, admin_headers, make_event):
        event = make_event(code="KEEP-1")

        response = client.put(
            f"/api/events/{event.id}", json={"code": "keep-1"}, headers=admin_headers
        )

        assert response.status_code == 200

    def test_taking_another_events_code_is_rejected(self, client, admin_headers, make_event):
        make_event(code="TAKEN-1")
        event = make_event(code="MINE-1")

        response = client.put(
            f"/api/events/{event.id}", json={"code": "taken-1"}, headers=admin_headers
        )

        assert response.status_code == 409
        assert "TAKEN-1" in response.json()["detail"]

    def test_unknown_event_returns_404(self, client, admin_headers):
        response = client.put("/api/events/9999", json={"name": "x" * 3}, headers=admin_headers)

        assert response.status_code == 404

    def test_regular_user_is_forbidden(self, client, user_headers, make_event):
        response = client.put(
            f"/api/events/{make_event().id}", json={"name": "Hacked"}, headers=user_headers
        )

        assert response.status_code == 403


class TestDeleteEvent:
    def test_admin_deletes_an_event(self, client, admin_headers, user_headers, make_event):
        event = make_event()

        assert client.delete(f"/api/events/{event.id}", headers=admin_headers).status_code == 204
        assert client.get("/api/events", headers=user_headers).json() == []

    def test_regular_user_is_forbidden(self, client, user_headers, make_event):
        response = client.delete(f"/api/events/{make_event().id}", headers=user_headers)

        assert response.status_code == 403

    def test_unknown_event_returns_404(self, client, admin_headers):
        assert client.delete("/api/events/9999", headers=admin_headers).status_code == 404


class TestAddSeats:
    def test_admin_adds_seats(self, client, admin_headers, make_event):
        event = make_event(seats_available=0)

        response = client.post(
            f"/api/events/{event.id}/add-seats", json={"seats": 50}, headers=admin_headers
        )

        assert response.status_code == 200
        assert response.json()["seats_available"] == 50
        assert response.json()["is_sold_out"] is False

    @pytest.mark.parametrize("seats", [0, -5, 2.5, "10"])
    def test_rejects_anything_but_a_positive_whole_number(
        self, client, admin_headers, make_event, seats
    ):
        event = make_event(seats_available=10)

        response = client.post(
            f"/api/events/{event.id}/add-seats", json={"seats": seats}, headers=admin_headers
        )

        assert response.status_code == 422

    def test_regular_user_is_forbidden(self, client, user_headers, make_event):
        response = client.post(
            f"/api/events/{make_event().id}/add-seats", json={"seats": 5}, headers=user_headers
        )

        assert response.status_code == 403
