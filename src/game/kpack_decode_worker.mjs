/**
 * src/game/kpack_decode_worker.mjs
 *
 * Off-thread Web Worker for fetching and JSON-parsing large gzipped .kpack.json
 * bundles (11-30 MB raw) without stalling the 60 Hz UI / render thread.
 */
self.addEventListener('message', async (event) => {
  const { id, url } = event?.data || {};
  if (id === undefined || typeof url !== 'string' || !url) {
    return;
  }
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) {
      self.postMessage({ id, ok: false, error: `HTTP ${res.status} loading ${url}` });
      return;
    }
    const text = await res.text();
    const data = JSON.parse(text);
    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    self.postMessage({ id, ok: true, data, elapsedMs, rawChars: text.length });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
});
