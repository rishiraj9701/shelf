import { useEffect, useMemo, useRef, useState } from 'react';
import { getFaviconCandidates, getMonogram } from '../utils/favicon';
import { getBrandIcon } from './BrandIcons';

interface FaviconIconProps {
  name: string;
  url: string;
  fallbackTextClass?: string;
  eager?: boolean;
}

const MIN_CRISP_ICON_PX = 48;

export function FaviconIcon({
  name,
  url,
  fallbackTextClass = 'text-[26px] sm:text-[30px]',
  eager = false,
}: FaviconIconProps) {
  const brandMark = useMemo(() => getBrandIcon(url), [url]);
  const candidates = useMemo(() => getFaviconCandidates(url), [url]);

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [exhausted, setExhausted] = useState(false);
  // Keep track of the sharpest image seen so far if every source returns < 48px
  const bestFallbackRef = useRef<{ url: string; width: number } | null>(null);
  const [lockedUrl, setLockedUrl] = useState<string | null>(null);

  useEffect(() => {
    setCandidateIndex(0);
    setExhausted(false);
    setLockedUrl(null);
    bestFallbackRef.current = null;
  }, [url]);

  // Tier 1: crisp inline vector brand mark (infinite DPI, zero blur, instant load)
  if (brandMark) {
    return (
      <span className="w-full h-full flex items-center justify-center select-none pointer-events-none">
        {brandMark}
      </span>
    );
  }

  const activeUrl = lockedUrl ?? (candidates[candidateIndex] ?? null);

  if (exhausted || !activeUrl) {
    return (
      <span
        className={`w-[74%] h-[74%] flex items-center justify-center rounded-2xl bg-surface-subtle text-text-primary font-semibold tracking-tight select-none ${fallbackTextClass}`}
        aria-hidden="true"
      >
        {getMonogram(name, url)}
      </span>
    );
  }

  const advanceCandidate = () => {
    const nextIdx = candidateIndex + 1;
    if (nextIdx < candidates.length) {
      setCandidateIndex(nextIdx);
    } else if (bestFallbackRef.current) {
      setLockedUrl(bestFallbackRef.current.url);
    } else {
      setExhausted(true);
    }
  };

  return (
    <img
      src={activeUrl}
      alt=""
      draggable={false}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={(e) => {
        if (lockedUrl) return;
        const w = e.currentTarget.naturalWidth;
        if (w >= MIN_CRISP_ICON_PX) {
          setLockedUrl(activeUrl);
          return;
        }
        if (!bestFallbackRef.current || w > bestFallbackRef.current.width) {
          bestFallbackRef.current = { url: activeUrl, width: w };
        }
        advanceCandidate();
      }}
      onError={advanceCandidate}
      className="w-[74%] h-[74%] object-contain block select-none pointer-events-none"
    />
  );
}
