import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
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
    <section className="apple-fade-up rounded-[28px] bg-[#F5F5F7] p-6 ring-1 ring-black/[0.04] transition-colors duration-300 dark:bg-[#1C1C1E] dark:ring-white/10">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left transition-all duration-200 cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-[#86868B] dark:text-[#98989D]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#86868B] dark:text-[#98989D]" />
          )}
          <span className="text-sm font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Consistent ID Mapping
          </span>
          <span className="rounded-full bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#86868B] ring-1 ring-black/[0.05] dark:bg-[#141416] dark:text-[#98989D] dark:ring-white/10">
            {entries.length} unique
          </span>
        </div>
        <span className="text-xs text-[#86868B] dark:text-[#98989D]">
          {isOpen ? 'Hide' : 'Show'}
        </span>
      </button>

      {isOpen && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-black/[0.06] bg-[#FFFFFF] dark:border-white/10 dark:bg-[#141416]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.05] text-[11px] font-medium text-[#86868B] dark:border-white/10 dark:text-[#98989D]">
              <tr>
                <th className="px-5 py-3">Original Value</th>
                <th className="px-5 py-3 text-right">Consistent ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] font-mono dark:divide-white/10">
              {entries.map((entry) => {
                const meta = PII_META[entry.type];
                return (
                  <tr
                    key={entry.token}
                    className="transition-colors duration-200 hover:bg-[#F5F5F7]/60 dark:hover:bg-[#1C1C1E]"
                  >
                    <td className="px-5 py-3 text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {entry.normalizedValue}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-medium ${meta.badgeClass}`}
                      >
                        {entry.token}
                      </span>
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
