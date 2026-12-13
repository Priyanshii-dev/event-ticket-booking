import { z } from "zod";
import {
  emailSchema,
  positiveIdSchema,
  userNameSchema,
} from "@/shared/schemas/common";
import { ADMIN_ROLE, USER_ROLE } from "@/shared/constant/constants";

export const userSchema = z.object({
  id: positiveIdSchema,
  name: userNameSchema,
  email: emailSchema,
  role: z.union([z.literal(USER_ROLE), z.literal(ADMIN_ROLE)]),
});

export const authResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  user: userSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    name: userNameSchema,
    email: emailSchema,
    password: z.string().min(8, "Use at least 8 characters.").max(128, "Use at most 128 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });
