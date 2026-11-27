import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { KeyRound, Plus, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RedactionMode } from '../engine/redactionEngine.ts';

interface RedactionSelectorProps {
  mode: RedactionMode;
  onModeChange: (mode: RedactionMode) => void;
  strictChecksum: boolean;
  onToggleStrictChecksum: () => void;
  vaultTokenCount: number;
  onImportVaultFile: (file: File) => void;
  onAddCustomRule: (label: string, pattern: string) => void;
}

export function RedactionSelector({
  mode,
  onModeChange,
  strictChecksum,
  onToggleStrictChecksum,
  vaultTokenCount,
  onImportVaultFile,
  onAddCustomRule
}: RedactionSelectorProps) {
  const { t } = useTranslation();
  const vaultInputRef = useRef<HTMLInputElement>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [label, setLabel] = useState('');
  const [pattern, setPattern] = useState('');
  const [error, setError] = useState<string | null>(null);

  const modes: Array<{
    value: Exclude<RedactionMode, 'REHYDRATE'>;
    title: string;
    example: string;
  }> = [
    {
      value: 'FULL',
      title: t('sanitizer.modeFullTitle'),
      example: t('sanitizer.modeFullEx')
    },
    {
      value: 'PARTIAL',
      title: t('sanitizer.modePartialTitle'),
      example: t('sanitizer.modePartialEx')
    },
    {
      value: 'PSEUDONYM',
      title: t('sanitizer.modePseudoTitle'),
      example: t('sanitizer.modePseudoEx')
    }
  ];

  const handleVaultChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportVaultFile(file);
    e.target.value = '';
  };

  const handleRuleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const cleanPattern = pattern.trim();
    if (!cleanLabel) {
      setError(t('sanitizer.errLabel'));
      return;
    }
    if (!cleanPattern) {
      setError(t('sanitizer.errPattern'));
      return;
    }
    try {
      const re = new RegExp(cleanPattern, 'g');
      if (re.test('')) {
        setError(t('sanitizer.errEmptyMatch'));
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('sanitizer.errInvalidRegex'));
      return;
    }
    setError(null);
    onAddCustomRule(cleanLabel, cleanPattern);
    setLabel('');
    setPattern('');
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--text-main)]">
          {t('sanitizer.chooseMode')}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleStrictChecksum}
            aria-pressed={strictChecksum}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              strictChecksum
                ? 'bg-[#ECFDF5] border-[#16A37A]/40 text-[#065F46]'
                : 'bg-[var(--bg-main)] border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            {t('sanitizer.strictLabel')}: {strictChecksum ? t('sanitizer.on') : t('sanitizer.off')}
          </button>

          <button
            type="button"
            onClick={() => onModeChange(mode === 'REHYDRATE' ? 'PSEUDONYM' : 'REHYDRATE')}
            aria-pressed={mode === 'REHYDRATE'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'REHYDRATE'
                ? 'bg-[#7950D9] border-[#7950D9] text-white'
                : 'bg-[var(--bg-main)] border-[var(--border)] text-[var(--text-main)] hover:bg-[var(--bg-secondary)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sanitizer.restoreVault')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCustomForm((prev) => !prev)}
            aria-expanded={showCustomForm}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] text-xs font-semibold text-[var(--text-main)] cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>{t('sanitizer.customRule')}</span>
          </button>
        </div>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
        role="radiogroup"
        aria-label={t('sanitizer.chooseMode')}
      >
        {modes.map((m) => {
          const active = mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onModeChange(m.value)}
              className={`text-left rounded-xl border p-3.5 cursor-pointer transition-all ${
                active
                  ? 'bg-[var(--bg-secondary)] border-[#7950D9] ring-1 ring-[#7950D9]/30'
                  : 'bg-[var(--bg-main)] border-[var(--border)] hover:border-[#7950D9]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-main)]">
                  {m.title}
                </span>
                <span
                  className={`w-3 h-3 rounded-full border shrink-0 ${
                    active
                      ? 'bg-[#7950D9] border-[#7950D9]'
                      : 'border-[var(--text-secondary)]'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)] break-all">
                {m.example}
              </p>
            </button>
          );
        })}
      </div>

      {mode === 'REHYDRATE' && (
        <div className="rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-main)]">
            <KeyRound className="w-4 h-4 text-[var(--primary)]" aria-hidden="true" />
            <span>
              {t('sanitizer.vaultLoadedPrefix')}{' '}
              <strong className="font-mono text-[var(--primary)]">{vaultTokenCount}</strong>
            </span>
          </div>
          <input
            ref={vaultInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleVaultChange}
            className="sr-only"
            aria-label={t('sanitizer.loadVaultBtn')}
          />
          <button
            type="button"
            onClick={() => vaultInputRef.current?.click()}
            className="px-3.5 py-1.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold cursor-pointer"
          >
            {t('sanitizer.loadVaultBtn')}
          </button>
        </div>
      )}

      {showCustomForm && (
        <form
          onSubmit={handleRuleSubmit}
          className="rounded-xl bg-[var(--bg-main)] border border-[var(--border)] p-3 flex flex-wrap items-center gap-2 text-xs"
        >
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('sanitizer.customLabelPlaceholder')}
            aria-label={t('sanitizer.customLabelPlaceholder')}
            className="w-44 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] font-mono text-[var(--text-main)] focus:outline-none focus:border-[#7950D9]"
          />
          <input
            type="text"
            value={pattern}
            onChange={(e) => {
              setPattern(e.target.value);
              setError(null);
            }}
            placeholder={t('sanitizer.customPatternPlaceholder')}
            aria-label={t('sanitizer.customPatternPlaceholder')}
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] font-mono text-[var(--text-main)] focus:outline-none focus:border-[#7950D9]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-[#7950D9] hover:bg-[#49318E] text-white font-semibold cursor-pointer"
          >
            {t('sanitizer.addRule')}
          </button>
          <button
            type="button"
            onClick={() => {
              setLabel('EMP_ID');
              setPattern('\\bEMP-\\d{5}\\b');
              setError(null);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-main)] cursor-pointer"
          >
            {t('sanitizer.presetEmpId')}
          </button>
          {error && <span className="text-[#E5484D] font-medium">{error}</span>}
        </form>
      )}
    </div>
  );
}
