export type PiiType =
  | 'CREDIT_CARD'
  | 'AADHAAR'
  | 'PAN'
  | 'EMAIL'
  | 'IP'
  | 'PHONE';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export interface PiiSpan {
  start: number;
  end: number;
  value: string;
  type: PiiType;
  validationLabel: string;
}

export interface DetectionResult {
  spans: PiiSpan[];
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
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    highlightClass: 'bg-rose-500/20 text-rose-200 border-b-2 border-rose-400 hover:bg-rose-500/30',
    dotClass: 'bg-rose-400',
  },
  AADHAAR: {
    type: 'AADHAAR',
    label: 'Indian Aadhaar',
    shortLabel: 'Aadhaar',
    tokenPrefix: 'AADHAAR',
    priority: 5,
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    highlightClass: 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400 hover:bg-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  PAN: {
    type: 'PAN',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    tokenPrefix: 'PAN',
    priority: 4,
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    highlightClass: 'bg-purple-500/20 text-purple-200 border-b-2 border-purple-400 hover:bg-purple-500/30',
    dotClass: 'bg-purple-400',
  },
  EMAIL: {
    type: 'EMAIL',
    label: 'Email Address',
    shortLabel: 'Email',
    tokenPrefix: 'EMAIL',
    priority: 3,
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    highlightClass: 'bg-cyan-500/20 text-cyan-200 border-b-2 border-cyan-400 hover:bg-cyan-500/30',
    dotClass: 'bg-cyan-400',
  },
  IP: {
    type: 'IP',
    label: 'IP Address',
    shortLabel: 'IP',
    tokenPrefix: 'IP',
    priority: 2,
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
    highlightClass: 'bg-indigo-500/20 text-indigo-200 border-b-2 border-indigo-400 hover:bg-indigo-500/30',
    dotClass: 'bg-indigo-400',
  },
  PHONE: {
    type: 'PHONE',
    label: 'Phone Number',
    shortLabel: 'Phone',
    tokenPrefix: 'PHONE',
    priority: 1,
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    highlightClass: 'bg-emerald-500/20 text-emerald-200 border-b-2 border-emerald-400 hover:bg-emerald-500/30',
    dotClass: 'bg-emerald-400',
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
