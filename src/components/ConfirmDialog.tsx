import { useTranslation } from 'react-i18next';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  if (!open) return null;
  const resolvedConfirm = confirmLabel ?? t('sanitizer.confirmBtn');
  const resolvedCancel = cancelLabel ?? t('sanitizer.cancelBtn');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 bg-[#24164F]/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xl">
        <h3
          id="confirm-dialog-title"
          className="font-display text-lg font-bold text-[var(--text-main)]"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          {message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-secondary)] cursor-pointer transition-colors"
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
