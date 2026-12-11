import { createContext } from "react";

export type ToastVariant = "info" | "success" | "error";

export interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);
