import {
  ALL_ENTITY_TYPES,
  detectEntities,
  type DetectOptions,
  type DetectedEntity,
  type EntityType,
  type ScanResult
} from './detectionEngine.ts';

export type RedactionMode = 'FULL' | 'PARTIAL' | 'PSEUDONYM' | 'REHYDRATE';

export interface RedactedSegment {
  text: string;
  entity?: DetectedEntity;
  replacement?: string;
  isRedacted: boolean;
}

export interface PseudonymLedgerEntry {
  key: string;
  type: EntityType;
  maskedPreview: string;
  token: string;
  occurrences: number;
}

export interface PseudonymState {
  map: Map<string, string>;
  seq: Record<string, number>;
  ledger: Map<string, PseudonymLedgerEntry>;
  reversalMap: Record<string, string>;
}

export interface RedactionResult {
  sanitizedText: string;
  segments: RedactedSegment[];
  ledgerEntries: PseudonymLedgerEntry[];
  reversalMap: Record<string, string>;
  scanResult: ScanResult;
}

export interface ReversalVaultPayload {
  schema: 'privora.reversal-vault.v1';
  exportedAt: string;
  tokenCount: number;
  tokens: Record<string, string>;
}

export interface RehydrationResult {
  restoredText: string;
  segments: RedactedSegment[];
  restoredCount: number;
  unmatchedTokens: number;
}

const FULL_MASK_LABELS: Record<string, string> = {
  EMAIL: '[EMAIL_REDACTED]',
  PHONE: '[PHONE_REDACTED]',
  IP_ADDR: '[IP_REDACTED]',
  IN_PAN: '[PAN_REDACTED]',
  IN_AADHAAR: '[AADHAAR_REDACTED]',
  CREDIT_CARD: '[CARD_REDACTED]',
  SECRET_TOKEN: '[SECRET_REDACTED]'
};

const PSEUDONYM_PREFIX: Record<string, string> = {
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  IP_ADDR: 'IP',
  IN_PAN: 'PAN',
  IN_AADHAAR: 'AADHAAR',
  CREDIT_CARD: 'CARD',
  SECRET_TOKEN: 'SECRET'
};

export function createPseudonymState(): PseudonymState {
  return {
    map: new Map<string, string>(),
    seq: {
      EMAIL: 0,
      PHONE: 0,
      IP_ADDR: 0,
      IN_PAN: 0,
      IN_AADHAAR: 0,
      CREDIT_CARD: 0,
      SECRET_TOKEN: 0
    },
    ledger: new Map<string, PseudonymLedgerEntry>(),
    reversalMap: {}
  };
}

export function normalizeEntityValue(type: EntityType, rawValue: string): string {
  switch (type) {
    case 'EMAIL':
    case 'IP_ADDR':
      return rawValue.trim().toLowerCase();
    case 'IN_PAN':
      return rawValue.trim().toUpperCase();
    case 'PHONE':
    case 'IN_AADHAAR':
    case 'CREDIT_CARD':
      return rawValue.replace(/[\s()-]/g, '').replace(/^\+/, '');
    default:
      return rawValue.trim();
  }
}

