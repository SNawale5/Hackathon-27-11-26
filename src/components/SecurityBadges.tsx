import { Cpu, LockKeyhole, ShieldCheck, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function SecurityBadges() {
  const { t } = useTranslation();

  const badges = [
    { label: t('badges.clientSide'), icon: Cpu },
    { label: t('badges.noServer'), icon: WifiOff },
    { label: t('badges.privacyFirst'), icon: ShieldCheck },
    { label: t('badges.simpleProtection'), icon: LockKeyhole }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {badges.map((b) => {
        const Icon = b.icon;
        return (
          <div
            key={b.label}
            className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] px-4 py-3 shadow-xs flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] text-[var(--primary)] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="text-xs font-semibold text-[var(--text-main)] leading-snug">
              {b.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
