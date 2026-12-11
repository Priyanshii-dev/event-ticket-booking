import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { eventKeys } from "@/features/events/keys";
import { bookEvent, cancelBooking, fetchMyBookings } from "../api";
import { bookingKeys } from "../keys";

export const useMyBookings = () => useQuery({ queryKey: bookingKeys.mine, queryFn: fetchMyBookings });

/** Booking and cancelling both move seats, so both bookings and event lists go stale. */
function useSeatChange<TVariables>(mutationFn: (variables: TVariables) => ReturnType<typeof bookEvent>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      ]),
  });
}

export const useBookEvent = () =>
  useSeatChange(({ eventId, tickets }: { eventId: number; tickets: number }) => bookEvent(eventId, tickets));

export const useCancelBooking = () => useSeatChange(cancelBooking);
