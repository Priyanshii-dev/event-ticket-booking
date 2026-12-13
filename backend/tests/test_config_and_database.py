"""Settings parsing from the environment and the UTC column type."""

from datetime import UTC, datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.core.config import Settings, _as_bool
from app.core.database import Base, UTCDateTime, build_engine, build_session_factory
from app.migrations import migrate_legacy_enum_values
from app.modules.auth.models import Role, User
from app.modules.bookings.models import Booking, BookingStatus


class TestSettings:
    @pytest.fixture(autouse=True)
    def dotenv_values(self, monkeypatch):
        values = {}
        monkeypatch.setattr("app.core.config.dotenv_values", lambda _path: values)
        return values

    def test_missing_required_setting_is_rejected(self, dotenv_values):
        dotenv_values["JWT_SECRET"] = "test-secret-test-secret-test-secret-0123456789"
        for name in (
            "DATABASE_URL",
            "JWT_ALGORITHM",
            "ACCESS_TOKEN_MINUTES",
            "CORS_ORIGINS",
            "ADMIN_NAME",
        ):
            dotenv_values.pop(name, None)

        with pytest.raises(ValueError):
            Settings.from_env()

    @pytest.mark.parametrize("secret", [None, "", "   "])
    def test_requires_a_non_empty_jwt_secret(self, dotenv_values, secret):
        if secret is None:
            dotenv_values.pop("JWT_SECRET", None)
        else:
            dotenv_values["JWT_SECRET"] = secret

        with pytest.raises(ValueError, match="JWT_SECRET must be set"):
            Settings.from_env()

    def test_reads_every_value_from_the_dotenv_file(self, dotenv_values):
        dotenv_values.update({
            "DATABASE_URL": "sqlite:///custom.db",
            "JWT_SECRET": "s" * 40,
            "JWT_ALGORITHM": "HS256",
            "ACCESS_TOKEN_MINUTES": "15",
            "CORS_ORIGINS": " https://a.example , https://b.example ,",
            "ADMIN_EMAIL": "root@example.com",
            "ADMIN_PASSWORD": "",
            "ADMIN_NAME": "Root",
            "SEED_DEMO_DATA": "no",
        })

        settings = Settings.from_env()

        assert settings.database_url == "sqlite:///custom.db"
        assert settings.jwt_secret == "s" * 40
        assert settings.access_token_minutes == 15
        assert settings.cors_origins == ("https://a.example", "https://b.example")
        assert settings.admin_email == "root@example.com"
        assert settings.admin_password is None  # empty means "do not create an admin"
        assert settings.admin_name == "Root"
        assert settings.seed_demo_data is False

    @pytest.mark.parametrize(
        "given",
        ["postgres://u:p@host/db", "postgresql://u:p@host/db"],
    )
    def test_hosting_style_postgres_urls_are_rewritten_for_psycopg(
        self, dotenv_values, given
    ):
        dotenv_values["JWT_SECRET"] = "s" * 40
        dotenv_values["DATABASE_URL"] = given
        dotenv_values["JWT_ALGORITHM"] = "HS256"
        dotenv_values["ACCESS_TOKEN_MINUTES"] = "720"
        dotenv_values["CORS_ORIGINS"] = "http://localhost:5173"
        dotenv_values["ADMIN_NAME"] = "Admin"

        assert Settings.from_env().database_url == "postgresql+psycopg://u:p@host/db"

    @pytest.mark.parametrize(
        ("raw", "expected"),
        [
            ("true", True),
            (" YES ", True),
            ("1", True),
            ("on", True),
            ("false", False),
            ("0", False),
        ],
    )
    def test_boolean_flags(self, raw, expected):
        assert _as_bool(raw) is expected

    def test_boolean_flag_is_false_when_unset(self):
        assert _as_bool(None) is False


