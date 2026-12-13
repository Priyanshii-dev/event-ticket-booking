import type { EventItem } from "@/features/events/events.types";

export type { EventItem };

export interface EventFormModalProps {
  event?: EventItem;
  onClose: () => void;
}

export interface EventActionModalProps {
  event: EventItem;
  onClose: () => void;
}