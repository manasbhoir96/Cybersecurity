import { useState } from 'react';
import {
  CreditCard,
  EyeOff,
  FileBadge,
  Fingerprint,
  Globe,
  Mail,
  Phone,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { SAMPLE_PRESETS, SamplePreset } from '../engine/samples';
import {
  PII_META,
  PII_TYPES_ORDER,
  PiiType,
  RedactionMode,
} from '../types/pii';

interface AuditMetricsStripProps {
  totalDetected: number;
  totalRedacted: number;
  ignoredCount: number;
  luhnRejectedCount: number;
  countsByType: Record<PiiType, number>;
  redactedCountsByType: Record<PiiType, number>;
  enabledTypes: Record<PiiType, boolean>;
  onToggleType: (type: PiiType) => void;
  mode: RedactionMode;
  onChangeMode: (mode: RedactionMode) => void;
  activePresetId: string | null;
  onSelectPreset: (preset: SamplePreset) => void;
}

const SLICE_COLORS: Record<PiiType, string> = {
  CREDIT_CARD: '#FF3B30',
  AADHAAR: '#FF9500',
  PAN: '#AF52DE',
  EMAIL: '#007AFF',
  IP: '#5856D6',
  PHONE: '#34C759',
};

const CATEGORY_ICONS: Record<PiiType, typeof CreditCard> = {
  CREDIT_CARD: CreditCard,
  AADHAAR: Fingerprint,
  PAN: FileBadge,
  EMAIL: Mail,
  IP: Globe,
  PHONE: Phone,
};

const MODE_CARDS: {
  id: RedactionMode;
  title: string;
  example: string;
  icon: typeof ShieldAlert;
  iconWrapClass: string;
  iconClass: string;
}[] = [
  {
    id: 'full',
    title: 'Full Mask',
    example: '[REDACTED]',
    icon: ShieldAlert,
    iconWrapClass: 'bg-rose-100/90 dark:bg-rose-500/20',
    iconClass: 'text-[#FF3B30] dark:text-rose-300',
  },
  {
    id: 'partial',
    title: 'Partial Mask',
    example: 'r***@domain.com',
    icon: EyeOff,
    iconWrapClass: 'bg-sky-100/90 dark:bg-sky-500/20',
    iconClass: 'text-[#007AFF] dark:text-sky-300',
  },
  {
    id: 'pseudonym',
    title: 'Consistent IDs',
    example: 'EMAIL_01',
    icon: Fingerprint,
    iconWrapClass: 'bg-emerald-100/90 dark:bg-emerald-500/20',
    iconClass: 'text-[#34C759] dark:text-emerald-300',
  },
];

const QUICK_SAMPLE_LABELS: Record<string, string> = {
  'support-log': 'Support Ticket',
  'hr-kyc': 'Resume',
  'clinical-note': 'Clinical Note',
};

export function AuditMetricsStrip({
  totalDetected,
  totalRedacted,
  ignoredCount,
  luhnRejectedCount,
  countsByType,
  redactedCountsByType,
  enabledTypes,
  onToggleType,
  mode,
  onChangeMode,
  activePresetId,
  onSelectPreset,
}: AuditMetricsStripProps) {
  const [hoveredType, setHoveredType] = useState<PiiType | null>(null);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const activeSlices = PII_TYPES_ORDER.map((type) => ({
    type,
    count: enabledTypes[type] ? redactedCountsByType[type] : 0,
  })).filter((item) => item.count > 0);

  const gapUnit = activeSlices.length > 1 ? 22 : 0;
  const usableCircumference = Math.max(
    activeSlices.length * 4,
    circumference - activeSlices.length * gapUnit,
  );
  let cumulativeOffset = 0;

  const slices = activeSlices.map((item) => {
    const fraction = totalRedacted > 0 ? item.count / totalRedacted : 0;
    const dashLength =
      activeSlices.length === 1
        ? circumference
        : Math.max(1, fraction * usableCircumference);
    const dashOffset =
      activeSlices.length === 1 ? 0 : -(cumulativeOffset + gapUnit / 2);
    cumulativeOffset += dashLength + gapUnit;
    return {
      ...item,
      fraction,
      percent: Math.round(fraction * 100),
      dashLength,
      dashOffset,
    };
  });

  const hoveredSlice = hoveredType
    ? slices.find((s) => s.type === hoveredType) ?? null
    : null;

  const protectionPct =
    totalDetected > 0 ? Math.round((totalRedacted / totalDetected) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Apple Support-Style Centered Hero & Monochrome Icon Row */}
      <section className="apple-fade-up apple-delay-1 mx-auto max-w-[1080px] pt-12 pb-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0071E3] text-white shadow-sm dark:bg-[#0A84FF]">
          <Shield className="h-7 w-7 fill-white/15 stroke-[1.75]" />
        </div>

        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-[#1D1D1F] sm:text-5xl dark:text-[#F5F5F7]">
          ZeroLeak Privacy
        </h1>
        <p className="mt-2 text-lg text-[#86868B] dark:text-[#98989D]">
          Paste text or drop a file. Sensitive data stays on your device.
        </p>

        {/* Monochrome Line-Icon Category Strip */}
        <div className="mt-10 flex flex-wrap items-start justify-center gap-6 sm:gap-10">
          {PII_TYPES_ORDER.map((type) => {
            const Icon = CATEGORY_ICONS[type];
            const meta = PII_META[type];
            const enabled = enabledTypes[type];
            const count = enabled
              ? redactedCountsByType[type]
              : countsByType[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => onToggleType(type)}
                onMouseEnter={() => setHoveredType(type)}
                onMouseLeave={() => setHoveredType(null)}
                className={`group flex flex-col items-center gap-2 transition-all duration-200 hover:-translate-y-1 cursor-pointer select-none ${
                  enabled ? 'opacity-100' : 'opacity-35'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-200 group-hover:bg-[#F5F5F7] dark:group-hover:bg-[#1C1C1E]">
                  <Icon
                    className="h-7 w-7 text-[#1D1D1F] dark:text-[#F5F5F7]"
                    strokeWidth={1.35}
                  />
                </div>
                <span className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {meta.shortLabel}
                </span>
                <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5 font-mono text-[11px] font-medium text-[#86868B] dark:bg-[#1C1C1E] dark:text-[#98989D]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Three Borderless Mode Cards */}
      <section className="apple-fade-up apple-delay-2 mx-auto grid max-w-[1080px] grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {MODE_CARDS.map((card) => {
          const Icon = card.icon;
          const isActive = mode === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onChangeMode(card.id)}
              className={`group rounded-2xl border-0 p-6 text-center transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                isActive
                  ? 'bg-[#F5F5F7] shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:bg-white/[0.09] dark:shadow-[0_2px_12px_rgba(0,0,0,0.3)]'
                  : 'bg-transparent hover:bg-[#F5F5F7] dark:bg-transparent dark:hover:bg-white/[0.06]'
              }`}
            >
              <div
                className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${card.iconWrapClass}`}
              >
                <Icon className={`h-5 w-5 ${card.iconClass}`} />
              </div>

              <p className="mt-3.5 text-sm font-medium text-[#0071E3] group-hover:underline dark:text-[#0A84FF]">
                {card.title}
              </p>
              <p className="mt-1 font-mono text-xs text-[#86868B] dark:text-[#98989D]">
                {card.example}
              </p>
            </button>
          );
        })}
      </section>

      {/* Split Visual Audit Banner (Flush at Rest -> Pop-Up on Hover) */}
      <section className="apple-fade-up apple-delay-3 group rounded-[28px] border-0 bg-transparent p-4 sm:p-6 transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-1 hover:bg-[#F5F5F7] hover:shadow-[0_12px_32px_rgba(0,0,0,0.06)] dark:bg-transparent dark:hover:bg-[#1C1C1E] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
        <div className="flex flex-col items-center gap-6 lg:flex-row">
          {/* Left: Enlarged 160x160 Pure-SVG Donut Chart + Interactive 2-Column Mini-Legend */}
          <div className="flex w-full flex-col items-center gap-6 sm:flex-row lg:w-7/12">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="h-40 w-40 -rotate-90 overflow-visible"
                aria-label="Detected Breakdown Donut Chart"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  className="stroke-[#E5E5EA] dark:stroke-[#2C2C2E]"
                  strokeWidth="18"
                />
                {slices.map((slice) => {
                  const isHovered = hoveredType === slice.type;
                  const color = SLICE_COLORS[slice.type];
                  return (
                    <circle
                      key={slice.type}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={color}
                      strokeWidth={isHovered ? 22 : 18}
                      strokeDasharray={`${slice.dashLength} ${circumference}`}
                      strokeDashoffset={slice.dashOffset}
                      strokeLinecap="round"
                      onMouseEnter={() => setHoveredType(slice.type)}
                      onMouseLeave={() => setHoveredType(null)}
                      onClick={() => onToggleType(slice.type)}
                      className="transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer"
                      style={{
                        opacity: hoveredType && !isHovered ? 0.35 : 1,
                        filter: isHovered
                          ? 'drop-shadow(0 2px 6px rgba(0,0,0,0.12))'
                          : 'none',
                      }}
                    />
                  );
                })}
              </svg>

              {/* Live Center Readout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                {hoveredSlice ? (
                  <div
                    key={hoveredSlice.type}
                    className="apple-crossfade flex flex-col items-center"
                  >
                    <span
                      className="text-3xl font-semibold tracking-tight leading-none"
                      style={{ color: SLICE_COLORS[hoveredSlice.type] }}
                    >
                      {hoveredSlice.count}
                    </span>
                    <span
                      className="mt-1 text-[11px] font-semibold leading-tight"
                      style={{ color: SLICE_COLORS[hoveredSlice.type] }}
                    >
                      {PII_META[hoveredSlice.type].shortLabel} ·{' '}
                      {hoveredSlice.percent}%
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <span className="text-3xl font-semibold tracking-tight leading-none text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {totalRedacted}
                    </span>
                    <span className="mt-1 text-[11px] font-medium text-[#86868B] dark:text-[#98989D]">
                      hidden
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Interactive 2-Column Mini-Legend */}
            <div className="w-full min-w-0 flex-1">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#86868B] dark:text-[#98989D]">
                Detected Breakdown
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PII_TYPES_ORDER.map((type) => {
                  const meta = PII_META[type];
                  const enabled = enabledTypes[type];
                  const count = enabled
                    ? redactedCountsByType[type]
                    : countsByType[type];
                  const isHovered = hoveredType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onMouseEnter={() => setHoveredType(type)}
                      onMouseLeave={() => setHoveredType(null)}
                      onClick={() => onToggleType(type)}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs ring-1 transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer select-none ${
                        enabled
                          ? 'bg-[#F5F5F7]/80 text-[#1D1D1F] ring-black/[0.04] group-hover:bg-white dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/[0.06] dark:group-hover:bg-white/[0.10]'
                          : 'bg-[#F5F5F7]/40 text-[#86868B] ring-transparent opacity-45 line-through dark:bg-white/[0.03] dark:text-[#98989D]'
                      } ${
                        isHovered
                          ? 'ring-2 ring-[#0071E3]/60 dark:ring-[#0A84FF]/60'
                          : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                        />
                        <span className="truncate font-medium">
                          {meta.shortLabel}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#86868B] dark:text-[#98989D]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Summary + Apple Green Privacy Bar + Quick 1-Click Sample Pills */}
          <div className="flex w-full flex-col gap-3.5 border-t border-black/[0.06] pt-5 lg:w-5/12 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              <span>
                <strong className="font-semibold">{totalRedacted}</strong>{' '}
                sensitive items hidden ·{' '}
                <strong className="font-semibold">{luhnRejectedCount}</strong>{' '}
                false positives ignored
                {ignoredCount > 0 && (
                  <span className="text-[#86868B] dark:text-[#98989D]">
                    {' '}
                    · {ignoredCount} kept
                  </span>
                )}
              </span>
              <span className="text-xs font-medium text-[#34C759]">
                {totalDetected > 0 ? `${protectionPct}% Protected` : 'Ready'}
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E]">
              <div
                className="h-full rounded-full bg-[#34C759] transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)]"
                style={{
                  width: `${totalDetected > 0 ? protectionPct : 0}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 lg:justify-start">
              <span className="text-xs font-medium text-[#86868B] dark:text-[#98989D]">
                Quick samples:
              </span>
              {SAMPLE_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer ${
                      isActive
                        ? 'bg-[#1D1D1F] text-white shadow-sm dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                        : 'bg-[#F5F5F7]/80 text-[#1D1D1F] ring-1 ring-black/[0.04] group-hover:bg-white hover:shadow-sm dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/[0.06] dark:group-hover:bg-white/[0.10]'
                    }`}
                  >
                    {QUICK_SAMPLE_LABELS[preset.id] ?? preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
