import { useMemo, useState } from 'react';
import { detectPII } from './engine/detector';
import { redactText } from './engine/redactor';
import { SAMPLE_PRESETS, SamplePreset } from './engine/samples';
import {
  PiiType,
  RedactionMode,
  createDefaultEnabledTypes,
} from './types/pii';
import { HeaderBar } from './components/HeaderBar';
import { InputControlBar } from './components/InputControlBar';
import { AuditMetricsStrip } from './components/AuditMetricsStrip';
import { DiffWorkspace } from './components/DiffWorkspace';
import { PseudonymLegend } from './components/PseudonymLegend';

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
  const [copied, setCopied] = useState(false);

  const detection = useMemo(() => detectPII(rawText), [rawText]);

  const redaction = useMemo(
    () => redactText(rawText, detection.spans, mode, enabledTypes),
    [rawText, detection.spans, mode, enabledTypes],
  );

  const sanitizedFilename = useMemo(
    () => buildSanitizedFilename(originalFilename),
    [originalFilename],
  );

  const handleSelectPreset = (preset: SamplePreset) => {
    setRawText(preset.content);
    setOriginalFilename(preset.filename);
    setActivePresetId(preset.id);
  };

  const handleChangeText = (text: string) => {
    setRawText(text);
    setActivePresetId(null);
  };

  const handleFileLoaded = (content: string, filename: string) => {
    setRawText(content);
    setOriginalFilename(filename);
    setActivePresetId(null);
  };

  const handleClear = () => {
    setRawText('');
    setOriginalFilename(null);
    setActivePresetId(null);
  };

  const handleToggleType = (type: PiiType) => {
    setEnabledTypes((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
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
      // Fallback for restricted clipboard contexts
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

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSanitized = () => {
    if (!redaction.sanitizedText) {
      return;
    }
    const mime = sanitizedFilename.endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8';
    triggerDownload(redaction.sanitizedText, sanitizedFilename, mime);
  };

  const handleDownloadAuditJson = () => {
    const auditPayload = {
      tool: 'ZeroLeak PII Studio',
      generatedAt: new Date().toISOString(),
      executionMode: '100% Client-Side (Zero Network Calls)',
      redactionMode: mode,
      sourceFilename: originalFilename ?? 'pasted_input.txt',
      sanitizedFilename,
      summary: {
        totalEntitiesDetected: detection.spans.length,
        totalEntitiesRedacted: redaction.redactedCount,
        luhnFalsePositivesBlocked: detection.luhnRejectedCount,
      },
      countsByCategory: detection.countsByType,
      enabledCategories: enabledTypes,
    };
    triggerDownload(
      JSON.stringify(auditPayload, null, 2),
      'zeroleak_audit_report.json',
      'application/json;charset=utf-8',
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      <HeaderBar
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onCopySanitized={handleCopySanitized}
        copied={copied}
        onDownloadSanitized={handleDownloadSanitized}
        onDownloadAuditJson={handleDownloadAuditJson}
        hasContent={rawText.length > 0}
        sanitizedFilename={sanitizedFilename}
      />

      <main className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-4 sm:px-6">
        <InputControlBar
          rawText={rawText}
          onChangeText={handleChangeText}
          onClear={handleClear}
          onFileLoaded={handleFileLoaded}
          originalFilename={originalFilename}
          mode={mode}
          onChangeMode={setMode}
        />

        <AuditMetricsStrip
          totalDetected={detection.spans.length}
          totalRedacted={redaction.redactedCount}
          luhnRejectedCount={detection.luhnRejectedCount}
          countsByType={detection.countsByType}
          enabledTypes={enabledTypes}
          onToggleType={handleToggleType}
        />

        <DiffWorkspace
          rawText={rawText}
          spans={detection.spans}
          enabledTypes={enabledTypes}
          segments={redaction.segments}
        />

        <PseudonymLegend entries={redaction.pseudonymMap} mode={mode} />
      </main>
    </div>
  );
}
