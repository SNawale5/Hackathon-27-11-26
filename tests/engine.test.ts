import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isValidLuhn } from '../src/engine/luhnValidator.ts';
import {
  computeVerhoeffCheckDigit,
  isValidVerhoeff
} from '../src/engine/verhoeffValidator.ts';
import {
  calculateShannonEntropy,
  detectEntities,
  getRiskLevel
} from '../src/engine/detectionEngine.ts';
import {
  createVaultExportPayload,
  parseVaultJson,
  redactText,
  rehydrateText
} from '../src/engine/redactionEngine.ts';
import {
  buildExportFilename,
  sanitizeCsvDocument
} from '../src/engine/csvHandler.ts';
import { hashSessionPin } from '../src/engine/pinCrypto.ts';
import { SAMPLE_DOSSIER } from '../src/data/sampleDossier.ts';

test('Luhn and Verhoeff validators accept valid IDs and reject random decoys', () => {
  assert.equal(isValidLuhn('4532-0151-1283-0366'), true);
  assert.equal(isValidLuhn('5425 2334 3010 9903'), true);
  assert.equal(isValidLuhn('9988776655443322'), false);
  assert.equal(isValidLuhn('1234-5678-9012-3456'), false);

  const validAadhaar = '23456789012' + computeVerhoeffCheckDigit('23456789012');
  assert.equal(validAadhaar, '234567890124');
  assert.equal(isValidVerhoeff('2345 6789 0124'), true);
  assert.equal(isValidVerhoeff('8492 1039 4856'), true);
  assert.equal(isValidVerhoeff('5566 7788 9900'), false);
  assert.equal(isValidVerhoeff('2222 2222 2222'), false);
});

test('Sample dossier detects all 7 categories, entropy secrets, and prevents 3 checksum false positives', () => {
  const res = redactText(SAMPLE_DOSSIER, 'PSEUDONYM');
  assert.equal(res.scanResult.counts.EMAIL, 4);
  assert.equal(res.scanResult.counts.PHONE, 5);
  assert.equal(res.scanResult.counts.IP_ADDR, 4);
  assert.equal(res.scanResult.counts.IN_PAN, 2);
  assert.equal(res.scanResult.counts.IN_AADHAAR, 3);
  assert.equal(res.scanResult.counts.CREDIT_CARD, 3);
  assert.equal(res.scanResult.counts.SECRET_TOKEN, 3);

  // 2 non-Luhn cards + 1 non-Verhoeff 12-digit shipment ref
  assert.equal(res.scanResult.rejectedCandidates.length, 3);
  assert.equal(res.scanResult.riskScore, 100);
  assert.equal(getRiskLevel(res.scanResult.riskScore), 'CRITICAL');

  assert.ok(res.sanitizedText.includes('EMAIL_01'));
  assert.ok(res.sanitizedText.includes('CARD_01'));
  assert.ok(res.sanitizedText.includes('SECRET_01'));
  assert.ok(res.sanitizedText.includes('Order #9988776655443322'));
  assert.ok(res.sanitizedText.includes('BatchRef 1234-5678-9012-3456'));
  assert.ok(res.sanitizedText.includes('ShipmentRef 5566 7788 9900'));
});

test('Strict checksum toggle switches Verhoeff + Luhn gating live', () => {
  const text = 'Valid 2345 6789 0124 | Tracking 5566 7788 9900';
  const strict = detectEntities(text, undefined, { strictChecksum: true });
  assert.equal(strict.counts.IN_AADHAAR, 1);
  assert.equal(strict.rejectedCandidates.length, 1);
  assert.equal(strict.entities[0].validationNote, 'VERHOEFF_PASS');

  const relaxed = detectEntities(text, undefined, { strictChecksum: false });
  assert.equal(relaxed.counts.IN_AADHAAR, 2);
  assert.equal(relaxed.rejectedCandidates.length, 0);
});

