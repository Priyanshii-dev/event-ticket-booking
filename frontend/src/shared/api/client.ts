import { z } from "zod";

const TOKEN_KEY = "admit.token";
const BASE_URL = import.meta.env.VITE_API_URL ?? "";

/** localStorage can throw (private mode, blocked storage), so every access is guarded. */
export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* the session simply won't survive a refresh */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;

/** Lets the auth feature react to an expired session without the client importing it. */
export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  onUnauthorized = handler;
};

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
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const queryString = params.toString();
  return `${BASE_URL}${path}${queryString ? `?${queryString}` : ""}`;
}

async function send(path: string, { method = "GET", body, query }: RequestOptions): Promise<Response> {
  const token = tokenStorage.get();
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
    throw new ApiError("Can't reach the server. Check your connection and that the API is running.", 0);
  }

  if (!response.ok) {
    const parsed = errorBody.safeParse(await response.json().catch(() => null));
    const message = parsed.success ? parsed.data.detail : `Something went wrong (${response.status}).`;
    if (response.status === 401 && token) onUnauthorized?.();
    throw new ApiError(message, response.status);
  }
  return response;
}

/** Call the API and validate the JSON against a Zod schema before it reaches the UI. */
export async function request<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options);
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) throw new ApiError("The server sent an unexpected response.", 502);
  return parsed.data;
}

/** For endpoints that answer 204 No Content. */
export async function requestNoContent(path: string, options: RequestOptions = {}): Promise<void> {
  await send(path, options);
}
