import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/navigation.ts';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'success'
            ? CheckCircle2
            : Info;
        const borderClass =
          toast.type === 'error'
            ? 'border-[#E5484D]/50 bg-[#FEF2F2] text-[#991B1B]'
            : toast.type === 'success'
            ? 'border-[#16A37A]/45 bg-[#ECFDF5] text-[#065F46]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-main)]';

        return (
          <div
            key={toast.id}
            className={`rounded-xl border px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-xs font-medium ${borderClass}`}
          >
            <div className="flex items-start gap-2.5">
              <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