test('Entropy secret detector calculates Shannon entropy and catches API keys', () => {
  const highEntropy = 'sk-proj-9K4mP2xR8vQ5wL7nJ3tZ6yB1c';
  assert.ok(calculateShannonEntropy(highEntropy) > 3.8);
  const scan = detectEntities(`token=${highEntropy} generic=K9mP4xR2vQ8wL5nJ7tZ3yB6c`);
  assert.equal(scan.counts.SECRET_TOKEN, 2);
  assert.ok(scan.entities[0].validationNote.startsWith('ENTROPY: '));
});

test('Full and Partial modes produce spec-compliant masks', () => {
  const input =
    'j.doe@example.com | +91 98765 43210 | 192.168.10.25 | ABCPK1234F | 2345 6789 0124 | 4532-0151-1283-0366 | AKIAIOSFODNN7EXAMPLE';

  const full = redactText(input, 'FULL');
  assert.equal(
    full.sanitizedText,
    '[EMAIL_REDACTED] | [PHONE_REDACTED] | [IP_REDACTED] | [PAN_REDACTED] | [AADHAAR_REDACTED] | [CARD_REDACTED] | [SECRET_REDACTED]'
  );

  const partial = redactText(input, 'PARTIAL');
  assert.equal(
    partial.sanitizedText,
    'j***@example.com | +91-XXXXXX3210 | 192.168.***.*** | ABCXXXX4F | XXXX-XXXX-0124 | XXXX-XXXX-XXXX-0366 | AKIA***MPLE'
  );
});

test('Reversible vault export and local rehydration restore original document deterministically', () => {
  const original = 'Contact Priya.Sharma@finbridge.in card 4532-0151-1283-0366 key AKIAIOSFODNN7EXAMPLE';
  const redacted = redactText(original, 'PSEUDONYM');
  const payload = createVaultExportPayload(redacted.reversalMap);
  const parsedTokens = parseVaultJson(JSON.stringify(payload));
  const restored = rehydrateText(redacted.sanitizedText, parsedTokens);

  assert.equal(restored.restoredText, original);
  assert.equal(restored.restoredCount, 3);
  assert.equal(restored.unmatchedTokens, 0);
});

test('Custom regex rules integrate across Full, Partial, and Pseudonym modes', () => {
  const customRules = [
    { id: 'r1', label: 'EMP_ID', pattern: '\\bEMP-\\d{5}\\b', enabled: true }
  ];
  const text = 'Operator EMP-40912 escalated to EMP-40912';
  const pseudo = redactText(text, 'PSEUDONYM', undefined, undefined, {
    customRules
  });
  assert.equal(pseudo.sanitizedText, 'Operator EMP_ID_01 escalated to EMP_ID_01');
  assert.equal(pseudo.scanResult.counts.EMP_ID, 2);

  const full = redactText(text, 'FULL', undefined, undefined, { customRules });
  assert.equal(full.sanitizedText, 'Operator [EMP_ID_REDACTED] escalated to [EMP_ID_REDACTED]');
});

test('CSV handler preserves quoted commas and shares pseudonym mappings across rows', () => {
  const csv = [
    'id,email,card,notes',
    '1,"Priya.Sharma@finbridge.in",4532-0151-1283-0366,"Escalation, priority"',
    '2,"priya.sharma@finbridge.in",4532 0151 1283 0366,"Follow up ""confirmed"""'
  ].join('\n');

  const res = sanitizeCsvDocument(csv, 'PSEUDONYM');
  const lines = res.sanitizedText.split('\n');
  assert.equal(lines[1], '1,"EMAIL_01",CARD_01,"Escalation, priority"');
  assert.equal(lines[2], '2,"EMAIL_01",CARD_01,"Follow up ""confirmed"""');
  assert.equal(buildExportFilename('records.csv'), 'records_sanitized.csv');
});

