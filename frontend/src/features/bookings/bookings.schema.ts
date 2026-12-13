import { z } from "zod";
import { eventSchema } from "@/features/events/events.schema";
import {
  isoDateTimeSchema,
  moneySchema,
  positiveIdSchema,
  wholeNumberSchema,
} from "@/shared/schemas/common";
import {
  CONFIRMED_STATUS,
  PENDING_STATUS,
  REJECTED_STATUS,
} from "@/shared/constant/constants";

export const bookingSchema = z.object({
  id: positiveIdSchema,
  event: eventSchema,
  tickets: wholeNumberSchema({
    min: 1,
    invalidMessage: "Tickets must be a whole number.",
    minMessage: "Choose at least 1 ticket.",
  }),
  unit_price: moneySchema,
  total_price: moneySchema,
  status: z.union([
    z.literal(PENDING_STATUS),
    z.literal(REJECTED_STATUS),
    z.literal(CONFIRMED_STATUS),
  ]),
  booked_at: isoDateTimeSchema,
  cancelled_at: isoDateTimeSchema.nullable(),
  can_cancel: z.boolean(),
});

/** The ticket count must be a whole number, at least 1, and no more than the seats left. */
export const ticketCountSchema = (seatsLeft: number) =>
  wholeNumberSchema({
    min: 1,
    invalidMessage: "Choose how many tickets you want.",
    integerMessage: "Tickets must be a whole number.",
    minMessage: "Choose at least 1 ticket.",
  }).max(seatsLeft, `Only ${seatsLeft} ${seatsLeft === 1 ? "seat is" : "seats are"} left.`);
