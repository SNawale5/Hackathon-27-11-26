import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  ALL_ENTITY_TYPES,
  ENTITY_META,
  type CustomRule,
  type EntityType,
  type RiskLevel
} from '../engine/detectionEngine.ts';

interface DetectionResultsProps {
  counts: Record<string, number>;
  totalDetected: number;
  rejectedCount: number;
  beforeRiskScore: number;
  beforeRiskLevel: RiskLevel;
  afterRiskScore: number;
  afterRiskLevel: RiskLevel;
  enabledCategories: Set<EntityType>;
  onToggleCategory: (category: EntityType) => void;
  customRules: CustomRule[];
  onRemoveCustomRule: (id: string) => void;
}

const CHIP_COLORS: Record<string, string> = {
  EMAIL: 'bg-[#E0F2FE] text-[#075985] border-[#7DD3FC]',
  PHONE: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
  IP_ADDR: 'bg-[#F3E8FF] text-[#5B21B6] border-[#D8B4FE]',
  IN_PAN: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
  IN_AADHAAR: 'bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]',
  CREDIT_CARD: 'bg-[#FFE4E6] text-[#9F1239] border-[#FDA4AF]',
  SECRET_TOKEN: 'bg-[#F1ECFF] text-[#49318E] border-[#DCD0FF]'
};

export function DetectionResults({
  counts,
  totalDetected,
  rejectedCount,
  beforeRiskScore,
  beforeRiskLevel,
  afterRiskScore,
  afterRiskLevel,
  enabledCategories,
  onToggleCategory,
  customRules,
  onRemoveCustomRule
}: DetectionResultsProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-[var(--bg-secondary)] text-[var(--primary-deep)] text-xs font-bold tabular-nums">
            {t('sanitizer.totalDetected')}: {totalDetected}
          </span>
          {rejectedCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] text-xs font-medium tabular-nums">
              {rejectedCount}{' '}
              {rejectedCount === 1
                ? t('sanitizer.ignoredSingular')
                : t('sanitizer.ignoredPlural')}
            </span>
          )}
        </div>

        <div className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          {t('sanitizer.riskScore')}:{' '}
          <strong className={beforeRiskScore >= 60 ? 'text-[#E5484D]' : 'text-[var(--text-main)]'}>
            {beforeRiskScore}/100 ({t(`sanitizer.riskLevels.${beforeRiskLevel}`)})
          </strong>
          {' → '}
          <strong className={afterRiskScore === 0 ? 'text-[#16A37A]' : 'text-[#F59E0B]'}>
            {afterRiskScore}/100 ({t(`sanitizer.riskLevels.${afterRiskLevel}`)})
          </strong>
        </div>
      </div>

      {/* Category Filter Legend */}
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('sanitizer.totalDetected')}>
        {ALL_ENTITY_TYPES.map((type) => {
          const enabled = enabledCategories.has(type);
          const count = counts[type] ?? 0;
          const colorClass = CHIP_COLORS[type] ?? 'bg-[var(--bg-secondary)] text-[var(--text-main)] border-[var(--border)]';

          return (
            <button
              key={type}
              type="button"
              onClick={() => onToggleCategory(type)}
              aria-pressed={enabled}
              title={ENTITY_META[type].ruleSummary}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-opacity ${
                enabled ? colorClass : 'bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border)] opacity-50 line-through'
              }`}
            >
              <span>{t(`sanitizer.categories.${type}`)}</span>
              <span className="font-mono tabular-nums px-1.5 py-0.2 rounded-full bg-white/70 text-[#191438]">
                {count}
              </span>
            </button>
          );
        })}

        {customRules.map((rule) => (
          <span
            key={rule.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#DCD0FF] bg-[#F1ECFF] text-[#49318E] text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => onToggleCategory(rule.label)}
              className="cursor-pointer"
            >
              {rule.label}: {counts[rule.label] ?? 0}
            </button>
            <button
              type="button"
              onClick={() => onRemoveCustomRule(rule.id)}
              aria-label={`Remove ${rule.label}`}
              className="hover:text-[#E5484D] cursor-pointer"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <p className="flex items-start gap-1.5 text-[11px] text-[var(--text-secondary)] leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('sanitizer.patternNote')}</span>
      </p>
    </div>
  );
}
