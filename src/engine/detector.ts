import {
  DetectionResult,
  PII_META,
  PiiSpan,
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
 * algorithmic validators (Luhn, IPv4 0-255, IPv6, phone digit length),
 * and resolves overlapping spans deterministically by start index, priority,
 * and longest match.
 */
export function detectPII(text: string): DetectionResult {
  if (!text) {
    return {
      spans: [],
      luhnRejectedCount: 0,
      countsByType: createEmptyCounts(),
    };
  }

  const candidates: PiiSpan[] = [];
  let luhnRejectedCount = 0;

  // 1. Credit Card Candidates (13–19 digits with optional space/hyphen)
  const cardRegex = /(?<![\d.])(?:\d[ -]?){12,18}\d(?![\d.])/g;
  for (const match of text.matchAll(cardRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    const digits = value.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
      continue;
    }
    if (isValidLuhn(digits)) {
      candidates.push({
        start,
        end: start + value.length,
        value,
        type: 'CREDIT_CARD',
        validationLabel: 'Luhn Valid ✓',
      });
    } else {
      luhnRejectedCount += 1;
    }
  }

  // 2. Indian Aadhaar (12 digits starting 2–9, optional space/hyphen separators)
  const aadhaarRegex = /(?<![\d.-])[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?![\d.-])/g;
  for (const match of text.matchAll(aadhaarRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    candidates.push({
      start,
      end: start + value.length,
      value,
      type: 'AADHAAR',
      validationLabel: 'UIDAI 12-Digit Format',
    });
  }

  // 3. Indian PAN (5 uppercase letters + 4 digits + 1 uppercase letter)
  const panRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
  for (const match of text.matchAll(panRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    candidates.push({
      start,
      end: start + value.length,
      value,
      type: 'PAN',
      validationLabel: 'Income Tax PAN',
    });
  }

  // 4. Email Address
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  for (const match of text.matchAll(emailRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    candidates.push({
      start,
      end: start + value.length,
      value,
      type: 'EMAIL',
      validationLabel: 'RFC Email Pattern',
    });
  }

  // 5a. IPv4 (strict 0–255 octet check)
  const ipv4Regex = /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g;
  for (const match of text.matchAll(ipv4Regex)) {
    const value = match[0];
    const start = match.index ?? 0;
    if (isValidIPv4(value)) {
      candidates.push({
        start,
        end: start + value.length,
        value,
        type: 'IP',
        validationLabel: 'IPv4 (0–255 Valid)',
      });
    }
  }

  // 5b. IPv6
  const ipv6Regex = /(?<![:\w])(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?![:\w])/g;
  for (const match of text.matchAll(ipv6Regex)) {
    const value = match[0];
    const start = match.index ?? 0;
    if (isValidIPv6(value)) {
      candidates.push({
        start,
        end: start + value.length,
        value,
        type: 'IP',
        validationLabel: 'IPv6 Format',
      });
    }
  }

  // 6. Phone Numbers (Indian +91 / 10-digit mobile starting 6–9 & international)
  const phoneRegex =
    /(?<![\w+.-])(?:\+91[\s-]?(?:[6-9]\d{4}[\s-]?\d{5}|[6-9]\d{9})|0?[6-9]\d{9}|\+\d{1,3}[\s-]?(?:\(\d{1,4}\)[\s-]?)?\d{3,4}[\s-]?\d{3,4}(?:[\s-]?\d{2,4})?)(?![\w.-])/g;
  for (const match of text.matchAll(phoneRegex)) {
    const value = match[0];
    const start = match.index ?? 0;
    if (isValidPhoneDigits(value)) {
      candidates.push({
        start,
        end: start + value.length,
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

  return {
    spans: resolved,
    luhnRejectedCount,
    countsByType,
  };
}
