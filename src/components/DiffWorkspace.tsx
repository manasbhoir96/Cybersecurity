import { ReactNode, useRef } from 'react';
import { Eye, ShieldCheck } from 'lucide-react';
import {
  PII_META,
  PiiSpan,
  PiiType,
  RedactedSegment,
} from '../types/pii';

interface DiffWorkspaceProps {
  rawText: string;
  spans: PiiSpan[];
  enabledTypes: Record<PiiType, boolean>;
  segments: RedactedSegment[];
}

export function DiffWorkspace({
  rawText,
  spans,
  enabledTypes,
  segments,
}: DiffWorkspaceProps) {
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const isSyncingRef = useRef(false);

  const handleSyncScroll = (source: 'left' | 'right') => {
    if (isSyncingRef.current) {
      return;
    }
    const from = source === 'left' ? leftPaneRef.current : rightPaneRef.current;
    const to = source === 'left' ? rightPaneRef.current : leftPaneRef.current;
    if (!from || !to) {
      return;
    }

    isSyncingRef.current = true;
    to.scrollTop = from.scrollTop;
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  };

  const renderOriginalHighlighted = (): ReactNode => {
    if (!rawText) {
      return (
        <span className="text-slate-500 italic">
          No input loaded. Paste text, upload a .txt/.csv file, or select a 1-Click Sample above.
        </span>
      );
    }

    const activeSpans = spans.filter((s) => enabledTypes[s.type]);
    const nodes: ReactNode[] = [];
    let cursor = 0;

    for (const span of activeSpans) {
      if (span.start > cursor) {
        nodes.push(rawText.slice(cursor, span.start));
      }
      const meta = PII_META[span.type];
      nodes.push(
        <span
          key={`${span.start}-${span.end}`}
          className={`group relative inline-block rounded px-1 py-0.5 font-medium transition-colors ${meta.highlightClass}`}
        >
          {span.value}
          <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-[#1F2937] bg-[#0B0F19] px-2 py-1 font-sans text-[11px] font-medium text-slate-100 shadow-xl group-hover:block">
            {meta.label} • <span className="text-emerald-300">{span.validationLabel}</span>
          </span>
        </span>,
      );
      cursor = span.end;
    }

    if (cursor < rawText.length) {
      nodes.push(rawText.slice(cursor));
    }

    return nodes;
  };

  const renderSanitized = (): ReactNode => {
    if (!rawText) {
      return (
        <span className="text-slate-500 italic">
          Sanitized output will appear here in real time...
        </span>
      );
    }

    return segments.map((seg, idx) => {
      if (!seg.isRedacted || !seg.type) {
        return <span key={idx}>{seg.text}</span>;
      }

      const meta = PII_META[seg.type];
      return (
        <span
          key={idx}
          title={`${meta.label} (${seg.validationLabel ?? 'Sanitized'})`}
          className={`inline-block rounded border px-1.5 py-0.5 font-semibold ${meta.badgeClass}`}
        >
          {seg.text}
        </span>
      );
    });
  };

  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* Left Pane: Original Detected */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#1F2937] bg-[#111827]">
        <div className="flex items-center justify-between border-b border-[#1F2937] bg-[#0B0F19]/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-rose-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Original Detected
            </h2>
          </div>
          <span className="text-[11px] text-slate-400">
            Hover highlights for validation details
          </span>
        </div>

        <div
          ref={leftPaneRef}
          onScroll={() => handleSyncScroll('left')}
          className="h-[380px] overflow-y-auto p-4 font-mono text-xs leading-6 whitespace-pre-wrap break-words text-slate-200"
        >
          {renderOriginalHighlighted()}
        </div>
      </div>

      {/* Right Pane: Sanitized Output */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#1F2937] bg-[#111827]">
        <div className="flex items-center justify-between border-b border-[#1F2937] bg-[#0B0F19]/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Sanitized Output
            </h2>
          </div>
          <span className="text-[11px] text-emerald-400/90">
            Ready for Safe Export
          </span>
        </div>

        <div
          ref={rightPaneRef}
          onScroll={() => handleSyncScroll('right')}
          className="h-[380px] overflow-y-auto p-4 font-mono text-xs leading-6 whitespace-pre-wrap break-words text-slate-200"
        >
          {renderSanitized()}
        </div>
      </div>
    </section>
  );
}
