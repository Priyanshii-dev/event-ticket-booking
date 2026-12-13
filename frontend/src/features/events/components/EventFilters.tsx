import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/shared/components/ui";
import { Button } from "@/shared/components/ui";
import { CATEGORIES } from "../constants";
import { DatePicker } from "./DatePicker";
import type { useEventFilters } from "../hooks/useEventFilters";

type FilterState = ReturnType<typeof useEventFilters>;
type EventFiltersProps = Pick<FilterState, "filters" | "setFilter" | "reset" | "isFiltered" | "error">;

export function EventFilters({ filters, setFilter, reset, isFiltered, error }: EventFiltersProps) {
  const [showMore, setShowMore] = useState(false);

  return (
    <section aria-labelledby="event-search-heading" className="panel space-y-4 !p-4 sm:!p-5">
      <div>
        <h2 id="event-search-heading" className="scroll-mt-24 text-xl font-bold">
          Find your event
        </h2>
        <p className="mt-1 text-sm text-muted">
          Search by name or venue, or browse by category.
        </p>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            className="input pl-10"
            placeholder="Search by name, venue or code"
            aria-label="Search events"
            value={filters.q}
            onChange={(event) => setFilter("q", event.target.value)}
          />
        </div>
        <Button variant="secondary" aria-expanded={showMore} onClick={() => setShowMore((open) => !open)}>
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Filters</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        <button type="button" className="chip" aria-pressed={filters.category === ""} onClick={() => setFilter("category", "")}>
          All
        </button>
        {CATEGORIES.map((category) => (
          <button
            key={category.value}
            type="button"
            className="chip"
            aria-pressed={filters.category === category.value}
            onClick={() => setFilter("category", filters.category === category.value ? "" : category.value)}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: category.color }} aria-hidden="true" />
            {category.label}
          </button>
        ))}
      </div>

      {showMore && (
        <div className="grid gap-4 border-t border-dashed border-ink/20 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <DatePicker label="From date" value={filters.dateFrom} onChange={(value) => setFilter("dateFrom", value)} />
          <DatePicker label="To date" value={filters.dateTo} onChange={(value) => setFilter("dateTo", value)} />
          <Input type="number" min={0} inputMode="decimal" label="Min price (₹)" value={filters.minPrice} onChange={(e) => setFilter("minPrice", e.target.value)} />
          <Input type="number" min={0} inputMode="decimal" label="Max price (₹)" value={filters.maxPrice} onChange={(e) => setFilter("maxPrice", e.target.value)} />
          <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
            <input
              type="checkbox"
              className="size-4 accent-ultraviolet"
              checked={filters.includePast}
              onChange={(e) => setFilter("includePast", e.target.checked)}
            />
            Include events that have already started
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="field-error !mt-0">
          {error}
        </p>
      )}
      {isFiltered && (
        <Button variant="ghost" size="sm" onClick={reset}>
          Clear all filters
        </Button>
      )}
    </section>
  );
}
