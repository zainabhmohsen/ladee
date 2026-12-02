"use client";

import { createContext, useCallback, useContext, useState } from "react";

type Kind = "ok" | "error";
const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});

/** Short notes in the corner: "Saved", or what went wrong. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<{ id: number; message: string; kind: Kind }[]>([]);
  const show = useCallback((message: string, kind: Kind = "ok") => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, message, kind }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3200);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="ad-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={t.kind === "error" ? "ad-toast error" : "ad-toast"}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/** The message to show for a failed call. */
export function errorText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.";
}
