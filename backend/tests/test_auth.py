"""Registration, login and token-protected access."""

import pytest

from app.core.config import Settings
from app.core.security import create_access_token

VALID_USER = {"name": "Asha Patel", "email": "asha@example.com", "password": "Sup3rSecret!"}


class TestRegister:
    def test_creates_a_regular_user_and_returns_a_token(self, client):
        response = client.post("/api/auth/register", json=VALID_USER)

        assert response.status_code == 201
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["email"] == "asha@example.com"
        assert body["user"]["role"] == 1
        assert "password" not in body["user"] and "password_hash" not in body["user"]

    def test_ignores_attempts_to_self_assign_the_admin_role(self, client):
        response = client.post("/api/auth/register", json={**VALID_USER, "role": "admin"})

        assert response.status_code == 201
        assert response.json()["user"]["role"] == 1

    def test_rejects_a_duplicate_email_regardless_of_case(self, client):
        client.post("/api/auth/register", json=VALID_USER)

        response = client.post(
            "/api/auth/register", json={**VALID_USER, "email": "ASHA@Example.com"}
        )

        assert response.status_code == 409
        assert "already exists" in response.json()["detail"]

    @pytest.mark.parametrize(
        ("field", "value"),
        [
            ("email", "not-an-email"),
            ("password", "short"),
            ("name", " "),
        ],
    )
    def test_rejects_invalid_input_with_a_clear_message(self, client, field, value):
        response = client.post("/api/auth/register", json={**VALID_USER, field: value})

        assert response.status_code == 422
        assert field in response.json()["detail"]


class TestLogin:
    def test_returns_a_token_for_valid_credentials(self, client):
        client.post("/api/auth/register", json=VALID_USER)

        response = client.post(
            "/api/auth/login",
            json={"email": "asha@example.com", "password": VALID_USER["password"]},
        )

        assert response.status_code == 200
        assert response.json()["access_token"]

    def test_is_case_insensitive_on_email(self, client):
        client.post("/api/auth/register", json=VALID_USER)

        response = client.post(
            "/api/auth/login",
            json={"email": "Asha@Example.COM", "password": VALID_USER["password"]},
        )

        assert response.status_code == 200

    @pytest.mark.parametrize(
        "credentials",
        [
            {"email": "asha@example.com", "password": "wrong-password"},
            {"email": "nobody@example.com", "password": "Sup3rSecret!"},
        ],
    )
    def test_gives_the_same_error_for_wrong_password_and_unknown_user(self, client, credentials):
        client.post("/api/auth/register", json=VALID_USER)

        response = client.post("/api/auth/login", json=credentials)

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password."


class TestCurrentUser:
    def test_returns_the_profile_for_a_valid_token(self, client, user, user_headers):
        response = client.get("/api/auth/me", headers=user_headers)

        assert response.status_code == 200
        assert response.json()["id"] == user.id

    def test_requires_a_token(self, client):
        response = client.get("/api/auth/me")

        assert response.status_code == 401
        assert response.headers["www-authenticate"] == "Bearer"

    def test_rejects_a_garbage_token(self, client):
        response = client.get("/api/auth/me", headers={"Authorization": "Bearer nonsense"})

        assert response.status_code == 401

    def test_rejects_a_token_signed_with_another_secret(self, client, user):
        forged = create_access_token(
            user.id,
            Settings(
                jwt_secret="x" * 48,
                database_url="sqlite://",
                jwt_algorithm="HS256",
                access_token_minutes=720,
                cors_origins=("http://localhost:5173",),
                admin_email=None,
                admin_password=None,
                admin_name="Test Admin",
                seed_demo_data=False,
            ),
        )

        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})

        assert response.status_code == 401

    def test_rejects_an_expired_token(self, client, user):
        expired = create_access_token(
            user.id,
            Settings(
                jwt_secret="x" * 48,
                database_url="sqlite://",
                jwt_algorithm="HS256",
                access_token_minutes=-5,
                cors_origins=("http://localhost:5173",),
                admin_email=None,
                admin_password=None,
                admin_name="Test Admin",
                seed_demo_data=False,
            ),
        )

        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"})

        assert response.status_code == 401
