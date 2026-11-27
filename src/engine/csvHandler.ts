import {
  ALL_ENTITY_TYPES,
  computeRiskScore,
  type DetectOptions,
  type DetectedEntity,
  type EntityType,
  type RejectedCandidate
} from './detectionEngine.ts';
import {
  createPseudonymState,
  redactText,
  type RedactedSegment,
  type RedactionMode,
  type RedactionResult
} from './redactionEngine.ts';

export interface ParsedCsvCell {
  value: string;
  wasQuoted: boolean;
}

export interface ParsedCsvDocument {
  rows: ParsedCsvCell[][];
  lineEnding: '\r\n' | '\n';
  trailingNewline: boolean;
}

export function parseCsv(input: string): ParsedCsvDocument {
  const lineEnding: '\r\n' | '\n' = input.includes('\r\n') ? '\r\n' : '\n';
  const trailingNewline = /\r?\n$/.test(input);

  const rows: ParsedCsvCell[][] = [];
  let currentRow: ParsedCsvCell[] = [];
  let cellChars: string[] = [];
  let inQuotes = false;
  let wasQuoted = false;
  let atCellStart = true;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cellChars.push('"');
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cellChars.push(ch);
      }
      continue;
    }

    if (atCellStart && ch === '"') {
      inQuotes = true;
      wasQuoted = true;
      atCellStart = false;
      continue;
    }

    if (ch === ',') {
      currentRow.push({ value: cellChars.join(''), wasQuoted });
      cellChars = [];
      wasQuoted = false;
      atCellStart = true;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && input[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push({ value: cellChars.join(''), wasQuoted });
      rows.push(currentRow);
      currentRow = [];
      cellChars = [];
      wasQuoted = false;
      atCellStart = true;
      continue;
    }

    cellChars.push(ch);
    atCellStart = false;
  }

  if (cellChars.length > 0 || currentRow.length > 0 || wasQuoted) {
    currentRow.push({ value: cellChars.join(''), wasQuoted });
    rows.push(currentRow);
  }

  return { rows, lineEnding, trailingNewline };
}

function formatCsvCell(value: string, preserveQuotes: boolean): string {
  const needsQuotes =
    preserveQuotes ||
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r');

  if (!needsQuotes) {
    return value;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

export function serializeCsv(doc: ParsedCsvDocument): string {
  const serializedRows = doc.rows.map((row) =>
    row.map((cell) => formatCsvCell(cell.value, cell.wasQuoted)).join(',')
  );
  return (
    serializedRows.join(doc.lineEnding) +
    (doc.trailingNewline && serializedRows.length > 0 ? doc.lineEnding : '')
  );
}

/**
 * Sanitizes a CSV document cell-by-cell while preserving CSV structure, quotes,
 * line endings, and a single consistent pseudonym mapping across all rows.
 */
export function sanitizeCsvDocument(
  input: string,
  mode: Exclude<RedactionMode, 'REHYDRATE'>,
  enabledCategories?: Set<EntityType>,
  options?: DetectOptions
): RedactionResult {
  const startTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  const active =
    enabledCategories ?? new Set<EntityType>(ALL_ENTITY_TYPES);
  const parsed = parseCsv(input);
  const pseudoState = createPseudonymState();

  const counts: Record<string, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDR: 0,
    IN_PAN: 0,
    IN_AADHAAR: 0,
    CREDIT_CARD: 0,
    SECRET_TOKEN: 0
  };
  if (options?.customRules) {
    for (const rule of options.customRules) {
      counts[rule.label] = 0;
    }
  }

  const allEntities: DetectedEntity[] = [];
  const allRejected: RejectedCandidate[] = [];
  const allSegments: RedactedSegment[] = [];
  const sanitizedRows: ParsedCsvCell[][] = [];

  for (let r = 0; r < parsed.rows.length; r++) {
    const row = parsed.rows[r];
    const sanitizedRow: ParsedCsvCell[] = [];

    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      const cellRes = redactText(cell.value, mode, active, pseudoState, options);
      const quoteWrapped =
        cell.wasQuoted ||
        cellRes.sanitizedText.includes(',') ||
        cellRes.sanitizedText.includes('"') ||
        cellRes.sanitizedText.includes('\n') ||
        cellRes.sanitizedText.includes('\r');

      sanitizedRow.push({
        value: cellRes.sanitizedText,
        wasQuoted: cell.wasQuoted
      });

      for (const [k, v] of Object.entries(cellRes.scanResult.counts)) {
        counts[k] = (counts[k] ?? 0) + v;
      }
      allEntities.push(...cellRes.scanResult.entities);
      allRejected.push(...cellRes.scanResult.rejectedCandidates);

      if (quoteWrapped) {
        allSegments.push({ text: '"', isRedacted: false });
      }
      for (const seg of cellRes.segments) {
        if (quoteWrapped && seg.text.includes('"') && !seg.isRedacted) {
          allSegments.push({
            ...seg,
            text: seg.text.replace(/"/g, '""')
          });
        } else {
          allSegments.push(seg);
        }
      }
      if (quoteWrapped) {
        allSegments.push({ text: '"', isRedacted: false });
      }

      if (c < row.length - 1) {
        allSegments.push({ text: ',', isRedacted: false });
      }
    }

    sanitizedRows.push(sanitizedRow);

    if (r < parsed.rows.length - 1 || (parsed.trailingNewline && parsed.rows.length > 0)) {
      allSegments.push({ text: parsed.lineEnding, isRedacted: false });
    }
  }

  const sanitizedText = serializeCsv({
    rows: sanitizedRows,
    lineEnding: parsed.lineEnding,
    trailingNewline: parsed.trailingNewline
  });

  const totalDetected = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const endTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    sanitizedText,
    segments: allSegments,
    ledgerEntries: Array.from(pseudoState.ledger.values()),
    reversalMap: { ...pseudoState.reversalMap },
    scanResult: {
      entities: allEntities,
      rejectedCandidates: allRejected,
      counts,
      totalDetected,
      durationMs: Math.max(0.1, Number((endTime - startTime).toFixed(2))),
      riskScore: computeRiskScore(allEntities)
    }
  };
}

export function buildExportFilename(originalFilename: string | null): string {
  if (!originalFilename || !originalFilename.trim()) {
    return 'privora_sanitized.txt';
  }
  const trimmed = originalFilename.trim();
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx <= 0) {
    return `${trimmed}_sanitized.txt`;
  }
  return `${trimmed.slice(0, dotIdx)}_sanitized${trimmed.slice(dotIdx)}`;
}
