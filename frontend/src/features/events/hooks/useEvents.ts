import { keepPreviousData } from "@tanstack/react-query";
import { useFetchData } from "@/api/hooks";
import { API_ENDPOINTS } from "@/api/endpoints";
import { request } from "@/api/instance";
import { z } from "zod";
import { eventSchema } from "../events.schema";
import type { EventItem, EventQuery } from "../events.types";

export const eventKeys = {
  all: ["events"] as const,
  list: (query: EventQuery) => ["events", "list", query] as const,
};

export const fetchEvents = (query: EventQuery): Promise<EventItem[]> =>
  request(API_ENDPOINTS.EVENTS.SEARCH, z.array(eventSchema), { query });

const REFRESH_EVERY_MS = 60_000;

/** `query` is null while the filter inputs are invalid, which pauses fetching. */
export function useEvents(query: EventQuery | null) {
  return useFetchData({
    queryKey: eventKeys.list(query ?? { upcoming_only: true }),
    queryFn: () => fetchEvents(query as EventQuery),
    enabled: query !== null,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_EVERY_MS,
  });
}
