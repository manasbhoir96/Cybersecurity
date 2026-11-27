/**
 * Strict Luhn checksum validation for 13–19 digit payment card numbers.
 * Rejects uniform-digit strings (e.g. 0000...0000) and invalid lengths.
 */
export function isValidLuhn(input: string): boolean {
  const digits = input.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  // Reject trivial all-identical digits (e.g., 0000000000000000)
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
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

/**
 * Strict IPv4 validation: 4 dot-separated octets, each strictly 0–255.
 * Rejects leading-zero octets like "01" (except "0") and out-of-range octets like "999".
 */
export function isValidIPv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) {
    return false;
  }

  return parts.every((part) => {
    if (!/^(?:0|[1-9]\d{0,2})$/.test(part)) {
      return false;
    }
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

/**
 * Validates standard full and compressed (::) IPv6 addresses.
 */
export function isValidIPv6(ip: string): boolean {
  if (!ip.includes(':')) {
    return false;
  }

  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) {
    return false;
  }

  const isValidHextet = (h: string) => /^[0-9a-fA-F]{1,4}$/.test(h);

  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const totalGroups = left.length + right.length;
    if (totalGroups > 7) {
      return false;
    }
    return left.every(isValidHextet) && right.every(isValidHextet);
  }

  const groups = ip.split(':');
  return groups.length === 8 && groups.every(isValidHextet);
}

/**
 * Validates phone number digit count (10–15 digits).
 */
export function isValidPhoneDigits(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return false;
  }
  // Reject all-identical digits
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }
  return true;
}
