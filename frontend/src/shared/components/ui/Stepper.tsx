import { Minus, Plus } from "lucide-react";

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        className="btn btn-secondary size-11 p-0"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Fewer ${label}`}
      >
        <Minus className="size-4" />
      </button>
      <output className="min-w-12 text-center font-display text-4xl font-extrabold tabular-nums" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="btn btn-secondary size-11 p-0"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`More ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
