import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  FileUp,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Paste or Drop a File',
    description:
      'Paste raw logs, resumes, or upload .txt/.csv directly in your browser.',
    icon: FileUp,
    iconBg: 'bg-sky-100 text-[#007AFF] dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    step: '2',
    title: 'Instant On-Device Scan',
    description:
      'Detects 6 PII types locally and runs the Luhn algorithm to ignore fake 16-digit order/tracking numbers.',
    icon: Cpu,
    iconBg:
      'bg-purple-100 text-[#AF52DE] dark:bg-purple-500/20 dark:text-purple-300',
  },
  {
    step: '3',
    title: 'Mask, Verify & Export',
    description:
      'Switch between Full, Partial, or Consistent IDs, click any badge to fine-tune, and download safely.',
    icon: Sparkles,
    iconBg:
      'bg-emerald-100 text-[#34C759] dark:bg-emerald-500/20 dark:text-emerald-300',
  },
];

const HOW_IT_HELPS_ITEMS = [
  {
    title: '100% Zero-Server Privacy',
    description:
      'Data never leaves your device; zero network requests.',
    icon: Lock,
    iconBg: 'bg-sky-100 text-[#007AFF] dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    title: 'Safe for AI & Sharing',
    description:
      'Share logs, resumes, or patient notes with teammates or AI tools without compliance risk.',
    icon: ShieldCheck,
    iconBg:
      'bg-emerald-100 text-[#34C759] dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  {
    title: 'Zero False Positives',
    description:
      'Smart validation keeps non-sensitive tracking IDs and corrupted IPs intact.',
    icon: CheckCircle2,
    iconBg:
      'bg-indigo-100 text-[#5856D6] dark:bg-indigo-500/20 dark:text-indigo-300',
  },
];

export function HowItWorksModal({ isOpen, onClose }: HowItWorksModalProps) {
  const [activeTab, setActiveTab] = useState<'works' | 'helps'>('works');

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How ZeroLeak Works and Helps"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Flat Dim Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/25 transition-opacity duration-300 dark:bg-black/60"
      />

      {/* Crisp Solid Apple Modal Sheet */}
      <div className="apple-modal-in relative z-10 w-full max-w-3xl rounded-[28px] border border-black/[0.08] bg-[#FFFFFF] p-6 shadow-2xl sm:p-8 dark:border-white/10 dark:bg-[#1C1C1E]">
        {/* Header Row with iOS Segmented Control & Circular Close Button */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center rounded-full bg-[#F5F5F7] p-1 ring-1 ring-black/[0.04] dark:bg-[#141416] dark:ring-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('works')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'works'
                  ? 'bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                  : 'text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7]'
              }`}
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('helps')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'helps'
                  ? 'bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                  : 'text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7]'
              }`}
            >
              How It Helps
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] transition-colors duration-200 hover:bg-[#E5E5EA] hover:text-[#1D1D1F] cursor-pointer dark:bg-[#2C2C2E] dark:text-[#98989D] dark:hover:bg-[#3A3A3C] dark:hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Title */}
        <div className="mt-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            {activeTab === 'works'
              ? 'Three steps to clean, safe text.'
              : 'Built for privacy-first workflows.'}
          </h2>
          <p className="mt-1 text-sm text-[#86868B] dark:text-[#98989D]">
            {activeTab === 'works'
              ? 'Everything happens instantaneously inside your browser tab.'
              : 'Zero uploads, zero tracking, and accurate checksum verification.'}
          </p>
        </div>

        {/* Cards Grid */}
        {activeTab === 'works' ? (
          <div className="apple-crossfade mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-2xl border border-black/[0.05] bg-[#F5F5F7] p-5 dark:border-white/10 dark:bg-[#141416]"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#86868B] dark:text-[#98989D]">
                      0{item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#86868B] dark:text-[#98989D]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="apple-crossfade mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {HOW_IT_HELPS_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col rounded-2xl border border-black/[0.05] bg-[#F5F5F7] p-5 dark:border-white/10 dark:bg-[#141416]"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${item.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#86868B] dark:text-[#98989D]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
