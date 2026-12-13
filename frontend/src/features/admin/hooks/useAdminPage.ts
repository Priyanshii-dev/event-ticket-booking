import { useMemo, useState } from "react";
import type { Category } from "@/features/events/constants";
import { useEvents } from "@/features/events/hooks/useEvents";
import type { EventItem } from "@/features/events/events.types";

export type SortColumn =
  "name" | "starts_at" | "ticket_price" | "seats_available";
type SortDirection = "ascending" | "descending";

type Dialog =
  { kind: "create" } | { kind: "edit" | "seats" | "delete"; event: EventItem };

const ALL_EVENTS = { upcoming_only: false } as const;

export function useAdminPage() {
  const [category, setCategory] = useState<Category | "">("");
  const {
    data: events,
    isPending,
    isError,
    error,
    refetch,
  } = useEvents(category ? { ...ALL_EVENTS, category } : ALL_EVENTS);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [sort, setSort] = useState<{
    column: SortColumn;
    direction: SortDirection;
  } | null>(null);

  const sortedEvents = useMemo(() => {
    if (!events || !sort) return events;

    return [...events].sort((a, b) => {
      const comparison =
        sort.column === "name"
          ? a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
          : sort.column === "starts_at"
            ? Date.parse(a.starts_at) - Date.parse(b.starts_at)
            : sort.column === "ticket_price"
              ? a.ticket_price - b.ticket_price
              : a.seats_available - b.seats_available;
      return sort.direction === "ascending" ? comparison : -comparison;
    });
  }, [events, sort]);

  const toggleSort = (column: SortColumn) => {
    setSort((current) => ({
      column,
      direction:
        current?.column === column && current.direction === "ascending"
          ? "descending"
          : "ascending",
    }));
  };

  return {
    category,
    setCategory,
    events,
    sortedEvents,
    isPending,
    isError,
    error,
    refetch,
    sort,
    toggleSort,
    dialog,
    closeDialog: () => setDialog(null),
    openCreateDialog: () => setDialog({ kind: "create" }),
    openEditDialog: (event: EventItem) => setDialog({ kind: "edit", event }),
    openSeatsDialog: (event: EventItem) => setDialog({ kind: "seats", event }),
    openDeleteDialog: (event: EventItem) => setDialog({ kind: "delete", event }),
  };
}
