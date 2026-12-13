import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./instance";
import { useAuthStore } from "@/stores/auth-store";
import { USER_ROLE } from "@/shared/constant/constants";

describe("auth store", () => {
  it("persists and clears the active session", () => {
    useAuthStore.getState().setSession("abc", {
      id: 1,
      name: "Asha Patel",
      email: "asha@example.com",
      role: USER_ROLE,
    });
    expect(useAuthStore.getState().accessToken).toBe("abc");
    expect(JSON.parse(localStorage.getItem("admit.auth") ?? "{}").state.accessToken).toBe("abc");

    useAuthStore.getState().clearAuth();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("restores a token from the previous storage format", () => {
    localStorage.setItem("admit.token", "legacy-token");

    useAuthStore.persist.rehydrate();

    expect(useAuthStore.getState().accessToken).toBe("legacy-token");
  });

  it("keeps the in-memory session usable when the browser blocks storage", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(() =>
      useAuthStore.getState().setSession("abc", {
        id: 1,
        name: "Asha Patel",
        email: "asha@example.com",
        role: USER_ROLE,
      }),
    ).not.toThrow();
    expect(useAuthStore.getState().accessToken).toBe("abc");
    expect(console.warn).toHaveBeenCalledWith("Auth state couldn't be persisted to local storage.");
  });
});

describe("ApiError", () => {
  it("carries the HTTP status", () => {
    const error = new ApiError("Nope", 409);

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ name: "ApiError", message: "Nope", status: 409 });
  });
});
