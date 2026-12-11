import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ToastContext, type ToastVariant } from "./toast-context";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

const VISIBLE_FOR_MS = 4500;
let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, variant: ToastVariant = "info") => {
    const id = nextId++;
    setToasts((current) => [...current.slice(-2), { id, message, variant }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), VISIBLE_FOR_MS);
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-center gap-2 sm:items-end"
      >
        {toasts.map((toast) => (
          <p key={toast.id} className="toast pointer-events-auto max-w-md" data-variant={toast.variant}>
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext>
  );
}
