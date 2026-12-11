import { request, requestNoContent } from "@/shared/api/client";
import { z } from "zod";
import { eventSchema, type EventCreateData, type EventEditData, type EventItem, type EventQuery } from "./schemas";

const toBody = (data: EventEditData | EventCreateData) => ({
  ...data,
  code: data.code.toUpperCase(),
  starts_at: data.starts_at.toISOString(),
});

export const fetchEvents = (query: EventQuery): Promise<EventItem[]> =>
  request("/api/events/search", z.array(eventSchema), { query });

export const createEvent = (data: EventCreateData): Promise<EventItem> =>
  request("/api/events", eventSchema, { method: "POST", body: toBody(data) });

export const updateEvent = (id: number, data: EventEditData): Promise<EventItem> =>
  request(`/api/events/${id}`, eventSchema, { method: "PUT", body: toBody(data) });

export const deleteEvent = (id: number): Promise<void> => requestNoContent(`/api/events/${id}`, { method: "DELETE" });

export const addSeats = (id: number, seats: number): Promise<EventItem> =>
  request(`/api/events/${id}/add-seats`, eventSchema, { method: "POST", body: { seats } });
