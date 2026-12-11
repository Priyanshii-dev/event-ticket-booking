import { z } from "zod";
import { eventSchema } from "@/features/events/schemas";

export const bookingSchema = z.object({
  id: z.number(),
  event: eventSchema,
  tickets: z.number(),
  unit_price: z.number(),
  total_price: z.number(),
  status: z.enum(["confirmed", "cancelled"]),
  booked_at: z.iso.datetime({ offset: true }),
  cancelled_at: z.iso.datetime({ offset: true }).nullable(),
  can_cancel: z.boolean(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** The ticket count must be a whole number, at least 1, and no more than the seats left. */
export const ticketCountSchema = (seatsLeft: number) =>
  z
    .number({ error: "Choose how many tickets you want." })
    .int("Tickets must be a whole number.")
    .min(1, "Choose at least 1 ticket.")
    .max(seatsLeft, `Only ${seatsLeft} ${seatsLeft === 1 ? "seat is" : "seats are"} left.`);
