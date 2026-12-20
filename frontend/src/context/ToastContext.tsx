import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ToastContext, type ToastType } from "./toastContextValue";

interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now();

    setToasts((current) => [
      ...current,
      {
        id,
        type,
        message,
      },
    ]);

    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3500);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      showToast,
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div role="status" aria-live="polite" aria-relevant="additions text" className="fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={[
              "rounded-lg border p-4 shadow-lg backdrop-blur",
              toast.type === "success" &&
                "border-green-200 bg-green-50 text-green-800",
              toast.type === "error" &&
                "border-red-200 bg-red-50 text-red-800",
              toast.type === "info" &&
                "border-zinc-200 bg-zinc-50 text-zinc-900",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium">{toast.message}</p>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-lg leading-none opacity-70 hover:opacity-100"
                aria-label="Fechar notificação"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
