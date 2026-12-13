import type { z } from "zod";
import type { loginSchema, registerSchema, userSchema } from "./auth.schema";
import type { ReactNode } from "react";
import type { Role } from "../../shared/constant/constants";

export type User = z.infer<typeof userSchema>;
export type { Role };
export type LoginData = z.output<typeof loginSchema>;
export type RegisterData = z.output<typeof registerSchema>;

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}