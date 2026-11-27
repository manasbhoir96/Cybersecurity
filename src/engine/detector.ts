import {
  DetectionResult,
  PII_META,
  PiiSpan,
  RejectedSpan,
  createEmptyCounts,
} from '../types/pii';
import {
  isValidIPv4,
  isValidIPv6,
  isValidLuhn,
  isValidPhoneDigits,
} from './validators';

/**
 * Collects all PII candidate matches across 6 categories, applies strict
 * algorithmic validators (Luhn, IPv4 0-255, IPv6, Aadhaar prefix/length,
 * PAN 5L-4D-1L, phone digit length/prefix, software version guard),
 * resolves overlapping spans deterministically, and surfaces malformed
 * near-misses in `rejectedSpans` (never redacted in Safe Output).
 */
export function detectPII(text: string): DetectionResult {
  if (!text) {
    return {
      spans: [],
      rejectedSpans: [],
      luhnRejectedCount: 0,
      countsByType: createEmptyCounts(),
    };
  }

  const candidates: PiiSpan[] = [];
  const rejectedCandidates: RejectedSpan[] = [];
  let luhnRejectedCount = 0;

  // 1. Credit Card Candidates (13–19 digits with optional space/hyphen)
  const cardRegex = /(?<![\d.+])(?:\d[ -]?){12,18}\d(?!\d)(?!\.\d)/g;
  for (const match of text.matchAll(cardRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    const digits = value.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
      continue;
    }
    if (isValidLuhn(digits)) {
      candidates.push({
        id: `CREDIT_CARD-${start}-${end}`,
        start,
        end,
        value,
        type: 'CREDIT_CARD',
        validationLabel: 'Luhn Valid ✓',
      });
    } else {
      luhnRejectedCount += 1;
      rejectedCandidates.push({
        id: `REJECTED_LUHN-${start}-${end}`,
        start,
        end,
        value,
        reason: 'Ignored · Failed Luhn Check',
      });
    }
  }

  // 2a. Valid Indian Aadhaar (12 digits starting 2–9, continuous or 4-4-4)
  const aadhaarRegex =
    /(?<![\d.+-])[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?![\d.-])/g;
  for (const match of text.matchAll(aadhaarRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    candidates.push({
      id: `AADHAAR-${start}-${end}`,
      start,
      end,
      value,
      type: 'AADHAAR',
      validationLabel: 'UIDAI 12-Digit Format',
    });
  }

  // 2b. Invalid 12-digit Aadhaar starting with 0 or 1
  const invalidAadhaarPrefixRegex =
    /(?<![\d.+-])[01]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?![\d.-])/g;
  for (const match of text.matchAll(invalidAadhaarPrefixRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    rejectedCandidates.push({
      id: `REJECTED_AADHAAR_PREFIX-${start}-${end}`,
      start,
      end,
      value,
      reason: 'Ignored · Invalid Aadhaar Prefix',
    });
  }

  // 2c. Incomplete spaced/hyphenated Aadhaar (4-4-X with 10 or 11 digits)
  const incompleteAadhaarRegex =
    /(?<![\d.+-])\d{4}[\s-]\d{4}[\s-]\d{2,3}(?![\d.-])/g;
  for (const match of text.matchAll(incompleteAadhaarRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    rejectedCandidates.push({
      id: `REJECTED_AADHAAR_LEN-${start}-${end}`,
      start,
      end,
      value,
      reason: 'Ignored · Incomplete Aadhaar (expected 12 digits)',
    });
  }

  // 3a. Valid Indian PAN (exact [A-Z]{5}[0-9]{4}[A-Z])
  const panRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
  for (const match of text.matchAll(panRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    candidates.push({
      id: `PAN-${start}-${end}`,
      start,
      end,
      value,
      type: 'PAN',
      validationLabel: 'Income Tax PAN',
    });
  }

  // 3b. Malformed 10-char PAN-like uppercase alphanumeric tokens (>=3 leading letters + digits, failing 5L-4D-1L)
  const invalidPanRegex =
    /(?<![@.\w])(?=[A-Z0-9]{10}(?![@.\w]))[A-Z]{3,}[A-Z0-9]*[0-9][A-Z0-9]*(?![@.\w])/g;
  for (const match of text.matchAll(invalidPanRegex)) {
    const value = match[0];
    if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value)) {
      continue;
    }
    const start = match.index ?? 0;
    const end = start + value.length;
    rejectedCandidates.push({
      id: `REJECTED_PAN-${start}-${end}`,
      start,
      end,
      value,
      reason: 'Ignored · Invalid PAN Format',
    });
  }

  // 4. Email Address
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  for (const match of text.matchAll(emailRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    candidates.push({
      id: `EMAIL-${start}-${end}`,
      start,
      end,
      value,
      type: 'EMAIL',
      validationLabel: 'RFC Email Pattern',
    });
  }

  // 5a. Software Versions (e.g., v1.2.3.4, V2.0.1.5) -> flag as ignored
  const versionRegex = /\b[vV]\s?(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g;
  for (const match of text.matchAll(versionRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    rejectedCandidates.push({
      id: `REJECTED_VERSION-${start}-${end}`,
      start,
      end,
      value,
      reason: 'Ignored · Software Version',
    });
  }

  // 5b. IPv4 (ignores version numbers like v1.2.3.4; strict 0–255 octet check)
  const ipv4Regex = /(?<![vV]\s?)(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g;
  for (const match of text.matchAll(ipv4Regex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    if (isValidIPv4(value)) {
      candidates.push({
        id: `IP-${start}-${end}`,
        start,
        end,
        value,
        type: 'IP',
        validationLabel: 'IPv4 (0–255 Valid)',
      });
    } else {
      rejectedCandidates.push({
        id: `REJECTED_IP-${start}-${end}`,
        start,
        end,
        value,
        reason: 'Ignored · Invalid IP Address',
      });
    }
  }

  // 5c. IPv6
  const ipv6Regex = /(?<![:\w])(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?![:\w])/g;
  for (const match of text.matchAll(ipv6Regex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    if (isValidIPv6(value)) {
      candidates.push({
        id: `IP-${start}-${end}`,
        start,
        end,
        value,
        type: 'IP',
        validationLabel: 'IPv6 Format',
      });
    }
  }

  // 6a. International / Country-Code Prefixed Phone Numbers (+91, +1, +CC)
  const intlPhoneRegex =
    /(?<!\d)(?<![\w+.-])\+[0-9\s()-]{6,22}\d(?!\d)(?![\w.-])/g;
  for (const match of text.matchAll(intlPhoneRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    const allDigits = value.replace(/\D/g, '');

    if (/^\+91(?=$|[\s-(]|\d)/.test(value) && allDigits.startsWith('91')) {
      const localDigits = allDigits.slice(2);
      if (localDigits.length === 10) {
        if (/^[6-9]/.test(localDigits)) {
          candidates.push({
            id: `PHONE-${start}-${end}`,
            start,
            end,
            value,
            type: 'PHONE',
            validationLabel: 'Phone Format',
          });
        } else {
          rejectedCandidates.push({
            id: `REJECTED_PHONE_PREFIX-${start}-${end}`,
            start,
            end,
            value,
            reason: 'Ignored · Invalid Indian Mobile Prefix',
          });
        }
      } else if (
        (localDigits.length >= 6 && localDigits.length <= 9) ||
        (localDigits.length >= 11 && localDigits.length <= 14)
      ) {
        rejectedCandidates.push({
          id: `REJECTED_PHONE_LEN-${start}-${end}`,
          start,
          end,
          value,
          reason: 'Ignored · Invalid Phone Length (expected 10 digits)',
        });
      }
      continue;
    }

    if (
      (/^\+1(?=[\s-(])/.test(value) ||
        (/^\+1\d{5,}$/.test(value) && allDigits.length === 11)) &&
      allDigits.startsWith('1')
    ) {
      const localDigits = allDigits.slice(1);
      if (localDigits.length === 10) {
        candidates.push({
          id: `PHONE-${start}-${end}`,
          start,
          end,
          value,
          type: 'PHONE',
          validationLabel: 'Phone Format',
        });
      } else if (
        (localDigits.length >= 6 && localDigits.length <= 9) ||
        (localDigits.length >= 11 && localDigits.length <= 14)
      ) {
        rejectedCandidates.push({
          id: `REJECTED_PHONE_LEN-${start}-${end}`,
          start,
          end,
          value,
          reason: 'Ignored · Invalid Phone Length (expected 10 digits)',
        });
      }
      continue;
    }

    // Other +CC country code (only treat as phone candidate if separator follows +CC or unambiguous length)
    const ccSepMatch = value.match(/^\+(\d{1,3})[\s-(]/);
    if (ccSepMatch) {
      const localDigits = allDigits.slice(ccSepMatch[1].length);
      if (localDigits.length === 10 && isValidPhoneDigits(value)) {
        candidates.push({
          id: `PHONE-${start}-${end}`,
          start,
          end,
          value,
          type: 'PHONE',
          validationLabel: 'Phone Format',
        });
      } else if (
        (localDigits.length >= 6 && localDigits.length <= 9) ||
        (localDigits.length >= 11 && localDigits.length <= 14)
      ) {
        rejectedCandidates.push({
          id: `REJECTED_PHONE_LEN-${start}-${end}`,
          start,
          end,
          value,
          reason: 'Ignored · Invalid Phone Length (expected 10 digits)',
        });
      }
    }
  }

  // 6b. Local 10-digit Indian Mobile (starting 6–9, optional leading 0, no + prefix)
  const localPhoneRegex =
    /(?<!\d)(?<![\w+.-])0?[6-9]\d{9}(?!\d)(?![\w.-])/g;
  for (const match of text.matchAll(localPhoneRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const end = start + value.length;
    if (isValidPhoneDigits(value)) {
      candidates.push({
        id: `PHONE-${start}-${end}`,
        start,
        end,
        value,
        type: 'PHONE',
        validationLabel: 'Phone Format',
      });
    }
  }

  // Span-Conflict Resolver:
  // Sort by start ascending, then priority descending, then longest span descending.
  candidates.sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    const prioDiff = PII_META[b.type].priority - PII_META[a.type].priority;
    if (prioDiff !== 0) {
      return prioDiff;
    }
    return (b.end - b.start) - (a.end - a.start);
  });

  const resolved: PiiSpan[] = [];
  const countsByType = createEmptyCounts();
  let lastEnd = 0;

  for (const span of candidates) {
    if (span.start >= lastEnd) {
      resolved.push(span);
      countsByType[span.type] += 1;
      lastEnd = span.end;
    }
  }

  // Filter rejectedCandidates so they never overlap accepted PII spans or each other
  rejectedCandidates.sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    return (b.end - b.start) - (a.end - a.start);
  });

  const rejectedSpans: RejectedSpan[] = [];
  let lastRejectedEnd = 0;

  for (const rc of rejectedCandidates) {
    if (rc.start < lastRejectedEnd) {
      continue;
    }
    const overlapsValid = resolved.some(
      (v) => rc.start < v.end && rc.end > v.start,
    );
    if (overlapsValid) {
      continue;
    }
    rejectedSpans.push(rc);
    lastRejectedEnd = rc.end;
  }

  return {
    spans: resolved,
    rejectedSpans,
    luhnRejectedCount,
    countsByType,
  };
}
