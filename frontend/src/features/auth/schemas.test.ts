import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.schema";

const registration = { name: "Asha Patel", email: "asha@example.com", password: "Sup3rSecret!", confirmPassword: "Sup3rSecret!" };

describe("registerSchema", () => {
  it("accepts matching, long-enough passwords", () => {
    expect(registerSchema.safeParse(registration).success).toBe(true);
  });

  it("points at confirmPassword when the passwords differ", () => {
    const result = registerSchema.safeParse({ ...registration, confirmPassword: "different" });

    expect(result.error?.issues[0]).toMatchObject({ path: ["confirmPassword"], message: "The passwords don't match." });
  });

  it.each([
    [{ email: "nope" }, "email"],
    [{ password: "short", confirmPassword: "short" }, "password"],
    [{ name: " " }, "name"],
  ])("rejects %j", (overrides, field) => {
    expect(registerSchema.safeParse({ ...registration, ...overrides }).error?.issues[0]?.path).toEqual([field]);
  });
});

describe("loginSchema", () => {
  it("requires a valid email and a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@", password: "x" }).success).toBe(false);
  });
});
