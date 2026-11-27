import {
  ChangeEvent,
  DragEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Check,
  Clipboard,
  Copy,
  Download,
  Eye,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PII_META,
  PiiSpan,
  PiiType,
  RedactedSegment,
  RejectedSpan,
} from '../types/pii';

export type LeftPaneTab = 'highlights' | 'edit';

interface DiffWorkspaceProps {
  rawText: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  onFileLoaded: (content: string, filename: string) => void;
  originalFilename: string | null;
  leftTab: LeftPaneTab;
  onChangeLeftTab: (tab: LeftPaneTab) => void;
  focusEditorTrigger: number;
  scrollToEditorTrigger: number;
  onRequestFocusEditor: () => void;
  spans: PiiSpan[];
  rejectedSpans: RejectedSpan[];
  enabledTypes: Record<PiiType, boolean>;
  ignoredSpanIds: Set<string>;
  onToggleSpanIgnore: (spanId: string) => void;
  onResetOverrides: () => void;
  segments: RedactedSegment[];
  onCopySanitized: () => void;
  copied: boolean;
  onDownloadSanitized: () => void;
  sanitizedFilename: string;
}

interface TextToken {
  text: string;
  nodeFactory?: (key: string) => ReactNode;
}

function groupTokensByLine(tokens: TextToken[]): ReactNode[][] {
  const lines: ReactNode[][] = [[]];
  let keyCounter = 0;

  for (const token of tokens) {
    const parts = token.text.split('\n');
    parts.forEach((part, idx) => {
      if (idx > 0) {
        lines.push([]);
      }
      if (part.length > 0) {
        const key = `t-${keyCounter++}`;
        if (token.nodeFactory) {
          lines[lines.length - 1].push(token.nodeFactory(key));
        } else {
          lines[lines.length - 1].push(part);
        }
      }
    });
  }

  return lines;
}

