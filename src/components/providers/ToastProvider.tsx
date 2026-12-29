"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, Check, Info } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  show: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  show: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seqRef = useRef(0);

  const show = useCallback((message: string, variant: ToastVariant = "info") => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    seqRef.current += 1;
    setToast({ id: seqRef.current, message, variant });
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, variant === "error" ? 3600 : 2200);
  }, []);

  const value = useMemo(
    () => ({
      show,
      success: (msg: string) => show(msg, "success"),
      error: (msg: string) => show(msg, "error"),
      info: (msg: string) => show(msg, "info"),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-5 animate-sheet-in"
        >
          <div
            className={`pointer-events-auto inline-flex max-w-[380px] items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-lg border ${
              toast.variant === "error"
                ? "bg-[var(--error-bg)] text-[var(--error)] border-[var(--error)]/25"
                : toast.variant === "success"
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] border-transparent"
                  : "bg-[var(--surface-card)] text-[var(--text-on-surface)] border-[var(--border-subtle)]"
            }`}
          >
            {toast.variant === "success" && (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
            )}
            {toast.variant === "error" && (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            )}
            {toast.variant === "info" && (
              <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
