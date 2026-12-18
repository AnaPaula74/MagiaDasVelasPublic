import { createContext } from "react";

export type ToastType = "success" | "error" | "info";

export interface ToastContextData {
  showToast: (message: string, type?: ToastType) => void;
}

export const ToastContext = createContext<ToastContextData | null>(null);
