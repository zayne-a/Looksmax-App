/**
 * Post-deploy cache warmer for public pages only.
 * Usage: node scripts/warm-cache.mjs [baseUrl] [--all]
 * Default warms key entry pages; --all also walks sitemap.xml
 * public URLs (learn/guides/vault/legal/creator), capped and
 * rate limited. Never touches admin, kv2, portal or API.
 */
const base = (process.argv[2] || "https://looksmax-app-ten.vercel.app").replace(/\/$/, "");
const all = process.argv.includes("--all");
const KEY = ["/", "/how-the-scan-works", "/learn", "/guides", "/calculators", "/vault", "/creator", "/about", "/privacy", "/terms"];
const BLOCKED = /^\/(admin|kv2|portal|api|login|signup|dashboard|coach|plan|scan|quiz|paywall|start|app)(\/|$)/;

async function warm(path) {
  const t0 = Date.now();
  try {
    const r = await fetch(base + path, { headers: { "user-agent": "mewmax-cache-warmer" } });
    await r.arrayBuffer();
    return `${path} ${r.status} ${Date.now() - t0}ms cache=${r.headers.get("x-vercel-cache") || "-"}`;
  } catch (e) {
    return `${path} FAIL ${e.message}`;
  }
}

let paths = KEY;
if (all) {
  const xml = await (await fetch(base + "/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  paths = [...new Set([...KEY, ...urls])].filter((p) => !BLOCKED.test(p)).slice(0, 2000);
}
console.log(`Warming ${paths.length} public pages on ${base}`);
let done = 0;
for (let i = 0; i < paths.length; i += 8) {
  const batch = paths.slice(i, i + 8);
  const out = await Promise.all(batch.map(warm));
  done += batch.length;
  if (done <= 80 || done % 200 === 0) out.forEach((l) => console.log(l));
}
console.log(`Done ${done} pages`);
