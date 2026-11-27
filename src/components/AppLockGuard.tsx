import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { hashSessionPin } from '../engine/pinCrypto.ts';
import { PrivoraLogo } from './PrivoraLogo.tsx';

export type IdleBlurTimeout = 'OFF' | '1M' | '5M';

interface AppLockGuardProps {
  isLocked: boolean;
  hasPin: boolean;
  pinHash: string | null;
  isPrivacyBlurred: boolean;
  onUnlock: () => void;
  onResumeBlur: () => void;
  onLockNow: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', '⌫'];

export function AppLockGuard({
  isLocked,
  hasPin,
  pinHash,
  isPrivacyBlurred,
  onUnlock,
  onResumeBlur,
  onLockNow
}: AppLockGuardProps) {
  const { t } = useTranslation();
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!isLocked) {
      setEnteredPin('');
      setPinError(null);
    }
  }, [isLocked]);

  const verifyPinAttempt = async (candidate: string) => {
    if (!pinHash) {
      onUnlock();
      return;
    }
    setVerifying(true);
    try {
      const candidateHash = await hashSessionPin(candidate);
      if (candidateHash === pinHash) {
        setEnteredPin('');
        setPinError(null);
        onUnlock();
      } else {
        setEnteredPin('');
        setPinError(t('lockGuard.invalidPin'));
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (verifying || enteredPin.length >= 4) return;
    const next = enteredPin + digit;
    setEnteredPin(next);
    setPinError(null);
    if (next.length === 4) {
      void verifyPinAttempt(next);
    }
  };

  const handleKeypadClick = (key: string) => {
    if (key === 'CLR') {
      setEnteredPin('');
      setPinError(null);
      return;
    }
    if (key === '⌫') {
      setEnteredPin((prev) => prev.slice(0, -1));
      setPinError(null);
      return;
    }
    handleDigit(key);
  };

  useEffect(() => {
    if (!isLocked || !hasPin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setEnteredPin((prev) => prev.slice(0, -1));
        setPinError(null);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEnteredPin('');
        setPinError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (isLocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="PRIVORA session lock screen"
        className="fixed inset-0 z-50 bg-[#24164F] text-white flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-sm rounded-2xl border border-[#7950D9]/60 bg-[#1B103B] p-6 shadow-2xl">
          <div className="flex justify-center border-b border-white/10 pb-5 mb-5">
            <PrivoraLogo showTagline onDark />
          </div>

          <div className="text-center mb-5">
            <div className="font-mono text-[11px] font-semibold tracking-wider text-[#DCD0FF] uppercase">
              {t('lockGuard.sessionLocked')}
            </div>
            <p className="mt-1.5 text-xs text-[#DCD0FF]/80">
              {hasPin
                ? t('lockGuard.pinPrompt')
                : t('lockGuard.noPinPrompt')}
            </p>
          </div>

          {hasPin ? (
            <>
              <div className="flex items-center justify-center gap-3 mb-4">
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < enteredPin.length;
                  return (
                    <div
                      key={slot}
                      className={`w-11 h-12 rounded-xl border flex items-center justify-center font-mono text-lg font-bold ${
                        filled
                          ? 'border-[#DCD0FF] bg-[#7950D9]/40 text-white'
                          : 'border-white/20 bg-white/5 text-white/30'
                      }`}
                    >
                      {filled ? '•' : '—'}
                    </div>
                  );
                })}
              </div>

              {pinError && (
                <div
                  role="alert"
                  className="mb-4 px-3 py-2 rounded-xl border border-[#E5484D]/60 bg-[#E5484D]/20 text-xs text-rose-200 text-center"
                >
                  {pinError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2" role="group" aria-label="4-digit PIN keypad">
                {KEYPAD_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    disabled={verifying}
                    onClick={() => handleKeypadClick(key)}
                    className="h-11 rounded-xl bg-white/10 hover:bg-[#7950D9] text-white font-mono text-sm font-semibold cursor-pointer transition-colors"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onUnlock}
              className="w-full py-3 rounded-xl bg-[#7950D9] hover:bg-[#8E69E8] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {t('lockGuard.unlockBtn')}
            </button>
          )}

          <p className="mt-5 pt-3 border-t border-white/10 text-center font-mono text-[10px] text-[#DCD0FF]/70">
            {t('lockGuard.pinRamNote')}
          </p>
        </div>
      </div>
    );
  }

  if (isPrivacyBlurred) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('lockGuard.blurActive')}
        className="fixed inset-0 z-40 bg-[#24164F]/45 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-6 shadow-2xl text-center">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            {t('lockGuard.blurActive')}
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {t('lockGuard.blurDesc')}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResumeBlur}
              className="px-4 py-2 rounded-xl bg-[#7950D9] hover:bg-[#49318E] text-white text-sm font-semibold cursor-pointer"
            >
              {t('lockGuard.resumeBtn')}
            </button>
            <button
              type="button"
              onClick={onLockNow}
              className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              {t('lockGuard.lockScreenBtn')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
