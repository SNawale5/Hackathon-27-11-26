import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Lock, Menu, Moon, Shield, Sun, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { persistLanguagePreference, SUPPORTED_LANGUAGES } from '../i18n/config.ts';
import type { AppPage } from '../types/navigation.ts';
import { PrivoraLogo } from './PrivoraLogo.tsx';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasPin: boolean;
  onLockWorkspace: () => void;
}

const NAV_ITEMS: Array<{ id: AppPage; key: string }> = [
  { id: 'home', key: 'nav.home' },
  { id: 'dashboard', key: 'nav.dashboard' },
  { id: 'sanitizer', key: 'nav.sanitizer' },
  { id: 'documentation', key: 'nav.documentation' },
  { id: 'about', key: 'nav.about' },
  { id: 'security', key: 'nav.security' }
];

export function Navbar({
  currentPage,
  onNavigate,
  theme,
  onToggleTheme,
  hasPin,
  onLockWorkspace
}: NavbarProps) {
  const { t, i18n } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  const currentLangCode = (i18n.resolvedLanguage || i18n.language || 'en').split(/[-_]/)[0];
  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLangCode) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (!langOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [langOpen]);

  const handleSelectLanguage = (code: string) => {
    void i18n.changeLanguage(code);
    persistLanguagePreference(code);
    setLangOpen(false);
  };

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-card)]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left cursor-pointer focus:outline-none shrink-0"
        >
          <PrivoraLogo compact showTagline={false} />
        </button>

        <nav
          className="hidden xl:flex items-center gap-0.5"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-2.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-secondary)] text-[var(--primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-secondary)]/60'
                }`}
              >
                {t(item.key)}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* Language Selector */}
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={`${t('nav.languageLabel')}: ${currentLang.nativeName}`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] text-xs font-semibold text-[var(--text-main)] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
              <span>{currentLang.nativeName}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform ${
                  langOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {langOpen && (
              <div
                role="listbox"
                aria-label={t('nav.languageLabel')}
                className="absolute right-0 mt-2 w-52 max-h-80 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-xl p-1.5 z-50"
              >
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const selected = lang.code === currentLang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelectLanguage(lang.code)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--bg-secondary)] text-[var(--primary)] font-semibold'
                          : 'text-[var(--text-main)] hover:bg-[var(--bg-secondary)]/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{lang.nativeName}</span>
                        {lang.nativeName !== lang.englishName && (
                          <span className="text-[10px] text-[var(--text-secondary)] font-normal">
                            {lang.englishName}
                          </span>
                        )}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? t('nav.themeToDark') : t('nav.themeToLight')}
            title={theme === 'light' ? t('nav.themeToDark') : t('nav.themeToLight')}
            className="p-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-main)] cursor-pointer transition-colors"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onLockWorkspace}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] hover:bg-[var(--bg-secondary)] text-xs font-semibold text-[var(--text-main)] cursor-pointer transition-colors whitespace-nowrap"
            title={hasPin ? t('nav.lockWorkspace') : t('nav.lock')}
          >
            <Lock className="w-3.5 h-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>{t('nav.lock')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('sanitizer')}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold shadow-sm cursor-pointer transition-colors whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('nav.getStarted')}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={t('nav.menuToggle')}
            aria-expanded={mobileOpen}
            className="xl:hidden p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-main)] text-[var(--text-main)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden border-t border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                  active
                    ? 'bg-[var(--bg-secondary)] text-[var(--primary)] font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t(item.key)}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[var(--border)] flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLockWorkspace();
              }}
              className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-main)]"
            >
              {t('nav.lockWorkspace')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('sanitizer')}
              className="flex-1 py-2 rounded-lg bg-[#7950D9] text-white text-xs font-semibold"
            >
              {t('nav.getStarted')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
