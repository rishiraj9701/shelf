import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  RotateCw,
  Smartphone,
  X,
} from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import { encodeQrCode, type EccLevel } from '../utils/qrCode';
import {
  MAX_LOGO_QR_VERSION,
  buildSyncUrl,
} from '../utils/sync';

interface OpenOnMobileModalProps {
  isOpen: boolean;
  categories: Category[];
  bookmarks: Bookmark[];
  onClose: () => void;
  onExportBackup: () => void;
}

interface QrRenderData {
  version: number;
  size: number;
  ecc: EccLevel;
  path: string;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';
const QR_DISPLAY_PX = 240;
const QR_QUIET_MODULES = 6;

function getIsDesktopViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

export function OpenOnMobileModal({
  isOpen,
  categories,
  bookmarks,
  onClose,
  onExportBackup,
}: OpenOnMobileModalProps) {
  const [isDesktop, setIsDesktop] = useState<boolean>(getIsDesktopViewport);
  const [syncUrl, setSyncUrl] = useState<string>('');
  const [displayUrl, setDisplayUrl] = useState<string>('');
  const [isQrScannable, setIsQrScannable] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const update = () => {
      setIsDesktop(mq.matches);
      if (!mq.matches && isOpen) {
        onClose();
      }
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !isDesktop) return;
    let cancelled = false;

    const generate = async () => {
      setIsGenerating(true);
      setError(null);
      setCopied(false);

      try {
        const result = await buildSyncUrl(categories, bookmarks);
        if (cancelled) return;
        setSyncUrl(result.url);
        setDisplayUrl(result.displayUrl);
        setIsQrScannable(result.isQrScannable);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to generate mobile snapshot URL:', err);
        setSyncUrl('');
        setDisplayUrl('');
        setIsQrScannable(false);
        setError('Could not generate the mobile snapshot link. Please try again.');
      } finally {
        if (!cancelled) {
          setIsGenerating(false);
        }
      }
    };

    void generate();

    return () => {
      cancelled = true;
    };
  }, [isOpen, isDesktop, categories, bookmarks, retryToken]);

  useEffect(() => {
    if (!isOpen || !isDesktop) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isDesktop, onClose]);

  // Only encode QR when URL is within the reliably scannable length threshold
  const { qrData, qrError } = useMemo<{
    qrData: QrRenderData | null;
    qrError: string | null;
  }>(() => {
    if (!syncUrl || !isQrScannable) return { qrData: null, qrError: null };
    try {
      const matrix = encodeQrCode(syncUrl);
      if (!matrix) return { qrData: null, qrError: null };
      const { version, size, ecc, modules } = matrix;
      let path = '';
      for (let y = 0; y < size; y++) {
        const rowOffset = y * size;
        for (let x = 0; x < size; x++) {
          if (modules[rowOffset + x]) {
            path += `M${x + QR_QUIET_MODULES},${y + QR_QUIET_MODULES}h1v1h-1z`;
          }
        }
      }
      return { qrData: { version, size, ecc, path }, qrError: null };
    } catch (err) {
      console.error('Failed to encode QR code:', err);
      return {
        qrData: null,
        qrError: 'Could not render the QR code matrix. Please retry or copy the link.',
      };
    }
  }, [syncUrl, isQrScannable]);

  if (!isOpen || !isDesktop) return null;

  const displayError = error || qrError;
  const isReady =
    !isGenerating && !displayError && isQrScannable && qrData !== null && syncUrl.length > 0;
  const isTooLarge =
    !isGenerating && !displayError && syncUrl.length > 0 && (!isQrScannable || qrData === null);
  const viewBoxSize = qrData ? qrData.size + QR_QUIET_MODULES * 2 : 0;
  // Never obstruct dense QR codes — only overlay logo badge on sparse V1–V10 codes with ECC Q
  const showCenterBadge =
    qrData !== null && qrData.version <= MAX_LOGO_QR_VERSION && qrData.ecc === 'Q';

  const markCopied = () => {
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleCopy = async () => {
    if (!syncUrl) return;
    try {
      await navigator.clipboard.writeText(syncUrl);
      markCopied();
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = syncUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch {
        // Ignore clipboard errors
      }
      textarea.remove();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-mobile-modal-title"
    >
      <div className="w-[calc(100%-2rem)] max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface border border-border-strong p-6 shadow-[var(--modal-shadow)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] border border-border-hairline text-text-primary shrink-0">
              <Smartphone className="w-4 h-4" strokeWidth={1.85} />
            </span>
            <h2
              id="open-mobile-modal-title"
              className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary"
            >
              Open on Mobile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex items-center justify-center w-7 h-7 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Subtitle */}
        <p className="mt-2.5 text-[13px] leading-relaxed text-text-secondary">
          Scan with your phone camera to open Shelf instantly on mobile with all{' '}
          <span className="font-medium text-text-primary tabular-nums">
            {bookmarks.length}
          </span>{' '}
          {bookmarks.length === 1 ? 'bookmark' : 'bookmarks'} included.
        </p>

        {/* Centerpiece QR Code */}
        <div className="mt-5 flex items-center justify-center">
          {isGenerating ? (
            <div className="w-[272px] h-[272px] rounded-2xl bg-surface-subtle border border-border-hairline flex flex-col items-center justify-center gap-2.5 text-[12.5px] text-text-tertiary">
              <RotateCw className="w-4 h-4 animate-spin text-text-secondary" />
              <span>Generating QR code...</span>
            </div>
          ) : displayError ? (
            <div className="w-full p-5 rounded-2xl bg-red-500/10 border border-red-500/20 text-center">
              <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-2" />
              <p className="text-[13px] font-medium text-red-700 dark:text-red-300">
                {displayError}
              </p>
              <button
                type="button"
                onClick={() => setRetryToken((n) => n + 1)}
                className="mt-3.5 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-accent text-accent-text text-[12.5px] font-medium hover:opacity-85 transition-opacity"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          ) : isReady ? (
            <div className="relative p-2.5 rounded-2xl bg-white border border-black/[0.08] shadow-md">
              <svg
                viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
                width={QR_DISPLAY_PX}
                height={QR_DISPLAY_PX}
                role="img"
                aria-label="QR code to open Shelf on mobile"
                shapeRendering="crispEdges"
                className="block w-[240px] h-[240px]"
              >
                <rect width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
                <path d={qrData.path} fill="#000000" />
              </svg>

              {showCenterBadge && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-black border-2 border-white shadow-sm">
                    <img
                      src="/logo.png"
                      alt=""
                      width={20}
                      height={20}
                      className="w-5 h-5 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : isTooLarge ? (
            <div className="w-full p-5 rounded-2xl bg-surface-subtle border border-border-hairline text-center">
              <p className="text-[13.5px] font-medium text-text-primary">
                Snapshot is too large for a scannable QR code
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">
                With{' '}
                <span className="font-medium text-text-primary tabular-nums">
                  {bookmarks.length}
                </span>{' '}
                bookmarks, a direct QR would be too dense for phone cameras. Use{' '}
                <span className="font-medium text-text-primary">Copy Link</span>{' '}
                below to open it on mobile, or download a JSON backup.
              </p>
              <button
                type="button"
                onClick={onExportBackup}
                className="mt-4 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-accent text-accent-text text-[12.5px] font-medium hover:opacity-85 transition-opacity"
              >
                <Download className="w-3.5 h-3.5" />
                Download Backup
              </button>
            </div>
          ) : null}
        </div>

        {/* Read-only URL Display + Copy Link */}
        <div className="mt-5 flex items-center gap-2 p-1.5 pl-3 rounded-[10px] bg-canvas border border-border-hairline">
          <input
            type="text"
            readOnly
            value={
              isGenerating
                ? 'Preparing link...'
                : displayError
                  ? 'Link unavailable'
                  : displayUrl
            }
            aria-label="Snapshot link"
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 bg-transparent text-[12.5px] font-mono text-text-secondary focus:outline-none truncate"
          />
          <button
            type="button"
            disabled={!syncUrl || isGenerating || Boolean(displayError)}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-black/[0.06] dark:bg-white/[0.10] hover:bg-black/[0.11] dark:hover:bg-white/[0.16] border border-border-hairline text-[12px] font-medium text-text-primary disabled:opacity-40 transition-colors shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        {/* Re-scan Hint */}
        <p className="mt-4 text-center text-[11px] leading-snug text-text-tertiary/85">
          Point-in-time snapshot &mdash; after editing on desktop, re-scan or copy the updated link to update mobile.
        </p>
      </div>
    </div>
  );
}
