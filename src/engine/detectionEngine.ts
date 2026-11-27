import { isValidLuhn } from './luhnValidator.ts';
import { isValidVerhoeff } from './verhoeffValidator.ts';

export type BuiltinEntityType =
  | 'EMAIL'
  | 'PHONE'
  | 'IP_ADDR'
  | 'IN_PAN'
  | 'IN_AADHAAR'
  | 'CREDIT_CARD'
  | 'SECRET_TOKEN';

export type EntityType = BuiltinEntityType | (string & {});

export const ALL_ENTITY_TYPES: BuiltinEntityType[] = [
  'EMAIL',
  'PHONE',
  'IP_ADDR',
  'IN_PAN',
  'IN_AADHAAR',
  'CREDIT_CARD',
  'SECRET_TOKEN'
];

export const ENTITY_META: Record<
  BuiltinEntityType,
  { label: string; shortLabel: string; ruleSummary: string; riskWeight: number }
> = {
  EMAIL: {
    label: 'Email Address',
    shortLabel: 'EMAIL',
    ruleSummary: 'RFC-style local@domain.tld boundary match',
    riskWeight: 10
  },
  PHONE: {
    label: 'Phone Number',
    shortLabel: 'PHONE',
    ruleSummary: 'Indian (+91 / 0 / 10-digit [6-9]) & International E.164',
    riskWeight: 10
  },
  IP_ADDR: {
    label: 'IP Address',
    shortLabel: 'IP_ADDR',
    ruleSummary: 'Strict IPv4 [0-255] octets & IPv6 hex groups',
    riskWeight: 5
  },
  IN_PAN: {
    label: 'Indian PAN',
    shortLabel: 'IN_PAN',
    ruleSummary: '10-char taxpayer ID [A-Z]{5}[0-9]{4}[A-Z]',
    riskWeight: 20
  },
  IN_AADHAAR: {
    label: 'Indian Aadhaar',
    shortLabel: 'IN_AADHAAR',
    ruleSummary: '12-digit UIDAI [2-9] validated via Verhoeff D5 checksum',
    riskWeight: 25
  },
  CREDIT_CARD: {
    label: 'Credit Card',
    shortLabel: 'CREDIT_CARD',
    ruleSummary: '13-19 digit candidate validated via Luhn-10 checksum',
    riskWeight: 25
  },
  SECRET_TOKEN: {
    label: 'Secret / API Key',
    shortLabel: 'SECRET_TOKEN',
    ruleSummary: 'Known key prefixes (sk-, AKIA, ghp_, eyJ) & high-entropy (>3.8 bits/char)',
    riskWeight: 25
  }
};

export interface CustomRule {
  id: string;
  label: string;
  pattern: string;
  enabled: boolean;
}

export interface DetectOptions {
  strictChecksum?: boolean;
  customRules?: CustomRule[];
}

export interface DetectedEntity {
  start: number;
  end: number;
  type: EntityType;
  rawValue: string;
  validationNote: string;
  entropyBits?: number;
  isCustom?: boolean;
}

export interface RejectedCandidate {
  start: number;
  end: number;
  type: 'CREDIT_CARD' | 'IN_AADHAAR';
  maskedPreview: string;
  reason: string;
}

export interface ScanResult {
  entities: DetectedEntity[];
  rejectedCandidates: RejectedCandidate[];
  counts: Record<string, number>;
  totalDetected: number;
  durationMs: number;
  riskScore: number;
}

export type RiskLevel = 'SANITIZED' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

// Lower index = higher precedence when resolving overlapping candidate spans.
const TYPE_PRIORITY: Record<string, number> = {
  SECRET_TOKEN: 0,
  CREDIT_CARD: 1,
  IN_AADHAAR: 2,
  EMAIL: 3,
  IN_PAN: 4,
  IP_ADDR: 5,
  PHONE: 6
};

export function calculateShannonEntropy(value: string): number {
  if (!value) return 0;
  const freq = new Map<string, number>();
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  const len = value.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

export function getRiskLevel(score: number): RiskLevel {
  if (score <= 0) return 'SANITIZED';
  if (score < 30) return 'LOW';
  if (score < 60) return 'MODERATE';
  if (score < 85) return 'HIGH';
  return 'CRITICAL';
}

export function computeRiskScore(entities: DetectedEntity[]): number {
  let raw = 0;
  for (const ent of entities) {
    const meta = ENTITY_META[ent.type as BuiltinEntityType];
    raw += meta ? meta.riskWeight : 15;
  }
  return Math.min(100, raw);
}

function createEmptyCounts(customRules?: CustomRule[]): Record<string, number> {
  const counts: Record<string, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDR: 0,
    IN_PAN: 0,
    IN_AADHAAR: 0,
    CREDIT_CARD: 0,
    SECRET_TOKEN: 0
  };
  if (customRules) {
    for (const rule of customRules) {
      counts[rule.label] = 0;
    }
  }
  return counts;
}

