import { Ban, ShieldAlert } from 'lucide-react';
import { PII_META, PII_TYPES_ORDER, PiiType } from '../types/pii';

interface AuditMetricsStripProps {
  totalDetected: number;
  totalRedacted: number;
  luhnRejectedCount: number;
  countsByType: Record<PiiType, number>;
  enabledTypes: Record<PiiType, boolean>;
  onToggleType: (type: PiiType) => void;
}

export function AuditMetricsStrip({
  totalDetected,
  totalRedacted,
  luhnRejectedCount,
  countsByType,
  enabledTypes,
  onToggleType,
}: AuditMetricsStripProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F2937] bg-[#111827] px-4 py-2.5">
      {/* Primary Totals & Luhn Blocked Badge */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-medium text-slate-400">Redacted:</span>
          <span className="font-mono text-sm font-bold text-slate-100">
            {totalRedacted}
          </span>
          {totalDetected !== totalRedacted && (
            <span className="font-mono text-xs text-slate-500">
              / {totalDetected} detected
            </span>
          )}
        </div>

        <div className="h-4 w-px bg-[#1F2937]" />

        <div
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0B0F19] px-2.5 py-1 text-xs"
          title="13–19 digit candidates that failed the Luhn checksum (e.g. order/tracking IDs) and were NOT flagged as credit cards."
        >
          <Ban className="h-3.5 w-3.5 text-amber-400" />
          <span className="text-slate-300">False Positives Blocked (Luhn Rejected):</span>
          <span className="font-mono font-bold text-amber-300">
            {luhnRejectedCount}
          </span>
        </div>
      </div>

      {/* Category Toggle Checkboxes + Per-Type Counts */}
      <div className="flex flex-wrap items-center gap-2">
        {PII_TYPES_ORDER.map((type) => {
          const meta = PII_META[type];
          const enabled = enabledTypes[type];
          const count = countsByType[type];
          return (
            <label
              key={type}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-opacity cursor-pointer select-none ${
                meta.badgeClass
              } ${enabled ? 'opacity-100' : 'opacity-45 grayscale'}`}
            >
              <input
                type="checkbox"
                checked={enabled}
                onChange={() => onToggleType(type)}
                className="h-3 w-3 accent-cyan-400 cursor-pointer"
              />
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
              <span>{meta.shortLabel}</span>
              <span className="rounded bg-black/30 px-1 font-mono text-[11px] font-bold">
                {count}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
