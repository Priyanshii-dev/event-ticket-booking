import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { toDateTimeLocal } from "@/shared/lib/format";
import { createFakeApi, inDays, type FakeApi } from "@/test/fakeApi";
import { renderApp } from "@/test/render";

function signedInAdmin(api: FakeApi) {
  api.signIn(api.addUser({ role: "admin", name: "Box Office" }));
}

const dialog = () => within(screen.getByRole("dialog"));

describe("the event table", () => {
  it("lists every event, including started and sold-out ones", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Open Show", seats_available: 40 });
    api.addEvent({ name: "Full Show", seats_available: 0 });
    api.addEvent({ name: "Past Show", starts_at: inDays(-3) });
    renderApp("/admin");

    expect(await screen.findByRole("heading", { name: "Manage events" })).toBeInTheDocument();
    expect(await screen.findByText("Open Show")).toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.getByText("Started")).toBeInTheDocument();
  });

  it("shows a spinner, an empty state, and an error with a retry", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const release = api.delayOnce("GET /api/events/search");
    api.failOnce("GET /api/events/search", 500, "Nope.");
    const { user } = renderApp("/admin");

    expect(await screen.findByRole("status", { name: "Loading events" })).toBeInTheDocument();
    release();
    expect(await screen.findByText("Couldn't load events")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("No events yet")).toBeInTheDocument();
  });
});

