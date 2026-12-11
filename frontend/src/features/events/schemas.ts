import { z } from "zod";
import { CATEGORIES } from "./constants";

const categoryValues = CATEGORIES.map((category) => category.value) as [
  (typeof CATEGORIES)[number]["value"],
  ...(typeof CATEGORIES)[number]["value"][],
];
export const categorySchema = z.enum(categoryValues);

/** What the API returns. Parsed on arrival, so the UI can trust every field. */
export const eventSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: categorySchema,
  starts_at: z.iso.datetime({ offset: true }),
  ticket_price: z.number(),
  seats_available: z.number(),
  has_started: z.boolean(),
  is_sold_out: z.boolean(),
});
export type EventItem = z.infer<typeof eventSchema>;

// ---- Admin form fields (values arrive as strings from inputs) -----------------------------

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
const titleField = (label: string) =>
  z.string().trim().min(2, `${label} needs at least 2 characters.`).max(120, `${label} is too long.`);
const wholeNumberField = (min: number, emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .transform(Number)
    .pipe(
      z
        .number({ error: "Enter a whole number." })
        .int("Enter a whole number.")
        .min(min, min === 0 ? "Can't be negative." : `Enter at least ${min}.`),
    );

export const eventEditSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,31}$/, "Use 3–32 letters, numbers or dashes, with no spaces."),
  name: titleField("Name"),
  venue: titleField("Venue"),
  category: categorySchema,
  starts_at: z
    .string()
    .min(1, "Pick a date and time.")
    .transform((value) => new Date(value))
    .pipe(z.date({ error: "Pick a valid date and time." })),
  ticket_price: z
    .string()
    .trim()
    .min(1, "Enter a price.")
    .transform(Number)
    .pipe(
      z
        .number({ error: "Enter a valid price." })
        .min(0, "Price can't be negative.")
        .refine(hasAtMostTwoDecimals, "Use at most 2 decimal places."),
    ),
});

export const eventCreateSchema = eventEditSchema.extend({
  starts_at: eventEditSchema.shape.starts_at.refine((date) => date.getTime() > Date.now(), "Choose a time in the future."),
  seats_available: wholeNumberField(0, "Enter the number of seats."),
});

export const addSeatsSchema = z.object({ seats: wholeNumberField(1, "Enter how many seats to add.") });

export type EventEditData = z.output<typeof eventEditSchema>;
export type EventCreateData = z.output<typeof eventCreateSchema>;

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

export type EventFilterInput = z.input<typeof eventFiltersSchema>;
/** Every filter is optional; an empty object means "all upcoming events". */
export type EventQuery = Partial<z.output<typeof eventFiltersSchema>>;
