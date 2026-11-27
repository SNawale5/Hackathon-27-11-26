import { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  CustomRule,
  DetectedEntity,
  EntityType,
  RejectedCandidate,
  RiskLevel
} from '../engine/detectionEngine.ts';
import type {
  PseudonymLedgerEntry,
  RedactedSegment,
  RedactionMode
} from '../engine/redactionEngine.ts';
import type { SessionAuditRecord } from '../types/navigation.ts';
import { FileUploader } from '../components/FileUploader.tsx';
import { TextEditor } from '../components/TextEditor.tsx';
import { RedactionSelector } from '../components/RedactionSelector.tsx';
import { DetectionResults } from '../components/DetectionResults.tsx';
import { DiffViewer } from '../components/DiffViewer.tsx';
import { DownloadControls } from '../components/DownloadControls.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

interface SanitizerPageProps {
  rawText: string;
  onRawTextChange: (next: string) => void;
  filename: string | null;
  mode: RedactionMode;
  onModeChange: (mode: RedactionMode) => void;
  strictChecksum: boolean;
  onToggleStrictChecksum: () => void;
  enabledCategories: Set<EntityType>;
  onToggleCategory: (category: EntityType) => void;
  customRules: CustomRule[];
  onAddCustomRule: (label: string, pattern: string) => void;
  onRemoveCustomRule: (id: string) => void;
  counts: Record<string, number>;
  totalDetected: number;
  rejectedCandidates: RejectedCandidate[];
  beforeRiskScore: number;
  beforeRiskLevel: RiskLevel;
  afterRiskScore: number;
  afterRiskLevel: RiskLevel;
  sourceEntities: DetectedEntity[];
  sanitizedSegments: RedactedSegment[];
  sanitizedText: string;
  ledgerEntries: PseudonymLedgerEntry[];
  durationMs: number;
  appendAuditCert: boolean;
  onToggleAuditCert: () => void;
  vaultTokenCount: number;
  rehydratedCount: number;
  onImportVaultFile: (file: File) => void;
  isCsvMode: boolean;
  latestAudit: SessionAuditRecord | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onDetect: () => void;
  onClearConfirm: () => void;
  onDownload: () => void;
  onExportVaultKey: () => void;
  onCopied: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export function SanitizerPage({
  rawText,
  onRawTextChange,
  filename,
  mode,
  onModeChange,
  strictChecksum,
  onToggleStrictChecksum,
  enabledCategories,
  onToggleCategory,
  customRules,
  onAddCustomRule,
  onRemoveCustomRule,
  counts,
  totalDetected,
  rejectedCandidates,
  beforeRiskScore,
  beforeRiskLevel,
  afterRiskScore,
  afterRiskLevel,
  sourceEntities,
  sanitizedSegments,
  sanitizedText,
  ledgerEntries,
  durationMs,
  appendAuditCert,
  onToggleAuditCert,
  vaultTokenCount,
  rehydratedCount,
  onImportVaultFile,
  isCsvMode,
  latestAudit,
  onFileSelected,
  onLoadSample,
  onDetect,
  onClearConfirm,
  onDownload,
  onExportVaultKey,
  onCopied,
  textareaRef
}: SanitizerPageProps) {
  const { t } = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-main)] leading-tight">
            {t('sanitizer.title')}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t('sanitizer.subtitle')}
          </p>
        </div>

        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#16A37A]/30 text-xs font-semibold text-[#065F46]">
          <ShieldCheck className="w-4 h-4 text-[#16A37A]" aria-hidden="true" />
          <span>{t('sanitizer.clientOnlyPill')}</span>
        </span>
      </div>

      <FileUploader
        filename={filename}
        charCount={rawText.length}
        onFileSelected={onFileSelected}
      />

      <TextEditor
        value={rawText}
        onChange={onRawTextChange}
        onLoadSample={onLoadSample}
        onDetect={onDetect}
        onRequestClear={() => {
          if (rawText) setConfirmOpen(true);
        }}
        textareaRef={textareaRef}
      />

      <RedactionSelector
        mode={mode}
        onModeChange={onModeChange}
        strictChecksum={strictChecksum}
        onToggleStrictChecksum={onToggleStrictChecksum}
        vaultTokenCount={vaultTokenCount}
        onImportVaultFile={onImportVaultFile}
        onAddCustomRule={onAddCustomRule}
      />

      <DetectionResults
        counts={counts}
        totalDetected={totalDetected}
        rejectedCount={rejectedCandidates.length}
        beforeRiskScore={beforeRiskScore}
        beforeRiskLevel={beforeRiskLevel}
        afterRiskScore={afterRiskScore}
        afterRiskLevel={afterRiskLevel}
        enabledCategories={enabledCategories}
        onToggleCategory={onToggleCategory}
        customRules={customRules}
        onRemoveCustomRule={onRemoveCustomRule}
      />

      <DiffViewer
        rawText={rawText}
        sourceEntities={sourceEntities}
        sanitizedSegments={sanitizedSegments}
        mode={mode}
        isCsvMode={isCsvMode}
      />

      <DownloadControls
        hasInput={rawText.length > 0}
        sanitizedText={sanitizedText}
        mode={mode}
        appendAuditCert={appendAuditCert}
        onToggleAuditCert={onToggleAuditCert}
        hasLedgerEntries={ledgerEntries.length > 0}
        onDownload={onDownload}
        onExportVaultKey={onExportVaultKey}
        onReset={() => {
          if (rawText) setConfirmOpen(true);
        }}
        onCopied={onCopied}
      />

      {/* Local Audit Information & Pseudonym Mapping Ledger */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setAuditOpen((prev) => !prev)}
          aria-expanded={auditOpen}
          className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[var(--bg-secondary)]/50 cursor-pointer transition-colors"
        >
          <div className="text-xs font-medium text-[var(--text-secondary)] font-mono tabular-nums">
            {t('sanitizer.localAuditPrefix')} · {t('sanitizer.scanLabel')}: <strong className="text-[var(--text-main)]">{durationMs.toFixed(1)}ms</strong> ·{' '}
            {mode === 'REHYDRATE'
              ? `${t('sanitizer.restoredLabel')}: ${rehydratedCount}`
              : `${t('sanitizer.detectedLabel')}: ${totalDetected} · ${t('sanitizer.sanitizedLabel')}: ${totalDetected}`}{' '}
            · {t('sanitizer.modeLabel')}: <strong className="text-[var(--primary)]">{mode}</strong>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)]">
            <span>{auditOpen ? t('sanitizer.hideDetails') : t('sanitizer.viewDetails')}</span>
            {auditOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {auditOpen && (
          <div className="border-t border-[var(--border)] p-5 space-y-4 bg-[var(--bg-main)]/50">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono">
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
                <div className="text-[var(--text-secondary)]">{t('sanitizer.timestamp')}</div>
                <div className="font-semibold text-[var(--text-main)] mt-0.5">
                  {latestAudit?.timestamp ?? '—'}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
                <div className="text-[var(--text-secondary)]">{t('sanitizer.detectedLabel')}</div>
                <div className="font-semibold text-[var(--text-main)] mt-0.5">{totalDetected}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
                <div className="text-[var(--text-secondary)]">{t('sanitizer.sanitizedLabel')}</div>
                <div className="font-semibold text-[var(--success)] mt-0.5">{totalDetected}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
                <div className="text-[var(--text-secondary)]">{t('sanitizer.modeLabel')}</div>
                <div className="font-semibold text-[var(--primary)] mt-0.5">{mode}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
                <div className="text-[var(--text-secondary)]">{t('sanitizer.fileStatus')}</div>
                <div className="font-semibold text-[var(--text-main)] mt-0.5 truncate">
                  {filename
                    ? `${t('sanitizer.localFilePrefix')} (${filename})`
                    : rawText
                      ? t('sanitizer.pastedBuffer')
                      : t('sanitizer.emptyStatus')}
                </div>
              </div>
            </div>

            {mode === 'PSEUDONYM' && ledgerEntries.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[var(--text-main)] mb-2">
                  {t('sanitizer.ledgerTitle')}
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                        <th className="py-1.5 pr-3">{t('sanitizer.colCategory')}</th>
                        <th className="py-1.5 pr-3">{t('sanitizer.colMaskedPreview')}</th>
                        <th className="py-1.5 pr-3">{t('sanitizer.colToken')}</th>
                        <th className="py-1.5 text-right">{t('sanitizer.colHits')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledgerEntries.map((e) => (
                        <tr key={e.key} className="border-b border-[var(--border)]/60">
                          <td className="py-1.5 pr-3 text-[var(--text-secondary)]">
                            {t(`sanitizer.categories.${e.type}`, { defaultValue: e.type })}
                          </td>
                          <td className="py-1.5 pr-3 text-[var(--text-main)]">{e.maskedPreview}</td>
                          <td className="py-1.5 pr-3">
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--primary-deep)] font-semibold">
                              {e.token}
                            </span>
                          </td>
                          <td className="py-1.5 text-right font-semibold">{e.occurrences}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('sanitizer.confirmTitle')}
        message={t('sanitizer.confirmMessage')}
        confirmLabel={t('sanitizer.confirmBtn')}
        cancelLabel={t('sanitizer.cancelBtn')}
        onConfirm={() => {
          setConfirmOpen(false);
          onClearConfirm();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
