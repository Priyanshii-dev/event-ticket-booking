import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addSeats, createEvent, deleteEvent, updateEvent } from "../api";
import { eventKeys } from "../keys";
import type { EventEditData } from "../schemas";

/** Every admin change refreshes the event lists (and the bookings that embed events). */
function useRefreshAfter<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["bookings"] }),
    ]),
  });
}

export const useCreateEvent = () => useRefreshAfter(createEvent);
export const useUpdateEvent = () =>
  useRefreshAfter(({ id, data }: { id: number; data: EventEditData }) => updateEvent(id, data));
export const useDeleteEvent = () => useRefreshAfter(deleteEvent);
export const useAddSeats = () =>
  useRefreshAfter(({ id, seats }: { id: number; seats: number }) => addSeats(id, seats));