export function formatPartialMask(type: EntityType, rawValue: string): string {
  switch (type) {
    case 'EMAIL': {
      const atIdx = rawValue.indexOf('@');
      if (atIdx <= 0) return FULL_MASK_LABELS.EMAIL;
      const local = rawValue.slice(0, atIdx);
      const domain = rawValue.slice(atIdx + 1);
      if (!domain) return FULL_MASK_LABELS.EMAIL;
      return `${local[0]}***@${domain}`;
    }
    case 'PHONE': {
      const digits = rawValue.replace(/\D/g, '');
      if (digits.length < 7) return FULL_MASK_LABELS.PHONE;
      const last4 = digits.slice(-4);
      const prefixMatch = rawValue.match(/^(\+\d{1,3})[\s(-]/);
      return prefixMatch ? `${prefixMatch[1]}-XXXXXX${last4}` : `XXXXXX${last4}`;
    }
    case 'IP_ADDR': {
      if (rawValue.includes(':')) {
        const parts = rawValue.split(':');
        const head = parts.slice(0, 2).join(':');
        return `${head}::***`;
      }
      const octets = rawValue.split('.');
      if (octets.length !== 4) return FULL_MASK_LABELS.IP_ADDR;
      return `${octets[0]}.${octets[1]}.***.***`;
    }
    case 'IN_PAN': {
      if (rawValue.length !== 10) return FULL_MASK_LABELS.IN_PAN;
      return `${rawValue.slice(0, 3)}XXXX${rawValue.slice(-2)}`;
    }
    case 'IN_AADHAAR': {
      const digits = rawValue.replace(/\D/g, '');
      if (digits.length !== 12) return FULL_MASK_LABELS.IN_AADHAAR;
      return `XXXX-XXXX-${digits.slice(-4)}`;
    }
    case 'CREDIT_CARD': {
      const digits = rawValue.replace(/\D/g, '');
      if (digits.length < 13) return FULL_MASK_LABELS.CREDIT_CARD;
      return `XXXX-XXXX-XXXX-${digits.slice(-4)}`;
    }
    case 'SECRET_TOKEN': {
      if (rawValue.length < 10) return FULL_MASK_LABELS.SECRET_TOKEN;
      return `${rawValue.slice(0, 4)}***${rawValue.slice(-4)}`;
    }
    default: {
      if (rawValue.length < 6) return `[${type}_REDACTED]`;
      return `${rawValue.slice(0, 2)}***${rawValue.slice(-2)}`;
    }
  }
}

/**
 * Redacts detected entities in `text` without mutating input.
 */
export function redactText(
  text: string,
  mode: Exclude<RedactionMode, 'REHYDRATE'>,
  enabledCategories?: Set<EntityType>,
  sharedPseudonymState?: PseudonymState,
  options?: DetectOptions
): RedactionResult {
  const active =
    enabledCategories ?? new Set<EntityType>(ALL_ENTITY_TYPES);
  const scanResult = detectEntities(text, active, options);
  const pseudoState = sharedPseudonymState ?? createPseudonymState();

  if (!text) {
    return {
      sanitizedText: '',
      segments: [],
      ledgerEntries: Array.from(pseudoState.ledger.values()),
      reversalMap: { ...pseudoState.reversalMap },
      scanResult
    };
  }

  const segments: RedactedSegment[] = [];
  const chunks: string[] = [];
  let cursor = 0;

  for (const entity of scanResult.entities) {
    if (entity.start > cursor) {
      const plain = text.slice(cursor, entity.start);
      chunks.push(plain);
      segments.push({ text: plain, isRedacted: false });
    }

    let replacement: string;
    if (mode === 'FULL') {
      replacement = FULL_MASK_LABELS[entity.type] ?? `[${entity.type}_REDACTED]`;
    } else if (mode === 'PARTIAL') {
      replacement = formatPartialMask(entity.type, entity.rawValue);
    } else {
      const normalized = normalizeEntityValue(entity.type, entity.rawValue);
      const key = `${entity.type}:${normalized}`;
      const existingToken = pseudoState.map.get(key);
      if (existingToken) {
        replacement = existingToken;
        const entry = pseudoState.ledger.get(key);
        if (entry) {
          entry.occurrences += 1;
        }
      } else {
        const nextSeq = (pseudoState.seq[entity.type] ?? 0) + 1;
        pseudoState.seq[entity.type] = nextSeq;
        const prefix = PSEUDONYM_PREFIX[entity.type] ?? entity.type;
        const token = `${prefix}_${String(nextSeq).padStart(2, '0')}`;
        pseudoState.map.set(key, token);
        pseudoState.reversalMap[token] = entity.rawValue;
        pseudoState.ledger.set(key, {
          key,
          type: entity.type,
          maskedPreview: formatPartialMask(entity.type, entity.rawValue),
          token,
          occurrences: 1
        });
        replacement = token;
      }
    }

    chunks.push(replacement);
    segments.push({
      text: replacement,
      entity,
      replacement,
      isRedacted: true
    });
    cursor = entity.end;
  }

  if (cursor < text.length) {
    const tail = text.slice(cursor);
    chunks.push(tail);
    segments.push({ text: tail, isRedacted: false });
  }

  return {
    sanitizedText: chunks.join(''),
    segments,
    ledgerEntries: Array.from(pseudoState.ledger.values()),
    reversalMap: { ...pseudoState.reversalMap },
    scanResult
  };
}

export function createVaultExportPayload(
  reversalMap: Record<string, string>
): ReversalVaultPayload {
  return {
    schema: 'privora.reversal-vault.v1',
    exportedAt: new Date().toISOString(),
    tokenCount: Object.keys(reversalMap).length,
    tokens: { ...reversalMap }
  };
}

export function parseVaultJson(jsonText: string): Record<string, string> {
  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid reversal vault format.');
  }
  const obj = parsed as Record<string, unknown>;
  const rawTokens =
    obj.tokens && typeof obj.tokens === 'object'
      ? (obj.tokens as Record<string, unknown>)
      : obj;

  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawTokens)) {
    if (/^[A-Z][A-Z0-9_]*_\d{2,}$/.test(key) && typeof val === 'string') {
      result[key] = val;
    }
  }
  if (Object.keys(result).length === 0) {
    throw new Error('No valid CipherFolio pseudonym tokens found in vault JSON.');
  }
  return result;
}

/**
 * Deterministically rehydrates pseudonymized text locally using a loaded .key.json vault.
 */
export function rehydrateText(
  sanitizedText: string,
  vaultTokens: Record<string, string>
): RehydrationResult {
  if (!sanitizedText) {
    return {
      restoredText: '',
      segments: [],
      restoredCount: 0,
      unmatchedTokens: 0
    };
  }

  const tokenRe = /\b([A-Z][A-Z0-9_]*_\d{2,})\b/g;
  const segments: RedactedSegment[] = [];
  const chunks: string[] = [];
  let cursor = 0;
  let restoredCount = 0;
  let unmatchedTokens = 0;

  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(sanitizedText)) !== null) {
    const token = m[1];
    const hasMatch = Object.prototype.hasOwnProperty.call(vaultTokens, token);
    if (!hasMatch) {
      unmatchedTokens += 1;
      continue;
    }

    if (m.index > cursor) {
      const plain = sanitizedText.slice(cursor, m.index);
      chunks.push(plain);
      segments.push({ text: plain, isRedacted: false });
    }

    const original = vaultTokens[token];
    chunks.push(original);
    segments.push({
      text: original,
      replacement: original,
      isRedacted: true
    });
    restoredCount += 1;
    cursor = m.index + token.length;
  }

  if (cursor < sanitizedText.length) {
    const tail = sanitizedText.slice(cursor);
    chunks.push(tail);
    segments.push({ text: tail, isRedacted: false });
  }

  return {
    restoredText: chunks.join(''),
    segments,
    restoredCount,
    unmatchedTokens
  };
}
