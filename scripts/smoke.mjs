import assert from 'node:assert/strict';

const target = process.argv[2] ?? 'all';
assert.ok(['all', 'backend', 'web'].includes(target), 'Use all, backend or web');
const backend = (process.env.BACKEND_URL ?? 'http://localhost:8080').replace(/\/$/, '');
const web = (process.env.WEB_URL ?? 'http://localhost:3000').replace(/\/$/, '');
async function get(url) {
  return fetch(url, { signal: AbortSignal.timeout(10000) });
}
if (target === 'all' || target === 'backend') {
  const res = await get(`${backend}/actuator/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'UP');
  const protectedRoute = await get(`${backend}/api/private-probe`);
  assert.ok([401, 403].includes(protectedRoute.status), 'Private routes must be denied');
  console.log('PASS backend health + security boundary');
}
if (target === 'all' || target === 'web') {
  const res = await get(`${web}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
  const page = await get(web);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Personal Finance/);
  console.log('PASS web health + landing page');
}