class TestUTCDateTime:
    column = UTCDateTime()

    def test_none_passes_through_both_ways(self):
        assert self.column.process_bind_param(None, None) is None
        assert self.column.process_result_value(None, None) is None

    def test_naive_values_are_refused_on_the_way_in(self):
        with pytest.raises(ValueError, match="timezone-aware"):
            self.column.process_bind_param(datetime(2030, 1, 1, 12, 0), None)

    def test_aware_values_are_stored_as_utc(self):
        ist = timezone(timedelta(hours=5, minutes=30))

        stored = self.column.process_bind_param(datetime(2030, 1, 1, 12, 0, tzinfo=ist), None)

        assert stored == datetime(2030, 1, 1, 6, 30, tzinfo=UTC)

    def test_naive_values_from_sqlite_come_back_as_utc(self):
        loaded = self.column.process_result_value(datetime(2030, 1, 1, 6, 30), None)

        assert loaded.tzinfo is UTC

    def test_aware_values_from_postgres_are_normalised_to_utc(self):
        ist = timezone(timedelta(hours=5, minutes=30))

        loaded = self.column.process_result_value(datetime(2030, 1, 1, 12, 0, tzinfo=ist), None)

        assert loaded == datetime(2030, 1, 1, 6, 30, tzinfo=UTC)
        assert loaded.utcoffset() == timedelta(0)


class TestBuildEngine:
    def test_file_sqlite_enforces_foreign_keys(self, tmp_path):
        engine = build_engine(f"sqlite:///{(tmp_path / 'x.db').as_posix()}")

        with engine.connect() as connection:
            assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1

    def test_server_databases_get_connection_health_checks(self, monkeypatch):
        # No PostgreSQL driver is needed: we only check how the engine would be created.
        created = {}
        monkeypatch.setattr(
            "app.core.database.create_engine",
            lambda url, **kwargs: created.update(url=url, **kwargs) or "engine",
        )

        engine = build_engine("postgresql+psycopg://u:p@db.example/app")

        assert engine == "engine"
        assert created == {"url": "postgresql+psycopg://u:p@db.example/app", "pool_pre_ping": True}


def test_legacy_enum_values_are_migrated_before_orm_reads(tmp_path):
    engine = build_engine(f"sqlite:///{(tmp_path / 'legacy.db').as_posix()}")
    Base.metadata.create_all(engine)
    with engine.begin() as connection:
        connection.exec_driver_sql(
            "INSERT INTO users (id, name, email, password_hash, role, created_at) "
            "VALUES (1, 'Admin', 'admin@example.com', 'hash', 'admin', '2030-01-01 00:00:00'), "
            "(2, 'User', 'user@example.com', 'hash', 'user', '2030-01-01 00:00:00')"
        )
        connection.exec_driver_sql(
            "INSERT INTO events "
            "(id, code, name, venue, category, starts_at, "
            "ticket_price, seats_available, created_at) "
            "VALUES (1, 'EVT-1', 'Event', 'Venue', 'concert', '2030-01-02 00:00:00', "
            "10, 10, '2030-01-01 00:00:00')"
        )
        connection.exec_driver_sql(
            "INSERT INTO bookings "
            "(id, user_id, event_id, tickets, unit_price, total_price, status, booked_at) "
            "VALUES (1, 1, 1, 1, 10, 10, 'confirmed', '2030-01-01 00:00:00'), "
            "(2, 2, 1, 1, 10, 10, 'cancelled', '2030-01-01 00:00:00')"
        )

    migrate_legacy_enum_values(engine)

    with build_session_factory(engine)() as session:
        users = session.scalars(select(User).order_by(User.id)).all()
        bookings = session.scalars(select(Booking).order_by(Booking.id)).all()
    engine.dispose()

    assert [user.role for user in users] == [Role.ADMIN, Role.USER]
    assert [booking.status for booking in bookings] == [
        BookingStatus.CONFIRMED,
        BookingStatus.CANCELLED,
    ]
