import { createContext, useCallback, useContext, useState } from "react";
import { CircleCheck, TriangleAlert, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (type, message) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, type, message }]);
      setTimeout(() => remove(id), type === "error" ? 7000 : 4000);
    },
    [remove]
  );

  const toast = {
    success: (message) => show("success", message),
    error: (message) => show("error", message),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border bg-white p-3 shadow-lg ${
              t.type === "error" ? "border-high/40" : "border-low/40"
            }`}
          >
            {t.type === "error" ? (
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-high" />
            ) : (
              <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-low" />
            )}
            <p className="flex-1 text-sm">{t.message}</p>
            <button
              onClick={() => remove(t.id)}
              className="text-ink-soft hover:text-ink"
              aria-label="Close message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
