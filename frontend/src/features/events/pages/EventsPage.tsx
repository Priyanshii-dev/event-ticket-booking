import { useState } from "react";
import { BookingModal } from "@/features/bookings";
import { Button, EmptyState } from "@/shared/components/ui";
import { pluralise, timeUntil } from "@/shared/lib/format";
import { EventFilters } from "../components/EventFilters";
import { TicketCard } from "../components/TicketCard";
import { useEventFilters } from "../hooks/useEventFilters";
import { useEvents } from "../hooks/useEvents";
import type { EventItem } from "../schemas";

export function EventsPage() {
  const { query, error: filterError, ...filterControls } = useEventFilters();
  const { data: events, isPending, isError, error, refetch } = useEvents(query);
  const [selected, setSelected] = useState<EventItem | null>(null);

  const nextUp = events?.find((event) => !event.has_started && !event.is_sold_out);

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <h1 className="text-4xl font-extrabold sm:text-6xl">What's on</h1>
        <p className="mt-3 text-lg text-muted">
          {events
            ? `${pluralise(events.length, "event")} to choose from.${nextUp ? ` Next up: ${nextUp.name}, ${timeUntil(nextUp.starts_at).toLowerCase()}.` : ""}`
            : "Pick an event, choose your tickets, done."}
        </p>
      </header>

      <EventFilters {...filterControls} error={filterError} />

      {isPending && query !== null && (
        <div className="space-y-5" role="status" aria-label="Loading events">
          {[0, 1, 2].map((key) => (
            <div key={key} className="skeleton h-56 sm:h-48" />
          ))}
        </div>
      )}

      {isError && (
        <EmptyState
          title="Couldn't load events"
          description={error.message}
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      )}

      {events && events.length === 0 && (
        <EmptyState
          title="Nothing matches those filters"
          description="Try a different search, widen the date or price range, or clear the filters."
          action={
            <Button variant="secondary" onClick={filterControls.reset}>
              Clear all filters
            </Button>
          }
        />
      )}

      {events && events.length > 0 && (
        <ul className="grid gap-6 lg:grid-cols-2">
          {events.map((event) => (
            <li key={event.id}>
              <TicketCard event={event} onBook={setSelected} />
            </li>
          ))}
        </ul>
      )}

      {selected && <BookingModal event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
