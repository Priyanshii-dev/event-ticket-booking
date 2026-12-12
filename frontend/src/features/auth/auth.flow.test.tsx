import { screen, waitFor } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFakeApi } from "@/test/fakeApi";
import { renderApp } from "@/test/render";
import { useAuth } from "./hooks/useAuth";

describe("signing in", () => {
  it("logs in, shows the events page with the user's name, and logs out again", async () => {
    const api = createFakeApi();
    api.addUser({ name: "Asha Patel" });
    api.addEvent({ name: "Raga Nights" });
    const { user } = renderApp("/login");

    await user.type(screen.getByLabelText("Email"), "ASHA@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
    expect(screen.getByText("Asha Patel")).toBeInTheDocument();
    expect(await screen.findByText("Raga Nights")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /log out/i }));

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(localStorage.getItem("admit.token")).toBeNull();
  });

  it("explains every empty field before calling the server", async () => {
    const api = createFakeApi();
    const { user } = renderApp("/login");

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it("shows the server's message for wrong credentials", async () => {
    const api = createFakeApi();
    api.addUser();
    const { user } = renderApp("/login");

    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
  });

  it("shows a clear message when the server can't be reached", async () => {
    const api = createFakeApi();
    api.addUser();
    api.networkErrorOnce("POST /api/auth/login");
    const { user } = renderApp("/login");

    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach the server");
  });

  it("sends a visitor back to the page they originally asked for", async () => {
    const api = createFakeApi();
    api.addUser();
    const { user } = renderApp("/bookings");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "My bookings" })).toBeInTheDocument();
  });
});

describe("creating an account", () => {
  it("registers and lands on the events page", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Full name"), "New Person");
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.type(screen.getByLabelText("Confirm password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
    expect(screen.getByText("New Person")).toBeInTheDocument();
  });

  it("flags a short password and mismatched confirmation", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.type(screen.getByLabelText("Full name"), "New Person");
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

    await user.type(screen.getByLabelText("Full name"), "Someone");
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

    await user.type(screen.getByLabelText("Full name"), "Someone");
    await user.type(screen.getByLabelText("Email"), "someone@example.com");
    await user.type(screen.getByLabelText("Password"), "Sup3rSecret!");
    await user.type(screen.getByLabelText("Confirm password"), "Sup3rSecret!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("links between the two forms", async () => {
    createFakeApi();
    const { user } = renderApp("/register");

    await user.click(screen.getByRole("link", { name: "Log in" }));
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
    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
  });

  it("redirects a signed-in visitor on /register to the events page", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());

    renderApp("/register");

    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
  });

  it("sends regular users away from /admin and hides the admin link", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser({ role: "user" }));

    renderApp("/admin");

    expect(await screen.findByRole("heading", { name: "What's on" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows the admin link to admins", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser({ role: "admin" }));

    renderApp("/");

    expect(await screen.findByRole("link", { name: /admin/i })).toBeInTheDocument();
  });

  it("signs out when the saved session is rejected by the server", async () => {
    const api = createFakeApi();
    api.signIn({ ...api.addUser(), id: 999 }); // a token the server does not know

    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem("admit.token")).toBeNull());
  });

  it("signs out when a request fails with 401 mid-session", async () => {
    const api = createFakeApi();
    api.signIn(api.addUser());
    api.addEvent();
    const { user } = renderApp("/");
    await screen.findByRole("heading", { name: "What's on" });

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

  it("refuses to use useAuth outside its provider", () => {
    expect(() => renderHook(() => useAuth())).toThrow("useAuth must be used inside <AuthProvider>.");
  });
});
