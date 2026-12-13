import { Button, Input, Modal, Select } from "@/shared/components/ui";
import { useEventForm } from "../hooks/useEventForm";
import { CATEGORIES } from "@/features/events/constants";
import type { EventFormModalProps } from "../admin.types";

const CATEGORY_OPTIONS = CATEGORIES.map(({ value, label }) => ({
  value,
  label,
}));

export function EventFormModal({ event, onClose }: EventFormModalProps) {
  const {
    register,
    formState: { errors },
    isEditing,
    submitError,
    onSubmit,
    saving,
  } = useEventForm({ event, onClose });

  return (
    <Modal
      open
      title={isEditing ? "Edit event" : "New event"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" {...register("form_mode")} />
        <Input
          label="Event name"
          error={errors.name?.message}
          {...register("name")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Event code"
            hint="Unique, e.g. RAGA-2027"
            error={errors.code?.message}
            {...register("code")}
          />
          <Select
            label="Category"
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register("category")}
          />
        </div>
        <Input
          label="Venue"
          error={errors.venue?.message}
          {...register("venue")}
        />
        <Input
          label="Date and time"
          type="datetime-local"
          error={errors.starts_at?.message}
          {...register("starts_at")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Ticket price (₹)"
            inputMode="decimal"
            error={errors.ticket_price?.message}
            {...register("ticket_price")}
          />
          {!isEditing && (
            <Input
              label="Seats available"
              inputMode="numeric"
              error={errors.seats_available?.message}
              {...register("seats_available")}
            />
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
