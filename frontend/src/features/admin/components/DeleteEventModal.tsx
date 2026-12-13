import { Button, Modal } from "@/shared/components/ui";
import { useToast } from "@/shared/toast/useToast";
import { getErrorMessage } from "@/shared/lib/errors";
import { useDeleteEvent } from "@/features/events/hooks/useEventMutations";
import type { EventActionModalProps } from "../admin.types";

export function DeleteEventModal({ event, onClose }: EventActionModalProps) {
  const { notify } = useToast();
  const deleteEvent = useDeleteEvent();

  const confirm = async () => {
    try {
      await deleteEvent.mutateAsync(event.id);
      notify(`${event.name} was deleted.`, "success");
      onClose();
    } catch (failure) {
      notify(getErrorMessage(failure, "Couldn't delete the event."), "error");
    }
  };

  return (
    <Modal open title="Delete this event?" onClose={onClose}>
      <p className="text-muted">
        <strong className="text-ink">{event.name}</strong> and every booking
        made for it will be permanently removed.
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Keep event
        </Button>
        <Button
          variant="danger"
          onClick={confirm}
          loading={deleteEvent.isPending}
        >
          Delete event
        </Button>
      </div>
    </Modal>
  );
}
