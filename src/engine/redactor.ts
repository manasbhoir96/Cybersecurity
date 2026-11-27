import {
  PII_META,
  PiiSpan,
  PiiType,
  PseudonymEntry,
  RedactedSegment,
  RedactionMode,
  RedactionResult,
  createEmptyCounts,
} from '../types/pii';

/**
 * Produces a safe partial mask retaining minimal human-verifiable context.
 */
export function formatPartialMask(value: string, type: PiiType): string {
  switch (type) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) {
        return '***@***';
      }
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      return `${local[0]}***@${domain}`;
    }
    case 'CREDIT_CARD':
    case 'AADHAAR': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-${last4}`;
    }
    case 'PHONE': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      if (value.trim().startsWith('+91')) {
        return `+91-XXXXXX${last4}`;
      }
      return `XXX-XXX-${last4}`;
    }
    case 'PAN': {
      return `${value.slice(0, 2)}*******${value.slice(-1)}`;
    }
    case 'IP': {
      if (value.includes('.')) {
        const octets = value.split('.');
        return `${octets[0]}.${octets[1]}.***.***`;
      }
      const groups = value.split(':');
      return `${groups.slice(0, 2).join(':')}:****:****`;
    }
  }
}

/**
 * Normalizes an entity value so equivalent formatting variants
 * (e.g., "+91 98765-43210" vs "+919876543210", or uppercase email)
 * map to the exact same deterministic pseudonym token.
 */
function normalizeForPseudonym(value: string, type: PiiType): string {
  switch (type) {
    case 'EMAIL':
    case 'IP':
      return value.trim().toLowerCase();
    case 'PAN':
      return value.trim().toUpperCase();
    case 'CREDIT_CARD':
    case 'AADHAAR':
      return value.replace(/\D/g, '');
    case 'PHONE':
      return value.replace(/\D/g, '');
  }
}

/**
 * Redacts detected non-overlapping spans in a single O(n) pass.
 * Respects category filters and per-span manual overrides (ignoredSpanIds).
 */
export function redactText(
  text: string,
  spans: PiiSpan[],
  mode: RedactionMode,
  enabledTypes: Record<PiiType, boolean>,
  ignoredSpanIds?: Set<string>,
): RedactionResult {
  const activeSpans = spans.filter((span) => enabledTypes[span.type]);
  const countsByType = createEmptyCounts();
  const segments: RedactedSegment[] = [];

  const typeCounters = createEmptyCounts();
  const pseudonymLookup = new Map<string, PseudonymEntry>();
  const pseudonymMap: PseudonymEntry[] = [];

  let cursor = 0;
  let redactedCount = 0;

  for (const span of activeSpans) {
    if (span.start > cursor) {
      segments.push({
        text: text.slice(cursor, span.start),
        isRedacted: false,
      });
    }

    const isIgnored = ignoredSpanIds?.has(span.id) ?? false;

    if (isIgnored) {
      segments.push({
        text: span.value,
        isRedacted: false,
        isIgnored: true,
        spanId: span.id,
        type: span.type,
        originalValue: span.value,
        validationLabel: span.validationLabel,
      });
      cursor = span.end;
      continue;
    }

    redactedCount += 1;
    countsByType[span.type] += 1;
    let replacement = '[REDACTED]';

    if (mode === 'partial') {
      replacement = formatPartialMask(span.value, span.type);
    } else if (mode === 'pseudonym') {
      const normalized = normalizeForPseudonym(span.value, span.type);
      const mapKey = `${span.type}:${normalized}`;
      let entry = pseudonymLookup.get(mapKey);

      if (!entry) {
        typeCounters[span.type] += 1;
        const seq = String(typeCounters[span.type]).padStart(2, '0');
        const token = `${PII_META[span.type].tokenPrefix}_${seq}`;
        entry = {
          token,
          type: span.type,
          normalizedValue: normalized,
          maskedPreview: formatPartialMask(span.value, span.type),
          count: 1,
        };
        pseudonymLookup.set(mapKey, entry);
        pseudonymMap.push(entry);
      } else {
        entry.count += 1;
      }

      replacement = entry.token;
    }

    segments.push({
      text: replacement,
      isRedacted: true,
      isIgnored: false,
      spanId: span.id,
      type: span.type,
      originalValue: span.value,
      validationLabel: span.validationLabel,
    });

    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      isRedacted: false,
    });
  }

  return {
    sanitizedText: segments.map((seg) => seg.text).join(''),
    segments,
    pseudonymMap,
    redactedCount,
    countsByType,
  };
}
