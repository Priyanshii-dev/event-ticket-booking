import { describe, expect, it } from "vitest";
import { ticketCountSchema } from "./bookings.schema";

describe("ticketCountSchema", () => {
  const schema = ticketCountSchema(5);

  it.each([1, 3, 5])("accepts %s ticket(s) when 5 seats are left", (count) => {
    expect(schema.safeParse(count).success).toBe(true);
  });

  it.each([
    [0, "at least 1"],
    [-2, "at least 1"],
    [1.5, "whole number"],
    [6, "Only 5 seats are left"],
    [Number.NaN, "Choose how many"],
  ])("rejects %s", (count, message) => {
    const result = schema.safeParse(count);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(message);
  });

  it("uses the singular when one seat is left", () => {
    expect(ticketCountSchema(1).safeParse(2).error?.issues[0]?.message).toBe("Only 1 seat is left.");
  });
});
