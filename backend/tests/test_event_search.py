"""Searching and filtering events."""

from datetime import timedelta
from decimal import Decimal

import pytest

from app.core.clock import utcnow
from app.modules.events.models import Category


@pytest.fixture
def catalogue(make_event):
    now = utcnow()
    return {
        "jazz": make_event(
            name="Jazz Under Stars",
            venue="Law Garden",
            category=Category.CONCERT,
            ticket_price=Decimal("800"),
            starts_at=now + timedelta(days=5),
        ),
        "devconf": make_event(
            name="DevConf India",
            venue="GIFT City",
            category=Category.CONFERENCE,
            ticket_price=Decimal("2500"),
            starts_at=now + timedelta(days=20),
        ),
        "derby": make_event(
            name="City Derby",
            venue="Narendra Modi Stadium",
            category=Category.SPORTS,
            ticket_price=Decimal("300"),
            starts_at=now + timedelta(days=40),
        ),
        "old": make_event(
            name="Retro Rewind",
            venue="Law Garden",
            category=Category.CONCERT,
            ticket_price=Decimal("100"),
            starts_at=now - timedelta(days=3),
        ),
    }


def search(client, headers, **params) -> list[str]:
    response = client.get("/api/events/search", params=params, headers=headers)
    assert response.status_code == 200, response.text
    return [event["name"] for event in response.json()]


def test_without_filters_returns_upcoming_events_only(client, user_headers, catalogue):
    assert search(client, user_headers) == ["Jazz Under Stars", "DevConf India", "City Derby"]


def test_upcoming_only_can_be_switched_off_to_include_past_events(client, user_headers, catalogue):
    assert "Retro Rewind" in search(client, user_headers, upcoming_only="false")


def test_text_matches_name_venue_or_code_case_insensitively(client, user_headers, catalogue):
    assert search(client, user_headers, q="jazz") == ["Jazz Under Stars"]
    assert search(client, user_headers, q="GIFT") == ["DevConf India"]
    assert search(client, user_headers, q="stadium") == ["City Derby"]


def test_percent_and_underscore_are_treated_literally(client, user_headers, catalogue):
    assert search(client, user_headers, q="%") == []
    assert search(client, user_headers, q="_") == []


def test_filters_by_category(client, user_headers, catalogue):
    assert search(client, user_headers, category="sports") == ["City Derby"]


def test_filters_by_price_range_inclusively(client, user_headers, catalogue):
    names = search(client, user_headers, min_price=300, max_price=800)

    assert names == ["Jazz Under Stars", "City Derby"]


def test_filters_by_date_range(client, user_headers, catalogue):
    start = (utcnow() + timedelta(days=10)).isoformat()
    end = (utcnow() + timedelta(days=30)).isoformat()

    assert search(client, user_headers, date_from=start, date_to=end) == ["DevConf India"]


def test_filters_combine_with_and(client, user_headers, catalogue):
    assert search(client, user_headers, q="law", category="concert") == ["Jazz Under Stars"]
    assert search(client, user_headers, q="law", category="sports") == []


@pytest.mark.parametrize(
    "params",
    [
        {"min_price": 10, "max_price": 5},
        {"date_from": "2030-02-01T00:00:00Z", "date_to": "2030-01-01T00:00:00Z"},
        {"category": "bake-sale"},
        {"min_price": -1},
    ],
)
def test_rejects_inconsistent_filters(client, user_headers, params):
    response = client.get("/api/events/search", params=params, headers=user_headers)

    assert response.status_code == 422


def test_requires_authentication(client):
    assert client.get("/api/events/search").status_code == 401
