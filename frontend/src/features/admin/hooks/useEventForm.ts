import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { CATEGORIES } from "@/features/events/constants";
import {
  useCreateEvent,
  useUpdateEvent,
} from "@/features/events/hooks/useEventMutations";
import { eventFormSchema } from "@/features/events/events.schema";
import type {
  EventCreateData,
  EventEditData,
} from "@/features/events/events.types";
import type { EventFormModalProps } from "../admin.types";
import { getErrorMessage } from "@/shared/lib/errors";
import { toDateTimeLocal } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";

type EventFormInput = z.input<typeof eventFormSchema>;
type EventFormOutput = z.output<typeof eventFormSchema>;

const isCreateData = (
  data: EventEditData | EventCreateData,
): data is EventCreateData => "seats_available" in data;

export function useEventForm({ event, onClose }: EventFormModalProps) {
  const { notify } = useToast();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const [submitError, setSubmitError] = useState<string>();
  const isEditing = event !== undefined;
  const form = useForm<EventFormInput, unknown, EventFormOutput>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      code: event?.code ?? "",
      name: event?.name ?? "",
      venue: event?.venue ?? "",
      category: event?.category ?? CATEGORIES[0].value,
      starts_at: event ? toDateTimeLocal(event.starts_at) : "",
      ticket_price: event ? String(event.ticket_price) : "",
      seats_available: "",
      form_mode: event ? "edit" : "create",
    },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    setSubmitError(undefined);
    try {
      if (isCreateData(data)) {
        await createEvent.mutateAsync(data);
      } else {
        await updateEvent.mutateAsync({ id: event!.id, data });
      }
      notify(isEditing ? "Event updated." : "Event created.", "success");
      onClose();
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't save the event."));
    }
  });

  return {
    ...form,
    isEditing,
    submitError,
    onSubmit,
    saving:
      form.formState.isSubmitting ||
      createEvent.isPending ||
      updateEvent.isPending,
  };
}
