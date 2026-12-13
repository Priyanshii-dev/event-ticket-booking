import { useDeleteData, usePostData, usePutData } from "@/api/hooks";
import { API_ENDPOINTS } from "@/api/endpoints";
import { request, requestNoContent } from "@/api/instance";
import { eventSchema } from "../events.schema";
import type { EventCreateData, EventEditData, EventItem } from "../events.types";
import { eventKeys } from "./useEvents";

const toBody = (data: EventEditData | EventCreateData) => ({
  ...data,
  code: data.code.toUpperCase(),
  starts_at: data.starts_at.toISOString(),
});

export const createEvent = (data: EventCreateData): Promise<EventItem> =>
  request(API_ENDPOINTS.EVENTS.BASE, eventSchema, { method: "POST", body: toBody(data) });

export const updateEvent = (id: number, data: EventEditData): Promise<EventItem> =>
  request(API_ENDPOINTS.EVENTS.DETAIL(id), eventSchema, { method: "PUT", body: toBody(data) });

export const deleteEvent = (id: number): Promise<void> =>
  requestNoContent(API_ENDPOINTS.EVENTS.DETAIL(id), { method: "DELETE" });

export const addSeats = (id: number, seats: number): Promise<EventItem> =>
  request(API_ENDPOINTS.EVENTS.ADD_SEATS(id), eventSchema, { method: "POST", body: { seats } });

/** Every admin change refreshes the event lists (and the bookings that embed events). */
const ADMIN_CHANGE_QUERIES = [eventKeys.all, ["bookings"]] as const;

export const useCreateEvent = () =>
  usePostData({ mutationFn: createEvent, invalidateQueries: ADMIN_CHANGE_QUERIES });
export const useUpdateEvent = () =>
  usePutData({
    mutationFn: ({ id, data }: { id: number; data: EventEditData }) => updateEvent(id, data),
    invalidateQueries: ADMIN_CHANGE_QUERIES,
  });
export const useDeleteEvent = () =>
  useDeleteData({ mutationFn: deleteEvent, invalidateQueries: ADMIN_CHANGE_QUERIES });
export const useAddSeats = () =>
  usePostData({
    mutationFn: ({ id, seats }: { id: number; seats: number }) => addSeats(id, seats),
    invalidateQueries: ADMIN_CHANGE_QUERIES,
  });
