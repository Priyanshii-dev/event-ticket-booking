import { z } from "zod";
import { request } from "@/shared/api/client";
import { bookingSchema, type Booking } from "./schemas";

export const bookEvent = (eventId: number, tickets: number): Promise<Booking> =>
  request(`/api/events/${eventId}/book`, bookingSchema, { method: "POST", body: { tickets } });

export const fetchMyBookings = (): Promise<Booking[]> => request("/api/bookings/me", z.array(bookingSchema));

export const cancelBooking = (bookingId: number): Promise<Booking> =>
  request(`/api/bookings/${bookingId}/cancel`, bookingSchema, { method: "POST" });
