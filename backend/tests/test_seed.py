"""First-run seeding: an admin account and demo events, never duplicated."""

from dataclasses import replace

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.seed import seed_database

SEEDING = Settings(
    database_url="sqlite://",
    jwt_secret="test-secret-test-secret-test-secret-0123456789",
    jwt_algorithm="HS256",
    access_token_minutes=720,
    cors_origins=("http://localhost:5173",),
    admin_email="boss@example.com",
    admin_password="Sup3rAdmin!",
    admin_name="Boss",
    seed_demo_data=True,
)


def test_startup_creates_a_working_admin_and_upcoming_demo_events():
    with TestClient(create_app(SEEDING)) as client:
        login = client.post(
            "/api/auth/login", json={"email": "boss@example.com", "password": "Sup3rAdmin!"}
        )
        assert login.status_code == 200
        assert login.json()["user"]["role"] == 2

        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        events = client.get("/api/events", headers=headers).json()
        assert len(events) >= 8
        assert any(e["is_sold_out"] for e in events)
        assert len({e["code"] for e in events}) == len(events)


def test_seeding_twice_changes_nothing(app, client, db):
    seed_database(db, replace(SEEDING))
    seed_database(db, replace(SEEDING))

    admin_headers = {
        "Authorization": "Bearer "
        + client.post(
            "/api/auth/login", json={"email": "boss@example.com", "password": "Sup3rAdmin!"}
        ).json()["access_token"]
    }
    events = client.get("/api/events", headers=admin_headers).json()
    assert len({e["code"] for e in events}) == len(events)
    assert len(events) == 10


def test_nothing_is_seeded_when_disabled(client, user_headers):
    assert client.get("/api/events", headers=user_headers).json() == []
