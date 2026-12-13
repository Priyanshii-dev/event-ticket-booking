import { useState } from "react";
import type { EventItem } from "../events.types";
import { useEventFilters } from "./useEventFilters";
import { useEvents } from "./useEvents";

export function useEventsPage() {
  const filter = useEventFilters();
  const eventsQuery = useEvents(filter.query);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const nextUp = eventsQuery.data?.find(
    (event) => !event.has_started && !event.is_sold_out,
  );
  const { error: filterError, ...filterControls } = filter;
  const { error: queryError, ...queryControls } = eventsQuery;

  return {
    ...filterControls,
    filterError: filterError ?? undefined,
    ...queryControls,
    queryError,
    selected,
    setSelected,
    nextUp,
  };
}
