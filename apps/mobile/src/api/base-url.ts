const LOCAL_ONLY_HOSTS = new Set(['10.0.2.2', 'localhost', '127.0.0.1']);

export function normalizeApiUrl(value: string | undefined): string {
  if (!value?.trim()) throw new Error('EXPO_PUBLIC_API_URL is required');
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('API URL must be an HTTP(S) origin without credentials, query, path or fragment');
  }
  return url.origin;
}

export function extractHostFromUri(hostUri: string | null | undefined): string | null {
  if (!hostUri?.trim()) return null;
  const trimmed = hostUri.trim();
  const candidate = trimmed.includes('://') ? trimmed : `http://${trimmed}`;
  try {
    const { hostname } = new URL(candidate);
    return hostname || null;
  } catch {
    return null;
  }
}

export function isPrivateLanIpv4(host: string): boolean {
  if (LOCAL_ONLY_HOSTS.has(host)) return false;
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;
  const [a, b] = nums;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function resolveApiUrl(
  configuredUrl: string | undefined,
  devHostUri?: string | null,
): string {
  const devHost = extractHostFromUri(devHostUri);
  const lanHost = devHost && isPrivateLanIpv4(devHost) ? devHost : null;

  if (!configuredUrl?.trim()) {
    if (lanHost) {
      return `http://${lanHost}:8080`;
    }
    throw new Error('EXPO_PUBLIC_API_URL is required');
  }

  const normalized = normalizeApiUrl(configuredUrl);
  const parsed = new URL(normalized);

  // On a physical phone running Expo over Wi-Fi, replace emulator-only
  // 10.0.2.2/localhost with the computer's LAN IP discovered by Expo Metro.
  if (lanHost && LOCAL_ONLY_HOSTS.has(parsed.hostname)) {
    const port = parsed.port || '8080';
    return `${parsed.protocol}//${lanHost}:${port}`;
  }

  return normalized;
}
