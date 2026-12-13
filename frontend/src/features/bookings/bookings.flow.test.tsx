import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Providers } from "@/app/Providers";
import { createFakeApi, inDays, type FakeApi } from "@/test/fakeApi";
import { renderApp } from "@/test/render";
import { REJECTED_STATUS } from "@/shared/constant/constants";
import { BookingModal } from "./components/BookingModal";
import type { EventItem } from "../events/events.types";

function signedIn(api: FakeApi) {
  const user = api.addUser();
  api.signIn(user);
  return user;
}

describe("booking tickets", () => {
  it("books several tickets, shows the ticket, and updates the seat count", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Raga Nights", ticket_price: 500, seats_available: 20 });
    const { user } = renderApp("/");

    await user.click(await screen.findByRole("button", { name: "Book tickets for Raga Nights" }));
    expect(screen.getByRole("heading", { name: "Book tickets" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fewer tickets" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "More tickets" }));
    await user.click(screen.getByRole("button", { name: "More tickets" }));
    expect(screen.getByText("₹1,500")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fewer tickets" }));
    expect(screen.getByText("₹1,000")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByRole("heading", { name: "You're in" })).toBeInTheDocument();
    expect(screen.getByText(/ADM-\d{6}/)).toBeInTheDocument();
    expect(api.requests.find((r) => r.path.endsWith("/book"))?.body).toEqual({ tickets: 2 });

    await user.click(screen.getByRole("button", { name: "Keep browsing" }));
    expect(await screen.findByText("18 seats left")).toBeInTheDocument();
  });

  it("continues to the bookings page after a booking", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/");

    await user.click(await screen.findByRole("button", { name: "Book tickets for Raga Nights" }));
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));
    await user.click(await screen.findByRole("button", { name: "View my bookings" }));

    expect(await screen.findByRole("heading", { name: "My bookings" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Raga Nights" })).toBeInTheDocument();
  });

  it("shows the server's reason when the booking is refused", async () => {
    const api = createFakeApi();
    signedIn(api);
    const event = api.addEvent({ name: "Raga Nights" });
    api.failOnce(`POST /api/events/${event.id}/book`, 409, "Those seats were just taken. Please refresh and try again.");
    const { user } = renderApp("/");

    await user.click(await screen.findByRole("button", { name: "Book tickets for Raga Nights" }));
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Those seats were just taken");
    expect(screen.getByRole("button", { name: "Confirm booking" })).toBeEnabled();
  });

  it.each([
    ["the Not now button", (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole("button", { name: "Not now" }))],
    ["the X button", (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole("button", { name: "Close" }))],
    ["a click on the backdrop", (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole("dialog"))],
    ["the Escape key", async () => void fireEvent(screen.getByRole("dialog"), new Event("close"))],
  ])("closes the dialog with %s", async (_label, close) => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/");

    await user.click(await screen.findByRole("button", { name: "Book tickets for Raga Nights" }));
    await close(user);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("refuses a ticket count the seats cannot cover, even if the stepper is bypassed", async () => {
    createFakeApi();
    const soldOut: EventItem = {
      id: 1, code: "FULL", name: "Full House", venue: "Hall", category: "concert",
      starts_at: inDays(3), ticket_price: 100, seats_available: 0, has_started: false, is_sold_out: true,
    };
    const user = userEvent.setup();
    render(
      <Providers>
        <BookingModal event={soldOut} onClose={vi.fn()} />
      </Providers>,
    );

    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 0 seats are left.");
  });
});

describe("my bookings", () => {
  function seedBookings(api: FakeApi) {
    const owner = signedIn(api);
    const future = api.addEvent({ name: "Future Fest", seats_available: 10 });
    const past = api.addEvent({ name: "Old Fest", starts_at: inDays(-2) });
    const dropped = api.addEvent({ name: "Dropped Fest" });
    api.addBooking(owner, future, { tickets: 2 });
    api.addBooking(owner, past);
    api.addBooking(owner, dropped, { status: REJECTED_STATUS, cancelled_at: new Date().toISOString() });
    return { future };
  }

  it("separates upcoming bookings from past and cancelled ones", async () => {
    const api = createFakeApi();
    seedBookings(api);
    renderApp("/bookings");

    expect(await screen.findByRole("heading", { name: "Upcoming" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Past and rejected" })).toBeInTheDocument();
    expect(screen.getByText("REJECTED")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(1);
  });

  it("cancels a booking after confirmation and puts the seats back", async () => {
    const api = createFakeApi();
    const { future } = seedBookings(api);
    const { user } = renderApp("/bookings");

    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("heading", { name: "Cancel this booking?" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keep booking" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("Cancelled. 2 seats went back on sale.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Upcoming" })).not.toBeInTheDocument());
    expect(future.seats_available).toBe(12);
  });

  it("lets you back out of the cancel dialog with the X button", async () => {
    const api = createFakeApi();
    seedBookings(api);
    const { user } = renderApp("/bookings");

    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Upcoming" })).toBeInTheDocument();
  });

  it("reports a failed cancellation without changing anything", async () => {
    const api = createFakeApi();
    seedBookings(api);
    api.failOnce("POST /api/bookings/", 409, "This booking is already cancelled.");
    const { user } = renderApp("/bookings");

    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("This booking is already cancelled.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Upcoming" })).toBeInTheDocument();
  });

  it("invites people with no bookings to find an event", async () => {
    const api = createFakeApi();
    signedIn(api);
    const { user } = renderApp("/bookings");

    expect(await screen.findByText("No bookings yet")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Find an event" }));

    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
  });

  it("shows a spinner, then recovers from a failed load", async () => {
    const api = createFakeApi();
    signedIn(api);
    const release = api.delayOnce("GET /api/bookings/me");
    api.failOnce("GET /api/bookings/me", 500, "Try later.");
    const { user } = renderApp("/bookings");

    expect(await screen.findByRole("status", { name: "Loading bookings" })).toBeInTheDocument();
    release();
    expect(await screen.findByText("Couldn't load your bookings")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("No bookings yet")).toBeInTheDocument();
  });
});
