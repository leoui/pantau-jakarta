/* /api/status — probes Bali Tower HLS manifests server-side.
   GET /api/status?ids=Cam-A,Cam-B  →  { results: { "Cam-A": "up", "Cam-B": "down" }, checkedAt: ISO }

   Why serverless: the browser can't reliably probe cctv.balitower.co.id
   (CORS / opaque responses). A Vercel function fetches the .m3u8 manifest
   directly; HTTP 2xx with playlist content = "up", anything else = "down".

   Budget: Vercel Hobby functions cap at ~10s. Concurrency 16 × 2.5s timeout
   keeps the worst case (everything timing out) under ~8s for ~50 cameras. */

const STREAM_BASE = "https://cctv.balitower.co.id";
const TIMEOUT_MS = 2500;
const CONCURRENCY = 16;
const MAX_IDS = 120;
const ID_RE = /^[A-Za-z0-9_-]{3,80}$/;

async function probe(id) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${STREAM_BASE}/${id}/tracks-v1/mono.m3u8`, {
      signal: ctrl.signal,
      headers: { "User-Agent": "pantau-jakarta-status/1.0" },
    });
    if (!res.ok) return "down";
    const text = await res.text();
    return text.includes("#EXTM3U") ? "up" : "down";
  } catch {
    return "down";
  } finally {
    clearTimeout(t);
  }
}

export default async function handler(req, res) {
  const ids = String(req.query.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => ID_RE.test(s))
    .slice(0, MAX_IDS);

  if (!ids.length) {
    res.status(400).json({ error: "Provide ?ids=Cam-A,Cam-B" });
    return;
  }

  const results = {};
  let cursor = 0;
  const worker = async () => {
    while (cursor < ids.length) {
      const id = ids[cursor++];
      results[id] = await probe(id);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ids.length) }, worker));

  // CDN-cache for 60s so repeated page loads don't hammer the source.
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
  res.status(200).json({ results, checkedAt: new Date().toISOString() });
}
