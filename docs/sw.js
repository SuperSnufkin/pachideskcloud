// Guarda la aplicación (no tus archivos) para que abra sin internet, recibe lo compartido y transmite videos por tramos.
const V = 'ycd-df016b2b8339', FILES = ['./', 'app.js', 'style.css', 'runner.html', 'wall-ondas.svg', 'wall-cordillera.svg', 'wall-cuarto.svg', 'manifest.webmanifest', 'icon-192.png'], MORE = ['telegram.js', 'mtcute.wasm', 'pdf.js', 'pdf.worker.js', 'openjpeg.wasm', 'jbig2.wasm', 'qcms_bg.wasm', 'raw-worker.js', 'libraw.wasm', 'code.js', 'peer.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await Promise.allSettled(MORE.map(f => c.add(new Request(f, { cache: 'reload' })))); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ycd-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return; const base = new URL('./', location.href).pathname, p = u.pathname.slice(base.length);
  if (e.request.method === 'POST' && p === 'compartir') return e.respondWith(receive(e.request)); if (e.request.method !== 'GET') return; if (p.startsWith('stream/')) return e.respondWith(stream(e, p.slice(7)));
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).then(r => { if (r.ok && MORE.includes(p)) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; })));
});
// ---- Compartir desde otra app: se cifra aquí mismo con la llave pública de la bóveda, aunque esté cerrada ----
const db = () => new Promise((ok, no) => { const r = indexedDB.open('yourcloudedesk'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onupgradeneeded = () => { r.transaction.abort(); no(new Error('sin bóveda')); }; });
const tx = (d, m, f) => new Promise((ok, no) => { const t = d.transaction('meta', m), r = f(t.objectStore('meta')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
async function receive(req) {
  const go = q => Response.redirect(new URL('./?' + q, location.href).href, 303);
  try {
    const f = await req.formData(), d = await db(), raw = await tx(d, 'readonly', s => s.get('inboxPub')); if (!raw) return go('recibido=sin'); const items = f.getAll('archivos').filter(x => x instanceof File && x.size), text = ['title', 'text', 'url'].map(k => f.get(k)).filter(Boolean).join('\n\n');
    if (text) items.push(new File([text], (String(f.get('title') || 'Compartido').replace(/[\\/:*?"<>|\n]/g, ' ').slice(0, 60).trim() || 'Compartido') + '.md', { type: 'text/markdown' }));
    const EC = { name: 'ECDH', namedCurve: 'P-256' }, pub = await crypto.subtle.importKey('raw', raw, EC, false, []); let n = 0;
    for (const x of items) { const k = await crypto.subtle.generateKey(EC, false, ['deriveKey']), key = await crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, k.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']), iv1 = crypto.getRandomValues(new Uint8Array(12)), iv2 = crypto.getRandomValues(new Uint8Array(12)); const v = { epk: new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), iv1, iv2, info: await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv1 }, key, new TextEncoder().encode(JSON.stringify({ name: x.name || 'archivo', type: x.type }))), data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv2 }, key, await x.arrayBuffer()) }; await tx(d, 'readwrite', s => s.put(v, `in:${Date.now()}:${String(n++).padStart(4, '0')}`)); }
    d.close(); return go('recibido=' + n);
  } catch { return go('recibido=error'); }
}
// ---- Video por tramos: la página descifra cada pedazo cuando el reproductor lo pide ----
async function stream(e, id) {
  const c = e.clientId && await clients.get(e.clientId); if (!c) return new Response(null, { status: 404 }); const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || 'bytes=0-');
  const r = await new Promise(ok => { const ch = new MessageChannel(), t = setTimeout(() => ok(null), 120000); ch.port1.onmessage = x => { clearTimeout(t); ok(x.data); }; c.postMessage({ ycd: 'tramo', id, start: +m[1], end: m[2] ? +m[2] + 1 : null }, [ch.port2]); });
  if (!r?.buf) return new Response(null, { status: r?.size != null ? 416 : 404, headers: r?.size != null ? { 'Content-Range': `bytes */${r.size}` } : {} });
  return new Response(r.buf, { status: 206, headers: { 'Content-Type': r.type || 'video/mp4', 'Content-Range': `bytes ${r.start}-${r.start + r.buf.byteLength - 1}/${r.size}`, 'Content-Length': String(r.buf.byteLength), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' } });
}