describe("creating an event", () => {
  it("creates an event from the form and shows it in the table", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const { user } = renderApp("/admin");
    await screen.findByText("No events yet");

    await user.click(screen.getByRole("button", { name: /new event/i }));
    await user.type(dialog().getByLabelText("Event name"), "Comedy Night");
    await user.type(dialog().getByLabelText("Event code"), "comedy-1");
    await user.selectOptions(dialog().getByLabelText("Category"), "comedy");
    await user.type(dialog().getByLabelText("Venue"), "Hall A");
    fireEvent.change(dialog().getByLabelText("Date and time"), { target: { value: toDateTimeLocal(inDays(10)) } });
    await user.type(dialog().getByLabelText("Ticket price (₹)"), "299.50");
    await user.type(dialog().getByLabelText("Seats available"), "80");
    await user.click(dialog().getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Event created.")).toBeInTheDocument();
    expect(await screen.findByText("Comedy Night")).toBeInTheDocument();
    expect(api.requests.find((r) => r.method === "POST" && r.path === "/api/events")?.body).toMatchObject({
      code: "COMEDY-1",
      category: "comedy",
      ticket_price: 299.5,
      seats_available: 80,
    });
  });

  it("points at every field that needs attention", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const { user } = renderApp("/admin");
    await screen.findByText("No events yet");

    await user.click(screen.getByRole("button", { name: /new event/i }));
    await user.click(dialog().getByRole("button", { name: "Create event" }));

    expect(await dialog().findByText("Name needs at least 2 characters.")).toBeInTheDocument();
    expect(dialog().getByText("Use 3–32 letters, numbers or dashes, with no spaces.")).toBeInTheDocument();
    expect(dialog().getByText("Pick a date and time.")).toBeInTheDocument();
    expect(dialog().getByText("Enter a price.")).toBeInTheDocument();
    expect(dialog().getByText("Enter the number of seats.")).toBeInTheDocument();
    expect(api.requests.some((r) => r.method === "POST")).toBe(false);
  });

  it("shows the server's duplicate-code message inside the form", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ code: "TAKEN-1" });
    const { user } = renderApp("/admin");
    await screen.findByRole("heading", { name: "Manage events" });

    await user.click(screen.getByRole("button", { name: /new event/i }));
    await user.type(dialog().getByLabelText("Event name"), "Another Show");
    await user.type(dialog().getByLabelText("Event code"), "TAKEN-1");
    await user.type(dialog().getByLabelText("Venue"), "Hall B");
    fireEvent.change(dialog().getByLabelText("Date and time"), { target: { value: toDateTimeLocal(inDays(10)) } });
    await user.type(dialog().getByLabelText("Ticket price (₹)"), "100");
    await user.type(dialog().getByLabelText("Seats available"), "10");
    await user.click(dialog().getByRole("button", { name: "Create event" }));

    expect(await dialog().findByRole("alert")).toHaveTextContent("An event with code TAKEN-1 already exists.");
  });

  it("closes without saving when cancelled", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const { user } = renderApp("/admin");
    await screen.findByText("No events yet");

    await user.click(screen.getByRole("button", { name: /new event/i }));
    await user.click(dialog().getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("editing an event", () => {
  it("pre-fills the form, hides seats, and saves changes", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Raga Nights", ticket_price: 500 });
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Edit Raga Nights" }));
    expect(dialog().getByLabelText("Event name")).toHaveValue("Raga Nights");
    expect(dialog().getByLabelText("Ticket price (₹)")).toHaveValue("500");
    expect(dialog().queryByLabelText("Seats available")).not.toBeInTheDocument();

    await user.clear(dialog().getByLabelText("Event name"));
    await user.type(dialog().getByLabelText("Event name"), "Raga Nights Reloaded");
    await user.click(dialog().getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Event updated.")).toBeInTheDocument();
    expect(await screen.findByText("Raga Nights Reloaded")).toBeInTheDocument();
  });

  it("keeps the form open and explains a rejected change", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const event = api.addEvent({ name: "Raga Nights" });
    api.failOnce(`PUT /api/events/${event.id}`, 409, "An event with code X already exists.");
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Edit Raga Nights" }));
    await user.click(dialog().getByRole("button", { name: "Save changes" }));

    expect(await dialog().findByRole("alert")).toHaveTextContent("already exists");
  });
});

describe("adding seats", () => {
  it("adds seats and updates the table", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Raga Nights", seats_available: 100 });
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Add seats to Raga Nights" }));
    expect(dialog().getByText(/has 100 seats available/)).toBeInTheDocument();
    await user.type(dialog().getByLabelText("Seats to add"), "25");
    await user.click(dialog().getByRole("button", { name: "Add seats" }));

    expect(await screen.findByText("Added 25 seats to Raga Nights.")).toBeInTheDocument();
    expect(await screen.findByText("125")).toBeInTheDocument();
  });

  it("rejects zero and fractions before calling the server", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Add seats to Raga Nights" }));
    await user.type(dialog().getByLabelText("Seats to add"), "0");
    await user.click(dialog().getByRole("button", { name: "Add seats" }));
    expect(await dialog().findByText("Enter at least 1.")).toBeInTheDocument();

    await user.clear(dialog().getByLabelText("Seats to add"));
    await user.type(dialog().getByLabelText("Seats to add"), "2.5");
    await user.click(dialog().getByRole("button", { name: "Add seats" }));
    expect(await dialog().findByText("Enter a whole number.")).toBeInTheDocument();
    expect(api.requests.some((r) => r.path.endsWith("/add-seats"))).toBe(false);
  });

  it("shows a server failure inside the dialog", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const event = api.addEvent({ name: "Raga Nights" });
    api.failOnce(`POST /api/events/${event.id}/add-seats`, 404, "Event not found.");
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Add seats to Raga Nights" }));
    await user.type(dialog().getByLabelText("Seats to add"), "5");
    await user.click(dialog().getByRole("button", { name: "Add seats" }));

    expect(await dialog().findByRole("alert")).toHaveTextContent("Event not found.");
  });

  it("closes when cancelled", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Add seats to Raga Nights" }));
    await user.click(dialog().getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("deleting an event", () => {
  it("asks first, then removes the event", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Delete Raga Nights" }));
    await user.click(dialog().getByRole("button", { name: "Keep event" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Raga Nights")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Raga Nights" }));
    await user.click(dialog().getByRole("button", { name: "Delete event" }));

    expect(await screen.findByText("Raga Nights was deleted.")).toBeInTheDocument();
    expect(await screen.findByText("No events yet")).toBeInTheDocument();
  });

  it("reports a failed delete and keeps the event", async () => {
    const api = createFakeApi();
    signedInAdmin(api);
    const event = api.addEvent({ name: "Raga Nights" });
    api.failOnce(`DELETE /api/events/${event.id}`, 500, "Could not delete.");
    const { user } = renderApp("/admin");

    await user.click(await screen.findByRole("button", { name: "Delete Raga Nights" }));
    await user.click(dialog().getByRole("button", { name: "Delete event" }));

    expect(await screen.findByText("Could not delete.")).toBeInTheDocument();
    expect(api.events).toHaveLength(1);
  });
});
