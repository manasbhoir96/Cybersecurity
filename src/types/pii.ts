export type PiiType =
  | 'CREDIT_CARD'
  | 'AADHAAR'
  | 'PAN'
  | 'EMAIL'
  | 'IP'
  | 'PHONE';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export interface PiiSpan {
  id: string;
  start: number;
  end: number;
  value: string;
  type: PiiType;
  validationLabel: string;
}

export interface RejectedSpan {
  id: string;
  start: number;
  end: number;
  value: string;
  reason: string;
}

export interface DetectionResult {
  spans: PiiSpan[];
  rejectedSpans: RejectedSpan[];
  luhnRejectedCount: number;
  countsByType: Record<PiiType, number>;
}

export interface PseudonymEntry {
  token: string;
  type: PiiType;
  normalizedValue: string;
  maskedPreview: string;
  count: number;
}

export interface RedactedSegment {
  text: string;
  isRedacted: boolean;
  isIgnored?: boolean;
  spanId?: string;
  type?: PiiType;
  originalValue?: string;
  validationLabel?: string;
}

export interface RedactionResult {
  sanitizedText: string;
  segments: RedactedSegment[];
  pseudonymMap: PseudonymEntry[];
  redactedCount: number;
  countsByType: Record<PiiType, number>;
}

export interface PiiTypeMeta {
  type: PiiType;
  label: string;
  shortLabel: string;
  tokenPrefix: string;
  priority: number;
  badgeClass: string;
  highlightClass: string;
  dotClass: string;
}

export const PII_TYPES_ORDER: PiiType[] = [
  'CREDIT_CARD',
  'AADHAAR',
  'PAN',
  'EMAIL',
  'IP',
  'PHONE',
];

export const PII_META: Record<PiiType, PiiTypeMeta> = {
  CREDIT_CARD: {
    type: 'CREDIT_CARD',
    label: 'Credit Card',
    shortLabel: 'Card',
    tokenPrefix: 'CARD',
    priority: 6,
    badgeClass:
      'bg-[#FFEBEA] text-[#B91C1C] ring-1 ring-inset ring-[#FF3B30]/25 dark:bg-[#361C1B] dark:text-[#FCA5A5] dark:ring-[#FF453A]/35',
    highlightClass:
      'bg-[#FFEBEA] text-[#B91C1C] ring-1 ring-inset ring-[#FF3B30]/25 hover:bg-[#FFD9D7] dark:bg-[#361C1B] dark:text-[#FCA5A5] dark:ring-[#FF453A]/35 dark:hover:bg-[#472322]',
    dotClass: 'bg-[#FF3B30]',
  },
  AADHAAR: {
    type: 'AADHAAR',
    label: 'Indian Aadhaar',
    shortLabel: 'Aadhaar',
    tokenPrefix: 'AADHAAR',
    priority: 5,
    badgeClass:
      'bg-[#FFF3E0] text-[#925400] ring-1 ring-inset ring-[#FF9500]/30 dark:bg-[#352815] dark:text-[#FCD34D] dark:ring-[#FF9F0A]/35',
    highlightClass:
      'bg-[#FFF3E0] text-[#925400] ring-1 ring-inset ring-[#FF9500]/30 hover:bg-[#FFE6BF] dark:bg-[#352815] dark:text-[#FCD34D] dark:ring-[#FF9F0A]/35 dark:hover:bg-[#46341B]',
    dotClass: 'bg-[#FF9500]',
  },
  PAN: {
    type: 'PAN',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    tokenPrefix: 'PAN',
    priority: 4,
    badgeClass:
      'bg-[#F6ECFC] text-[#7E22CE] ring-1 ring-inset ring-[#AF52DE]/25 dark:bg-[#2D1D38] dark:text-[#D8B4FE] dark:ring-[#BF5AF2]/35',
    highlightClass:
      'bg-[#F6ECFC] text-[#7E22CE] ring-1 ring-inset ring-[#AF52DE]/25 hover:bg-[#EDD9FA] dark:bg-[#2D1D38] dark:text-[#D8B4FE] dark:ring-[#BF5AF2]/35 dark:hover:bg-[#3B254A]',
    dotClass: 'bg-[#AF52DE]',
  },
  EMAIL: {
    type: 'EMAIL',
    label: 'Email Address',
    shortLabel: 'Email',
    tokenPrefix: 'EMAIL',
    priority: 3,
    badgeClass:
      'bg-[#E8F2FF] text-[#004FA3] ring-1 ring-inset ring-[#007AFF]/25 dark:bg-[#18293D] dark:text-[#70D7FF] dark:ring-[#0A84FF]/35',
    highlightClass:
      'bg-[#E8F2FF] text-[#004FA3] ring-1 ring-inset ring-[#007AFF]/25 hover:bg-[#D4E7FF] dark:bg-[#18293D] dark:text-[#70D7FF] dark:ring-[#0A84FF]/35 dark:hover:bg-[#1F3550]',
    dotClass: 'bg-[#007AFF]',
  },
  IP: {
    type: 'IP',
    label: 'IP Address',
    shortLabel: 'IP',
    tokenPrefix: 'IP',
    priority: 2,
    badgeClass:
      'bg-[#EEEEFB] text-[#3634A3] ring-1 ring-inset ring-[#5856D6]/25 dark:bg-[#23223D] dark:text-[#A5B4FC] dark:ring-[#5E5CE6]/35',
    highlightClass:
      'bg-[#EEEEFB] text-[#3634A3] ring-1 ring-inset ring-[#5856D6]/25 hover:bg-[#E0DFF8] dark:bg-[#23223D] dark:text-[#A5B4FC] dark:ring-[#5E5CE6]/35 dark:hover:bg-[#2E2C50]',
    dotClass: 'bg-[#5856D6]',
  },
  PHONE: {
    type: 'PHONE',
    label: 'Phone Number',
    shortLabel: 'Phone',
    tokenPrefix: 'PHONE',
    priority: 1,
    badgeClass:
      'bg-[#EAF9EE] text-[#166D2F] ring-1 ring-inset ring-[#34C759]/30 dark:bg-[#162E1E] dark:text-[#6EE7B7] dark:ring-[#30D158]/35',
    highlightClass:
      'bg-[#EAF9EE] text-[#166D2F] ring-1 ring-inset ring-[#34C759]/30 hover:bg-[#D5F4DD] dark:bg-[#162E1E] dark:text-[#6EE7B7] dark:ring-[#30D158]/35 dark:hover:bg-[#1E3D28]',
    dotClass: 'bg-[#34C759]',
  },
};

export const createEmptyCounts = (): Record<PiiType, number> => ({
  CREDIT_CARD: 0,
  AADHAAR: 0,
  PAN: 0,
  EMAIL: 0,
  IP: 0,
  PHONE: 0,
});

export const createDefaultEnabledTypes = (): Record<PiiType, boolean> => ({
  CREDIT_CARD: true,
  AADHAAR: true,
  PAN: true,
  EMAIL: true,
  IP: true,
  PHONE: true,
});
