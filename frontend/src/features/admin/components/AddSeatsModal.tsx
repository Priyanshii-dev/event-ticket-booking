import { Button, Input, Modal } from "@/shared/components/ui";
import { pluralise } from "@/shared/lib/format";
import { useAddSeatsForm } from "../hooks/useAddSeatsForm";
import type { EventActionModalProps } from "../admin.types";

export function AddSeatsModal({ event, onClose }: EventActionModalProps) {
  const {
    register,
    formState: { errors },
    submitError,
    onSubmit,
    saving,
  } = useAddSeatsForm(event, onClose);

  return (
    <Modal open title="Add seats" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <p className="text-muted">
          <strong className="text-ink">{event.name}</strong> has{" "}
          {pluralise(event.seats_available, "seat")} available.
        </p>
        <Input
          label="Seats to add"
          inputMode="numeric"
          autoFocus
          error={errors.seats?.message}
          {...register("seats")}
        />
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
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
