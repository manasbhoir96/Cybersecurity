import {
  Check,
  Copy,
  Download,
  FileJson,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_PRESETS, SamplePreset } from '../engine/samples';

interface HeaderBarProps {
  activePresetId: string | null;
  onSelectPreset: (preset: SamplePreset) => void;
  onCopySanitized: () => void;
  copied: boolean;
  onDownloadSanitized: () => void;
  onDownloadAuditJson: () => void;
  hasContent: boolean;
  sanitizedFilename: string;
}

export function HeaderBar({
  activePresetId,
  onSelectPreset,
  onCopySanitized,
  copied,
  onDownloadSanitized,
  onDownloadAuditJson,
  hasContent,
  sanitizedFilename,
}: HeaderBarProps) {
  return (
    <header className="border-b border-[#1F2937] bg-[#111827]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand & Privacy Status */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-inner">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
                ZeroLeak <span className="text-cyan-400">PII Studio</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Client-Side Data Sanitization &amp; Audit Engine
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300"
            title="All detection, Luhn validation, redaction, and export run 100% locally in your browser."
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <Lock className="h-3 w-3" />
            <span>100% Local • Zero Network Calls</span>
          </div>
        </div>

        {/* 1-Click Samples & Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 1-Click Sample Presets */}
          <div className="flex items-center gap-1 rounded-lg border border-[#1F2937] bg-[#0B0F19] p-1">
            <span className="hidden items-center gap-1 px-2 text-[11px] font-medium text-slate-400 md:inline-flex">
              <Sparkles className="h-3 w-3 text-cyan-400" />
              Samples:
            </span>
            {SAMPLE_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  title={preset.description}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Export Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCopySanitized}
              disabled={!hasContent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0B0F19] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadAuditJson}
              disabled={!hasContent}
              title="Download Audit Metadata JSON (zero raw PII)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0B0F19] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Audit JSON</span>
            </button>

            <button
              type="button"
              onClick={onDownloadSanitized}
              disabled={!hasContent}
              title={`Download ${sanitizedFilename}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-cyan-300" />
              <span>Export {sanitizedFilename.endsWith('.csv') ? '.csv' : '.txt'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
