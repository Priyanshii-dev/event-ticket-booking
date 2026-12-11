import { useState, type FormEvent } from "react";
import { z } from "zod";

type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

/**
 * One form hook for the whole app. Field values are strings (what inputs produce); the Zod
 * schema validates and converts them, and `onValid` receives the clean, typed result.
 */
export function useZodForm<TValues extends Record<string, string>, TOutput>(
  schema: z.ZodType<TOutput>,
  initialValues: TValues,
) {
  const [values, setValues] = useState<TValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<TValues>>({});

  const setValue = (name: keyof TValues & string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = (onValid: (data: TOutput) => void | Promise<void>) => (event: FormEvent) => {
    event.preventDefault();
    const result = schema.safeParse(values);
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      const firstMessages = Object.fromEntries(
        Object.entries(fieldErrors).map(([field, messages]) => [field, (messages as string[])[0]]),
      );
      setErrors(firstMessages as FieldErrors<TValues>);
      return;
    }
    setErrors({});
    return onValid(result.data);
  };

  return { values, errors, setValue, handleSubmit };
}
