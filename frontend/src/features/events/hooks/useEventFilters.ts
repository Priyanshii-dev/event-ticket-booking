import { useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { eventFiltersSchema } from "../events.schema";
import type { EventFilterInput } from "../events.types";

export const EMPTY_FILTERS: EventFilterInput = {
  q: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
  includePast: false,
};

/** Holds the raw filter inputs and derives the validated API query (null when invalid). */
export function useEventFilters() {
  const [filters, setFilters] = useState<EventFilterInput>(EMPTY_FILTERS);
  const debounced = useDebouncedValue(filters, 300);
  const parsed = eventFiltersSchema.safeParse(debounced);

  return {
    filters,
    setFilter: <K extends keyof EventFilterInput>(name: K, value: EventFilterInput[K]) =>
      setFilters((current) => ({ ...current, [name]: value })),
    reset: () => setFilters(EMPTY_FILTERS),
    isFiltered: JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS),
    query: parsed.success ? parsed.data : null,
    error: parsed.success ? undefined : parsed.error.issues[0]?.message,
  };
}
