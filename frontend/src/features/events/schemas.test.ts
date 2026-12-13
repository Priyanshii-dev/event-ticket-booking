import { describe, expect, it } from "vitest";
import {
  addSeatsSchema,
  eventCreateSchema,
  eventFiltersSchema,
  eventSchema,
} from "./events.schema";
import type { EventFilterInput } from "./events.types";

const filters = (overrides: Partial<EventFilterInput> = {}): EventFilterInput => ({
  q: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
  includePast: false,
  ...overrides,
});

const tomorrow = () => {
  const date = new Date(Date.now() + 86_400_000);
  date.setSeconds(0, 0);
  return date.toISOString().slice(0, 16);
};

const validEvent = {
  code: "RAGA-2027",
  name: "Raga Nights",
  venue: "Riverfront",
  category: "concert",
  starts_at: tomorrow(),
  ticket_price: "1250.50",
  seats_available: "120",
};

const eventResponse = {
  id: 1,
  code: "RAGA-2027",
  name: "Raga Nights",
  venue: "Riverfront",
  category: "concert",
  starts_at: new Date().toISOString(),
  ticket_price: 1250.5,
  seats_available: 120,
  has_started: false,
  is_sold_out: false,
};

describe("eventSchema", () => {
  it("uses the shared event-code validation for API responses", () => {
    expect(eventSchema.safeParse(eventResponse).success).toBe(true);
    expect(eventSchema.safeParse({ ...eventResponse, code: "bad code" }).success).toBe(false);
  });
});

describe("eventFiltersSchema", () => {
  it("turns empty inputs into an upcoming-only query", () => {
    expect(eventFiltersSchema.parse(filters())).toMatchObject({ upcoming_only: true, q: undefined, category: undefined });
  });

  it("converts prices and flips includePast into upcoming_only", () => {
    const query = eventFiltersSchema.parse(filters({ q: " jazz ", minPrice: "100", maxPrice: "900", includePast: true }));

    expect(query).toMatchObject({ q: "jazz", min_price: 100, max_price: 900, upcoming_only: false });
  });

  it("turns the chosen days into whole-day instants", () => {
    const query = eventFiltersSchema.parse(filters({ dateFrom: "2027-01-10", dateTo: "2027-01-10" }));

    expect(Date.parse(query.date_to!) - Date.parse(query.date_from!)).toBeGreaterThan(86_000_000);
  });

  it.each([
    [{ minPrice: "500", maxPrice: "100" }, "maximum price"],
    [{ dateFrom: "2027-02-01", dateTo: "2027-01-01" }, "end date"],
    [{ minPrice: "abc" }, "must be a number"],
    [{ minPrice: "-5" }, "negative"],
  ])("rejects %j", (overrides, message) => {
    const result = eventFiltersSchema.safeParse(filters(overrides));

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(message);
  });
});

describe("eventCreateSchema", () => {
  it("accepts a valid event and converts the strings", () => {
    const data = eventCreateSchema.parse(validEvent);

    expect(data.ticket_price).toBe(1250.5);
    expect(data.seats_available).toBe(120);
    expect(data.starts_at).toBeInstanceOf(Date);
  });

  it.each([
    [{ code: "A B" }, "code"],
    [{ name: "x" }, "name"],
    [{ ticket_price: "" }, "ticket_price"],
    [{ ticket_price: "10.999" }, "ticket_price"],
    [{ seats_available: "1.5" }, "seats_available"],
    [{ seats_available: "-1" }, "seats_available"],
    [{ starts_at: "2001-01-01T10:00" }, "starts_at"],
    [{ starts_at: "" }, "starts_at"],
  ])("rejects %j", (overrides, field) => {
    const result = eventCreateSchema.safeParse({ ...validEvent, ...overrides });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});

describe("addSeatsSchema", () => {
  it("needs a whole number of at least one", () => {
    expect(addSeatsSchema.parse({ seats: "25" })).toEqual({ seats: 25 });
    expect(addSeatsSchema.safeParse({ seats: "0" }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: "2.5" }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: "" }).success).toBe(false);
  });
});
