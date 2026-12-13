import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CategoryTag } from "@/features/events/components/CategoryTag";
import type { EventItem } from "@/features/events/events.types";
import { Button, Modal, Stepper } from "@/shared/components/ui";
import { formatEventDate, formatPrice, pluralise } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";
import { useBookEvent } from "../hooks/useBookings";
import { ticketCountSchema } from "../bookings.schema";
import type { Booking } from "../bookings.types";
import { BookingTicket } from "./BookingTicket";
import { getErrorMessage } from "@/shared/lib/errors";

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
}

export function BookingModal({ event, onClose }: BookingModalProps) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const bookEvent = useBookEvent();
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string>();
  const [confirmed, setConfirmed] = useState<Booking>();

  const total = event.ticket_price * tickets;

  const submit = async () => {
    const check = ticketCountSchema(event.seats_available).safeParse(tickets);
    if (!check.success) {
      setError(check.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    try {
      setConfirmed(await bookEvent.mutateAsync({ eventId: event.id, tickets: check.data }));
    } catch (failure) {
      const message = getErrorMessage(failure, "Booking failed. Please try again.");
      setError(message);
      notify(message, "error");
    }
  };

  return (
    <Modal open title={confirmed ? "You're in" : "Book tickets"} onClose={onClose}>
      {confirmed ? (
        <div className="space-y-5">
          <BookingTicket booking={confirmed} stacked tearing />
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Keep browsing
            </Button>
            <Button onClick={() => void navigate({ to: "/bookings" })}>View my bookings</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            <CategoryTag category={event.category} />
            <h3 className="text-2xl font-extrabold">{event.name}</h3>
            <p className="text-sm text-muted">
              {event.venue} · {formatEventDate(event.starts_at)}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl bg-paper p-4">
            <div>
              <p className="text-sm font-semibold">How many tickets?</p>
              <p className="hint !mt-0.5">{pluralise(event.seats_available, "seat")} left</p>
            </div>
            <Stepper label="tickets" value={tickets} min={1} max={event.seats_available} onChange={setTickets} />
          </div>

          <div className="flex items-baseline justify-between border-t border-dashed border-ink/25 pt-4">
            <p className="text-sm text-muted">
              {pluralise(tickets, "ticket")} × {formatPrice(event.ticket_price)}
            </p>
            <p className="font-display text-3xl font-extrabold tabular-nums">{formatPrice(total)}</p>
          </div>

          {error && (
            <p role="alert" className="field-error !mt-0">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Not now
            </Button>
            <Button onClick={submit} loading={bookEvent.isPending}>
              Confirm booking
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
