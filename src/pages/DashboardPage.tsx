import { ArrowRight, Lightbulb, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ALL_ENTITY_TYPES } from '../engine/detectionEngine.ts';
import type { RedactionMode } from '../engine/redactionEngine.ts';
import type { SessionAuditRecord } from '../types/navigation.ts';
import { DashboardCards } from '../components/DashboardCards.tsx';

interface DashboardPageProps {
  documentsProcessed: number;
  entitiesDetectedSession: number;
  mode: RedactionMode;
  auditRecords: SessionAuditRecord[];
  onQuickModeLaunch: (mode: RedactionMode) => void;
  onOpenSanitizer: () => void;
  onLoadSampleAndOpen: () => void;
}

export function DashboardPage({
  documentsProcessed,
  entitiesDetectedSession,
  mode,
  auditRecords,
  onQuickModeLaunch,
  onOpenSanitizer,
  onLoadSampleAndOpen
}: DashboardPageProps) {
  const { t } = useTranslation();

  const modeLabels: Record<RedactionMode, string> = {
    FULL: t('sanitizer.modeFullTitle'),
    PARTIAL: t('sanitizer.modePartialTitle'),
    PSEUDONYM: t('sanitizer.modePseudoTitle'),
    REHYDRATE: t('sanitizer.modeRestoreTitle')
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Welcome & Quick Sanitization */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{t('dashboard.readyBadge')}</span>
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-main)] mt-1 leading-tight">
            {t('dashboard.welcomeTitle')}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t('dashboard.welcomeDesc')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onLoadSampleAndOpen}
            className="px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] hover:bg-[var(--light-purple)] text-xs font-semibold text-[var(--primary-deep)] cursor-pointer transition-colors"
          >
            {t('dashboard.trySample')}
          </button>
          <button
            type="button"
            onClick={onOpenSanitizer}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <span>{t('dashboard.quickSanitize')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Real Session Counters */}
      <DashboardCards
        documentsProcessed={documentsProcessed}
        entitiesDetectedSession={entitiesDetectedSession}
        activeModeLabel={modeLabels[mode]}
      />

      {/* Quick Access to Modes & Security Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[var(--text-main)] mb-4">
            {t('dashboard.modesTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['FULL', 'PARTIAL', 'PSEUDONYM'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onQuickModeLaunch(m)}
                className="text-left rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] hover:border-[#7950D9] p-4 cursor-pointer transition-colors"
              >
                <div className="text-sm font-bold text-[var(--text-main)] leading-snug">
                  {modeLabels[m]}
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {m === 'FULL'
                    ? t('dashboard.modeFullDesc')
                    : m === 'PARTIAL'
                    ? t('dashboard.modePartialDesc')
                    : t('dashboard.modePseudoDesc')}
                </p>
              </button>
            ))}
          </div>

          {/* Recent Local Activity (Metadata Only) */}
          <div className="mt-6">
            <h3 className="text-sm font-bold text-[var(--text-main)] mb-3">
              {t('dashboard.activityTitle')}
            </h3>
            {auditRecords.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] border border-dashed border-[var(--border)] rounded-xl p-4 leading-relaxed">
                {t('dashboard.emptyActivity')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                      <th className="py-2 pr-3 font-semibold">{t('dashboard.colTime')}</th>
                      <th className="py-2 pr-3 font-semibold">{t('dashboard.colAction')}</th>
                      <th className="py-2 pr-3 font-semibold">{t('dashboard.colEntities')}</th>
                      <th className="py-2 pr-3 font-semibold">{t('dashboard.colMode')}</th>
                      <th className="py-2 font-semibold">{t('dashboard.colStatus')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditRecords.slice(0, 6).map((rec) => (
                      <tr key={rec.id} className="border-b border-[var(--border)]/60">
                        <td className="py-2 pr-3 font-mono text-[var(--text-secondary)]">
                          {rec.timestamp}
                        </td>
                        <td className="py-2 pr-3 font-medium text-[var(--text-main)]">
                          {rec.action}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-[var(--primary)]">
                          {rec.entitiesDetected}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[var(--text-secondary)]">
                          {modeLabels[rec.mode as RedactionMode] ?? rec.mode}
                        </td>
                        <td className="py-2 text-[var(--success)] font-medium">
                          {rec.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Security Tips & Supported Categories */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-4 h-4 text-[var(--warning)]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[var(--text-main)]">
                {t('dashboard.tipsTitle')}
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed list-disc pl-4">
              <li>{t('dashboard.tip1')}</li>
              <li>{t('dashboard.tip2')}</li>
              <li>{t('dashboard.tip3')}</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-5 shadow-xs">
            <h2 className="font-display text-base font-bold text-[var(--text-main)] mb-3">
              {t('dashboard.categoriesTitle')}
            </h2>
            <ul className="space-y-1.5 text-xs">
              {ALL_ENTITY_TYPES.map((entityType) => (
                <li key={entityType} className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text-main)]">
                    {t(`sanitizer.categories.${entityType}`)}
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] text-[var(--primary-deep)]">
                    {entityType}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
