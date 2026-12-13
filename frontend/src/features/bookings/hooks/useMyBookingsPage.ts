import { useState } from "react";
import { hasStarted, pluralise } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";
import { getErrorMessage } from "@/shared/lib/errors";
import { CONFIRMED_STATUS } from "@/shared/constant/constants";
import type { Booking } from "../bookings.types";
import { useCancelBooking, useMyBookings } from "./useBookings";

export function useMyBookingsPage() {
  const { notify } = useToast();
  const bookingsQuery = useMyBookings();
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

  const isUpcoming = (booking: Booking) =>
    booking.status === CONFIRMED_STATUS && !hasStarted(booking.event.starts_at);
  const upcoming = (bookingsQuery.data ?? []).filter(isUpcoming);
  const history = (bookingsQuery.data ?? []).filter((booking) => !isUpcoming(booking));

  return {
    ...bookingsQuery,
    cancelBooking,
    pendingCancel,
    setPendingCancel,
    confirmCancel,
    upcoming,
    history,
  };
}
