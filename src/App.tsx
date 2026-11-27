import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SAMPLE_DOSSIER } from './data/sampleDossier.ts';
import {
  ALL_ENTITY_TYPES,
  computeRiskScore,
  detectEntities,
  getRiskLevel,
  type CustomRule,
  type EntityType
} from './engine/detectionEngine.ts';
import {
  createVaultExportPayload,
  parseVaultJson,
  redactText,
  rehydrateText,
  type RedactionMode
} from './engine/redactionEngine.ts';
import {
  buildExportFilename,
  sanitizeCsvDocument
} from './engine/csvHandler.ts';
import { hashSessionPin } from './engine/pinCrypto.ts';
import { useNetworkAudit } from './hooks/useNetworkAudit.ts';
import type {
  AppPage,
  SessionAuditRecord,
  ToastMessage
} from './types/navigation.ts';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { ToastContainer } from './components/Toast.tsx';
import {
  AppLockGuard,
  type IdleBlurTimeout
} from './components/AppLockGuard.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { SanitizerPage } from './pages/SanitizerPage.tsx';
import { DocumentationPage } from './pages/DocumentationPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { SecurityPage } from './pages/SecurityPage.tsx';

function formatTimestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

async function computeSha256Hex(content: string): Promise<string> {
  if (!window.crypto || !window.crypto.subtle) {
    return 'WEB_CRYPTO_UNAVAILABLE_IN_CONTEXT';
  }
  const bytes = new TextEncoder().encode(content);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem('privora_theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);

  // Strictly volatile in-memory state — never stored in browser storage or transmitted.
  const [rawText, setRawText] = useState<string>('');
  const [filename, setFilename] = useState<string | null>(null);
  const [mode, setMode] = useState<RedactionMode>('FULL');
  const [strictChecksum, setStrictChecksum] = useState<boolean>(true);
  const [appendAuditCert, setAppendAuditCert] = useState<boolean>(true);
  const [enabledCategories, setEnabledCategories] = useState<Set<EntityType>>(
    () => new Set(ALL_ENTITY_TYPES)
  );
  const [customRules, setCustomRules] = useState<CustomRule[]>([]);
  const [vaultTokens, setVaultTokens] = useState<Record<string, string>>({});

  // Real session telemetry (no fabricated numbers)
  const [documentsProcessed, setDocumentsProcessed] = useState<number>(0);
  const [entitiesDetectedSession, setEntitiesDetectedSession] = useState<number>(0);
  const [auditRecords, setAuditRecords] = useState<SessionAuditRecord[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Layer 1: Session PIN Lock & Privacy Blur (volatile RAM only)
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [idleBlurTimeout, setIdleBlurTimeout] = useState<IdleBlurTimeout>('1M');
  const [tabSwitchBlur, setTabSwitchBlur] = useState<boolean>(true);
  const [isPrivacyBlurred, setIsPrivacyBlurred] = useState<boolean>(false);

  const networkAudit = useNetworkAudit();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isCsvMode = Boolean(filename && filename.toLowerCase().endsWith('.csv'));

  // Sync theme attribute & document language preference
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage || i18n.language || 'en';
  }, [i18n.language, i18n.resolvedLanguage]);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem('privora_theme', next);
      } catch {
        // Ignore if storage is restricted
      }
      return next;
    });
  };

  const pushToast = (type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const recordAudit = (
    action: string,
    entitiesDetected: number,
    entitiesSanitized: number,
    status: string
  ) => {
    setAuditRecords((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatTimestamp(),
        action,
        entitiesDetected,
        entitiesSanitized,
        mode,
        status
      },
      ...prev.slice(0, 29)
    ]);
  };

  useEffect(() => {
    if (!tabSwitchBlur) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !isLocked) {
        setIsPrivacyBlurred(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [tabSwitchBlur, isLocked]);

  useEffect(() => {
    if (idleBlurTimeout === 'OFF' || isLocked) return;
    const delayMs = idleBlurTimeout === '1M' ? 60_000 : 300_000;
    let timer = window.setTimeout(() => setIsPrivacyBlurred(true), delayMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsPrivacyBlurred(true), delayMs);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'keydown',
      'mousedown',
      'touchstart'
    ];
    for (const ev of events) {
      window.addEventListener(ev, resetTimer, { passive: true });
    }

    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, resetTimer);
      }
    };
  }, [idleBlurTimeout, isLocked]);

  const detectOptions = useMemo(
    () => ({ strictChecksum, customRules }),
    [strictChecksum, customRules]
  );

  const baselineScan = useMemo(() => {
    const allWithCustom = new Set<EntityType>([
      ...ALL_ENTITY_TYPES,
      ...customRules.map((r) => r.label)
    ]);
    return detectEntities(rawText, allWithCustom, detectOptions);
  }, [rawText, customRules, detectOptions]);

  const sourceScan = useMemo(
    () => detectEntities(rawText, enabledCategories, detectOptions),
    [rawText, enabledCategories, detectOptions]
  );

  const residualRiskScore = useMemo(() => {
    if (!rawText || mode === 'REHYDRATE') return 0;
    const unredacted = baselineScan.entities.filter(
      (ent) => !enabledCategories.has(ent.type)
    );
    return computeRiskScore(unredacted);
  }, [rawText, mode, baselineScan.entities, enabledCategories]);

  const beforeRiskScore = baselineScan.riskScore;
  const beforeRiskLevel = getRiskLevel(beforeRiskScore);
  const afterRiskScore = residualRiskScore;
  const afterRiskLevel = getRiskLevel(afterRiskScore);

  const redactionResult = useMemo(() => {
    const effectiveMode = mode === 'REHYDRATE' ? 'PSEUDONYM' : mode;
    if (isCsvMode) {
      return sanitizeCsvDocument(
        rawText,
        effectiveMode,
        enabledCategories,
        detectOptions
      );
    }
    return redactText(
      rawText,
      effectiveMode,
      enabledCategories,
      undefined,
      detectOptions
    );
  }, [rawText, mode, enabledCategories, isCsvMode, detectOptions]);

  const rehydrationResult = useMemo(
    () => rehydrateText(rawText, vaultTokens),
    [rawText, vaultTokens]
  );

  const activeOutputText =
    mode === 'REHYDRATE'
      ? rehydrationResult.restoredText
      : redactionResult.sanitizedText;
  const activeOutputSegments =
    mode === 'REHYDRATE'
      ? rehydrationResult.segments
      : redactionResult.segments;

  const handleLoadSample = () => {
    setFilename(null);
    setRawText(SAMPLE_DOSSIER);
    if (mode === 'REHYDRATE') setMode('FULL');
    const scan = detectEntities(SAMPLE_DOSSIER, enabledCategories, detectOptions);
    setDocumentsProcessed((n) => n + 1);
    setEntitiesDetectedSession((n) => n + scan.totalDetected);
    recordAudit(
      t('auditActions.loadedSample'),
      scan.totalDetected,
      scan.totalDetected,
      t('auditActions.statusProcessed')
    );
    pushToast('success', t('toasts.sampleLoaded', { count: scan.totalDetected }));
  };

  const handleDetect = () => {
    if (!rawText) {
      textareaRef.current?.focus();
      pushToast('info', t('toasts.pastePrompt'));
      return;
    }
    setDocumentsProcessed((n) => n + 1);
    setEntitiesDetectedSession((n) => n + redactionResult.scanResult.totalDetected);
    recordAudit(
      filename ? t('auditActions.scannedFile', { name: filename }) : t('auditActions.scannedPasted'),
      redactionResult.scanResult.totalDetected,
      redactionResult.scanResult.totalDetected,
      t('auditActions.statusVerified')
    );
    pushToast(
      'success',
      t('toasts.detectedCount', { count: redactionResult.scanResult.totalDetected })
    );
  };

  const handleClearConfirm = () => {
    setFilename(null);
    setRawText('');
    recordAudit(t('auditActions.clearedBuffer'), 0, 0, t('auditActions.statusCleared'));
    pushToast('info', t('toasts.workspaceCleared'));
  };

  const handleFileSelected = (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.txt') && !lower.endsWith('.csv')) {
      pushToast('error', t('toasts.unsupportedFile', { name: file.name }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast('error', t('toasts.fileTooLarge'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.includes('\u0000')) {
        pushToast('error', t('toasts.binaryFile', { name: file.name }));
        return;
      }
      setFilename(file.name);
      setRawText(content);
      const isCsv = lower.endsWith('.csv');
      const result = isCsv
        ? sanitizeCsvDocument(content, mode === 'REHYDRATE' ? 'PSEUDONYM' : mode, enabledCategories, detectOptions)
        : redactText(content, mode === 'REHYDRATE' ? 'PSEUDONYM' : mode, enabledCategories, undefined, detectOptions);
      setDocumentsProcessed((n) => n + 1);
      setEntitiesDetectedSession((n) => n + result.scanResult.totalDetected);
      recordAudit(
        t('auditActions.uploadedFile', { name: file.name }),
        result.scanResult.totalDetected,
        result.scanResult.totalDetected,
        t('auditActions.statusProcessed')
      );
      pushToast(
        'success',
        t('toasts.fileLoaded', { name: file.name, count: result.scanResult.totalDetected })
      );
    };
    reader.onerror = () => {
      pushToast('error', t('toasts.fileReadError', { name: file.name }));
    };
    reader.readAsText(file);
  };

  const handleImportVaultFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const tokens = parseVaultJson(text);
        setVaultTokens(tokens);
        pushToast('success', t('toasts.vaultLoaded', { count: Object.keys(tokens).length }));
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : t('toasts.vaultParseError')
        );
      }
    };
    reader.onerror = () => pushToast('error', t('toasts.vaultReadError', { name: file.name }));
    reader.readAsText(file);
  };

  const handleToggleCategory = (category: EntityType) => {
    const customMatch = customRules.find((r) => r.label === category);
    if (customMatch) {
      setCustomRules((prev) =>
        prev.map((r) =>
          r.id === customMatch.id ? { ...r, enabled: !r.enabled } : r
        )
      );
      return;
    }

    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const handleAddCustomRule = (label: string, pattern: string) => {
    const id = `custom-${Date.now()}`;
    setCustomRules((prev) => {
      const filtered = prev.filter((r) => r.label !== label);
      return [...filtered, { id, label, pattern, enabled: true }];
    });
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      next.add(label);
      return next;
    });
    pushToast('success', t('toasts.customRuleAdded', { label }));
  };

  const handleRemoveCustomRule = (id: string) => {
    setCustomRules((prev) => prev.filter((r) => r.id !== id));
  };

  const triggerDownload = (content: string, downloadName: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = async () => {
    if (!rawText) return;
    const exportName =
      mode === 'REHYDRATE'
        ? 'privora_rehydrated.txt'
        : buildExportFilename(filename);
    const mimeType = exportName.toLowerCase().endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8';

    let finalPayload = activeOutputText;
    if (appendAuditCert && mode !== 'REHYDRATE') {
      const sha256 = await computeSha256Hex(activeOutputText);
      const certBlock = [
        '',
        '--------------------------------------------------------------------------------',
        'PRIVORA // CLIENT-SIDE SANITIZATION AUDIT CERTIFICATE',
        `TIMESTAMP_UTC : ${new Date().toISOString()}`,
        `REDACTION_MODE: ${mode} | STRICT_CHECKSUM: ${strictChecksum ? 'LUHN+VERHOEFF' : 'OFF'}`,
        `ENTITIES_MASKED: ${redactionResult.scanResult.totalDetected} | RISK_DELTA: ${beforeRiskScore}/100 -> ${afterRiskScore}/100`,
        `CONTENT_SHA256 : ${sha256}`,
        '--------------------------------------------------------------------------------'
      ].join('\n');
      finalPayload = activeOutputText + certBlock;
    }

    triggerDownload(finalPayload, exportName, mimeType);
    recordAudit(
      t('auditActions.downloadedFile', { name: exportName }),
      redactionResult.scanResult.totalDetected,
      redactionResult.scanResult.totalDetected,
      t('auditActions.statusExported')
    );
    pushToast('success', t('toasts.downloaded', { name: exportName }));
  };

  const handleExportVaultKey = () => {
    if (Object.keys(redactionResult.reversalMap).length === 0) return;
    const payload = createVaultExportPayload(redactionResult.reversalMap);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const vaultFilename = `privora_vault_${stamp}.json`;
    triggerDownload(
      JSON.stringify(payload, null, 2),
      vaultFilename,
      'application/json;charset=utf-8'
    );
    pushToast('success', t('toasts.vaultExported', { name: vaultFilename }));
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col">
      <AppLockGuard
        isLocked={isLocked}
        hasPin={Boolean(pinHash)}
        pinHash={pinHash}
        isPrivacyBlurred={isPrivacyBlurred}
        onUnlock={() => {
          setIsLocked(false);
          setIsPrivacyBlurred(false);
          pushToast('info', t('toasts.unlocked'));
        }}
        onResumeBlur={() => setIsPrivacyBlurred(false)}
        onLockNow={() => {
          setIsPrivacyBlurred(false);
          setIsLocked(true);
        }}
      />

      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        hasPin={Boolean(pinHash)}
        onLockWorkspace={() => {
          setIsPrivacyBlurred(false);
          setIsLocked(true);
        }}
      />

      <main
        className={`flex-1 transition-all duration-150 ${
          isPrivacyBlurred || isLocked
            ? 'blur-md select-none pointer-events-none'
            : ''
        }`}
      >
        {currentPage === 'home' && (
          <HomePage
            onStartSanitizing={() => {
              setCurrentPage('sanitizer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            documentsProcessed={documentsProcessed}
            entitiesDetectedSession={entitiesDetectedSession}
            mode={mode}
            auditRecords={auditRecords}
            onQuickModeLaunch={(selectedMode) => {
              setMode(selectedMode);
              setCurrentPage('sanitizer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSanitizer={() => {
              setCurrentPage('sanitizer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLoadSampleAndOpen={() => {
              handleLoadSample();
              setCurrentPage('sanitizer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'sanitizer' && (
          <SanitizerPage
            rawText={rawText}
            onRawTextChange={setRawText}
            filename={filename}
            mode={mode}
            onModeChange={setMode}
            strictChecksum={strictChecksum}
            onToggleStrictChecksum={() => setStrictChecksum((prev) => !prev)}
            enabledCategories={enabledCategories}
            onToggleCategory={handleToggleCategory}
            customRules={customRules}
            onAddCustomRule={handleAddCustomRule}
            onRemoveCustomRule={handleRemoveCustomRule}
            counts={redactionResult.scanResult.counts}
            totalDetected={redactionResult.scanResult.totalDetected}
            rejectedCandidates={redactionResult.scanResult.rejectedCandidates}
            beforeRiskScore={beforeRiskScore}
            beforeRiskLevel={beforeRiskLevel}
            afterRiskScore={afterRiskScore}
            afterRiskLevel={afterRiskLevel}
            sourceEntities={sourceScan.entities}
            sanitizedSegments={activeOutputSegments}
            sanitizedText={activeOutputText}
            ledgerEntries={redactionResult.ledgerEntries}
            durationMs={redactionResult.scanResult.durationMs}
            appendAuditCert={appendAuditCert}
            onToggleAuditCert={() => setAppendAuditCert((prev) => !prev)}
            vaultTokenCount={Object.keys(vaultTokens).length}
            rehydratedCount={rehydrationResult.restoredCount}
            onImportVaultFile={handleImportVaultFile}
            isCsvMode={isCsvMode}
            latestAudit={auditRecords[0] ?? null}
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
            onDetect={handleDetect}
            onClearConfirm={handleClearConfirm}
            onDownload={handleDownload}
            onExportVaultKey={handleExportVaultKey}
            onCopied={() => pushToast('success', t('toasts.copied'))}
            textareaRef={textareaRef}
          />
        )}

        {currentPage === 'documentation' && <DocumentationPage />}
        {currentPage === 'about' && <AboutPage />}
        {currentPage === 'security' && (
          <SecurityPage
            networkAudit={networkAudit}
            hasPin={Boolean(pinHash)}
            idleBlurTimeout={idleBlurTimeout}
            tabSwitchBlur={tabSwitchBlur}
            onSetSessionPin={async (pin) => {
              const hash = await hashSessionPin(pin);
              setPinHash(hash);
              pushToast('success', t('toasts.pinArmed'));
            }}
            onClearSessionPin={() => {
              setPinHash(null);
              pushToast('info', t('toasts.pinRemoved'));
            }}
            onChangeIdleBlur={setIdleBlurTimeout}
            onToggleTabSwitchBlur={() => setTabSwitchBlur((prev) => !prev)}
            onLockWorkspace={() => {
              setIsPrivacyBlurred(false);
              setIsLocked(true);
            }}
          />
        )}
      </main>

      <Footer onNavigate={setCurrentPage} />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
