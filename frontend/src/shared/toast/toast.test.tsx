import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "./ToastProvider";
import { useToast } from "./useToast";

function Trigger({ message, variant }: { message: string; variant?: "success" | "error" }) {
  const { notify } = useToast();
  return <button onClick={() => notify(message, variant)}>show {message}</button>;
}

describe("toasts", () => {
  it("appears with its variant and disappears on its own", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger message="Saved" variant="success" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Saved")).toHaveAttribute("data-variant", "success");

    act(() => void vi.advanceTimersByTime(4500));
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it("defaults to the info variant and keeps only the three newest", () => {
    render(
      <ToastProvider>
        {["one", "two", "three", "four"].map((message) => (
          <Trigger key={message} message={message} />
        ))}
      </ToastProvider>,
    );

    for (const button of screen.getAllByRole("button")) fireEvent.click(button);

    expect(screen.queryByText("one")).not.toBeInTheDocument();
    expect(screen.getByText("four")).toHaveAttribute("data-variant", "info");
    expect(screen.getAllByText(/^(two|three|four)$/)).toHaveLength(3);
  });

  it("refuses to be used outside its provider", () => {
    expect(() => renderHook(() => useToast())).toThrow("useToast must be used inside <ToastProvider>.");
  });
});
