import {
  Cpu,
  CreditCard,
  EyeOff,
  FileSearch,
  Lock,
  Repeat
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function FeatureCards() {
  const { t } = useTranslation();

  const features = [
    {
      title: t('home.feat1Title'),
      desc: t('home.feat1Desc'),
      icon: FileSearch
    },
    {
      title: t('home.feat2Title'),
      desc: t('home.feat2Desc'),
      icon: Lock
    },
    {
      title: t('home.feat3Title'),
      desc: t('home.feat3Desc'),
      icon: EyeOff
    },
    {
      title: t('home.feat4Title'),
      desc: t('home.feat4Desc'),
      icon: Repeat
    },
    {
      title: t('home.feat5Title'),
      desc: t('home.feat5Desc'),
      icon: CreditCard
    },
    {
      title: t('home.feat6Title'),
      desc: t('home.feat6Desc'),
      icon: Cpu
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {features.map((f) => {
        const Icon = f.icon;
        return (
          <div
            key={f.title}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs hover:shadow-md transition-shadow"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] text-[var(--primary)] flex items-center justify-center mb-4">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-main)] mb-2 leading-snug">
              {f.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {f.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}
