import { useTranslation } from 'react-i18next';
import type { AppPage } from '../types/navigation.ts';
import { PrivoraLogo } from './PrivoraLogo.tsx';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useTranslation();

  const go = (page: AppPage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-card)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <PrivoraLogo compact showTagline />
          <p className="mt-3 text-xs text-[var(--text-secondary)] max-w-md leading-relaxed">
            {t('footer.desc')}
          </p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-5 text-xs font-medium text-[var(--text-secondary)]"
          aria-label="Footer navigation"
        >
          <button type="button" onClick={() => go('home')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('nav.home')}
          </button>
          <button type="button" onClick={() => go('dashboard')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('nav.dashboard')}
          </button>
          <button type="button" onClick={() => go('sanitizer')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('nav.sanitizer')}
          </button>
          <button type="button" onClick={() => go('documentation')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('nav.documentation')}
          </button>
          <button type="button" onClick={() => go('about')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('nav.about')}
          </button>
          <button type="button" onClick={() => go('security')} className="hover:text-[var(--primary)] cursor-pointer">
            {t('security.kicker')}
          </button>
        </nav>
      </div>
    </footer>
  );
}
