import { useTranslation } from 'react-i18next';

interface PrivoraLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  onDark?: boolean;
}

/**
 * Modern Privacy Tech brand emblem & wordmark for PRIVORA.
 */
export function PrivoraLogo({
  compact = false,
  showTagline = true,
  onDark = false
}: PrivoraLogoProps) {
  const { t } = useTranslation();
  const size = compact ? 36 : 42;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="PRIVORA shield emblem"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="privora-light-shield" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7950D9" />
            <stop offset="100%" stopColor="#49318E" />
          </linearGradient>
          <linearGradient id="privora-light-swoosh" x1="10" y1="46" x2="56" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DCD0FF" />
            <stop offset="100%" stopColor="#7950D9" />
          </linearGradient>
        </defs>

        <path
          d="M32 7L12 15.5V31.5C12 43.8 20.4 53.6 32 57.5C43.6 53.6 52 43.8 52 31.5V15.5L32 7Z"
          fill="url(#privora-light-shield)"
        />
        <path
          d="M32 10.2L15 17.5V31.4C15 41.8 22.1 50.2 32 53.8C41.9 50.2 49 41.8 49 31.4V17.5L32 10.2Z"
          stroke="#DCD0FF"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />

        {/* Geometric P + Centered Padlock */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M23.5 20.5H33.8C38.6 20.5 42 23.7 42 28.4C42 33.1 38.6 36.3 33.8 36.3H28.7V45.5H23.5V20.5ZM28.7 24.8V32H33.2C35.6 32 37.1 30.6 37.1 28.4C37.1 26.2 35.6 24.8 33.2 24.8H28.7Z"
          fill="#FFFFFF"
        />
        <path
          d="M31.1 27.6V26.7C31.1 25.8 31.8 25.2 32.7 25.2C33.6 25.2 34.3 25.8 34.3 26.7V27.6"
          stroke="#49318E"
          strokeWidth="1.35"
          strokeLinecap="square"
        />
        <rect x="30.3" y="27.4" width="4.8" height="3.7" rx="0.8" fill="#49318E" />
        <circle cx="32.7" cy="29.1" r="0.65" fill="#FFFFFF" />

        {/* Subtle Privacy Sparkles / Pixels */}
        <rect x="46" y="10" width="3.5" height="3.5" rx="0.8" fill="#DCD0FF" />
        <rect x="51" y="13.5" width="3" height="3" rx="0.8" fill="#7950D9" />
        <rect x="52" y="7" width="2.6" height="2.6" rx="0.6" fill="#F1ECFF" />

        <path
          d="M9.5 40C15 51 29.5 55.2 43.5 48.8C50.4 45.6 55.4 40.6 58 35"
          stroke="url(#privora-light-swoosh)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-[0.06em] ${
            onDark ? 'text-white' : 'text-[var(--text-main)]'
          }`}
          style={{ fontSize: compact ? '18px' : '21px' }}
        >
          PRIVORA
        </span>
        {showTagline && (
          <span
            className={`hidden sm:block mt-0.5 text-[10.5px] font-medium ${
              onDark ? 'text-[#DCD0FF]' : 'text-[var(--text-secondary)]'
            } whitespace-nowrap`}
          >
            {t('brand.tagline')}
          </span>
        )}
      </div>
    </div>
  );
}
