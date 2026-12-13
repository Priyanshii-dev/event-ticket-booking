import {
  Armchair,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, EmptyState, Spinner } from "@/shared/components/ui";
import { formatEventDate, formatPrice } from "@/shared/lib/format";
import { AddSeatsModal } from "./AddSeatsModal";
import { DeleteEventModal } from "./DeleteEventModal";
import { EventFormModal } from "./EventFormModal";
import type { EventItem } from "../admin.types";
import { useAdminPage, type SortColumn } from "../hooks/useAdminPage";
import { CATEGORIES } from "@/features/events/constants";
import { CategoryTag } from "@/features/events/components/CategoryTag";

export function AdminPageContent() {
  const {
    category,
    setCategory,
    events,
    sortedEvents,
    isPending,
    isError,
    error,
    refetch,
    sort,
    toggleSort,
    dialog,
    closeDialog,
    openCreateDialog,
    openEditDialog,
    openSeatsDialog,
    openDeleteDialog,
  } = useAdminPage();
  const sortButton = (column: SortColumn, label: string) => {
    const activeSort = sort?.column === column;
    const nextDirection =
      activeSort && sort.direction === "ascending" ? "descending" : "ascending";
    const Icon = !activeSort
      ? ArrowUpDown
      : sort.direction === "ascending"
        ? ArrowUp
        : ArrowDown;

    return (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-sm hover:text-ink"
        aria-label={`Sort by ${label} ${nextDirection}`}
        onClick={() => toggleSort(column)}
      >
        {label}
        <Icon className="size-3.5" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-muted">
            Create events, change their details, add seats or remove them.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="size-4" aria-hidden="true" /> New event
        </Button>
      </header>

      {isPending && (
        <div
          className="flex justify-center py-16"
          role="status"
          aria-label="Loading events"
        >
          <Spinner className="size-8 text-ultraviolet" />
        </div>
      )}
      {isError && error && (
        <EmptyState
          title="Couldn't load events"
          description={error.message}
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      )}
      {events?.length === 0 && (
        <EmptyState
          title={category ? "No events in this category" : "No events yet"}
          description={
            category
              ? "Choose another category or show all events."
              : "Create the first one to put it on the home page."
          }
        />
      )}

      {events && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter events by category"
        >
          <button
            type="button"
            className="chip"
            aria-pressed={category === ""}
            onClick={() => setCategory("")}
          >
            All
          </button>
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              className="chip"
              aria-pressed={category === item.value}
              onClick={() =>
                setCategory(category === item.value ? "" : item.value)
              }
            >
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </button>
          ))}
        </div>
      )}

      {events && events.length > 0 && (
        <div className="overflow-x-auto rounded-2xl bg-card shadow-lift">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th
                  className="p-4 font-semibold"
                  aria-sort={
                    sort?.column === "name" ? sort.direction : undefined
                  }
                >
                  {sortButton("name", "Event")}
                </th>
                <th
                  className="p-4 font-semibold"
                  aria-sort={
                    sort?.column === "starts_at" ? sort.direction : undefined
                  }
                >
                  {sortButton("starts_at", "When")}
                </th>
                <th
                  className="p-4 font-semibold"
                  aria-sort={
                    sort?.column === "ticket_price" ? sort.direction : undefined
                  }
                >
                  {sortButton("ticket_price", "Price")}
                </th>
                <th
                  className="p-4 font-semibold"
                  aria-sort={
                    sort?.column === "seats_available"
                      ? sort.direction
                      : undefined
                  }
                >
                  {sortButton("seats_available", "Seats")}
                </th>
                <th className="p-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sortedEvents?.map((event: EventItem) => (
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
                    {event.has_started && (
                      <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-xs font-semibold">
                        Started
                      </span>
                    )}
                  </td>
                  <td className="p-4 tabular-nums">
                    {formatPrice(event.ticket_price)}
                  </td>
                  <td className="p-4 tabular-nums">
                    {event.is_sold_out ? "Sold out" : event.seats_available}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditDialog(event)}
                        aria-label={`Edit ${event.name}`}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" /> Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openSeatsDialog(event)}
                        aria-label={`Add seats to ${event.name}`}
                      >
                        <Armchair className="size-3.5" aria-hidden="true" />{" "}
                        Seats
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(event)}
                        aria-label={`Delete ${event.name}`}
                      >
                        <Trash2
                          className="size-3.5 text-danger"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === "create" && <EventFormModal onClose={closeDialog} />}
      {dialog?.kind === "edit" && (
        <EventFormModal event={dialog.event} onClose={closeDialog} />
      )}
      {dialog?.kind === "seats" && (
        <AddSeatsModal event={dialog.event} onClose={closeDialog} />
      )}
      {dialog?.kind === "delete" && (
        <DeleteEventModal event={dialog.event} onClose={closeDialog} />
      )}
    </div>
  );
}
