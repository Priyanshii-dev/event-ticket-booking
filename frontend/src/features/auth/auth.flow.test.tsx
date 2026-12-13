import { renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createFakeApi } from "@/test/fakeApi";
import { renderApp } from "@/test/render";
import { useAuthStore } from "@/stores/auth-store";
import { ADMIN_ROLE, USER_ROLE } from "../../shared/constant/constants";
import { useAuth } from "./hooks/useAuth";

describe("signing in", () => {
  it("logs in, shows the events page with the user's name, and logs out again", async () => {
    const api = createFakeApi();
    api.addUser({ name: "Asha Patel" });
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/login");

    await user.type(await screen.findByLabelText("Email"), "ASHA@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
    expect(screen.getByText("Asha Patel")).toBeInTheDocument();
    expect(await screen.findByText("Raga Nights")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /log out/i }));

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("explains every empty field before calling the server", async () => {
    const api = createFakeApi();
    const { user } = renderApp("/login");

    await user.click(await screen.findByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it("shows the server's message for wrong credentials", async () => {
    const api = createFakeApi();
    api.addUser();
    const { user } = renderApp("/login");

    await user.type(await screen.findByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
  });

  it("shows a clear message when the server can't be reached", async () => {
    const api = createFakeApi();
    api.addUser();
    api.networkErrorOnce("POST /api/auth/login");
    const { user } = renderApp("/login");

    await user.type(await screen.findByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach the server");
  });

  it("sends a visitor back to the page they originally asked for", async () => {
    const api = createFakeApi();
    api.addUser();
    const { user } = renderApp("/bookings");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    await user.type(await screen.findByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "My bookings" })).toBeInTheDocument();
  });
});

describe("creating an account", () => {
  it("registers and lands on the events page", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.type(await screen.findByLabelText("Full name"), "New Person");
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.type(screen.getByLabelText("Confirm password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
    expect(screen.getByText("New Person")).toBeInTheDocument();
  });

  it("flags a short password and mismatched confirmation", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.type(await screen.findByLabelText("Full name"), "New Person");
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.type(screen.getByLabelText("Confirm password"), "different");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Use at least 8 characters.")).toBeInTheDocument();
    // The mismatch rule only runs once every field is individually valid.
    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("The passwords don't match.")).toBeInTheDocument();
  });

  it("reports a duplicate email from the server", async () => {
    const api = createFakeApi();
    api.addUser({ email: "taken@example.com" });
    const { user } = renderApp("/register");

    await user.type(await screen.findByLabelText("Full name"), "Someone");
    await user.type(screen.getByLabelText("Email"), "taken@example.com");
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.type(screen.getByLabelText("Confirm password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  });

  it("shows a clear message when registration can't reach the server", async () => {
    const api = createFakeApi();
    api.networkErrorOnce("POST /api/auth/register");
    const { user } = renderApp("/register");

    await user.type(await screen.findByLabelText("Full name"), "Someone");
    await user.type(screen.getByLabelText("Email"), "someone@example.com");
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.type(screen.getByLabelText("Confirm password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("links between the two forms", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.click(await screen.findByRole("link", { name: "Log in" }));
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Create an account" }));
    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });
});

describe("route guards and sessions", () => {
  it("keeps signed-in users away from the login and register pages", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());

    renderApp("/login");
    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
  });

  it("redirects a signed-in visitor on /register to the events page", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());

    renderApp("/register");

    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
  });

  it("sends regular users away from /admin and hides the admin link", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser({ role: USER_ROLE }));

    renderApp("/admin");

    expect(await screen.findByRole("heading", { name: /Make it a night to remember/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows the admin link to admins", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser({ role: ADMIN_ROLE }));

    renderApp("/");

    expect(await screen.findByRole("link", { name: /admin/i })).toBeInTheDocument();
  });

  it("signs out when the saved session is rejected by the server", async () => {
    const api = createFakeApi();
    api.signIn({ ...api.addUser(), id: 999 }); // a token the server does not know

    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull());
  });

  it("signs out when a request fails with 401 mid-session", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());
    api.addEvent();
    const { user } = renderApp("/");
    await screen.findByRole("heading", { name: /Make it a night to remember/i });

    api.failOnce("GET /api/bookings/me", 401, "Authentication required. Please log in again.");
    await user.click(screen.getByRole("link", { name: /my bookings/i }));

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("shows a friendly 404 page", async () => {
    createFakeApi();
    renderApp("/no/such/page");

    expect(await screen.findByRole("heading", { name: /isn't on the programme/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to events" })).toHaveAttribute("href", "/");
  });

  it("reads auth state from the store without a provider", () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current).toEqual({ user: null, isAdmin: false, isAuthenticated: false });
  });

  it("shows the route error fallback when /me fails with a server error", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());
    api.failOnce("GET /api/auth/me", 500, "Database offline.");

    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Couldn't open this page" })).toBeInTheDocument();
    expect(screen.getByText("Database offline.")).toBeInTheDocument();
  });

  it("warns once when localStorage throws during auth persistence", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const getSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const removeSpy = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    try {
      useAuthStore.persist.rehydrate();
      useAuthStore.persist.clearStorage();
      expect(warn).toHaveBeenCalledWith("Auth state couldn't be persisted to local storage.");
    } finally {
      getSpy.mockRestore();
      removeSpy.mockRestore();
      warn.mockRestore();
    }
  });

  it("redirects an unauthenticated visitor from /admin to /login", async () => {
    createFakeApi();
    renderApp("/admin");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("rehydrates an existing persisted session from localStorage", () => {
    localStorage.setItem(
      "admit.auth",
      JSON.stringify({ state: { accessToken: "persisted-token", user: null }, version: 0 }),
    );
    useAuthStore.persist.rehydrate();
    expect(useAuthStore.getState().accessToken).toBe("persisted-token");
  });
});
