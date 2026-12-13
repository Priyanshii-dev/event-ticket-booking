import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFakeApi, inDays, type FakeApi } from "@/test/fakeApi";
import { renderApp } from "@/test/render";

function signedIn(api: FakeApi) {
  api.signIn(api.addUser());
}

describe("browsing events", () => {
  it("lists upcoming events soonest first and says what is next", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Later Show", starts_at: inDays(9) });
    api.addEvent({ name: "Sooner Show", starts_at: inDays(2.5) });
    api.addEvent({ name: "Gone Show", starts_at: inDays(-1) });
    renderApp("/");

    const cards = await screen.findAllByRole("heading", { level: 3 });

    expect(cards.map((card) => card.textContent)).toEqual(["Sooner Show", "Later Show"]);
    expect(screen.getByText(/2 events to choose from\. Next up: Sooner Show, in 2 days\./)).toBeInTheDocument();
  });

  it("shows placeholders while the events load", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Slow Show" });
    const release = api.delayOnce("GET /api/events/search");
    renderApp("/");

    expect(await screen.findByRole("status", { name: "Loading events" })).toBeInTheDocument();
    release();

    expect(await screen.findByText("Slow Show")).toBeInTheDocument();
  });

  it("does not offer a next-up event when everything is sold out", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Full House", seats_available: 0 });
    renderApp("/");

    expect(await screen.findByText("1 event to choose from.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("shows started events, with a disabled button, only when asked", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "New Show" });
    api.addEvent({ name: "Old Show", starts_at: inDays(-2) });
    const { user } = renderApp("/");
    await screen.findByText("New Show");
    expect(screen.queryByText("Old Show")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /filters/i }));
    await user.click(screen.getByLabelText("Include events that have already started"));

    expect(await screen.findByText("Old Show")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Old Show: Started" })).toBeDisabled();
  });
});

describe("searching and filtering", () => {
  it("searches by name, venue or code as you type", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Jazz Night", venue: "Law Garden", code: "JAZZ-1" });
    api.addEvent({ name: "Derby Day", venue: "Stadium", code: "DERBY-1" });
    const { user } = renderApp("/");
    await screen.findByText("Derby Day");

    await user.type(screen.getByLabelText("Search events"), "law garden");

    await waitFor(() => expect(screen.queryByText("Derby Day")).not.toBeInTheDocument());
    expect(screen.getByText("Jazz Night")).toBeInTheDocument();
  });

  it("filters by category chip and lets you switch it off again", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Jazz Night", category: "concert" });
    api.addEvent({ name: "Derby Day", category: "sports" });
    const { user } = renderApp("/");
    await screen.findByText("Derby Day");

    await user.click(screen.getByRole("button", { name: "Sports" }));
    await waitFor(() => expect(screen.queryByText("Jazz Night")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Sports" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Sports" }));
    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Concert" }));
    await waitFor(() => expect(screen.queryByText("Derby Day")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(await screen.findByText("Derby Day")).toBeInTheDocument();
  });

  it("filters by price range and date range", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Cheap Soon", ticket_price: 100, starts_at: inDays(3) });
    api.addEvent({ name: "Dear Soon", ticket_price: 900, starts_at: inDays(3) });
    api.addEvent({ name: "Cheap Far", ticket_price: 100, starts_at: inDays(40) });
    const { user } = renderApp("/");
    await screen.findByText("Cheap Far");
    await user.click(screen.getByRole("button", { name: /filters/i }));

    await user.type(screen.getByLabelText("Max price (₹)"), "200");
    await waitFor(() => expect(screen.queryByText("Dear Soon")).not.toBeInTheDocument());

    const pickDate = async (label: string, offsetDays: number) => {
      const target = new Date(inDays(offsetDays));
      const now = new Date();
      await user.click(screen.getByRole("button", { name: new RegExp(`^${label}`) }));
      const monthsAhead =
        (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
      for (let i = 0; i < monthsAhead; i += 1) {
        await user.click(screen.getByRole("button", { name: "Next month" }));
      }
      await user.click(
        screen.getByRole("button", {
          name: new Intl.DateTimeFormat("en-US", { dateStyle: "full" }).format(target),
        }),
      );
    };

    await pickDate("From date", 1);
    await pickDate("To date", 10);
    await waitFor(() => expect(screen.queryByText("Cheap Far")).not.toBeInTheDocument());
    expect(screen.getByText("Cheap Soon")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Min price (₹)"), "50");
    expect(await screen.findByText("Cheap Soon")).toBeInTheDocument();
  });

  it("explains an impossible range and holds off searching", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Any Show" });
    const { user } = renderApp("/");
    await screen.findByText("Any Show");
    await user.click(screen.getByRole("button", { name: /filters/i }));

    await user.type(screen.getByLabelText("Min price (₹)"), "500");
    await user.type(screen.getByLabelText("Max price (₹)"), "100");

    expect(await screen.findByRole("alert")).toHaveTextContent("The maximum price can't be below the minimum.");
    expect(api.requests.some((request) => request.query.get("max_price") === "100")).toBe(false);
    expect(screen.getByText("Any Show")).toBeInTheDocument();
  });

  it("shows an empty state that clears every filter", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Jazz Night" });
    const { user } = renderApp("/");
    await screen.findByText("Jazz Night");

    await user.type(screen.getByLabelText("Search events"), "nothing like this");
    expect(await screen.findByText("Nothing matches those filters")).toBeInTheDocument();

    const empty = screen.getByText("Nothing matches those filters").parentElement!;
    await user.click(within(empty).getByRole("button", { name: "Clear all filters" }));

    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();
    expect(screen.getByLabelText("Search events")).toHaveValue("");
  });

  it("clears filters from the filter panel too", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Jazz Night", category: "concert" });
    const { user } = renderApp("/");
    await screen.findByText("Jazz Night");

    await user.click(screen.getByRole("button", { name: "Sports" }));
    await screen.findByText("Nothing matches those filters");
    await user.click(screen.getAllByRole("button", { name: "Clear all filters" })[0]!);

    expect(await screen.findByText("Jazz Night")).toBeInTheDocument();
  });
});

describe("when loading goes wrong", () => {
  it("offers a retry after a server error", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.addEvent({ name: "Recovered Show" });
    api.failOnce("GET /api/events/search", 500, "The database is on fire.");
    const { user } = renderApp("/");

    expect(await screen.findByText("Couldn't load events")).toBeInTheDocument();
    expect(screen.getByText("The database is on fire.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Recovered Show")).toBeInTheDocument();
  });

  it("says so when the API is unreachable", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.networkErrorOnce("GET /api/events/search");
    renderApp("/");

    expect(await screen.findByText(/Can't reach the server/)).toBeInTheDocument();
  });

  it("rejects a response that does not match the contract", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.malformedOnce("GET /api/events/search");
    renderApp("/");

    expect(await screen.findByText("The server sent an unexpected response.")).toBeInTheDocument();
  });

  it("copes with an error page that is not JSON", async () => {
    const api = createFakeApi();
    signedIn(api);
    api.failWithoutJsonOnce("GET /api/events/search", 502);
    renderApp("/");

    expect(await screen.findByText("Something went wrong (502).")).toBeInTheDocument();
  });
});
