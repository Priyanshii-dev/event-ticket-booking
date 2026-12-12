import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/client";
import { createQueryClient, shouldRetry } from "./queryClient";

describe("shouldRetry", () => {
  it("never retries a client error", () => {
    expect(shouldRetry(0, new ApiError("Forbidden", 403))).toBe(false);
    expect(shouldRetry(0, new ApiError("Missing", 404))).toBe(false);
  });

  it("retries server and network failures, but only twice", () => {
    expect(shouldRetry(0, new ApiError("Boom", 500))).toBe(true);
    expect(shouldRetry(1, new ApiError("Offline", 0))).toBe(true);
    expect(shouldRetry(2, new ApiError("Boom", 500))).toBe(false);
  });

  it("retries unexpected errors", () => {
    expect(shouldRetry(0, new Error("???"))).toBe(true);
  });
});

describe("createQueryClient", () => {
  it("applies the retry policy and a 30 second freshness window", () => {
    const options = createQueryClient().getDefaultOptions().queries;

    expect(options?.retry).toBe(shouldRetry);
    expect(options?.staleTime).toBe(30_000);
  });
});
