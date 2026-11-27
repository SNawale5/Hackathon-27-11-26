/**
 * Luhn checksum validator for 13-19 digit payment card candidates.
 * Runs 100% locally in browser memory.
 */
export function isValidLuhn(rawInput: string): boolean {
  const digits = rawInput.replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits)) {
    return false;
  }
  // Reject degenerate all-zero or single-repeated-digit sequences (e.g. 0000...0000).
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
