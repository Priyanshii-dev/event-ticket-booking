import { useState } from "react";
import { Armchair, Pencil, Plus, Trash2 } from "lucide-react";
import { CategoryTag, useEvents, type EventItem } from "@/features/events";
import { Button, EmptyState, Spinner } from "@/shared/components/ui";
import { formatEventDate, formatPrice } from "@/shared/lib/format";
import { AddSeatsModal } from "../components/AddSeatsModal";
import { DeleteEventModal } from "../components/DeleteEventModal";
import { EventFormModal } from "../components/EventFormModal";

type Dialog =
  | { kind: "create" }
  | { kind: "edit" | "seats" | "delete"; event: EventItem };

const ALL_EVENTS = { upcoming_only: false } as const;

export function AdminPage() {
  const { data: events, isPending, isError, error, refetch } = useEvents(ALL_EVENTS);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-muted">Create events, change their details, add seats or remove them.</p>
        </div>
        <Button onClick={() => setDialog({ kind: "create" })}>
          <Plus className="size-4" aria-hidden="true" /> New event
        </Button>
      </header>

      {isPending && (
        <div className="flex justify-center py-16" role="status" aria-label="Loading events">
          <Spinner className="size-8 text-ultraviolet" />
        </div>
      )}
      {isError && (
        <EmptyState title="Couldn't load events" description={error.message} action={<Button onClick={() => refetch()}>Try again</Button>} />
      )}
      {events?.length === 0 && (
        <EmptyState title="No events yet" description="Create the first one to put it on the home page." />
      )}

      {events && events.length > 0 && (
        <div className="overflow-x-auto rounded-2xl bg-card shadow-lift">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="p-4 font-semibold">Event</th>
                <th className="p-4 font-semibold">When</th>
                <th className="p-4 font-semibold">Price</th>
                <th className="p-4 font-semibold">Seats</th>
                <th className="p-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="p-4">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-xs text-muted">
                      {event.code} · {event.venue}
                    </p>
                    <CategoryTag category={event.category} />
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    {formatEventDate(event.starts_at)}
                    {event.has_started && <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-xs font-semibold">Started</span>}
                  </td>
                  <td className="p-4 tabular-nums">{formatPrice(event.ticket_price)}</td>
                  <td className="p-4 tabular-nums">{event.is_sold_out ? "Sold out" : event.seats_available}</td>
                  <td className="p-4">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: "edit", event })} aria-label={`Edit ${event.name}`}>
                        <Pencil className="size-3.5" aria-hidden="true" /> Edit
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: "seats", event })} aria-label={`Add seats to ${event.name}`}>
                        <Armchair className="size-3.5" aria-hidden="true" /> Seats
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "delete", event })} aria-label={`Delete ${event.name}`}>
                        <Trash2 className="size-3.5 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === "create" && <EventFormModal onClose={close} />}
      {dialog?.kind === "edit" && <EventFormModal event={dialog.event} onClose={close} />}
      {dialog?.kind === "seats" && <AddSeatsModal event={dialog.event} onClose={close} />}
      {dialog?.kind === "delete" && <DeleteEventModal event={dialog.event} onClose={close} />}
    </div>
  );
}
