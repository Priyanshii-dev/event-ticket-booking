import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { categoryMeta, type Category } from "@/features/events/constants";
import { Button, EmptyState, Input, Modal, Select, Spinner, Stepper } from ".";

describe("Button", () => {
  it("defaults to a plain primary button that does not submit forms", () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("btn", "btn-primary");
  });

  it("supports variants, sizes and full width", () => {
    render(
      <Button variant="danger" size="sm" block className="extra">
        Delete
      </Button>,
    );

    expect(screen.getByRole("button")).toHaveClass("btn-danger", "btn-sm", "btn-block", "extra");
  });

  it("is disabled and shows a spinner while loading", () => {
    render(<Button loading>Saving</Button>);

    expect(screen.getByRole("button")).toBeDisabled();
    expect(document.querySelector("svg.animate-spin")).not.toBeNull();
  });
});

describe("Input and Select", () => {
  it("toggles password visibility accessibly", async () => {
    render(<Input label="Password" type="password" />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("links the label, hint and error to the control", () => {
    const { rerender } = render(<Input label="Name" hint="As on your ID" />);
    const input = screen.getByLabelText("Name");
    expect(input).toHaveAccessibleDescription("As on your ID");
    expect(input).toHaveAttribute("aria-invalid", "false");

    rerender(<Input label="Name" hint="As on your ID" error="Required." />);
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("Required.");
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");

    rerender(<Input label="Name" />);
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-describedby");
  });

  it("renders every option and reports changes", async () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Category"
        value="a"
        onChange={onChange}
        options={[
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
        ]}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText("Category"), "b");

    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(onChange).toHaveBeenCalled();
  });
});

describe("Stepper", () => {
  it("steps within its bounds", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Stepper label="tickets" value={1} min={1} max={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Fewer tickets" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "More tickets" }));
    expect(onChange).toHaveBeenCalledWith(2);

    rerender(<Stepper label="tickets" value={3} min={1} max={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "More tickets" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Fewer tickets" }));
    expect(onChange).toHaveBeenLastCalledWith(2);
  });
});

describe("Modal", () => {
  it("opens, shows its content, and closes when told to", () => {
    const { rerender } = render(
      <Modal open title="Hello" onClose={vi.fn()}>
        <p>Body text</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Hello" })).toHaveAttribute("open");
    expect(screen.getByText("Body text")).toBeInTheDocument();

    rerender(
      <Modal open={false} title="Hello" onClose={vi.fn()}>
        <p>Body text</p>
      </Modal>,
    );
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
    expect(screen.queryByText("Body text")).not.toBeInTheDocument();
  });

  it("ignores clicks inside the content and closes on the backdrop", () => {
    const onClose = vi.fn();
    render(
      <Modal open title="Hello" onClose={onClose}>
        <p>Body text</p>
      </Modal>,
    );

    fireEvent.click(screen.getByText("Body text"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("can be re-rendered open without being re-opened", () => {
    const { rerender } = render(
      <Modal open title="Hello" onClose={vi.fn()}>
        <p>A</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    const showModal = vi.spyOn(dialog as HTMLDialogElement, "showModal");

    rerender(
      <Modal open title="Hello" onClose={vi.fn()}>
        <p>B</p>
      </Modal>,
    );

    expect(showModal).not.toHaveBeenCalled();
  });
});

describe("EmptyState and Spinner", () => {
  it("renders an optional action", () => {
    const { rerender } = render(<EmptyState title="Nothing" description="Try later" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    rerender(<EmptyState title="Nothing" description="Try later" action={<button>Go</button>} />);
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();
  });

  it("hides the spinner from assistive tech", () => {
    const { container } = render(<Spinner className="size-8" />);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("categoryMeta", () => {
  it("falls back to the first category for an unknown value", () => {
    expect(categoryMeta("bake-sale" as Category).value).toBe("concert");
    expect(categoryMeta("sports").label).toBe("Sports");
  });
});
