import type { z } from "zod";
import type { bookingSchema } from "./bookings.schema";

export type Booking = z.infer<typeof bookingSchema>;
