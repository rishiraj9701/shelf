/**
 * Normalizes a user-entered URL by prepending https:// when no protocol is present.
 */
export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Validates that a URL uses an explicit safe http: or https: scheme.
 * Used when importing JSON backups or `?sync=` payloads to block javascript:/data: URLs.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates whether a string is a valid http/https URL after normalization.
 */
export function isValidUrl(rawUrl: string): boolean {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

/**
 * Extracts the hostname/domain from a URL string.
 */
export function extractDomain(rawUrl: string): string | null {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if (!parsed.hostname) return null;
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

/**
 * Builds the high-resolution favicon URL via Google's S2 favicon service.
 */
export function getFaviconUrl(rawUrl: string): string | null {
  const domain = extractDomain(rawUrl);
  if (!domain || !domain.includes('.')) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/**
 * Generates a concise 1-2 character uppercase monogram for fallback icons.
 */
export function getMonogram(name: string, url?: string): string {
  const cleaned = name.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  const domain = url ? extractDomain(url) : null;
  if (domain) {
    return domain.slice(0, 2).toUpperCase();
  }
  return '?';
}

/**
 * Infers a clean site name from a URL if the user hasn't typed one yet.
 */
export function inferSiteName(rawUrl: string): string {
  const domain = extractDomain(rawUrl);
  if (!domain) return '';
  const base = domain.split('.')[0] ?? domain;
  return base.charAt(0).toUpperCase() + base.slice(1);
}
