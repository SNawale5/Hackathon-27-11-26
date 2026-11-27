import { FileCheck2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DashboardCardsProps {
  documentsProcessed: number;
  entitiesDetectedSession: number;
  activeModeLabel: string;
}

export function DashboardCards({
  documentsProcessed,
  entitiesDetectedSession,
  activeModeLabel
}: DashboardCardsProps) {
  const { t } = useTranslation();

  const cards = [
    {
      title: t('dashboard.docsTitle'),
      value: String(documentsProcessed),
      note: t('dashboard.docsNote'),
      icon: FileCheck2,
      tone: 'text-[#7950D9] bg-[#F1ECFF]'
    },
    {
      title: t('dashboard.entitiesTitle'),
      value: String(entitiesDetectedSession),
      note: t('dashboard.entitiesNote'),
      icon: ShieldAlert,
      tone: 'text-[#F59E0B] bg-[#FEF3C7]'
    },
    {
      title: t('dashboard.privacyTitle'),
      value: t('dashboard.privacyValue'),
      note: `${t('dashboard.privacyNotePrefix')} ${activeModeLabel}`,
      icon: ShieldCheck,
      tone: 'text-[#16A37A] bg-[#ECFDF5]'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {card.title}
              </span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="text-2xl font-bold text-[var(--text-main)] tabular-nums">
              {card.value}
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">{card.note}</p>
          </div>
        );
      })}
    </div>
  );
}
