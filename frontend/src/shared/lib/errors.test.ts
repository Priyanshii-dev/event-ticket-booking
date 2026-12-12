import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./errors";

describe("getErrorMessage", () => {
  it("uses the message of a real error", () => {
    expect(getErrorMessage(new Error("Boom"), "Fallback")).toBe("Boom");
  });

  it("uses the fallback for anything else that was thrown", () => {
    expect(getErrorMessage("a string", "Fallback")).toBe("Fallback");
    expect(getErrorMessage(undefined, "Fallback")).toBe("Fallback");
  });
});