export function DiffWorkspace({
  rawText,
  onChangeText,
  onClear,
  onFileLoaded,
  originalFilename,
  leftTab,
  onChangeLeftTab,
  focusEditorTrigger,
  scrollToEditorTrigger,
  onRequestFocusEditor,
  spans,
  rejectedSpans,
  enabledTypes,
  ignoredSpanIds,
  onToggleSpanIgnore,
  onResetOverrides,
  segments,
  onCopySanitized,
  copied,
  onDownloadSanitized,
  sanitizedFilename,
}: DiffWorkspaceProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [hoveredSpanId, setHoveredSpanId] = useState<string | null>(null);
  const [isPeeking, setIsPeeking] = useState(false);

  const originalCardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editGutterRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    if (focusEditorTrigger === 0) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      editTextareaRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focusEditorTrigger, leftTab]);

  useEffect(() => {
    if (scrollToEditorTrigger === 0) {
      return;
    }
    originalCardRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    const timer = window.setTimeout(() => {
      editTextareaRef.current?.focus();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [scrollToEditorTrigger]);

  useEffect(() => {
    if (!isPeeking) {
      return;
    }
    const stopPeek = () => setIsPeeking(false);
    window.addEventListener('mouseup', stopPeek);
    window.addEventListener('blur', stopPeek);
    return () => {
      window.removeEventListener('mouseup', stopPeek);
      window.removeEventListener('blur', stopPeek);
    };
  }, [isPeeking]);

  const handleSyncScroll = (source: 'left' | 'right' | 'edit') => {
    if (isSyncingRef.current) {
      return;
    }
    const from =
      source === 'left'
        ? leftPaneRef.current
        : source === 'edit'
          ? editTextareaRef.current
          : rightPaneRef.current;

    if (!from) {
      return;
    }

    isSyncingRef.current = true;
    if (source === 'edit') {
      if (editGutterRef.current) {
        editGutterRef.current.scrollTop = from.scrollTop;
      }
      if (rightPaneRef.current) {
        rightPaneRef.current.scrollTop = from.scrollTop;
      }
    } else if (source === 'left') {
      if (rightPaneRef.current) {
        rightPaneRef.current.scrollTop = from.scrollTop;
      }
    } else {
      if (leftPaneRef.current) {
        leftPaneRef.current.scrollTop = from.scrollTop;
      }
      if (editTextareaRef.current) {
        editTextareaRef.current.scrollTop = from.scrollTop;
      }
      if (editGutterRef.current) {
        editGutterRef.current.scrollTop = from.scrollTop;
      }
    }

    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  };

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

  const handlePasteClipboard = async () => {
    setFileError(null);
    try {
      const text = await navigator.clipboard.readText();
      onChangeText(text);
      onChangeLeftTab('highlights');
    } catch {
      onChangeLeftTab('edit');
      onRequestFocusEditor();
    }
  };

  const renderOriginalLines = (): ReactNode => {
    if (!rawText) {
      return (
        <div className="flex items-start">
          <span className="w-8 shrink-0 pr-3 text-right text-[13px] leading-[2.3] text-[#86868B]/60 select-none dark:text-[#98989D]/60">
            1
          </span>
          <span className="text-[#86868B] dark:text-[#98989D]">
            No input loaded. Click Write, Paste from clipboard, or drop a .txt/.csv file.
          </span>
        </div>
      );
    }

    const activeSpans = spans.filter((s) => enabledTypes[s.type]);
    type OriginalAnnotation =
      | { kind: 'valid'; span: PiiSpan }
      | { kind: 'rejected'; span: RejectedSpan };

    const annotations: OriginalAnnotation[] = [
      ...activeSpans.map((span) => ({ kind: 'valid' as const, span })),
      ...rejectedSpans.map((span) => ({ kind: 'rejected' as const, span })),
    ].sort((a, b) => a.span.start - b.span.start);

    const tokens: TextToken[] = [];
    let cursor = 0;

    for (const item of annotations) {
      const { start, end, value } = item.span;
      if (start < cursor) {
        continue;
      }
      if (start > cursor) {
        tokens.push({ text: rawText.slice(cursor, start) });
      }

      if (item.kind === 'rejected') {
        const reason = item.span.reason;
        tokens.push({
          text: value,
          nodeFactory: (key) => (
            <span
              key={key}
              className="group/pill relative inline-flex items-center gap-1.5 px-2.5 py-[1.5px] mx-[2px] my-[2px] rounded-full text-[14px] leading-snug align-baseline font-medium border border-dashed border-[#FF3B30]/50 bg-[#FF3B30]/[0.10] text-[#D70015] transition-all duration-200 cursor-default dark:border-red-500/50 dark:bg-red-500/15 dark:text-red-400"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#FF3B30]/20 text-[10px] font-bold text-[#D70015] dark:bg-red-500/30 dark:text-red-300">
                !
              </span>
              <span>{value}</span>
              <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 max-w-[85vw] -translate-x-1/2 translate-y-1 whitespace-normal rounded-lg bg-[#1D1D1F] px-2.5 py-1.5 text-center font-sans text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/pill:translate-y-0 group-hover/pill:opacity-100 sm:whitespace-nowrap">
                {reason}
              </span>
            </span>
          ),
        });
      } else {
        const span = item.span;
        const meta = PII_META[span.type];
        const isIgnored = ignoredSpanIds.has(span.id);
        const isLinkedHovered = hoveredSpanId === span.id;

        tokens.push({
          text: value,
          nodeFactory: (key) => (
            <button
              key={key}
              type="button"
              onClick={() => onToggleSpanIgnore(span.id)}
              onMouseEnter={() => setHoveredSpanId(span.id)}
              onMouseLeave={() => setHoveredSpanId(null)}
              className={`group/pill relative inline-flex items-center gap-1.5 px-2.5 py-[1.5px] mx-[3px] my-[2px] rounded-full text-[14px] leading-snug align-baseline font-medium text-left transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer ${
                isIgnored
                  ? 'bg-[#F2F2F7] text-[#86868B] ring-1 ring-inset ring-black/10 opacity-50 line-through dark:bg-[#2C2C2E] dark:text-[#98989D] dark:ring-white/15'
                  : `${meta.highlightClass} hover:-translate-y-[0.5px]`
              } ${
                isLinkedHovered
                  ? 'ring-2 ring-[#0071E3] scale-[1.03] shadow-sm z-10 dark:ring-[#0A84FF]'
                  : ''
              }`}
            >
              {value}
              <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 max-w-[85vw] -translate-x-1/2 translate-y-1 whitespace-normal rounded-lg bg-[#1D1D1F] px-2.5 py-1.5 text-center font-sans text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/pill:translate-y-0 group-hover/pill:opacity-100 sm:whitespace-nowrap">
                {meta.label} • {isIgnored ? 'Whitelisted' : span.validationLabel} • Click to{' '}
                {isIgnored ? 'hide' : 'keep'}
              </span>
            </button>
          ),
        });
      }

      cursor = end;
    }

    if (cursor < rawText.length) {
      tokens.push({ text: rawText.slice(cursor) });
    }

    const lines = groupTokensByLine(tokens);
    return lines.map((lineNodes, idx) => (
      <div key={idx} className="flex items-start">
        <span className="w-8 shrink-0 pr-3 text-right text-[13px] leading-[2.3] text-[#86868B]/60 select-none dark:text-[#98989D]/60">
          {idx + 1}
        </span>
        <div className="min-w-0 flex-1 whitespace-pre-wrap break-words">
          {lineNodes.length > 0 ? lineNodes : '\u00A0'}
        </div>
      </div>
    ));
  };

  const renderSanitizedLines = (): ReactNode => {
    if (!rawText) {
      return (
        <div className="flex items-start">
          <span className="w-8 shrink-0 pr-3 text-right text-[13px] leading-[2.3] text-[#86868B]/60 select-none dark:text-[#98989D]/60">
            1
          </span>
          <span className="text-[#86868B] dark:text-[#98989D]">
            Safe output will appear here automatically.
          </span>
        </div>
      );
    }

    const tokens: TextToken[] = segments.map((seg) => {
      if ((!seg.isRedacted && !seg.isIgnored) || !seg.type || !seg.spanId) {
        return { text: seg.text };
      }

      const meta = PII_META[seg.type];
      const spanId = seg.spanId;
      const isIgnored = Boolean(seg.isIgnored);
      const isLinkedHovered = hoveredSpanId === spanId;
      const displayText =
        isPeeking && seg.isRedacted && seg.originalValue
          ? seg.originalValue
          : seg.text;

      return {
        text: displayText,
        nodeFactory: (key) => (
          <button
            key={key}
            type="button"
            onClick={() => onToggleSpanIgnore(spanId)}
            onMouseEnter={() => setHoveredSpanId(spanId)}
            onMouseLeave={() => setHoveredSpanId(null)}
            className={`group/pill relative inline-flex items-center gap-1.5 px-2.5 py-[1.5px] mx-[3px] my-[2px] rounded-full text-[14px] leading-snug align-baseline font-medium text-left transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer ${
              isPeeking && seg.isRedacted
                ? 'bg-[#FFF3E0] text-[#925400] ring-1 ring-inset ring-[#FF9500]/30 hover:-translate-y-[0.5px] dark:bg-[#352815] dark:text-[#FCD34D] dark:ring-[#FF9F0A]/35'
                : isIgnored
                  ? 'bg-[#F2F2F7] text-[#86868B] ring-1 ring-inset ring-black/10 opacity-65 hover:-translate-y-[0.5px] dark:bg-[#2C2C2E] dark:text-[#98989D] dark:ring-white/15'
                  : 'bg-[#F2F2F7] text-[#1D1D1F] ring-1 ring-inset ring-black/[0.08] hover:-translate-y-[0.5px] hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:ring-white/15 dark:hover:bg-[#3A3A3C]'
            } ${
              isLinkedHovered
                ? 'ring-2 ring-[#0071E3] scale-[1.03] shadow-sm z-10 dark:ring-[#0A84FF]'
                : ''
            }`}
          >
            {!isIgnored && (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`}
              />
            )}
            <span>{displayText}</span>
            <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 max-w-[85vw] -translate-x-1/2 translate-y-1 whitespace-normal rounded-lg bg-[#1D1D1F] px-2.5 py-1.5 text-center font-sans text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/pill:translate-y-0 group-hover/pill:opacity-100 sm:whitespace-nowrap">
              {meta.label} • {isIgnored ? 'Whitelisted' : (seg.validationLabel ?? 'Protected')} • Click to{' '}
              {isIgnored ? 'hide' : 'keep'}
            </span>
          </button>
        ),
      };
    });

    const lines = groupTokensByLine(tokens);
    return lines.map((lineNodes, idx) => (
      <div key={idx} className="flex items-start">
        <span className="w-8 shrink-0 pr-3 text-right text-[13px] leading-[2.3] text-[#86868B]/60 select-none dark:text-[#98989D]/60">
          {idx + 1}
        </span>
        <div className="min-w-0 flex-1 whitespace-pre-wrap break-words">
          {lineNodes.length > 0 ? lineNodes : '\u00A0'}
        </div>
      </div>
    ));
  };

  const editLineCount = rawText ? rawText.split('\n').length : 1;
  const fileExtLabel = sanitizedFilename.endsWith('.csv') ? '.csv' : '.txt';

  return (
    <section className="apple-fade-up apple-delay-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Left Card: Original */}
      <div
        ref={originalCardRef}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragging(false);
          }
        }}
        onDrop={handleDrop}
        className="group/card relative flex flex-col rounded-[28px] border-0 bg-transparent p-5 transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-1 hover:bg-[#F5F5F7] hover:shadow-[0_14px_34px_rgba(0,0,0,0.06)] focus-within:-translate-y-1 focus-within:bg-[#F5F5F7] focus-within:shadow-[0_14px_34px_rgba(0,0,0,0.06)] dark:bg-transparent dark:hover:bg-[#1C1C1E] dark:hover:shadow-[0_14px_34px_rgba(0,0,0,0.35)] dark:focus-within:bg-[#1C1C1E] dark:focus-within:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
      >
        {/* Drag-and-drop Solid Overlay */}
        {isDragging && (
          <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-[#0071E3] bg-[#FFFFFF]/95 transition-all duration-200 dark:border-[#0A84FF] dark:bg-[#141416]/95">
            <div className="text-center">
              <Upload className="mx-auto h-7 w-7 text-[#0071E3] dark:text-[#0A84FF]" />
              <p className="mt-2 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Drop .txt or .csv to sanitize locally
              </p>
            </div>
          </div>
        )}

        <div className="mb-4 flex flex-col items-center justify-center gap-3">
          {/* Row 1: Centered Title */}
          <div className="flex min-h-[24px] items-center justify-center gap-2">
            <h2 className="text-center text-[17px] font-semibold tracking-tight leading-none text-[#1D1D1F] dark:text-[#F5F5F7]">
              Original
            </h2>
            {originalFilename && (
              <span className="rounded-full border border-black/[0.06] bg-white px-2.5 py-0.5 text-[11px] font-medium leading-none text-[#86868B] dark:border-white/10 dark:bg-[#141416] dark:text-[#98989D]">
                {originalFilename}
              </span>
            )}
            {ignoredSpanIds.size > 0 && (
              <button
                type="button"
                onClick={onResetOverrides}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.1] bg-white px-2.5 py-0.5 text-[11px] font-medium leading-none text-[#1D1D1F] transition-all duration-200 hover:bg-[#F5F5F7] cursor-pointer dark:border-white/15 dark:bg-[#141416] dark:text-[#F5F5F7] dark:hover:bg-[#2C2C2E]"
              >
                <RotateCcw className="h-3 w-3 text-[#0071E3] dark:text-[#0A84FF]" />
                <span>
                  Reset {ignoredSpanIds.size}{' '}
                  {ignoredSpanIds.size === 1 ? 'override' : 'overrides'}
                </span>
              </button>
            )}
          </div>

          {/* Row 2: Centered Single-Line Action Bar */}
          <div className="flex min-h-[38px] flex-wrap items-center justify-center gap-2">
            {/* Highlights / Write iOS Segmented Pill */}
            <div className="flex items-center rounded-full bg-[#E5E5EA]/70 p-0.5 dark:bg-[#141416]">
              <button
                type="button"
                onClick={() => onChangeLeftTab('highlights')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer ${
                  leftTab === 'highlights'
                    ? 'bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                    : 'text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Highlights</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLeftTab('edit');
                  onRequestFocusEditor();
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] cursor-pointer ${
                  leftTab === 'edit'
                    ? 'bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                    : 'text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Write</span>
              </button>
            </div>

            {/* 1-Click Paste Button */}
            <button
              type="button"
              onClick={handlePasteClipboard}
              title="Paste from clipboard and highlight immediately"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F5F5F7]/80 px-3 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap text-[#1D1D1F] ring-1 ring-black/[0.05] transition-colors duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/card:bg-white group-focus-within/card:bg-white hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.97] cursor-pointer dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/10 dark:group-hover/card:bg-white/[0.10] dark:group-focus-within/card:bg-white/[0.10]"
            >
              <Clipboard className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
              <span>Paste</span>
            </button>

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
              title="Upload .txt or .csv"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F5F5F7]/80 px-3 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap text-[#1D1D1F] ring-1 ring-black/[0.05] transition-colors duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/card:bg-white group-focus-within/card:bg-white hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.97] cursor-pointer dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/10 dark:group-hover/card:bg-white/[0.10] dark:group-focus-within/card:bg-white/[0.10]"
            >
              <Upload className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
              <span>Upload</span>
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={!rawText}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F5F5F7]/80 px-3 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap text-[#1D1D1F] ring-1 ring-black/[0.05] transition-colors duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/card:bg-white group-focus-within/card:bg-white hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 cursor-pointer dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/10 dark:group-hover/card:bg-white/[0.10] dark:group-focus-within/card:bg-white/[0.10]"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {fileError && (
          <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-100 px-4 py-2 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300">
            {fileError}
          </div>
        )}

        {leftTab === 'highlights' ? (
          <div
            ref={leftPaneRef}
            onScroll={() => handleSyncScroll('left')}
            className="min-h-[260px] h-[300px] lg:min-h-[380px] lg:h-[420px] overflow-y-auto rounded-2xl bg-white p-4 sm:p-5 font-mono text-[14px] leading-[2.3] text-[#1D1D1F] ring-1 ring-black/[0.07] transition-all duration-300 group-hover/card:ring-black/[0.05] group-focus-within/card:ring-black/[0.05] dark:bg-[#141416] dark:text-[#F5F5F7] dark:ring-white/[0.08] dark:group-hover/card:ring-white/10 dark:group-focus-within/card:ring-white/10"
          >
            {renderOriginalLines()}
          </div>
        ) : (
          <div className="flex min-h-[260px] h-[300px] lg:min-h-[380px] lg:h-[420px] overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.07] transition-all duration-300 group-hover/card:ring-black/[0.05] group-focus-within/card:ring-black/[0.05] focus-within:ring-2 focus-within:ring-[#0071E3]/40 dark:bg-[#141416] dark:ring-white/[0.08] dark:group-hover/card:ring-white/10">
            <div
              ref={editGutterRef}
              aria-hidden="true"
              className="w-[52px] shrink-0 overflow-hidden py-5 pl-5 pr-3 text-right font-mono text-[13px] leading-[2.3] text-[#86868B]/60 select-none dark:text-[#98989D]/60"
            >
              {Array.from({ length: editLineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              ref={editTextareaRef}
              value={rawText}
              onChange={(e) => onChangeText(e.target.value)}
              onScroll={() => handleSyncScroll('edit')}
              placeholder="Type or paste any text, log, resume, or note here... or drag & drop a .txt/.csv file."
              spellCheck={false}
              className="h-full min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-5 pr-5 font-mono text-[14px] leading-[2.3] text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none dark:text-[#F5F5F7] dark:placeholder:text-[#98989D]"
            />
          </div>
        )}
      </div>

      {/* Right Card: Safe Output */}
      <div className="group/card flex flex-col rounded-[28px] border-0 bg-transparent p-5 transition-all duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-1 hover:bg-[#F5F5F7] hover:shadow-[0_14px_34px_rgba(0,0,0,0.06)] focus-within:-translate-y-1 focus-within:bg-[#F5F5F7] focus-within:shadow-[0_14px_34px_rgba(0,0,0,0.06)] dark:bg-transparent dark:hover:bg-[#1C1C1E] dark:hover:shadow-[0_14px_34px_rgba(0,0,0,0.35)] dark:focus-within:bg-[#1C1C1E] dark:focus-within:shadow-[0_14px_34px_rgba(0,0,0,0.35)]">
        <div className="mb-4 flex flex-col items-center justify-center gap-3">
          {/* Row 1: Centered Title */}
          <div className="flex min-h-[24px] items-center justify-center gap-2">
            <h2 className="text-center text-[17px] font-semibold tracking-tight leading-none text-[#1D1D1F] dark:text-[#F5F5F7]">
              Safe Output
            </h2>
            {isPeeking && (
              <span className="rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium leading-none text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300">
                Peeking Original
              </span>
            )}
          </div>

          {/* Row 2: Centered Single-Line Action Bar */}
          <div className="flex min-h-[38px] flex-wrap items-center justify-center gap-2">
            {/* Hold to Peek X-Ray Pill */}
            <button
              type="button"
              disabled={!rawText}
              onMouseDown={() => setIsPeeking(true)}
              onMouseUp={() => setIsPeeking(false)}
              onMouseLeave={() => setIsPeeking(false)}
              onTouchStart={() => setIsPeeking(true)}
              onTouchEnd={() => setIsPeeking(false)}
              onTouchCancel={() => setIsPeeking(false)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap ring-1 transition-colors duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 cursor-pointer select-none ${
                isPeeking
                  ? 'bg-amber-100 text-amber-900 ring-amber-300 shadow-sm dark:bg-amber-500/25 dark:text-amber-200 dark:ring-amber-500/40'
                  : 'bg-[#F5F5F7]/80 text-[#1D1D1F] ring-black/[0.05] group-hover/card:bg-white group-focus-within/card:bg-white hover:-translate-y-0.5 hover:shadow-sm dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/10 dark:group-hover/card:bg-white/[0.10] dark:group-focus-within/card:bg-white/[0.10]'
              }`}
            >
              <Eye className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
              <span>Hold to Peek</span>
            </button>

            <button
              type="button"
              onClick={onCopySanitized}
              disabled={!rawText}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F5F5F7]/80 px-3.5 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap text-[#1D1D1F] ring-1 ring-black/[0.05] transition-colors duration-300 ease-[cubic-bezier(0.28,0.11,0.32,1)] group-hover/card:bg-white group-focus-within/card:bg-white hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 cursor-pointer dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:ring-white/10 dark:group-hover/card:bg-white/[0.10] dark:group-focus-within/card:bg-white/[0.10]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34C759]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadSanitized}
              disabled={!rawText}
              title={`Download ${sanitizedFilename}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0071E3] px-3.5 py-1.5 text-[13px] font-medium leading-none whitespace-nowrap text-white shadow-sm transition-all duration-200 ease-[cubic-bezier(0.28,0.11,0.32,1)] hover:-translate-y-0.5 hover:bg-[#0077ED] hover:shadow-sm active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 cursor-pointer dark:bg-[#0A84FF] dark:hover:bg-[#409CFF]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download {fileExtLabel}</span>
            </button>
          </div>
        </div>

        <div
          ref={rightPaneRef}
          onScroll={() => handleSyncScroll('right')}
          className="min-h-[260px] h-[300px] lg:min-h-[380px] lg:h-[420px] overflow-y-auto rounded-2xl bg-white p-4 sm:p-5 font-mono text-[14px] leading-[2.3] text-[#1D1D1F] ring-1 ring-black/[0.07] transition-all duration-300 group-hover/card:ring-black/[0.05] group-focus-within/card:ring-black/[0.05] dark:bg-[#141416] dark:text-[#F5F5F7] dark:ring-white/[0.08] dark:group-hover/card:ring-white/10 dark:group-focus-within/card:ring-white/10"
        >
          {renderSanitizedLines()}
        </div>
      </div>
    </section>
  );
}
