"""Event endpoints. Everything requires a logged-in user; writes require an admin."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.modules.auth.dependencies import AdminUser, get_current_user
from app.modules.events.dependencies import EventServiceDep, SearchParams
from app.modules.events.schemas import (
    AddSeatsRequest,
    EventCreate,
    EventOut,
    EventSearchParams,
    EventUpdate,
)

router = APIRouter(prefix="/api/events", tags=["events"], dependencies=[Depends(get_current_user)])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_event(data: EventCreate, _: AdminUser, service: EventServiceDep) -> EventOut:
    return service.create(data)


@router.get("")
def list_upcoming_events(service: EventServiceDep) -> list[EventOut]:
    return service.search(EventSearchParams())


# Declared before "/{event_id}" so "search" is never read as an id.
@router.get("/search")
def search_events(params: SearchParams, service: EventServiceDep) -> list[EventOut]:
    return service.search(params)


@router.put("/{event_id}")
def update_event(
    event_id: int, data: EventUpdate, _: AdminUser, service: EventServiceDep
) -> EventOut:
    return service.update(event_id, data)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, _: AdminUser, service: EventServiceDep) -> None:
    service.delete(event_id)


@router.post("/{event_id}/add-seats")
def add_seats(
    event_id: int, data: AddSeatsRequest, _: AdminUser, service: EventServiceDep
) -> EventOut:
    return service.add_seats(event_id, data.seats)
