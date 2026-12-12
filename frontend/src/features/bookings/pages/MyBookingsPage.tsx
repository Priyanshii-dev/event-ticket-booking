import { useState } from "react";
import { Link } from "react-router";
import { Button, EmptyState, Modal, Spinner } from "@/shared/components/ui";
import { formatEventDate, hasStarted, pluralise } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";
import { BookingTicket } from "../components/BookingTicket";
import { useCancelBooking, useMyBookings } from "../hooks/useBookings";
import type { Booking } from "../schemas";
import { getErrorMessage } from "@/shared/lib/errors";

export function MyBookingsPage() {
  const { notify } = useToast();
  const { data: bookings, isPending, isError, error, refetch } = useMyBookings();
  const cancelBooking = useCancelBooking();
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);

  const confirmCancel = async (booking: Booking) => {
    try {
      await cancelBooking.mutateAsync(booking.id);
      notify(`Cancelled. ${pluralise(booking.tickets, "seat")} went back on sale.`, "success");
    } catch (failure) {
      notify(getErrorMessage(failure, "Couldn't cancel the booking."), "error");
    } finally {
      setPendingCancel(null);
    }
  };

  const isUpcoming = (booking: Booking) => booking.status === "confirmed" && !hasStarted(booking.event.starts_at);
  const upcoming = (bookings ?? []).filter(isUpcoming);
  const history = (bookings ?? []).filter((booking) => !isUpcoming(booking));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-extrabold sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-muted">Every ticket you've booked, with a Cancel button while there's still time.</p>
      </header>

      {isPending && (
        <div className="flex justify-center py-16" role="status" aria-label="Loading bookings">
          <Spinner className="size-8 text-ultraviolet" />
        </div>
      )}

      {isError && (
        <EmptyState
          title="Couldn't load your bookings"
          description={error.message}
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      )}

      {bookings && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="When you book an event, your ticket shows up here."
          action={
            <Link to="/" className="btn btn-primary">
              Find an event
            </Link>
          }
        />
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-heading" className="space-y-5">
          <h2 id="upcoming-heading" className="text-2xl font-bold">
            Upcoming
          </h2>
          {upcoming.map((booking) => (
            <BookingTicket key={booking.id} booking={booking} onCancel={setPendingCancel} />
          ))}
        </section>
      )}

      {history.length > 0 && (
        <section aria-labelledby="history-heading" className="space-y-5">
          <h2 id="history-heading" className="text-2xl font-bold">
            Past and cancelled
          </h2>
          {history.map((booking) => (
            <BookingTicket key={booking.id} booking={booking} />
          ))}
        </section>
      )}

      {pendingCancel && (
        <Modal open title="Cancel this booking?" onClose={() => setPendingCancel(null)}>
          <p className="text-muted">
            {pluralise(pendingCancel.tickets, "ticket")} for <strong className="text-ink">{pendingCancel.event.name}</strong>{" "}
            on {formatEventDate(pendingCancel.event.starts_at)} will go back on sale. This can't be undone.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setPendingCancel(null)}>
              Keep booking
            </Button>
            <Button variant="danger" onClick={() => confirmCancel(pendingCancel)} loading={cancelBooking.isPending}>
              Cancel booking
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
