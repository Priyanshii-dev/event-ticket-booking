"""Small forward-only data migrations for existing databases."""

from sqlalchemy import Engine, text


def migrate_legacy_enum_values(engine: Engine) -> None:
    """Translate enum values stored by previous application versions."""
    with engine.begin() as connection:
        connection.execute(
            text(
                "UPDATE users SET role = CASE role "
                "WHEN 'user' THEN '1' WHEN 'admin' THEN '2' END "
                "WHERE role IN ('user', 'admin')"
            )
        )
        connection.execute(
            text(
                "UPDATE bookings SET status = CASE status "
                "WHEN 'confirmed' THEN '3' WHEN 'cancelled' THEN '2' END "
                "WHERE status IN ('confirmed', 'cancelled')"
            )
        )
