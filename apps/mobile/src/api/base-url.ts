export function normalizeApiUrl(value: string | undefined): string {
  if (!value?.trim()) throw new Error('EXPO_PUBLIC_API_URL is required');
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('API URL must be an HTTP(S) origin without credentials, query, path or fragment');
  }
  return url.origin;
}
