import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/client";

const MAX_RETRIES = 2;

/** Retrying a 4xx never helps; only retry network and server failures. */
export const shouldRetry = (failureCount: number, error: Error): boolean =>
  !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < MAX_RETRIES;

export const createQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } } });
