import { describe, expect, it } from "vitest";
import { formatPrice, hasStarted, pluralise, timeUntil, toDateTimeLocal } from "./format";

const NOW = Date.parse("2027-01-10T10:00:00Z");
const inHours = (hours: number) => new Date(NOW + hours * 3_600_000).toISOString();

describe("formatPrice", () => {
  it("drops the decimals for whole rupees", () => {
    expect(formatPrice(1250)).toBe("₹1,250");
  });

  it("keeps paise when there are any", () => {
    expect(formatPrice(1250.5)).toBe("₹1,250.50");
  });

  it("uses Indian digit grouping", () => {
    expect(formatPrice(1250000)).toBe("₹12,50,000");
  });
});

describe("hasStarted and timeUntil", () => {
  it("treats the exact start time as started", () => {
    expect(hasStarted(inHours(0), NOW)).toBe(true);
    expect(hasStarted(inHours(1), NOW)).toBe(false);
  });

  it.each([
    [-1, "Started"],
    [5, "Today"],
    [30, "Tomorrow"],
    [24 * 6 + 3, "In 6 days"],
  ])("describes %s hours away as %s", (hours, expected) => {
    expect(timeUntil(inHours(hours), NOW)).toBe(expected);
  });
});

describe("small helpers", () => {
  it("pluralises by count", () => {
    expect(pluralise(1, "ticket")).toBe("1 ticket");
    expect(pluralise(3, "ticket")).toBe("3 tickets");
  });

  it("produces a datetime-local value that round-trips to the same instant", () => {
    const iso = "2027-03-05T14:30:00.000Z";
    expect(new Date(toDateTimeLocal(iso)).toISOString()).toBe(iso);
  });
});
