import { useTranslation } from 'react-i18next';

export function DocumentationPage() {
  const { t } = useTranslation();

  const sections = [
    { title: t('docs.s1Title'), body: t('docs.s1Body') },
    { title: t('docs.s2Title'), body: t('docs.s2Body') },
    { title: t('docs.s3Title'), body: t('docs.s3Body') },
    { title: t('docs.s4Title'), body: t('docs.s4Body') },
    { title: t('docs.s5Title'), body: t('docs.s5Body') },
    { title: t('docs.s6Title'), body: t('docs.s6Body') }
  ];

  const faqs = [
    { q: t('docs.faq1Q'), a: t('docs.faq1A') },
    { q: t('docs.faq2Q'), a: t('docs.faq2A') },
    { q: t('docs.faq3Q'), a: t('docs.faq3A') }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
          {t('docs.kicker')}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-main)] mt-1 leading-tight">
          {t('docs.title')}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t('docs.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sections.map((s) => (
          <div
            key={s.title}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs"
          >
            <h2 className="font-display text-lg font-bold text-[var(--text-main)] mb-2 leading-snug">
              {s.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {s.body}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs">
        <h2 className="font-display text-xl font-bold text-[var(--text-main)] mb-4">
          {t('docs.faqTitle')}
        </h2>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q} className="border-b border-[var(--border)] last:border-b-0 pb-4 last:pb-0">
              <h3 className="text-sm font-bold text-[var(--text-main)]">{faq.q}</h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
