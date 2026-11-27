import { useState } from 'react';
import { Check, Copy, Download, FileCheck2, KeyRound, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RedactionMode } from '../engine/redactionEngine.ts';

interface DownloadControlsProps {
  hasInput: boolean;
  sanitizedText: string;
  mode: RedactionMode;
  appendAuditCert: boolean;
  onToggleAuditCert: () => void;
  hasLedgerEntries: boolean;
  onDownload: () => void;
  onExportVaultKey: () => void;
  onReset: () => void;
  onCopied: () => void;
}

export function DownloadControls({
  hasInput,
  sanitizedText,
  mode,
  appendAuditCert,
  onToggleAuditCert,
  hasLedgerEntries,
  onDownload,
  onExportVaultKey,
  onReset,
  onCopied
}: DownloadControlsProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!sanitizedText) return;
    try {
      await navigator.clipboard.writeText(sanitizedText);
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 1600);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = sanitizedText;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {mode !== 'REHYDRATE' && (
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] text-xs font-medium text-[var(--text-main)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={appendAuditCert}
              onChange={onToggleAuditCert}
              className="accent-[#7950D9]"
            />
            <FileCheck2 className="w-4 h-4 text-[var(--success)]" aria-hidden="true" />
            <span>{t('sanitizer.appendCert')}</span>
          </label>
        )}

        {mode === 'PSEUDONYM' && hasLedgerEntries && (
          <button
            type="button"
            onClick={onExportVaultKey}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#7950D9]/40 bg-[var(--bg-secondary)] hover:bg-[var(--light-purple)] text-xs font-semibold text-[var(--primary-deep)] cursor-pointer transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>{t('sanitizer.exportVault')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onReset}
          disabled={!hasInput}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-main)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('sanitizer.reset')}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!sanitizedText}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] text-xs font-semibold text-[var(--text-main)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--success)]" aria-hidden="true" />
              <span className="text-[var(--success)]">{t('sanitizer.copied')}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
              <span>{t('sanitizer.copy')}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={!hasInput}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{t('sanitizer.download')}</span>
        </button>
      </div>
    </div>
  );
}
