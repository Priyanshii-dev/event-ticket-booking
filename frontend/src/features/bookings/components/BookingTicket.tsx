import type { CSSProperties } from "react";
import { CalendarClock, MapPin } from "lucide-react";
import { categoryMeta } from "@/features/events/constants";
import { CategoryTag } from "@/features/events/components/CategoryTag";
import { Button } from "@/shared/components/ui";
import { cn } from "@/shared/lib/cn";
import { formatEventDate, formatFullDate, formatPrice, hasStarted, pluralise } from "@/shared/lib/format";
import type { Booking } from "../bookings.types";
import { REJECTED_STATUS } from "@/shared/constant/constants";

interface BookingTicketProps {
  booking: Booking;
  onCancel?: (booking: Booking) => void;
  /** Keep the stub underneath, whatever the screen size (used inside the booking dialog). */
  stacked?: boolean;
  /** Play the tear-away animation on the stub. */
  tearing?: boolean;
}

export const bookingRef = (id: number) => `ADM-${String(id).padStart(6, "0")}`;

export function BookingTicket({ booking, onCancel, stacked = false, tearing = false }: BookingTicketProps) {
  const { event } = booking;
  const cancelled = booking.status === REJECTED_STATUS;
  const canCancel = booking.can_cancel && !hasStarted(event.starts_at);

  return (
    <div className="ticket-shell">
      <article
        className="ticket"
        data-layout={stacked ? "stacked" : undefined}
        data-state={cancelled ? "void" : undefined}
        style={{ "--stub-color": categoryMeta(event.category).color } as CSSProperties}
      >
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CategoryTag category={event.category} />
            {cancelled ? (
              <span className="stamp">REJECTED</span>
            ) : (
              <span className="rounded-full bg-mint/20 px-2.5 py-1 text-xs font-bold">Confirmed</span>
            )}
          </div>
          <h3 className="text-2xl font-extrabold sm:text-3xl">{event.name}</h3>
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="size-4 shrink-0 text-muted" aria-hidden="true" />
            {event.venue}
          </p>
          <p className="flex items-center gap-2 text-sm">
            <CalendarClock className="size-4 shrink-0 text-muted" aria-hidden="true" />
            {formatEventDate(event.starts_at)}
          </p>
          <p className="mt-auto text-sm">
            <strong>{pluralise(booking.tickets, "ticket")}</strong> × {formatPrice(booking.unit_price)} ={" "}
            <strong>{formatPrice(booking.total_price)}</strong>
          </p>
          <p className="text-xs text-muted">Booked {formatFullDate(booking.booked_at)}</p>
        </div>

        <div
          className={cn(
            "ticket-stub grid grid-cols-[1fr_auto] items-center gap-3 p-4",
            !stacked && "sm:grid-cols-1 sm:content-between sm:p-5",
            tearing && "tear-away",
          )}
        >
          <div>
            <div className="barcode" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-bold tabular-nums">{bookingRef(booking.id)}</p>
          </div>
          {onCancel && canCancel && (
            <Button variant="secondary" size="sm" onClick={() => onCancel(booking)}>
              Cancel
            </Button>
          )}
        </div>
      </article>
    </div>
  );
}
