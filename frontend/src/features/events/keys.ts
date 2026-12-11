import type { EventQuery } from "./schemas";

export const eventKeys = {
  all: ["events"] as const,
  list: (query: EventQuery) => ["events", "list", query] as const,
};
