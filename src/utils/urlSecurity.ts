const ALLOWED_NAVIGATION_HOSTS = new Set([
  'www.google.com',
  'maps.google.com',
  'google.com',
  'waze.com',
  'www.waze.com',
  'maps.apple.com',
]);

export function isSafeNavigationUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_NAVIGATION_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function sanitizeDialPhone(rawPhone: string | null | undefined): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;
  const cleaned = rawPhone.replace(/[^0-9+()-.\s]/g, '').trim();
  return cleaned.length >= 3 ? cleaned : null;
}

export function sanitizeEmailAddress(rawEmail: string | null | undefined): string | null {
  if (!rawEmail || typeof rawEmail !== 'string') return null;
  const trimmed = rawEmail.trim();
  if (!trimmed || trimmed.length > 160) return null;
  return /^[^\s@<>?&#]+@[^\s@<>?&#]+\.[^\s@<>?&#]+$/.test(trimmed) ? trimmed : null;
}
