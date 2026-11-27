import {
  ArrowRight,
  Briefcase,
  Building2,
  Code2,
  GraduationCap,
  Search,
  Users
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HeroSection } from '../components/HeroSection.tsx';
import { SecurityBadges } from '../components/SecurityBadges.tsx';
import { FeatureCards } from '../components/FeatureCards.tsx';

interface HomePageProps {
  onStartSanitizing: () => void;
}

export function HomePage({ onStartSanitizing }: HomePageProps) {
  const { t } = useTranslation();

  const howItWorks = [
    {
      step: t('home.step1Tag'),
      title: t('home.step1Title'),
      desc: t('home.step1Desc')
    },
    {
      step: t('home.step2Tag'),
      title: t('home.step2Title'),
      desc: t('home.step2Desc')
    },
    {
      step: t('home.step3Tag'),
      title: t('home.step3Title'),
      desc: t('home.step3Desc')
    }
  ];

  const audiences = [
    {
      title: t('home.aud1Title'),
      desc: t('home.aud1Desc'),
      icon: GraduationCap
    },
    {
      title: t('home.aud2Title'),
      desc: t('home.aud2Desc'),
      icon: Briefcase
    },
    {
      title: t('home.aud3Title'),
      desc: t('home.aud3Desc'),
      icon: Search
    },
    {
      title: t('home.aud4Title'),
      desc: t('home.aud4Desc'),
      icon: Code2
    },
    {
      title: t('home.aud5Title'),
      desc: t('home.aud5Desc'),
      icon: Building2
    },
    {
      title: t('home.aud6Title'),
      desc: t('home.aud6Desc'),
      icon: Users
    }
  ];

  return (
    <div>
      <HeroSection
        onProtectData={onStartSanitizing}
        onDiscoverHow={() => {
          document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Benefits Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SecurityBadges />
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-12"
        aria-labelledby="how-it-works-heading"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
            {t('home.howItWorksKicker')}
          </span>
          <h2
            id="how-it-works-heading"
            className="font-display text-3xl font-bold text-[var(--text-main)] mt-2 leading-tight"
          >
            {t('home.howItWorksTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {howItWorks.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs"
            >
              <span className="inline-block px-3 py-1 rounded-full bg-[var(--bg-secondary)] text-[var(--primary-deep)] text-xs font-bold mb-4">
                {item.step}
              </span>
              <h3 className="font-display text-xl font-bold text-[var(--text-main)] mb-2 leading-snug">
                {item.title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="bg-[var(--bg-secondary)]/45 border-y border-[var(--border)] py-14"
        aria-labelledby="features-heading"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
              {t('home.featuresKicker')}
            </span>
            <h2
              id="features-heading"
              className="font-display text-3xl font-bold text-[var(--text-main)] mt-2 leading-tight"
            >
              {t('home.featuresTitle')}
            </h2>
          </div>

          <FeatureCards />
        </div>
      </section>

      {/* Who Is PRIVORA For? */}
      <section
        id="who-its-for"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-14"
        aria-labelledby="audience-heading"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
            {t('home.audienceKicker')}
          </span>
          <h2
            id="audience-heading"
            className="font-display text-3xl font-bold text-[var(--text-main)] mt-2 leading-tight"
          >
            {t('home.audienceTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {audiences.map((a) => {
            const Icon = a.icon;
            return (
              <div
                key={a.title}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-secondary)] text-[var(--primary)] flex items-center justify-center mb-3.5">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text-main)] mb-1.5 leading-snug">
                  {a.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {a.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-[#7950D9] to-[#49318E] p-8 sm:p-12 text-center text-white shadow-lg">
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            {t('home.finalCtaTitle')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#F1ECFF] max-w-xl mx-auto leading-relaxed">
            {t('home.finalCtaDesc')}
          </p>
          <button
            type="button"
            onClick={onStartSanitizing}
            className="mt-7 inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white text-[#49318E] hover:bg-[#F3EFFF] text-sm font-bold shadow-md cursor-pointer transition-colors"
          >
            <span>{t('home.finalCtaBtn')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
