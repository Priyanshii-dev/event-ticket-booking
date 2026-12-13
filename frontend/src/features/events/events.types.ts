import type { z } from "zod";
import type {
  eventCreateSchema,
  eventEditSchema,
  eventFiltersSchema,
  eventSchema,
} from "./events.schema";

export type EventItem = z.infer<typeof eventSchema>;
export type EventEditData = z.output<typeof eventEditSchema>;
export type EventCreateData = z.output<typeof eventCreateSchema>;
export type EventFilterInput = z.input<typeof eventFiltersSchema>;
/** Every filter is optional; an empty object means "all upcoming events". */
export type EventQuery = Partial<z.output<typeof eventFiltersSchema>>;
