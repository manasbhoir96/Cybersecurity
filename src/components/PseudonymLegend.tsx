import { useState } from 'react';
import { ChevronDown, ChevronRight, KeyRound } from 'lucide-react';
import { PII_META, PseudonymEntry, RedactionMode } from '../types/pii';

interface PseudonymLegendProps {
  entries: PseudonymEntry[];
  mode: RedactionMode;
}

export function PseudonymLegend({ entries, mode }: PseudonymLegendProps) {
  const [isOpen, setIsOpen] = useState(true);

  if (mode !== 'pseudonym' || entries.length === 0) {
    return null;
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#1F2937] bg-[#111827]">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-slate-800/40 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-cyan-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-cyan-400" />
          )}
          <KeyRound className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Pseudonym Mapping Legend
          </span>
          <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
            {entries.length} unique entities
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Deterministic 1-to-1 Map (In-Memory Only)
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#1F2937] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0F19] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2 font-medium">Pseudonym Token</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 font-medium">Masked Preview</th>
                <th className="px-4 py-2 font-medium text-right">Occurrences</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937] font-mono">
              {entries.map((entry) => {
                const meta = PII_META[entry.type];
                return (
                  <tr key={entry.token} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2">
                      <span
                        className={`inline-block rounded border px-1.5 py-0.5 font-semibold ${meta.badgeClass}`}
                      >
                        {entry.token}
                      </span>
                    </td>
                    <td className="px-4 py-2 font-sans text-slate-300">
                      {meta.label}
                    </td>
                    <td className="px-4 py-2 text-slate-400">
                      {entry.maskedPreview}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-slate-200">
                      {entry.count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
