import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchEvents } from "../api";
import { eventKeys } from "../keys";
import type { EventQuery } from "../schemas";

const REFRESH_EVERY_MS = 60_000;

/** `query` is null while the filter inputs are invalid, which pauses fetching. */
export function useEvents(query: EventQuery | null) {
  return useQuery({
    queryKey: eventKeys.list(query ?? { upcoming_only: true }),
    queryFn: () => fetchEvents(query as EventQuery),
    enabled: query !== null,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_EVERY_MS,
  });
}
