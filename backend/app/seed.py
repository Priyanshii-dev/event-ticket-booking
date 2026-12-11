"""First-run data: an admin account (from env) and demo events (only into an empty catalogue)."""

from __future__ import annotations

from datetime import timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.config import Settings
from app.modules.auth.models import Role, User
from app.modules.auth.schemas import RegisterRequest
from app.modules.auth.service import AuthService
from app.modules.events.models import Category, Event
from app.modules.events.schemas import EventCreate
from app.modules.events.service import EventService

# (code, name, venue, category, days from now, price in INR, seats)
_DEMO_EVENTS = [
    ("RAGA-NIGHTS", "Raga Nights", "Sabarmati Riverfront", Category.CONCERT, 6, "1250", 180),
    ("NATAK-LIVE", "Midnight at the Natak", "Tagore Hall", Category.THEATRE, 5, "350", 90),
    ("UNPLUGGED-SO", "Unplugged Sessions", "The Loft, SG Highway", Category.CONCERT, 8, "700", 0),
    ("GARBA-FINALE", "Garba Grand Finale", "GMDC Ground", Category.FESTIVAL, 9, "799", 400),
    ("LAUGH-SAT", "Stand-Up Saturdays", "Comedy Cellar, CG Road", Category.COMEDY, 11, "600", 3),
    ("DEVCONF-GJ", "DevConf Gujarat", "GIFT City Convention Hall", Category.CONFERENCE, 14, "2499", 250),
    ("DERBY-AMD", "Ahmedabad Derby", "Narendra Modi Stadium", Category.SPORTS, 18, "450", 600),
    ("JAZZ-LAWN", "Sunset Jazz on the Lawn", "Law Garden", Category.CONCERT, 22, "950", 150),
    ("AI-BUILDERS", "AI Builders Summit", "Riverfront Convention Centre", Category.CONFERENCE, 27, "1800", 200),
    ("KITE-LANTERN", "Kite & Lantern Festival", "Riverfront Grounds", Category.FESTIVAL, 33, "500", 1000),
]  # fmt: skip

_EVENING_UTC_HOUR = 14  # 19:30 in India


def seed_database(db: Session, settings: Settings) -> None:
    _ensure_admin(db, settings)
    if settings.seed_demo_data:
        _seed_events(db)


def _ensure_admin(db: Session, settings: Settings) -> None:
    if not (settings.admin_email and settings.admin_password):
        return
    if db.scalar(select(User).where(User.email == settings.admin_email.lower())):
        return
    admin = RegisterRequest(
        name=settings.admin_name, email=settings.admin_email, password=settings.admin_password
    )
    AuthService(db, settings).register(admin, role=Role.ADMIN)


def _seed_events(db: Session) -> None:
    if db.scalar(select(func.count()).select_from(Event)):
        return
    service = EventService(db)
    today = utcnow().replace(hour=_EVENING_UTC_HOUR, minute=0, second=0, microsecond=0)
    for code, name, venue, category, days, price, seats in _DEMO_EVENTS:
        service.create(
            EventCreate(
                code=code,
                name=name,
                venue=venue,
                category=category,
                starts_at=today + timedelta(days=days),
                ticket_price=Decimal(price),
                seats_available=seats,
            )
        )
