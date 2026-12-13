import { vi } from "vitest";
import { CATEGORIES, type Category } from "@/features/events/constants";
import {
  ADMIN_ROLE,
  CONFIRMED_STATUS,
  REJECTED_STATUS,
  USER_ROLE,
  type Role,
  type BookingStatus,
} from "@/shared/constant/constants";
import { useAuthStore } from "@/stores/auth-store";

/**
 * An in-memory stand-in for the FastAPI backend, installed as `fetch`. It follows the same
 * contract (paths, status codes, error messages), so flow tests exercise the real UI code.
 */
interface UserRow { id: number; name: string; email: string; password: string; role: Role }
interface EventRow {
  id: number; code: string; name: string; venue: string; category: Category;
  starts_at: string; ticket_price: number; seats_available: number;
}
interface BookingRow {
  id: number; user_id: number; event_id: number; tickets: number; unit_price: number;
  total_price: number; status: BookingStatus; booked_at: string; cancelled_at: string | null;
}
interface Override {
  key: string;
  respond: (input: RequestInfo | URL, init?: RequestInit) => Response | Promise<Response>;
}

const DAY = 86_400_000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export function createFakeApi() {
  let nextId = 1;
  const users: UserRow[] = [];
  const events: EventRow[] = [];
  const bookings: BookingRow[] = [];
  const overrides: Override[] = [];
  const requests: Array<{ method: string; path: string; body: unknown; query: URLSearchParams }> = [];

  const reply = (status: number, body?: unknown) =>
    status === 204
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const fail = (status: number, detail: string) => reply(status, { detail });

  const publicUser = ({ id, name, email, role }: UserRow) => ({ id, name, email, role });
  const publicEvent = (event: EventRow) => ({
    ...event,
    has_started: Date.parse(event.starts_at) <= Date.now(),
    is_sold_out: event.seats_available === 0,
  });
  const publicBooking = (booking: BookingRow) => {
    const event = events.find((e) => e.id === booking.event_id)!;
    return {
      id: booking.id,
      event: publicEvent(event),
      tickets: booking.tickets,
      unit_price: booking.unit_price,
      total_price: booking.total_price,
      status: booking.status,
      booked_at: booking.booked_at,
      cancelled_at: booking.cancelled_at,
      can_cancel: booking.status === CONFIRMED_STATUS && Date.parse(event.starts_at) > Date.now(),
    };
  };
  const session = (user: UserRow) => ({ access_token: `token-${user.id}`, token_type: "bearer", user: publicUser(user) });

  async function handle(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = new URL(String(input), "http://localhost");
    const method = init?.method ?? "GET";
    const path = url.pathname;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    requests.push({ method, path, body, query: url.searchParams });

    const overrideAt = overrides.findIndex((o) => `${method} ${path}`.startsWith(o.key));
    if (overrideAt >= 0) return overrides.splice(overrideAt, 1)[0]!.respond(input, init);

    if (method === "POST" && path === "/api/auth/register") {
      if (users.some((u) => u.email === body.email.toLowerCase())) return fail(409, "An account with this email already exists.");
      const user: UserRow = { id: nextId++, name: body.name, email: body.email.toLowerCase(), password: body.password, role: USER_ROLE };
      users.push(user);
      return reply(201, session(user));
    }
    if (method === "POST" && path === "/api/auth/login") {
      const user = users.find((u) => u.email === body.email.toLowerCase() && u.password === body.password);
      return user ? reply(200, session(user)) : fail(401, "Invalid email or password.");
    }

    const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "");
    const actor = users.find((u) => `token-${u.id}` === token);
    if (!actor) return fail(401, "Authentication required. Please log in again.");
    const adminOnly = () => (actor.role === ADMIN_ROLE ? null : fail(403, "Only administrators can do this."));

    if (path === "/api/auth/me") return reply(200, publicUser(actor));

    if (method === "GET" && path === "/api/events/search") {
      const q = url.searchParams;
      const text = q.get("q")?.toLowerCase();
      const found = events
        .filter((e) => q.get("upcoming_only") === "false" || Date.parse(e.starts_at) > Date.now())
        .filter((e) => !text || [e.name, e.venue, e.code].some((field) => field.toLowerCase().includes(text)))
        .filter((e) => !q.get("category") || e.category === q.get("category"))
        .filter((e) => !q.get("min_price") || e.ticket_price >= Number(q.get("min_price")))
        .filter((e) => !q.get("max_price") || e.ticket_price <= Number(q.get("max_price")))
        .filter((e) => !q.get("date_from") || Date.parse(e.starts_at) >= Date.parse(q.get("date_from")!))
        .filter((e) => !q.get("date_to") || Date.parse(e.starts_at) <= Date.parse(q.get("date_to")!))
        .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
      return reply(200, found.map(publicEvent));
    }

    if (method === "POST" && path === "/api/events") {
      const denied = adminOnly();
      if (denied) return denied;
      if (events.some((e) => e.code === body.code)) return fail(409, `An event with code ${body.code} already exists.`);
      const event: EventRow = { id: nextId++, ...body };
      events.push(event);
      return reply(201, publicEvent(event));
    }

    const eventRoute = path.match(/^\/api\/events\/(\d+)(?:\/(book|add-seats))?$/);
    if (eventRoute) {
      const event = events.find((e) => e.id === Number(eventRoute[1]));
      if (!event) return fail(404, "Event not found.");
      const action = eventRoute[2];

      if (!action && method === "PUT") {
        const denied = adminOnly();
        if (denied) return denied;
        if (body.code && events.some((e) => e.code === body.code && e.id !== event.id)) {
          return fail(409, `An event with code ${body.code} already exists.`);
        }
        Object.assign(event, body);
        return reply(200, publicEvent(event));
      }
      if (!action && method === "DELETE") {
        const denied = adminOnly();
        if (denied) return denied;
        events.splice(events.indexOf(event), 1);
        return reply(204);
      }
      if (action === "add-seats") {
        const denied = adminOnly();
        if (denied) return denied;
        event.seats_available += body.seats;
        return reply(200, publicEvent(event));
      }
      if (action === "book") {
        if (Date.parse(event.starts_at) <= Date.now()) return fail(409, "This event has already started and can no longer be booked.");
        if (event.seats_available === 0) return fail(409, "This event is sold out.");
        if (body.tickets > event.seats_available) return fail(409, `Only ${event.seats_available} seat(s) left.`);
        event.seats_available -= body.tickets;
        const booking: BookingRow = {
          id: nextId++, user_id: actor.id, event_id: event.id, tickets: body.tickets,
          unit_price: event.ticket_price, total_price: event.ticket_price * body.tickets,
          status: CONFIRMED_STATUS, booked_at: new Date().toISOString(), cancelled_at: null,
        };
        bookings.push(booking);
        return reply(201, publicBooking(booking));
      }
    }

    if (method === "GET" && path === "/api/bookings/me") {
      const mine = bookings.filter((b) => b.user_id === actor.id).reverse();
      return reply(200, mine.map(publicBooking));
    }
    const cancelRoute = path.match(/^\/api\/bookings\/(\d+)\/cancel$/);
    if (method === "POST" && cancelRoute) {
      const booking = bookings.find((b) => b.id === Number(cancelRoute[1]));
      if (!booking) return fail(404, "Booking not found.");
      const event = events.find((e) => e.id === booking.event_id)!;
      event.seats_available += booking.tickets;
      booking.status = REJECTED_STATUS;
      booking.cancelled_at = new Date().toISOString();
      return reply(200, publicBooking(booking));
    }
    return fail(404, "Not found.");
  }

  vi.stubGlobal("fetch", vi.fn(handle));

  return {
    requests,
    events,
    bookings,
    addUser(overrides: Partial<UserRow> = {}): UserRow {
      const user: UserRow = { id: nextId++, name: "Asha Patel", email: "asha@example.com", password: "Password123", role: USER_ROLE, ...overrides };
      users.push(user);
      return user;
    },
    addEvent(overrides: Partial<EventRow> = {}): EventRow {
      const id = nextId++;
      const event: EventRow = {
        id, code: `EVT-${id}`, name: `Event ${id}`, venue: "Test Arena", category: CATEGORIES[0].value,
        starts_at: inDays(7), ticket_price: 500, seats_available: 100, ...overrides,
      };
      events.push(event);
      return event;
    },
    addBooking(user: UserRow, event: EventRow, overrides: Partial<BookingRow> = {}): BookingRow {
      const booking: BookingRow = {
        id: nextId++, user_id: user.id, event_id: event.id, tickets: 2, unit_price: event.ticket_price,
        total_price: event.ticket_price * 2, status: CONFIRMED_STATUS, booked_at: new Date().toISOString(),
        cancelled_at: null, ...overrides,
      };
      bookings.push(booking);
      return booking;
    },
    /** Pretend this user already logged in on an earlier visit. */
    signIn(user: UserRow) {
      useAuthStore.getState().setAccessToken(`token-${user.id}`);
    },
    /** Answer the next request starting with "METHOD /path" with an error. */
    failOnce(key: string, status: number, detail: string) {
      overrides.push({ key, respond: () => fail(status, detail) });
    },
    failWithoutJsonOnce(key: string, status: number) {
      overrides.push({ key, respond: () => new Response("<html>bad gateway</html>", { status }) });
    },
    malformedOnce(key: string) {
      overrides.push({ key, respond: () => reply(200, { surprise: true }) });
    },
    /** Hold the next matching request until the returned function is called (to see loading states). */
    delayOnce(key: string): () => void {
      let release = () => {};
      const gate = new Promise<void>((resolve) => (release = resolve));
      overrides.push({
        key,
        respond: async (input, init) => {
          await gate;
          return handle(input, init);
        },
      });
      return release;
    },
    networkErrorOnce(key: string) {
      overrides.push({
        key,
        respond: () => {
          throw new TypeError("Failed to fetch");
        },
      });
    },
  };
}

export type FakeApi = ReturnType<typeof createFakeApi>;
