import type { InputHTMLAttributes } from "react";
import { Field } from "./Field";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, ...props }: InputProps) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(control) => <input className="input" {...control} {...props} />}
    </Field>
  );
}