function maskRejectedCard(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, '');
  const tail = digits.slice(-4) || '****';
  return `****-****-****-${tail}`;
}

function maskRejectedAadhaar(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, '');
  const tail = digits.slice(-4) || '****';
  return `XXXX-XXXX-${tail}`;
}

/**
 * Resolves overlapping spans deterministically:
 * Priority: SECRET_TOKEN > CREDIT_CARD > IN_AADHAAR > EMAIL > IN_PAN > IP_ADDR > PHONE > CUSTOM,
 * then longest span, then earliest start.
 */
function resolveOverlaps(candidates: DetectedEntity[]): DetectedEntity[] {
  const sortedByPriority = [...candidates].sort((a, b) => {
    const prioA = TYPE_PRIORITY[a.type] ?? 7;
    const prioB = TYPE_PRIORITY[b.type] ?? 7;
    if (prioA !== prioB) return prioA - prioB;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: DetectedEntity[] = [];
  for (const cand of sortedByPriority) {
    const overlaps = accepted.some(
      (existing) => cand.start < existing.end && cand.end > existing.start
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

/**
 * Scans raw text locally without mutating the source string.
 */
export function detectEntities(
  text: string,
  enabledCategories?: Set<EntityType>,
  options?: DetectOptions
): ScanResult {
  const startTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  const strictChecksum = options?.strictChecksum ?? true;
  const customRules = options?.customRules ?? [];
  const counts = createEmptyCounts(customRules);

  if (!text) {
    return {
      entities: [],
      rejectedCandidates: [],
      counts,
      totalDetected: 0,
      durationMs: 0,
      riskScore: 0
    };
  }

  const active =
    enabledCategories ?? new Set<EntityType>(ALL_ENTITY_TYPES);
  const candidates: DetectedEntity[] = [];
  const rawRejected: RejectedCandidate[] = [];

  if (active.has('SECRET_TOKEN')) {
    const prefixSecretRe =
      /(?<![A-Za-z0-9_-])(sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|gh[po]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})(?![A-Za-z0-9_-])/g;
    let m: RegExpExecArray | null;
    while ((m = prefixSecretRe.exec(text)) !== null) {
      const val = m[1];
      const entropy = calculateShannonEntropy(val);
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'SECRET_TOKEN',
        rawValue: val,
        entropyBits: entropy,
        validationNote: `ENTROPY: ${entropy.toFixed(2)} bits/char`
      });
    }

    const genericSecretRe =
      /(?<![A-Za-z0-9_+/=-])([A-Za-z0-9_+/=-]{20,128})(?![A-Za-z0-9_+/=-])/g;
    while ((m = genericSecretRe.exec(text)) !== null) {
      const val = m[1];
      const hasUpper = /[A-Z]/.test(val);
      const hasLower = /[a-z]/.test(val);
      const hasDigit = /\d/.test(val);
      if (!(hasUpper && hasLower && hasDigit)) continue;
      const entropy = calculateShannonEntropy(val);
      if (entropy <= 3.8) continue;
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'SECRET_TOKEN',
        rawValue: val,
        entropyBits: entropy,
        validationNote: `ENTROPY: ${entropy.toFixed(2)} bits/char`
      });
    }
  }

  if (active.has('EMAIL')) {
    const emailRe =
      /(?<![a-zA-Z0-9._%+-])([a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?![a-zA-Z0-9_%+-]|\.[a-zA-Z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = emailRe.exec(text)) !== null) {
      const val = m[1];
      const local = val.slice(0, val.indexOf('@'));
      if (local.includes('..')) continue;
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'EMAIL',
        rawValue: val,
        validationNote: 'RFC_SYNTAX'
      });
    }
  }

  if (active.has('CREDIT_CARD')) {
    const cardRe =
      /(?<![A-Za-z0-9]|[0-9][ -])(\d(?:[ -]?\d){12,18})(?![A-Za-z0-9]|[ -][0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = cardRe.exec(text)) !== null) {
      const val = m[1];
      const digits = val.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) continue;

      if (!strictChecksum || isValidLuhn(val)) {
        candidates.push({
          start: m.index,
          end: m.index + val.length,
          type: 'CREDIT_CARD',
          rawValue: val,
          validationNote: strictChecksum ? 'LUHN_OK' : 'FORMAT_ONLY'
        });
      } else {
        rawRejected.push({
          start: m.index,
          end: m.index + val.length,
          type: 'CREDIT_CARD',
          maskedPreview: maskRejectedCard(val),
          reason: 'LUHN_FAIL · PRESERVED'
        });
      }
    }
  }

  if (active.has('IN_AADHAAR')) {
    const aadhaarRe =
      /(?<![A-Za-z0-9+]|[0-9][ -])\b([2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4})\b(?![\s-]?\d|[A-Za-z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = aadhaarRe.exec(text)) !== null) {
      const val = m[1];
      const digits = val.replace(/\D/g, '');
      if (/^(\d)\1+$/.test(digits)) continue;

      if (!strictChecksum || isValidVerhoeff(val)) {
        candidates.push({
          start: m.index,
          end: m.index + val.length,
          type: 'IN_AADHAAR',
          rawValue: val,
          validationNote: strictChecksum ? 'VERHOEFF_PASS' : 'FORMAT_ONLY'
        });
      } else {
        rawRejected.push({
          start: m.index,
          end: m.index + val.length,
          type: 'IN_AADHAAR',
          maskedPreview: maskRejectedAadhaar(val),
          reason: 'VERHOEFF_FAIL · PRESERVED'
        });
      }
    }
  }

  if (active.has('IN_PAN')) {
    const panRe = /(?<![A-Za-z0-9])\b([A-Z]{5}[0-9]{4}[A-Z])\b(?![A-Za-z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = panRe.exec(text)) !== null) {
      const val = m[1];
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'IN_PAN',
        rawValue: val,
        validationNote: 'REGEX'
      });
    }
  }

  if (active.has('IP_ADDR')) {
    const octet = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
    const ipv4Re = new RegExp(
      `(?<![0-9.])\\b((?:${octet}\\.){3}${octet})\\b(?![0-9]|\\.[0-9])`,
      'g'
    );
    let m: RegExpExecArray | null;
    while ((m = ipv4Re.exec(text)) !== null) {
      const val = m[1];
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'IP_ADDR',
        rawValue: val,
        validationNote: 'IPV4_STRICT'
      });
    }

    const ipv6Re =
      /(?<![0-9a-fA-F:])((?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,7}:|(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,5}(?::[0-9a-fA-F]{1,4}){1,2}|(?:[0-9a-fA-F]{1,4}:){1,4}(?::[0-9a-fA-F]{1,4}){1,3}|(?:[0-9a-fA-F]{1,4}:){1,3}(?::[0-9a-fA-F]{1,4}){1,4}|(?:[0-9a-fA-F]{1,4}:){1,2}(?::[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){1,6}|:(?::[0-9a-fA-F]{1,4}){1,7})(?![0-9a-fA-F:])/g;
    while ((m = ipv6Re.exec(text)) !== null) {
      const val = m[1];
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'IP_ADDR',
        rawValue: val,
        validationNote: 'IPV6_HEX'
      });
    }
  }

  if (active.has('PHONE')) {
    const phoneRe =
      /(?<![A-Za-z0-9]|[0-9][ -])((?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}\b|\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{4}\b)(?![\s-]?\d|[A-Za-z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = phoneRe.exec(text)) !== null) {
      const val = m[1];
      const digits = val.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) continue;
      candidates.push({
        start: m.index,
        end: m.index + val.length,
        type: 'PHONE',
        rawValue: val,
        validationNote: val.startsWith('+91') || !val.startsWith('+')
          ? 'IN_REGIONAL'
          : 'INTL_E164'
      });
    }
  }

  for (const rule of customRules) {
    if (!rule.enabled || !rule.pattern) continue;
    try {
      const customRe = new RegExp(rule.pattern, 'g');
      let m: RegExpExecArray | null;
      while ((m = customRe.exec(text)) !== null) {
        const val = m[0];
        if (!val) {
          customRe.lastIndex += 1;
          continue;
        }
        candidates.push({
          start: m.index,
          end: m.index + val.length,
          type: rule.label,
          rawValue: val,
          validationNote: 'CUSTOM_REGEX',
          isCustom: true
        });
      }
    } catch {
      // Invalid regex patterns are caught at rule creation time.
    }
  }

  const entities = resolveOverlaps(candidates);

  for (const entity of entities) {
    counts[entity.type] = (counts[entity.type] ?? 0) + 1;
  }

  const rejectedCandidates = rawRejected.filter(
    (rej) =>
      !entities.some((ent) => rej.start < ent.end && rej.end > ent.start)
  );

  const endTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    entities,
    rejectedCandidates,
    counts,
    totalDetected: entities.length,
    durationMs: Math.max(0.1, Number((endTime - startTime).toFixed(2))),
    riskScore: computeRiskScore(entities)
  };
}
