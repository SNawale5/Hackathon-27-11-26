import { useTranslation } from 'react-i18next';

export function AboutPage() {
  const { t } = useTranslation();

  const items = [
    { title: t('about.i1Title'), body: t('about.i1Body') },
    { title: t('about.i2Title'), body: t('about.i2Body') },
    { title: t('about.i3Title'), body: t('about.i3Body') },
    { title: t('about.i4Title'), body: t('about.i4Body') }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
          {t('about.kicker')}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-main)] mt-1 leading-tight">
          {t('about.title')}
        </h1>
      </div>

      <div className="space-y-5">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs"
          >
            <h2 className="font-display text-xl font-bold text-[var(--text-main)] mb-2 leading-snug">
              {item.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {item.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
