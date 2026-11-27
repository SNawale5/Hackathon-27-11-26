import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileText, FileUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FileUploaderProps {
  filename: string | null;
  charCount: number;
  onFileSelected: (file: File) => void;
}

export function FileUploader({
  filename,
  charCount,
  onFileSelected
}: FileUploaderProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const extLabel = filename
    ? filename.toLowerCase().endsWith('.csv')
      ? 'CSV'
      : 'TXT'
    : 'TXT / CSV';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 border-dashed p-4 transition-colors flex flex-wrap items-center justify-between gap-4 ${
        dragActive
          ? 'border-[#7950D9] bg-[var(--bg-secondary)]'
          : 'border-[var(--border)] bg-[var(--bg-card)]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.csv,text/plain,text/csv"
        onChange={handleChange}
        className="sr-only"
        aria-label={t('sanitizer.uploadEmpty')}
      />

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--bg-secondary)] text-[var(--primary)] flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <div className="text-sm font-semibold text-[var(--text-main)]">
            {filename ? filename : t('sanitizer.uploadEmpty')}
          </div>
          <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
            {t('sanitizer.formatPrefix')}: {extLabel} · {charCount.toLocaleString()} {t('sanitizer.charsLabel')} · {t('sanitizer.localNote')}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-secondary)] hover:bg-[var(--light-purple)] text-[var(--primary-deep)] text-xs font-semibold cursor-pointer transition-colors"
      >
        <FileUp className="w-4 h-4" aria-hidden="true" />
        <span>{t('sanitizer.chooseFile')}</span>
      </button>
    </div>
  );
}
