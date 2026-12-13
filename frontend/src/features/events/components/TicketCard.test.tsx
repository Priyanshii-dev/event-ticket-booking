import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventItem } from "../events.types";
import { TicketCard } from "./TicketCard";

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "RAGA-NIGHTS",
  name: "Raga Nights",
  venue: "Sabarmati Riverfront",
  category: "concert",
  starts_at: new Date(Date.now() + 5 * 86_400_000).toISOString(),
  ticket_price: 1250,
  seats_available: 40,
  has_started: false,
  is_sold_out: false,
  ...overrides,
});

describe("TicketCard", () => {
  it("shows the essentials and lets the user start a booking", async () => {
    const onBook = vi.fn();
    render(<TicketCard event={event()} onBook={onBook} />);

    expect(screen.getByRole("heading", { name: "Raga Nights" })).toBeInTheDocument();
    expect(screen.getByText("Sabarmati Riverfront")).toBeInTheDocument();
    expect(screen.getByText("₹1,250")).toBeInTheDocument();
    expect(screen.getByText("40 seats left")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Book tickets for Raga Nights" }));

    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it("warns when only a few seats remain", () => {
    render(<TicketCard event={event({ seats_available: 3 })} onBook={vi.fn()} />);

    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
  });

  it("disables booking when the event is sold out", () => {
    render(<TicketCard event={event({ seats_available: 0, is_sold_out: true })} onBook={vi.fn()} />);

    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
    expect(screen.getByText("No seats left")).toBeInTheDocument();
  });

  it("disables booking once the event has started, even if the server flag is stale", () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    render(<TicketCard event={event({ starts_at: past, has_started: false })} onBook={vi.fn()} />);

    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
    expect(screen.getByText("Booking closed")).toBeInTheDocument();
  });
});
