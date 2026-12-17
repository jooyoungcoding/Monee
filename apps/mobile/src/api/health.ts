import { getResolvedApiBaseUrl } from './client';

type Health = { status: 'UP' };

export async function getBackendHealth(): Promise<Health> {
  const base = getResolvedApiBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${base}/actuator/health`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Backend HTTP ${response.status}`);
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object' || !('status' in body) || body.status !== 'UP') {
      throw new Error('Backend not healthy');
    }
    return { status: 'UP' };
  } finally {
    clearTimeout(timeout);
  }
}
