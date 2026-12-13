import type { CSSProperties } from "react";
import { CalendarClock, MapPin } from "lucide-react";
import { Button } from "@/shared/components/ui";
import { formatEventDate, formatPrice, hasStarted, pluralise, timeUntil } from "@/shared/lib/format";
import { LOW_SEATS_THRESHOLD, categoryMeta } from "../constants";
import type { EventItem } from "../events.types";
import { CategoryTag } from "./CategoryTag";

interface TicketCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

function describeAvailability(event: EventItem, started: boolean) {
  if (started) return { buttonLabel: "Started", note: "Booking closed" };
  if (event.is_sold_out) return { buttonLabel: "Sold out", note: "No seats left" };
  if (event.seats_available <= LOW_SEATS_THRESHOLD) {
    return { buttonLabel: "Book", note: `Only ${event.seats_available} left` };
  }
  return { buttonLabel: "Book", note: `${pluralise(event.seats_available, "seat")} left` };
}

export function TicketCard({ event, onBook }: TicketCardProps) {
  const started = event.has_started || hasStarted(event.starts_at);
  const unavailable = started || event.is_sold_out;
  const { buttonLabel, note } = describeAvailability(event, started);

  return (
    <div className="ticket-shell">
      <article
        className="ticket"
        data-state={unavailable ? "off" : undefined}
        style={{ "--stub-color": categoryMeta(event.category).color } as CSSProperties}
      >
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <CategoryTag category={event.category} />
            <span className="text-sm font-semibold text-muted">{timeUntil(event.starts_at)}</span>
          </div>
          <h3 className="text-2xl font-extrabold sm:text-3xl">{event.name}</h3>
          <div className="mt-auto space-y-1.5 text-sm">
            <p className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-muted" aria-hidden="true" />
              {event.venue}
            </p>
            <p className="flex items-center gap-2">
              <CalendarClock className="size-4 shrink-0 text-muted" aria-hidden="true" />
              {formatEventDate(event.starts_at)}
            </p>
          </div>
        </div>

        <div className="ticket-stub flex items-center justify-between gap-3 p-4 sm:flex-col sm:items-stretch sm:justify-between sm:p-5">
          <div>
            <p className="font-display text-3xl font-extrabold leading-none tabular-nums">
              {formatPrice(event.ticket_price)}
            </p>
            <p className="mt-1.5 text-xs font-semibold">{note}</p>
          </div>
          <Button
            onClick={() => onBook(event)}
            disabled={unavailable}
            aria-label={unavailable ? `${event.name}: ${buttonLabel}` : `Book tickets for ${event.name}`}
          >
            {buttonLabel}
          </Button>
        </div>
      </article>
    </div>
  );
}
