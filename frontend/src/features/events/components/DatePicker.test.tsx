import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "./DatePicker";

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
});
const accessibleDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
});

function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

describe("DatePicker", () => {
  it("opens a themed calendar, changes month, and selects a date", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const nextMonth = new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      1,
    );
    render(<DatePicker label="From date" value="" onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "From date" }));
    expect(screen.getByRole("dialog", { name: "From date calendar" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("heading", { name: monthFormatter.format(nextMonth) })).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: accessibleDateFormatter.format(nextMonth),
      }),
    );
    expect(onChange).toHaveBeenCalledWith(toDateValue(nextMonth));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("clears the selected date", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker label="From date" value="2026-12-10" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: /^From date/ }));
    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(onChange).toHaveBeenCalledWith("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("supports Today, Previous month, Escape, outside click, invalid values, and keyboard navigation", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePicker label="From date" value="2026-02-31" onChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "From date" })).toHaveTextContent("Select date");

    rerender(<DatePicker label="From date" value="bad" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "From date" })).toHaveTextContent("Select date");

    rerender(<DatePicker label="From date" value="2026-03-01" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /^From date/ }));

    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(
      screen.getByRole("heading", { name: monthFormatter.format(new Date(2026, 1, 1)) }),
    ).toBeInTheDocument();

    // Pointer down inside keeps it open; pointer down outside closes it.
    const dialog = screen.getByRole("dialog", { name: "From date calendar" });
    await user.pointer({ target: dialog, keys: "[MouseLeft]" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.pointer({ target: document.body, keys: "[MouseLeft]" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Keyboard navigation including crossing month boundary and Escape.
    await user.click(screen.getByRole("button", { name: /^From date/ }));
    const mar1 = screen.getByRole("button", {
      name: accessibleDateFormatter.format(new Date(2026, 2, 1)),
    });
    mar1.focus();
    await user.keyboard("{ArrowLeft}{ArrowRight}{ArrowUp}{ArrowDown}{Home}{End}a{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Today button picks today's date.
    await user.click(screen.getByRole("button", { name: /^From date/ }));
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(onChange).toHaveBeenCalledWith(toDateValue(new Date()));
  });
});
