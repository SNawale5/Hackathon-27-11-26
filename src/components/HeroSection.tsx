import { ArrowRight, CreditCard, Fingerprint, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface HeroSectionProps {
  onProtectData: () => void;
  onDiscoverHow: () => void;
}

export function HeroSection({ onProtectData, onDiscoverHow }: HeroSectionProps) {
  const { t } = useTranslation();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[var(--bg-secondary)]/70 via-[var(--bg-main)] to-[var(--bg-main)] border-b border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left Column */}
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border)] shadow-xs text-xs font-semibold text-[var(--primary)] mb-5">
            <ShieldCheck className="w-4 h-4 text-[var(--success)]" aria-hidden="true" />
            <span>{t('hero.badge')}</span>
          </span>

          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[var(--text-main)] leading-[1.18] tracking-tight">
            {t('hero.title')}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
            {t('hero.subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onProtectData}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-sm font-semibold shadow-md shadow-[#7950D9]/20 cursor-pointer transition-colors"
            >
              <span>{t('hero.protectCta')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onDiscoverHow}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-main)] text-sm font-semibold shadow-xs cursor-pointer transition-colors"
            >
              <span>{t('hero.discoverCta')}</span>
            </button>
          </div>
        </div>

        {/* Right Column: Soft Lavender 3D-Style Shield & Floating Privacy Elements */}
        <div className="relative flex items-center justify-center py-4">
          <div
            className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[#DCD0FF]/55 blur-3xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative w-full max-w-md aspect-square rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xl p-6 flex items-center justify-center">
            {/* Layered SVG Shield */}
            <svg
              viewBox="0 0 240 240"
              className="w-56 h-56 sm:w-64 sm:h-64 drop-shadow-lg"
              fill="none"
              role="img"
              aria-label={t('hero.shieldAlt')}
            >
              <defs>
                <linearGradient id="hero-shield-grad" x1="40" y1="20" x2="200" y2="220" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#9B79EA" />
                  <stop offset="55%" stopColor="#7950D9" />
                  <stop offset="100%" stopColor="#49318E" />
                </linearGradient>
                <linearGradient id="hero-shield-bevel" x1="120" y1="28" x2="120" y2="208" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#DCD0FF" stopOpacity="0.15" />
                </linearGradient>
              </defs>
              <path
                d="M120 18L44 48V116C44 166.5 76.5 206.5 120 222C163.5 206.5 196 166.5 196 116V48L120 18Z"
                fill="url(#hero-shield-grad)"
              />
              <path
                d="M120 28L54 54V115C54 159.5 82.5 194.5 120 208.5C157.5 194.5 186 159.5 186 115V54L120 28Z"
                stroke="url(#hero-shield-bevel)"
                strokeWidth="2.5"
              />
            </svg>

            {/* Central Lock Badge */}
            <div className="absolute w-16 h-16 rounded-2xl bg-white/95 border border-[#EAE4F5] shadow-lg flex items-center justify-center">
              <Lock className="w-8 h-8 text-[#49318E]" aria-hidden="true" />
            </div>

            {/* Floating Email Card */}
            <div className="absolute top-6 left-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-md px-3 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                <Mail className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="font-mono text-[11px] font-medium text-[var(--text-main)]">
                [REDACTED]
              </span>
            </div>

            {/* Floating Fingerprint Card */}
            <div className="absolute top-8 right-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-md px-3 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#F1ECFF] text-[#7950D9] flex items-center justify-center">
                <Fingerprint className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="font-mono text-[11px] font-medium text-[var(--text-main)]">
                USER_01
              </span>
            </div>

            {/* Floating Identity / Card Pill */}
            <div className="absolute bottom-7 right-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-md px-3 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#ECFDF5] text-[#16A37A] flex items-center justify-center">
                <CreditCard className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="font-mono text-[11px] font-medium text-[var(--text-main)]">
                XXXX-1234
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
