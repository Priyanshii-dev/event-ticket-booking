import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useAddSeats } from "@/features/events/hooks/useEventMutations";
import { addSeatsSchema } from "@/features/events/events.schema";
import type { EventItem } from "@/features/events/events.types";
import { getErrorMessage } from "@/shared/lib/errors";
import { pluralise } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";

export function useAddSeatsForm(event: EventItem, onClose: () => void) {
  const { notify } = useToast();
  const addSeats = useAddSeats();
  const [submitError, setSubmitError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: "" },
  });

  const onSubmit = form.handleSubmit(async ({ seats }) => {
    setSubmitError(undefined);
    try {
      await addSeats.mutateAsync({ id: event.id, seats });
      notify(`Added ${pluralise(seats, "seat")} to ${event.name}.`, "success");
      onClose();
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't add seats."));
    }
  });

  return {
    ...form,
    submitError,
    onSubmit,
    saving: form.formState.isSubmitting || addSeats.isPending,
  };
}
