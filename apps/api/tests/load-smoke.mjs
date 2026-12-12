// Lightweight concurrent load test for key API endpoints
// Usage: node apps/api/tests/load-smoke.mjs [baseUrl] [concurrency] [requestsPerEndpoint]

const baseUrl = process.argv[2] ?? 'http://localhost:4000/api/v1';
const concurrency = Number(process.argv[3] ?? 20);
const totalRequests = Number(process.argv[4] ?? 100);

async function hit(url) {
  const start = performance.now();
  const res = await fetch(url);
  const ms = performance.now() - start;
  return { status: res.status, ms };
}

async function runEndpoint(path) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < totalRequests) {
      index += 1;
      results.push(await hit(`${baseUrl}${path}`));
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const p95 = times[Math.floor(times.length * 0.95)] ?? 0;
  const okCount = results.filter((r) => r.status >= 200 && r.status < 300).length;

  console.log(
    `${path} -> ${okCount}/${totalRequests} 2xx | p50=${times[Math.floor(times.length / 2)]?.toFixed(1)}ms | p95=${p95.toFixed(1)}ms`,
  );
}

for (const endpoint of ['/health', '/store/products?limit=12', '/store/search?q=oversized']) {
  await runEndpoint(endpoint);
}
