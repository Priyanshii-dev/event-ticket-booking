import { useState } from "react";
import { addSeatsSchema, useAddSeats, type EventItem } from "@/features/events";
import { Button, Input, Modal } from "@/shared/components/ui";
import { useZodForm } from "@/shared/hooks/useZodForm";
import { pluralise } from "@/shared/lib/format";
import { useToast } from "@/shared/toast/useToast";
import { getErrorMessage } from "@/shared/lib/errors";

export function AddSeatsModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { notify } = useToast();
  const addSeats = useAddSeats();
  const [submitError, setSubmitError] = useState<string>();
  const { values, errors, setValue, handleSubmit } = useZodForm(addSeatsSchema, { seats: "" });

  const onValid = handleSubmit(async ({ seats }) => {
    setSubmitError(undefined);
    try {
      await addSeats.mutateAsync({ id: event.id, seats });
      notify(`Added ${pluralise(seats, "seat")} to ${event.name}.`, "success");
      onClose();
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't add seats."));
    }
  });

  return (
    <Modal open title="Add seats" onClose={onClose}>
      <form onSubmit={onValid} noValidate className="space-y-4">
        <p className="text-muted">
          <strong className="text-ink">{event.name}</strong> has {pluralise(event.seats_available, "seat")} available.
        </p>
        <Input label="Seats to add" inputMode="numeric" autoFocus value={values.seats} error={errors.seats} onChange={(e) => setValue("seats", e.target.value)} />
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={addSeats.isPending}>
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
