import { z } from "zod";
import { useAuthStore } from "@/stores/auth-store";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
}

const errorBody = z.object({ detail: z.string() });

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "")
      params.set(key, String(value));
  }
  const queryString = params.toString();
  return `${BASE_URL}${path}${queryString ? `?${queryString}` : ""}`;
}

async function send(
  path: string,
  { method = "GET", body, query }: RequestOptions,
): Promise<Response> {
  const token = useAuthStore.getState().accessToken;
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Can't reach the server. Check your connection and that the API is running.",
      0,
    );
  }

  if (!response.ok) {
    const parsed = errorBody.safeParse(await response.json().catch(() => null));
    const message = parsed.success
      ? parsed.data.detail
      : `Something went wrong (${response.status}).`;
    if (response.status === 401 && token) useAuthStore.getState().clearAuth();
    throw new ApiError(message, response.status);
  }
  return response;
}

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const response = await send(path, options);
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success)
    throw new ApiError("The server sent an unexpected response.", 502);
  return parsed.data;
}

export async function requestNoContent(
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  await send(path, options);
}
