"""Booking endpoints. Everything requires a logged-in user."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.modules.auth.dependencies import CurrentUser, get_current_user
from app.modules.bookings.dependencies import BookingServiceDep
from app.modules.bookings.schemas import BookingOut, BookRequest

router = APIRouter(tags=["bookings"], dependencies=[Depends(get_current_user)])


@router.post("/api/events/{event_id}/book", status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: int, data: BookRequest, user: CurrentUser, service: BookingServiceDep
) -> BookingOut:
    return service.book(user, event_id, data.tickets)


@router.get("/api/bookings/me")
def my_bookings(user: CurrentUser, service: BookingServiceDep) -> list[BookingOut]:
    return service.list_for_user(user)


@router.post("/api/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: int, user: CurrentUser, service: BookingServiceDep) -> BookingOut:
    return service.cancel(user, booking_id)
