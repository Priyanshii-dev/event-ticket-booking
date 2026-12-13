"""Shared fixtures: an isolated app + database per test, and factories for users/events."""

from __future__ import annotations

from datetime import timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.core.clock import utcnow
from app.core.config import Settings
from app.core.security import create_access_token, hash_password
from app.main import create_app
from app.modules.auth.models import Role, User
from app.modules.events.models import Category, Event

TEST_SETTINGS = Settings(
    database_url="sqlite://",
    jwt_secret="test-secret-test-secret-test-secret-0123456789",
    jwt_algorithm="HS256",
    access_token_minutes=720,
    cors_origins=("http://localhost:5173",),
    admin_email=None,
    admin_password=None,
    admin_name="Test Admin",
    seed_demo_data=False,
)


@pytest.fixture
def app():
    return create_app(TEST_SETTINGS)


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:  # entering the context runs the lifespan (creates tables)
        yield test_client


@pytest.fixture
def db(client, app):
    with app.state.session_factory() as session:
        yield session


@pytest.fixture
def make_user(db):
    counter = iter(range(1, 1000))

    def _make_user(role: Role = Role.USER, password: str = "Password123") -> User:
        n = next(counter)
        user = User(
            name=f"Test {role.value} {n}",
            email=f"{role.value}{n}@example.com",
            password_hash=hash_password(password),
            role=role,
        )
        db.add(user)
        db.commit()
        return user

    return _make_user


def _headers_for(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id, TEST_SETTINGS)}"}


@pytest.fixture
def admin_headers(make_user):
    return _headers_for(make_user(Role.ADMIN))


@pytest.fixture
def user(make_user):
    return make_user(Role.USER)


@pytest.fixture
def user_headers(user):
    return _headers_for(user)


@pytest.fixture
def other_user_headers(make_user):
    return _headers_for(make_user(Role.USER))


@pytest.fixture
def make_event(db):
    """Insert an event straight into the database (lets tests create past or sold-out events)."""
    counter = iter(range(1, 1000))

    def _make_event(**overrides) -> Event:
        n = next(counter)
        values = {
            "code": f"EVT-{n:03d}",
            "name": f"Event {n}",
            "venue": "Test Arena",
            "category": Category.CONCERT,
            "starts_at": utcnow() + timedelta(days=7),
            "ticket_price": Decimal("500.00"),
            "seats_available": 100,
        }
        event = Event(**{**values, **overrides})
        db.add(event)
        db.commit()
        return event

    return _make_event
