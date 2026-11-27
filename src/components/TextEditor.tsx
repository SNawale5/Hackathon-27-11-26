import { Database, ScanSearch, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface TextEditorProps {
  value: string;
  onChange: (next: string) => void;
  onLoadSample: () => void;
  onDetect: () => void;
  onRequestClear: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function TextEditor({
  value,
  onChange,
  onLoadSample,
  onDetect,
  onRequestClear,
  textareaRef
}: TextEditorProps) {
  const { t } = useTranslation();
  const lineCount = value ? value.split(/\r\n|\r|\n/).length : 0;

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xs overflow-hidden">
      <div className="px-4 py-3 bg-[var(--bg-secondary)]/70 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-main)]">
            {t('sanitizer.pasteTitle')}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
            {value.length.toLocaleString()} {t('sanitizer.charsLabel')} · {lineCount} {t('sanitizer.linesLabel')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--light-purple)] border border-[var(--border)] text-xs font-semibold text-[var(--primary-deep)] cursor-pointer transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>{t('sanitizer.loadSample')}</span>
          </button>

          <button
            type="button"
            onClick={onDetect}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sanitizer.detectPii')}</span>
          </button>

          <button
            type="button"
            onClick={onRequestClear}
            disabled={!value}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--error)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sanitizer.clear')}</span>
          </button>
        </div>
      </div>

      <label htmlFor="privora-source-textarea" className="sr-only">
        {t('sanitizer.pasteTitle')}
      </label>
      <textarea
        id="privora-source-textarea"
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={7}
        spellCheck={false}
        placeholder={t('sanitizer.placeholder')}
        className="w-full p-4 bg-[var(--bg-card)] text-[var(--text-main)] font-mono text-[13px] leading-relaxed resize-y focus:outline-none placeholder:text-[var(--text-secondary)]/60"
      />
    </div>
  );
}
