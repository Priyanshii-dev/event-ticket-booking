import { useState } from "react";
import {
  CATEGORIES,
  eventCreateSchema,
  eventEditSchema,
  useCreateEvent,
  useUpdateEvent,
  type EventCreateData,
  type EventEditData,
  type EventItem,
} from "@/features/events";
import { Button, Input, Modal, Select } from "@/shared/components/ui";
import { useZodForm } from "@/shared/hooks/useZodForm";
import { toDateTimeLocal } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";
import { getErrorMessage } from "@/shared/lib/errors";

interface EventFormModalProps {
  /** Pass an event to edit it; omit to create a new one. */
  event?: EventItem;
  onClose: () => void;
}

const isCreateData = (data: EventEditData | EventCreateData): data is EventCreateData =>
  "seats_available" in data;

const CATEGORY_OPTIONS = CATEGORIES.map(({ value, label }) => ({ value, label }));

export function EventFormModal({ event, onClose }: EventFormModalProps) {
  const { notify } = useToast();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const [submitError, setSubmitError] = useState<string>();
  const isEditing = event !== undefined;

  // Create asks for seats too; edit doesn't (seats change through "Add seats").
  const { values, errors, setValue, handleSubmit } = useZodForm(isEditing ? eventEditSchema : eventCreateSchema, {
    code: event?.code ?? "",
    name: event?.name ?? "",
    venue: event?.venue ?? "",
    category: event?.category ?? "concert",
    starts_at: event ? toDateTimeLocal(event.starts_at) : "",
    ticket_price: event ? String(event.ticket_price) : "",
    seats_available: "",
  });

  const onValid = handleSubmit(async (data) => {
    setSubmitError(undefined);
    try {
      if (isCreateData(data)) {
        await createEvent.mutateAsync(data);
      } else {
        // Only the edit form produces data without seats, so `event` is defined here.
        await updateEvent.mutateAsync({ id: event!.id, data });
      }
      notify(isEditing ? "Event updated." : "Event created.", "success");
      onClose();
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't save the event."));
    }
  });

  const saving = createEvent.isPending || updateEvent.isPending;

  return (
    <Modal open title={isEditing ? "Edit event" : "New event"} onClose={onClose}>
      <form onSubmit={onValid} noValidate className="space-y-4">
        <Input label="Event name" value={values.name} error={errors.name} onChange={(e) => setValue("name", e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Event code" hint="Unique, e.g. RAGA-2027" value={values.code} error={errors.code} onChange={(e) => setValue("code", e.target.value)} />
          <Select label="Category" options={CATEGORY_OPTIONS} value={values.category} onChange={(e) => setValue("category", e.target.value)} />
        </div>
        <Input label="Venue" value={values.venue} error={errors.venue} onChange={(e) => setValue("venue", e.target.value)} />
        <Input label="Date and time" type="datetime-local" value={values.starts_at} error={errors.starts_at} onChange={(e) => setValue("starts_at", e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Ticket price (₹)" inputMode="decimal" value={values.ticket_price} error={errors.ticket_price} onChange={(e) => setValue("ticket_price", e.target.value)} />
          {!isEditing && (
            <Input label="Seats available" inputMode="numeric" value={values.seats_available} error={errors.seats_available} onChange={(e) => setValue("seats_available", e.target.value)} />
          )}
        </div>
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEditing ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
