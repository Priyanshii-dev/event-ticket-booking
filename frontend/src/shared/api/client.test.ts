import { describe, expect, it, vi } from "vitest";
import { ApiError, tokenStorage } from "./client";

describe("tokenStorage", () => {
  it("stores, reads and clears the token", () => {
    tokenStorage.set("abc");
    expect(tokenStorage.get()).toBe("abc");

    tokenStorage.clear();
    expect(tokenStorage.get()).toBeNull();
  });

  it("never throws when the browser blocks storage", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(blocked);

    expect(tokenStorage.get()).toBeNull();
    expect(() => tokenStorage.set("abc")).not.toThrow();
    expect(() => tokenStorage.clear()).not.toThrow();
  });
});

describe("ApiError", () => {
  it("carries the HTTP status", () => {
    const error = new ApiError("Nope", 409);

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ name: "ApiError", message: "Nope", status: 409 });
  });
});
