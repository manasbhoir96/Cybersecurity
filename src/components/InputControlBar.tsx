import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  EyeOff,
  FileText,
  Fingerprint,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { RedactionMode } from '../types/pii';

interface InputControlBarProps {
  rawText: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  onFileLoaded: (content: string, filename: string) => void;
  originalFilename: string | null;
  mode: RedactionMode;
  onChangeMode: (mode: RedactionMode) => void;
}

const MODES: {
  id: RedactionMode;
  label: string;
  hint: string;
  icon: typeof ShieldAlert;
}[] = [
  {
    id: 'full',
    label: 'Full Mask',
    hint: '[REDACTED]',
    icon: ShieldAlert,
  },
  {
    id: 'partial',
    label: 'Partial Mask',
    hint: 'j***@domain.com',
    icon: EyeOff,
  },
  {
    id: 'pseudonym',
    label: 'Pseudonymize',
    hint: 'EMAIL_01, CARD_01',
    icon: Fingerprint,
  },
];

export function InputControlBar({
  rawText,
  onChangeText,
  onClear,
  onFileLoaded,
  originalFilename,
  mode,
  onChangeMode,
}: InputControlBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const charCount = rawText.length;
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
  const lineCount = rawText ? rawText.split(/\r\n|\r|\n/).length : 0;

  const readFile = (file: File) => {
    setFileError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.txt') && !lower.endsWith('.csv')) {
      setFileError('Unsupported file type. Please upload a .txt or .csv file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onFileLoaded(content, file.name);
    };
    reader.onerror = () => {
      setFileError('Failed to read file locally.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readFile(file);
    }
  };

  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Raw Text Input + Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`lg:col-span-8 flex flex-col rounded-xl border bg-[#111827] transition-colors ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/20'
            : 'border-[#1F2937]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <FileText className="h-3.5 w-3.5 text-cyan-400" />
            <span>Raw Input</span>
            {originalFilename && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-cyan-300">
                {originalFilename}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-slate-400">
              {charCount.toLocaleString()} chars • {wordCount.toLocaleString()} words •{' '}
              {lineCount.toLocaleString()} lines
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-[#1F2937] bg-[#0B0F19] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-cyan-200 cursor-pointer"
            >
              <Upload className="h-3 w-3" />
              <span>Upload .txt/.csv</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={!rawText}
              className="inline-flex items-center gap-1 rounded-md border border-[#1F2937] bg-[#0B0F19] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <textarea
            value={rawText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="Paste raw logs, support tickets, KYC dumps, or drag & drop a .txt / .csv file here..."
            spellCheck={false}
            rows={5}
            className="w-full resize-y bg-transparent px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
          {fileError && (
            <div className="border-t border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs text-rose-300">
              {fileError}
            </div>
          )}
        </div>
      </div>

      {/* Redaction Mode Switcher */}
      <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-[#1F2937] bg-[#111827] p-3.5">
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Redaction Engine Mode
            </span>
            <span className="text-[11px] text-cyan-400">Instant Live Switch</span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMode(m.id)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-100 shadow-sm'
                      : 'border-[#1F2937] bg-[#0B0F19] text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`h-4 w-4 ${
                        active ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-semibold">{m.label}</span>
                  </div>
                  <code
                    className={`rounded px-1.5 py-0.5 text-[11px] ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {m.hint}
                  </code>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
