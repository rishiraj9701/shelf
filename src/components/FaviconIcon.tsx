import { useEffect, useState } from 'react';
import { getFaviconUrl, getMonogram } from '../utils/favicon';

interface FaviconIconProps {
  name: string;
  url: string;
  size?: number;
}

export function FaviconIcon({ name, url, size = 42 }: FaviconIconProps) {
  const faviconUrl = getFaviconUrl(url);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
  }, [faviconUrl]);

  const showFallback = !faviconUrl || failedUrl === faviconUrl;

  if (showFallback) {
    return (
      <span
        className="flex items-center justify-center rounded-xl bg-surface-subtle text-text-primary font-semibold tracking-tight select-none"
        style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
        aria-hidden="true"
      >
        {getMonogram(name, url)}
      </span>
    );
  }

  return (
    <img
      src={faviconUrl}
      alt=""
      width={size}
      height={size}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(faviconUrl)}
      className="object-contain rounded-lg select-none pointer-events-none"
      style={{ width: size, height: size }}
    />
  );
}
