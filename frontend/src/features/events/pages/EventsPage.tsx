import { ArrowDown, Ticket } from "lucide-react";
import { Button, EmptyState } from "@/shared/components/ui";
import { pluralise, timeUntil } from "@/shared/lib/format";
import { BookingModal } from "@/features/bookings/components/BookingModal";
import { EventFilters } from "../components/EventFilters";
import { TicketCard } from "../components/TicketCard";
import { useEventsPage } from "../hooks/useEventsPage";

export function EventsPage() {
  const {
    query,
    filterError,
    data: events,
    isPending,
    queryError,
    refetch,
    selected,
    setSelected,
    nextUp,
    ...filterControls
  } = useEventsPage();

  return (
    <div className="space-y-4 sm:space-y-5">
      <header className="relative isolate overflow-hidden rounded-3xl bg-ink px-5 py-6 text-white shadow-lift sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-8 sm:py-7">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-32 -z-10 size-80 rounded-full bg-ultraviolet/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute right-8 top-1/2 -z-10 hidden size-20 -translate-y-1/2 rotate-12 place-items-center rounded-3xl border border-white/15 bg-white/10 text-white/80 md:grid"
        >
          <Ticket className="size-10" strokeWidth={1.7} />
        </div>

        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-white/80">
            <span className="size-1.5 rounded-full bg-flamingo" aria-hidden="true" />
            FIND YOUR NEXT LIVE MOMENT
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Make it a night to remember<span className="text-flamingo">.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            {events
              ? `${pluralise(events.length, "event")} to choose from.${nextUp ? ` Next up: ${nextUp.name}, ${timeUntil(nextUp.starts_at).toLowerCase()}.` : ""}`
              : "Find your event, pick your tickets, and make a plan."}
          </p>
        </div>

        <a
          href="#event-search-heading"
          className="relative mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-paper sm:mt-0"
        >
          Browse events
          <ArrowDown className="size-4" aria-hidden="true" />
        </a>
      </header>

      <EventFilters {...filterControls} error={filterError} />

      {isPending && query !== null && (
        <div className="space-y-5" role="status" aria-label="Loading events">
          {[0, 1, 2].map((key) => (
            <div key={key} className="skeleton h-56 sm:h-48" />
          ))}
        </div>
      )}

      {queryError && (
        <EmptyState
          title="Couldn't load events"
          description={queryError.message}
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
        <ul className="grid gap-4 lg:grid-cols-2">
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
