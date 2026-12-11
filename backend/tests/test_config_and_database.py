"""Settings parsing from the environment and the UTC column type."""

from datetime import UTC, datetime, timedelta, timezone

import pytest

from app.core.config import DEFAULT_DATABASE_URL, Settings, _as_bool
from app.core.database import UTCDateTime, build_engine


class TestSettings:
    def test_defaults_work_without_any_environment(self, monkeypatch):
        for name in ("DATABASE_URL", "CORS_ORIGINS", "ADMIN_EMAIL", "SEED_DEMO_DATA"):
            monkeypatch.delenv(name, raising=False)

        settings = Settings.from_env()

        assert settings.database_url == DEFAULT_DATABASE_URL
        assert settings.cors_origins == ("http://localhost:5173", "http://127.0.0.1:5173")
        assert settings.seed_demo_data is True

    def test_reads_every_value_from_the_environment(self, monkeypatch):
        monkeypatch.setenv("DATABASE_URL", "sqlite:///custom.db")
        monkeypatch.setenv("JWT_SECRET", "s" * 40)
        monkeypatch.setenv("ACCESS_TOKEN_MINUTES", "15")
        monkeypatch.setenv("CORS_ORIGINS", " https://a.example , https://b.example ,")
        monkeypatch.setenv("ADMIN_EMAIL", "root@example.com")
        monkeypatch.setenv("ADMIN_PASSWORD", "")
        monkeypatch.setenv("ADMIN_NAME", "Root")
        monkeypatch.setenv("SEED_DEMO_DATA", "no")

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
    def test_hosting_style_postgres_urls_are_rewritten_for_psycopg(self, monkeypatch, given):
        monkeypatch.setenv("DATABASE_URL", given)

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
        assert _as_bool(raw, default=not expected) is expected

    def test_boolean_flag_falls_back_to_the_default_when_unset(self):
        assert _as_bool(None, default=True) is True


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