test('Session PIN hashing produces deterministic SHA-256 digests without storing raw PIN', async () => {
  const hashA = await hashSessionPin('2580');
  const hashB = await hashSessionPin('2580');
  const hashWrong = await hashSessionPin('1234');
  assert.equal(hashA.length, 64);
  assert.equal(hashA, hashB);
  assert.notEqual(hashA, hashWrong);
  assert.equal(hashA.includes('2580'), false);
});

test('Zero-server & zero-storage privacy verification across src/', () => {
  const srcDir = path.resolve(process.cwd(), 'src');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) files.push(full);
    }
  };
  walk(srcDir);

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const codeOnly = raw
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    const isNetworkAuditHook = file.endsWith('useNetworkAudit.ts');

    const normalizedFile = file.replace(/\\/g, '/');
    const isThemePrefOnly = normalizedFile.endsWith('/App.tsx');
    const isLangPrefOnly = normalizedFile.endsWith('/i18n/config.ts');
    let codeForStorageCheck = codeOnly;
    if (isThemePrefOnly) {
      codeForStorageCheck = codeForStorageCheck.replace(
        /window\.localStorage\.(?:getItem|setItem)\(\s*['"]privora_theme['"]/g,
        ''
      );
    }
    if (isLangPrefOnly) {
      codeForStorageCheck = codeForStorageCheck.replace(
        /window\.localStorage\.(?:getItem|setItem)\(\s*LANGUAGE_STORAGE_KEY\b/g,
        ''
      );
    }

    const forbiddenPatterns = [
      /\bsendBeacon\b/,
      /\b(?:localStorage|sessionStorage)\.(?:setItem|removeItem|clear)\b/,
      /\bdocument\.cookie\b/,
      /\bindexedDB\b/,
      /\bdangerouslySetInnerHTML\b/,
      ...(isNetworkAuditHook ? [] : [/\bfetch\s*\([^)]/, /\bXMLHttpRequest\b/])
    ];
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        pattern.test(codeForStorageCheck),
        false,
        `Forbidden API ${pattern} found in ${file}`
      );
    }
  }
});

test('All 10 i18n locale bundles maintain complete key parity and non-empty strings', () => {
  const localesDir = path.resolve(process.cwd(), 'src', 'i18n', 'locales');
  const expectedLocales = ['en', 'hi', 'mr', 'gu', 'ta', 'te', 'kn', 'bn', 'es', 'fr'];

  const flattenKeys = (obj: unknown, prefix = ''): Record<string, string> => {
    const out: Record<string, string> = {};
    if (Array.isArray(obj)) {
      obj.forEach((item, idx) => {
        Object.assign(out, flattenKeys(item, `${prefix}[${idx}]`));
      });
    } else if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        const nextPrefix = prefix ? `${prefix}.${k}` : k;
        Object.assign(out, flattenKeys(v, nextPrefix));
      }
    } else {
      out[prefix] = String(obj ?? '');
    }
    return out;
  };

  const enJson = JSON.parse(
    fs.readFileSync(path.join(localesDir, 'en.json'), 'utf8')
  ) as unknown;
  const enFlat = flattenKeys(enJson);
  const enKeys = Object.keys(enFlat).sort();
  assert.ok(enKeys.length > 100);

  for (const code of expectedLocales) {
    const filePath = path.join(localesDir, `${code}.json`);
    assert.equal(fs.existsSync(filePath), true, `Missing locale file: ${code}.json`);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
    const flat = flattenKeys(parsed);
    const keys = Object.keys(flat).sort();
    assert.deepEqual(keys, enKeys, `Key mismatch in ${code}.json`);

    for (const k of enKeys) {
      assert.ok(flat[k].trim().length > 0, `Empty translation value for "${k}" in ${code}.json`);
      const placeholders = enFlat[k].match(/\{\{[^}]+\}\}/g) ?? [];
      for (const ph of placeholders) {
        assert.equal(
          flat[k].includes(ph),
          true,
          `Missing interpolation ${ph} for "${k}" in ${code}.json`
        );
      }
    }
  }
});
