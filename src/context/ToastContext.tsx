import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";

type ToastType = "success" | "error";
type Toast = { id: number; message: string; type: ToastType };

const ToastContext = createContext<{ show: (message: string, type?: ToastType) => void }>({
  show: () => {},
});

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = ++nextId;
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      window.setTimeout(() => dismiss(id), type === "error" ? 5000 : 3000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        // top-24 (96px) keeps toasts below the customer (~64-72px) and admin (80px) headers.
        className="pointer-events-none fixed inset-x-4 top-24 z-[9999] flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-96"
      >
        {toasts.map((t) => {
          const Icon = t.type === "success" ? CheckCircle2 : XCircle;
          return (
            <div
              key={t.id}
              role={t.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-l-4 border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-xl ${
                t.type === "success" ? "border-l-emerald-500" : "border-l-red-500"
              }`}
            >
              <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${t.type === "success" ? "text-emerald-600" : "text-red-600"}`} />
              <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Đóng thông báo" className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
