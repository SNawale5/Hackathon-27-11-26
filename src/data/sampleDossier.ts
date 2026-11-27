export const SAMPLE_DOSSIER = [
  '=== PRIVORA // INCIDENT & KYC ESCALATION DOSSIER (2026-11-27) ===',
  '[TICKET-8841] Primary Escalation — Indian KYC, Card Settlement & Secret Leak',
  'Customer Contact : Priya.Sharma@finbridge.in (backup: priya.sharma@finbridge.in)',
  'Mobile / Callback: +91 98765 43210 | Alternate: +91-9876543210 | US Desk: +1 (415) 890-4312',
  'Taxpayer PAN     : ABCPK1234F | Secondary Signer PAN: BGLPS9421M',
  'UIDAI Aadhaar    : 2345 6789 0124 (re-verified: 2345-6789-0124) | Co-applicant: 8492 1039 4856',
  'Settlement Card  : 4532-0151-1283-0366 (duplicate entry: 4532 0151 1283 0366)',
  'Secondary Card   : 5425 2334 3010 9903',
  'Gateway Ingress  : 203.0.113.42 -> Edge Node 192.168.10.25 (IPv6: 2001:0db8:85a3:0000:0000:8a2e:0370:7334, short: 2001:db8::1)',
  'Leaked Secrets   : AWS=AKIAIOSFODNN7EXAMPLE | API=sk-proj-9K4mP2xR8vQ5wL7nJ3tZ6yB1c | Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyXzAxIn0.dBjftJeZ4CVP',
  '',
  '[TICKET-8842] Operations & Logistics Telemetry (Checksum False-Positive Guards)',
  'Partner Liaison  : arjun.mehta@meridian-ops.co.in (cc: priya.sharma@finbridge.in) | Operator: EMP-40912',
  'Warehouse Line   : +91 91234 56789 | UK Support: +44 20 7946 0958',
  'Non-Luhn Decoys  : Order #9988776655443322 | BatchRef 1234-5678-9012-3456 (LUHN_FAIL -> PRESERVED)',
  'Non-Verhoeff Ref : ShipmentRef 5566 7788 9900 (VERHOEFF_FAIL -> PRESERVED IN STRICT MODE)',
  'Ordinary Metrics : Invoice INV-2026-004819 | PIN Code 560001 | Out-of-range IP 999.999.999.999 | Build v2.4.1.0'
].join('\n');
