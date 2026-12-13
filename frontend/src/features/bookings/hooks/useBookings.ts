import { useFetchData, usePostData } from "@/api/hooks";
import { API_ENDPOINTS } from "@/api/endpoints";
import { request } from "@/api/instance";
import { z } from "zod";
import { bookingSchema } from "../bookings.schema";
import type { Booking } from "../bookings.types";

export const bookingKeys = {
  all: ["bookings"] as const,
  mine: ["bookings", "me"] as const,
};

export const eventKeys = {
  all: ["events"] as const,
};

export const fetchMyBookings = (): Promise<Booking[]> =>
  request(API_ENDPOINTS.BOOKINGS.MINE, z.array(bookingSchema));

export const bookEvent = (eventId: number, tickets: number): Promise<Booking> =>
  request(API_ENDPOINTS.EVENTS.BOOK(eventId), bookingSchema, { method: "POST", body: { tickets } });

export const cancelBooking = (bookingId: number): Promise<Booking> =>
  request(API_ENDPOINTS.BOOKINGS.CANCEL(bookingId), bookingSchema, { method: "POST" });

export const useMyBookings = () =>
  useFetchData({ queryKey: bookingKeys.mine, queryFn: fetchMyBookings });

const SEAT_CHANGE_QUERIES = [bookingKeys.all, eventKeys.all] as const;

export const useBookEvent = () =>
  usePostData({
    mutationFn: ({ eventId, tickets }: { eventId: number; tickets: number }) => bookEvent(eventId, tickets),
    invalidateQueries: SEAT_CHANGE_QUERIES,
  });

export const useCancelBooking = () =>
  usePostData({
    mutationFn: cancelBooking,
    invalidateQueries: SEAT_CHANGE_QUERIES,
  });
