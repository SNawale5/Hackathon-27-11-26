/**
 * Volatile SHA-256 PIN hashing utility using standard Web Crypto API.
 * Works identically in modern browsers and Node 24 without storing raw PINs.
 */
export async function hashSessionPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  const bytes = new TextEncoder().encode(`privora-pin:${normalized}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
