"""Booking dependencies."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends

from app.core.dependencies import DbSession
from app.modules.bookings.service import BookingService


def get_booking_service(db: DbSession) -> BookingService:
    return BookingService(db)


BookingServiceDep = Annotated[BookingService, Depends(get_booking_service)]
