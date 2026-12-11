import { request } from "@/shared/api/client";
import { authResponseSchema, userSchema, type LoginData, type RegisterData, type User } from "./schemas";

export const login = (data: LoginData) =>
  request("/api/auth/login", authResponseSchema, { method: "POST", body: data });

export const register = ({ name, email, password }: RegisterData) =>
  request("/api/auth/register", authResponseSchema, { method: "POST", body: { name, email, password } });

export const fetchMe = (): Promise<User> => request("/api/auth/me", userSchema);
