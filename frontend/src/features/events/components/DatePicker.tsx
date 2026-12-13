import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/shared/lib/cn";

interface DatePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const accessibleDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
});
const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
});

function parseDate(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCalendarDays(month: Date) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    1 - firstDay.getDay(),
  );
  return Array.from(
    { length: 42 },
    (_, index) =>
      new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + index,
      ),
  );
}

export function DatePicker({ label, value, onChange }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(
    () => parseDate(value) ?? new Date(),
  );
  const [activeDate, setActiveDate] = useState(
    () => parseDate(value) ?? new Date(),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarId = useId();
  const selectedDate = parseDate(value);
  const today = new Date();
  const todayValue = toDateValue(today);
  const days = getCalendarDays(visibleMonth);

  useEffect(() => {
    if (!isOpen) return;
    containerRef.current
      ?.querySelector<HTMLButtonElement>(
        `[data-date-value="${toDateValue(activeDate)}"]`,
      )
      ?.focus();
  }, [activeDate, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const chooseDate = (date: Date) => {
    onChange(toDateValue(date));
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const changeMonth = (offset: number) => {
    const month = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + offset,
      1,
    );
    setVisibleMonth(month);
    setActiveDate(month);
  };

  return (
    <div className="relative" ref={containerRef}>
      <span className="label block">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        className="flex w-full items-center justify-between gap-3 rounded-xl bg-card px-3.5 py-2.5 text-left text-sm text-ink ring-1 ring-inset ring-line transition-shadow hover:ring-ultraviolet/50 focus-visible:ring-2 focus-visible:ring-ultraviolet"
        aria-label={`${label}${selectedDate ? `, ${dateFormatter.format(selectedDate)}` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={calendarId}
        onClick={() => {
          const dateToShow = selectedDate ?? new Date();
          setVisibleMonth(dateToShow);
          setActiveDate(dateToShow);
          setIsOpen((open) => !open);
        }}
      >
        <span className={selectedDate ? "" : "text-muted/70"}>
          {selectedDate ? dateFormatter.format(selectedDate) : "Select date"}
        </span>
        <CalendarDays className="size-4 shrink-0 text-ultraviolet" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={calendarId}
          role="dialog"
          aria-label={`${label} calendar`}
          className="absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-4 text-ink shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">
              {monthFormatter.format(visibleMonth)}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            role="grid"
            aria-label={monthFormatter.format(visibleMonth)}
            className="space-y-1"
          >
            <div role="row" className="grid grid-cols-7">
              {weekdays.map((weekday) => (
                <span
                  key={weekday}
                  role="columnheader"
                  className="grid h-8 place-items-center text-xs font-semibold text-muted"
                >
                  {weekday}
                </span>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, week) => (
              <div key={week} role="row" className="grid grid-cols-7">
                {days.slice(week * 7, week * 7 + 7).map((date) => {
                  const dateValue = toDateValue(date);
                  const isSelected = dateValue === value;
                  const isToday = dateValue === todayValue;
                  const isCurrentMonth =
                    date.getMonth() === visibleMonth.getMonth();
                  const isActive = toDateValue(activeDate) === dateValue;

                  return (
                    <div
                      key={dateValue}
                      role="gridcell"
                      aria-selected={isSelected}
                      aria-current={isToday ? "date" : undefined}
                    >
                      <button
                        type="button"
                        data-date-value={dateValue}
                        tabIndex={isActive ? 0 : -1}
                        aria-label={accessibleDateFormatter.format(date)}
                        className={cn(
                          "mx-auto grid size-8 place-items-center rounded-lg text-sm transition-colors",
                          isCurrentMonth
                            ? "text-ink hover:bg-paper"
                            : "text-muted/50 hover:bg-paper",
                          isToday &&
                            !isSelected &&
                            "ring-1 ring-inset ring-ultraviolet",
                          isSelected &&
                            "bg-ultraviolet font-bold text-white hover:bg-ultraviolet-deep",
                        )}
                        onKeyDown={(event) => {
                          const dayOffsets: Record<string, number> = {
                            ArrowLeft: -1,
                            ArrowRight: 1,
                            ArrowUp: -7,
                            ArrowDown: 7,
                          };
                          let nextDate: Date;
                          const offset = dayOffsets[event.key];

                          if (offset !== undefined) {
                            nextDate = new Date(date);
                            nextDate.setDate(nextDate.getDate() + offset);
                          } else if (event.key === "Home") {
                            nextDate = new Date(
                              date.getFullYear(),
                              date.getMonth(),
                              date.getDate() - date.getDay(),
                            );
                          } else if (event.key === "End") {
                            nextDate = new Date(
                              date.getFullYear(),
                              date.getMonth(),
                              date.getDate() + (6 - date.getDay()),
                            );
                          } else {
                            return;
                          }

                          event.preventDefault();
                          setActiveDate(nextDate);
                          if (
                            nextDate.getMonth() !== visibleMonth.getMonth() ||
                            nextDate.getFullYear() !== visibleMonth.getFullYear()
                          ) {
                            setVisibleMonth(nextDate);
                          }
                        }}
                        onClick={() => chooseDate(date)}
                      >
                        {date.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-sm font-semibold text-muted transition-colors hover:bg-paper hover:text-ink"
              onClick={() => {
                onChange("");
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              Clear
            </button>
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-sm font-bold text-ultraviolet transition-colors hover:bg-ultraviolet/10"
              onClick={() => chooseDate(today)}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
