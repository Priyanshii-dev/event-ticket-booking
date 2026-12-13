import { z } from "zod";
import {
  eventCodeSchema,
  isoDateTimeSchema,
  moneyInputSchema,
  moneySchema,
  positiveIdSchema,
  trimmedTextSchema,
  wholeNumberInputSchema,
  wholeNumberSchema,
} from "@/shared/schemas/common";
import { CATEGORIES } from "./constants";

const categoryValues = CATEGORIES.map((category) => category.value) as [
  (typeof CATEGORIES)[number]["value"],
  ...(typeof CATEGORIES)[number]["value"][],
];
export const categorySchema = z.enum(categoryValues);

const titleField = (label: string) =>
  trimmedTextSchema({
    minLength: 2,
    maxLength: 120,
    minMessage: `${label} needs at least 2 characters.`,
    maxMessage: `${label} is too long.`,
  });

/** What the API returns. Parsed on arrival, so the UI can trust every field. */
export const eventSchema = z.object({
  id: positiveIdSchema,
  code: eventCodeSchema,
  name: titleField("Name"),
  venue: titleField("Venue"),
  category: categorySchema,
  starts_at: isoDateTimeSchema,
  ticket_price: moneySchema,
  seats_available: wholeNumberSchema({
    min: 0,
    invalidMessage: "Enter a whole number.",
    minMessage: "Can't be negative.",
  }),
  has_started: z.boolean(),
  is_sold_out: z.boolean(),
});

// ---- Admin form fields (values arrive as strings from inputs) -----------------------------

export const eventEditSchema = z.object({
  code: eventCodeSchema,
  name: titleField("Name"),
  venue: titleField("Venue"),
  category: categorySchema,
  starts_at: z
    .string()
    .min(1, "Pick a date and time.")
    .transform((value) => new Date(value))
    .pipe(z.date({ error: "Pick a valid date and time." })),
  ticket_price: moneyInputSchema("Enter a price."),
});

export const eventCreateSchema = eventEditSchema.extend({
  starts_at: eventEditSchema.shape.starts_at.refine((date) => date.getTime() > Date.now(), "Choose a time in the future."),
  seats_available: wholeNumberInputSchema(0, "Enter the number of seats."),
});

const eventCreateFormSchema = eventCreateSchema.extend({ form_mode: z.literal("create") });
const eventEditFormSchema = eventEditSchema.extend({
  form_mode: z.literal("edit"),
  seats_available: z.string(),
});

export const eventFormSchema = z
  .union([eventCreateFormSchema, eventEditFormSchema])
  .transform((data) => {
    if (data.form_mode === "create") {
      const createData = { ...data } as Record<string, unknown>;
      delete createData.form_mode;
      return createData as z.infer<typeof eventCreateSchema>;
    }

    const editData = { ...data } as Record<string, unknown>;
    delete editData.form_mode;
    delete editData.seats_available;
    return editData as z.infer<typeof eventEditSchema>;
  });

export const addSeatsSchema = z.object({
  seats: wholeNumberInputSchema(1, "Enter how many seats to add."),
});

// ---- Search filters ------------------------------------------------------------------------

const optionalPrice = (label: string) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : Number(value)))
    .pipe(z.number({ error: `${label} must be a number.` }).min(0, `${label} can't be negative.`).optional());

const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString();
const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`).toISOString();

/** Raw filter inputs → the exact query the API expects. Invalid combinations are rejected. */
export const eventFiltersSchema = z
  .object({
    q: z.string().trim(),
    category: z.union([categorySchema, z.literal("")]),
    dateFrom: z.string(),
    dateTo: z.string(),
    minPrice: optionalPrice("Minimum price"),
    maxPrice: optionalPrice("Maximum price"),
    includePast: z.boolean(),
  })
  .refine((f) => !f.dateFrom || !f.dateTo || f.dateFrom <= f.dateTo, {
    path: ["dateTo"],
    message: "The end date can't be before the start date.",
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    path: ["maxPrice"],
    message: "The maximum price can't be below the minimum.",
  })
  .transform((f) => ({
    q: f.q || undefined,
    category: f.category || undefined,
    date_from: f.dateFrom ? startOfDay(f.dateFrom) : undefined,
    date_to: f.dateTo ? endOfDay(f.dateTo) : undefined,
    min_price: f.minPrice,
    max_price: f.maxPrice,
    upcoming_only: !f.includePast,
  }));
