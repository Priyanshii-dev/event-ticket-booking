import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { useZodForm } from "./useZodForm";

const schema = z.object({
  name: z.string().min(2, "Too short."),
  age: z.string().transform(Number).pipe(z.number().min(18, "Must be an adult.")),
});
const submitEvent = { preventDefault: vi.fn() } as unknown as React.FormEvent;

describe("useZodForm", () => {
  it("reports the first message per field and does not call onValid", () => {
    const onValid = vi.fn();
    const { result } = renderHook(() => useZodForm(schema, { name: "A", age: "10" }));

    act(() => void result.current.handleSubmit(onValid)(submitEvent));

    expect(result.current.errors).toEqual({ name: "Too short.", age: "Must be an adult." });
    expect(onValid).not.toHaveBeenCalled();
  });

  it("clears a field's error as soon as it is edited", () => {
    const { result } = renderHook(() => useZodForm(schema, { name: "A", age: "30" }));
    act(() => void result.current.handleSubmit(vi.fn())(submitEvent));

    act(() => result.current.setValue("name", "Asha"));

    expect(result.current.errors.name).toBeUndefined();
  });

  it("hands the converted, typed data to onValid", () => {
    const onValid = vi.fn();
    const { result } = renderHook(() => useZodForm(schema, { name: "Asha", age: "30" }));

    act(() => void result.current.handleSubmit(onValid)(submitEvent));

    expect(onValid).toHaveBeenCalledWith({ name: "Asha", age: 30 });
    expect(result.current.errors).toEqual({});
  });
});
