import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { NetworkAuditStats } from '../hooks/useNetworkAudit.ts';
import type { IdleBlurTimeout } from '../components/AppLockGuard.tsx';

interface SecurityPageProps {
  networkAudit: NetworkAuditStats;
  hasPin: boolean;
  idleBlurTimeout: IdleBlurTimeout;
  tabSwitchBlur: boolean;
  onSetSessionPin: (pin: string) => Promise<void>;
  onClearSessionPin: () => void;
  onChangeIdleBlur: (timeout: IdleBlurTimeout) => void;
  onToggleTabSwitchBlur: () => void;
  onLockWorkspace: () => void;
}

export function SecurityPage({
  networkAudit,
  hasPin,
  idleBlurTimeout,
  tabSwitchBlur,
  onSetSessionPin,
  onClearSessionPin,
  onChangeIdleBlur,
  onToggleTabSwitchBlur,
  onLockWorkspace
}: SecurityPageProps) {
  const { t } = useTranslation();
  const [pinDraft, setPinDraft] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      setPinError(t('security.pinError'));
      return;
    }
    setPinError(null);
    await onSetSessionPin(pinDraft);
    setPinDraft('');
  };

  const translatedSteps = t('security.steps', { returnObjects: true });
  const pipelineSteps = Array.isArray(translatedSteps)
    ? translatedSteps
    : [
        'USER',
        'PRIVORA WEB APPLICATION',
        'LOCAL FILE PARSING',
        'LOCAL PII DETECTION',
        'LOCAL VALIDATION (LUHN + VERHOEFF)',
        'LOCAL REDACTION',
        'SANITIZED OUTPUT',
        'USER DOWNLOADS FILE'
      ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
          {t('security.kicker')}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-main)] mt-1 leading-tight">
          {t('security.title')}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t('security.subtitle')}
        </p>
      </div>

      {/* Local Data Flow Architecture */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[var(--text-main)] mb-4">
          {t('security.pipelineTitle')}
        </h2>
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {pipelineSteps.map((step, i) => (
            <div key={`${step}-${i}`} className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-main)] font-semibold">
                {step}
              </span>
              {i < pipelineSteps.length - 1 && (
                <span className="text-[var(--primary)] font-bold">→</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Live Zero-Network Telemetry + Session Security Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--success)]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[var(--text-main)]">
              {t('security.telemetryTitle')}
            </h2>
          </div>
          <div className="space-y-2 font-mono text-xs tabular-nums">
            <div className="flex justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[var(--text-secondary)]">{t('security.outboundBytes')}</span>
              <strong className="text-[var(--success)]">{networkAudit.outboundBytesTransmitted} B</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[var(--text-secondary)]">{t('security.fetchIntercepted')}</span>
              <strong className="text-[var(--success)]">{networkAudit.fetchCallsIntercepted}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[var(--text-secondary)]">{t('security.xhrIntercepted')}</span>
              <strong className="text-[var(--success)]">{networkAudit.xhrCallsIntercepted}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[var(--text-secondary)]">{t('security.postBootEntries')}</span>
              <strong className="text-[var(--success)]">{networkAudit.postBootResourceEntries}</strong>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[var(--text-secondary)]">{t('security.volatileHeap')}</span>
              <strong className="text-[var(--text-main)]">{networkAudit.heapUsedMb}</strong>
            </div>
          </div>
        </div>

        {/* Session PIN & Privacy Blur Controls */}
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[var(--text-main)]">
                {t('security.lockSectionTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onLockWorkspace}
              className="px-3.5 py-1.5 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-xs font-semibold cursor-pointer"
            >
              {t('security.lockNow')}
            </button>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-main)]">{t('security.setPinLabel')}</span>
              <span className={hasPin ? 'text-[var(--success)] font-mono' : 'text-[var(--text-secondary)] font-mono'}>
                {hasPin ? t('security.pinArmed') : t('security.pinNotSet')}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinDraft}
                onChange={(e) => {
                  setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError(null);
                }}
                placeholder={t('security.pinPlaceholder')}
                aria-label={t('security.setPinLabel')}
                className="w-36 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] font-mono text-xs text-[var(--text-main)] focus:outline-none focus:border-[#7950D9]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--bg-secondary)] hover:bg-[var(--light-purple)] text-xs font-semibold text-[var(--primary-deep)] cursor-pointer"
              >
                {hasPin ? t('security.updatePin') : t('security.armPin')}
              </button>
              {hasPin && (
                <button
                  type="button"
                  onClick={onClearSessionPin}
                  className="px-3 py-2 rounded-xl border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-main)] cursor-pointer"
                >
                  {t('security.clearPin')}
                </button>
              )}
            </div>
            {pinError && <p className="text-xs text-[#E5484D]">{pinError}</p>}
          </form>

          <div className="pt-2 border-t border-[var(--border)] space-y-3">
            <div>
              <div className="text-xs font-semibold text-[var(--text-main)] mb-1.5">
                {t('security.idleBlurLabel')}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['1M', '5M', 'OFF'] as IdleBlurTimeout[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChangeIdleBlur(opt)}
                    aria-pressed={idleBlurTimeout === opt}
                    className={`py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      idleBlurTimeout === opt
                        ? 'bg-[#7950D9] border-[#7950D9] text-white'
                        : 'bg-[var(--bg-main)] border-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt === 'OFF' ? t('security.idleOff') : opt.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTabSwitchBlur}
              aria-pressed={tabSwitchBlur}
              className="w-full py-2 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] flex items-center justify-between text-xs font-semibold text-[var(--text-main)] cursor-pointer"
            >
              <span>{t('security.tabSwitchLabel')}</span>
              <span className={tabSwitchBlur ? 'text-[var(--success)]' : 'text-[var(--text-secondary)]'}>
                {tabSwitchBlur ? t('security.enabled') : t('security.disabled')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Policies, Limitations & Disclosure */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs space-y-2">
          <h2 className="font-display text-lg font-bold text-[var(--text-main)]">
            {t('security.handlingTitle')}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {t('security.handlingBody')}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-xs space-y-2">
          <h2 className="font-display text-lg font-bold text-[var(--text-main)]">
            {t('security.limitsTitle')}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {t('security.limitsBody')}
          </p>
        </div>
      </div>
    </div>
  );
}
