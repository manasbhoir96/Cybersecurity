import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { detectPII } from './engine/detector';
import { redactText } from './engine/redactor';
import { SAMPLE_PRESETS, SamplePreset } from './engine/samples';
import {
  PiiType,
  RedactionMode,
  createDefaultEnabledTypes,
} from './types/pii';
import { HeaderBar } from './components/HeaderBar';
import { AuditMetricsStrip } from './components/AuditMetricsStrip';
import { DiffWorkspace, LeftPaneTab } from './components/DiffWorkspace';
import { PseudonymLegend } from './components/PseudonymLegend';
import { HowItWorksModal } from './components/HowItWorksModal';

function buildSanitizedFilename(originalFilename: string | null): string {
  if (!originalFilename) {
    return 'sanitized_output.txt';
  }
  const dotIdx = originalFilename.lastIndexOf('.');
  if (dotIdx <= 0) {
    return `${originalFilename}_sanitized.txt`;
  }
  const base = originalFilename.slice(0, dotIdx);
  const ext = originalFilename.slice(dotIdx);
  return `${base}_sanitized${ext}`;
}

export default function App() {
  const [rawText, setRawText] = useState<string>(SAMPLE_PRESETS[0].content);
  const [originalFilename, setOriginalFilename] = useState<string | null>(
    SAMPLE_PRESETS[0].filename,
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    SAMPLE_PRESETS[0].id,
  );
  const [mode, setMode] = useState<RedactionMode>('partial');
  const [enabledTypes, setEnabledTypes] = useState<Record<PiiType, boolean>>(
    createDefaultEnabledTypes,
  );
  const [ignoredSpanIds, setIgnoredSpanIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [copied, setCopied] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [leftTab, setLeftTab] = useState<LeftPaneTab>('highlights');
  const [focusEditorTrigger, setFocusEditorTrigger] = useState(0);
  const [scrollToEditorTrigger, setScrollToEditorTrigger] = useState(0);

  const applyThemeToDocument = (nextTheme: 'light' | 'dark') => {
    const root = document.documentElement;
    if (nextTheme === 'dark') {
      root.classList.add('theme-dark');
      root.style.backgroundColor = '#000000';
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('theme-dark');
      root.style.backgroundColor = '#FFFFFF';
      root.style.colorScheme = 'only light';
    }
  };

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const detection = useMemo(() => detectPII(rawText), [rawText]);

  const redaction = useMemo(
    () =>
      redactText(rawText, detection.spans, mode, enabledTypes, ignoredSpanIds),
    [rawText, detection.spans, mode, enabledTypes, ignoredSpanIds],
  );

  const sanitizedFilename = useMemo(
    () => buildSanitizedFilename(originalFilename),
    [originalFilename],
  );

  const handleSelectPreset = (preset: SamplePreset) => {
    setRawText(preset.content);
    setOriginalFilename(preset.filename);
    setActivePresetId(preset.id);
    setIgnoredSpanIds(new Set());
  };

  const handleChangeText = (text: string) => {
    setRawText(text);
    setActivePresetId(null);
    setIgnoredSpanIds(new Set());
  };

  const handleFileLoaded = (content: string, filename: string) => {
    setRawText(content);
    setOriginalFilename(filename);
    setActivePresetId(null);
    setIgnoredSpanIds(new Set());
  };

  const handleClear = () => {
    setRawText('');
    setOriginalFilename(null);
    setActivePresetId(null);
    setIgnoredSpanIds(new Set());
    setLeftTab('edit');
    setFocusEditorTrigger((c) => c + 1);
  };

  const handleWriteClick = () => {
    setLeftTab('edit');
    setScrollToEditorTrigger((c) => c + 1);
  };

  const handleToggleType = (type: PiiType) => {
    setEnabledTypes((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const handleToggleSpanIgnore = (spanId: string) => {
    setIgnoredSpanIds((prev) => {
      const next = new Set(prev);
      if (next.has(spanId)) {
        next.delete(spanId);
      } else {
        next.add(spanId);
      }
      return next;
    });
  };

  const handleResetOverrides = () => {
    setIgnoredSpanIds(new Set());
  };

  const handleToggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };

    if (doc.startViewTransition) {
      doc.startViewTransition(() => {
        applyThemeToDocument(next);
        flushSync(() => {
          setTheme(next);
        });
      });
    } else {
      applyThemeToDocument(next);
      setTheme(next);
    }
  };

  const handleCopySanitized = async () => {
    if (!redaction.sanitizedText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(redaction.sanitizedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = redaction.sanitizedText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadSanitized = () => {
    if (!redaction.sanitizedText) {
      return;
    }
    const mime = sanitizedFilename.endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8';
    const blob = new Blob([redaction.sanitizedText], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = sanitizedFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-[#FFFFFF] text-[#1D1D1F] transition-colors duration-300 dark:bg-[#000000] dark:text-[#F5F5F7] ${
        theme === 'dark' ? 'theme-dark' : ''
      }`}
    >
      <HeaderBar
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        mode={mode}
        onChangeMode={setMode}
        onFileLoaded={handleFileLoaded}
        onDownloadSanitized={handleDownloadSanitized}
        onWriteClick={handleWriteClick}
        hasContent={rawText.length > 0}
        totalRedacted={redaction.redactedCount}
        luhnRejectedCount={detection.luhnRejectedCount}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto max-w-[1160px] space-y-6 px-4 pb-20 sm:px-6 lg:px-8">
        <AuditMetricsStrip
          totalDetected={detection.spans.length}
          totalRedacted={redaction.redactedCount}
          ignoredCount={ignoredSpanIds.size}
          luhnRejectedCount={detection.luhnRejectedCount}
          countsByType={detection.countsByType}
          redactedCountsByType={redaction.countsByType}
          enabledTypes={enabledTypes}
          onToggleType={handleToggleType}
          mode={mode}
          onChangeMode={setMode}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
        />

        <DiffWorkspace
          rawText={rawText}
          onChangeText={handleChangeText}
          onClear={handleClear}
          onFileLoaded={handleFileLoaded}
          originalFilename={originalFilename}
          leftTab={leftTab}
          onChangeLeftTab={setLeftTab}
          focusEditorTrigger={focusEditorTrigger}
          scrollToEditorTrigger={scrollToEditorTrigger}
          onRequestFocusEditor={() => setFocusEditorTrigger((c) => c + 1)}
          spans={detection.spans}
          rejectedSpans={detection.rejectedSpans}
          enabledTypes={enabledTypes}
          ignoredSpanIds={ignoredSpanIds}
          onToggleSpanIgnore={handleToggleSpanIgnore}
          onResetOverrides={handleResetOverrides}
          segments={redaction.segments}
          onCopySanitized={handleCopySanitized}
          copied={copied}
          onDownloadSanitized={handleDownloadSanitized}
          sanitizedFilename={sanitizedFilename}
        />

        <PseudonymLegend entries={redaction.pseudonymMap} mode={mode} />
      </main>

      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
      />
    </div>
  );
}
