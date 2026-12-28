// ZIP, TAR y GZIP con las funciones nativas del navegador, sin cargar archivos enteros en memoria.
const T = new Uint32Array(256).map((_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i; });
const crcStep = (c, u) => { for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8); return c; };
const view = async (b, o, n) => new DataView(await b.slice(o, o + n).arrayBuffer());
const text = (u, utf) => { try { return new TextDecoder('utf-8', { fatal: !utf }).decode(u); } catch { return new TextDecoder('windows-1252').decode(u); } };
// Solo quedan nombres simples: sin rutas absolutas ni «..».
export const cleanPath = p => p.replace(/\\/g, '/').split('/').filter(s => s && s !== '.' && s !== '..').map(s => s.replace(/[\u0000-\u001f]/g, ''));
const skip = p => /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)(\/|$)/.test(p);
// Vigila tamaño y suma de control mientras pasa el contenido.
function meter(max) { let n = 0, c = -1; const t = new TransformStream({ transform(u, k) { n += u.length; if (n > max) throw new Error('El archivo comprimido declara un tamaño falso'); c = crcStep(c, u); k.enqueue(u); } }); return { t, get size() { return n; }, get crc() { return (c ^ -1) >>> 0; } }; }

export async function readZip(b) {
  const tail = Math.min(b.size, 65557), d = await view(b, b.size - tail, tail); let e = -1; for (let i = tail - 22; i >= 0; i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('El ZIP está dañado o incompleto');
  const count = d.getUint16(e + 10, true), len = d.getUint32(e + 12, true), off = d.getUint32(e + 16, true); if (count === 0xffff || off === 0xffffffff) throw new Error('Los ZIP de más de 4 GB todavía no se pueden abrir');
  const c = await view(b, off, len), out = []; let o = 0;
  for (let i = 0; i < count; i++) {
    if (o + 46 > c.byteLength || c.getUint32(o, true) !== 0x02014b50) throw new Error('El ZIP está dañado');
    const flag = c.getUint16(o + 8, true), method = c.getUint16(o + 10, true), crc = c.getUint32(o + 16, true), cs = c.getUint32(o + 20, true), size = c.getUint32(o + 24, true), nl = c.getUint16(o + 28, true), at = c.getUint32(o + 42, true), path = text(new Uint8Array(c.buffer, o + 46, nl), flag & 2048);
    o += 46 + nl + c.getUint16(o + 30, true) + c.getUint16(o + 32, true); if (skip(path)) continue;
    out.push({ path, dir: /[\\/]$/.test(path), size, locked: !!(flag & 1), async blob() {
      if (flag & 1) throw new Error('El ZIP tiene contraseña y todavía no se puede abrir aquí'); if (method !== 0 && method !== 8) throw new Error('Este ZIP usa una compresión que el navegador no conoce');
      const l = await view(b, at, 30), s = at + 30 + l.getUint16(26, true) + l.getUint16(28, true), m = meter(size); let st = b.slice(s, s + cs).stream(); if (method === 8) st = st.pipeThrough(new DecompressionStream('deflate-raw'));
      const r = await new Response(st.pipeThrough(m.t)).blob(); if (m.size !== size || m.crc !== crc) throw new Error(`${path} está dañado dentro del ZIP`); return r;
    } });
  } return out;
}
async function readTar(b) {
  const out = []; let o = 0, long = '';
  while (o + 512 <= b.size) {
    const h = new Uint8Array(await b.slice(o, o + 512).arrayBuffer()), s = (a, n) => { const u = h.subarray(a, a + n), z = u.indexOf(0); return text(z < 0 ? u : u.subarray(0, z)); }; if (!h[0]) break;
    const size = parseInt(s(124, 12).trim(), 8), k = String.fromCharCode(h[156] || 48); if (!(size >= 0) || s(257, 5) !== 'ustar') throw new Error('El TAR no es válido'); const at = o + 512; o = at + Math.ceil(size / 512) * 512;
    if (k === 'L' || k === 'x') { const t = await b.slice(at, at + size).text(); long = k === 'L' ? t.replace(/\0.*$/s, '') : t.match(/\d+ path=(.*)\n/)?.[1] || long; continue; }
    const pre = s(345, 155), path = long || (pre ? pre + '/' : '') + s(0, 100); long = ''; if ((k === '0' || k === '5') && !skip(path)) out.push({ path, dir: k === '5', size, blob: async () => b.slice(at, at + size) });
  } return out;
}
export const isArchive = n => /\.(zip|tar|tgz|gz)$/i.test(n.n || n);
export async function readArchive(name, b) {
  if (/\.zip$/i.test(name)) return readZip(b); if (/\.tar$/i.test(name)) return readTar(b);
  const m = meter(4e9), r = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(m.t)).blob(); return /\.(tgz|tar\.gz)$/i.test(name) ? readTar(r) : [{ path: name.replace(/\.gz$/i, ''), size: r.size, blob: async () => r }];
}
const DONE = /\.(jpe?g|png|webp|gif|mp4|webm|mov|mkv|mp3|m4a|ogg|opus|flac|zip|gz|7z|rar|docx|xlsx|pptx|apk|cr3|arw)$/i; // ya vienen comprimidos
export async function writeZip(items, onp) { // items: { path, date, blob() } ; path terminado en / es carpeta
  const parts = [], cd = []; let off = 0, k = 0;
  for (const it of items) {
    const name = new TextEncoder().encode(it.path), dir = it.path.endsWith('/'), src = dir ? new Blob([]) : await it.blob(), m = meter(Infinity), pack = !dir && src.size && !DONE.test(it.path);
    let st = src.stream().pipeThrough(m.t); if (pack) st = st.pipeThrough(new CompressionStream('deflate-raw')); const data = dir ? src : await new Response(st).blob();
    const d = new Date(it.date || Date.now()), y = Math.max(1980, d.getFullYear()), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = (y - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    if (off + data.size > 4.2e9 || src.size > 4.2e9 || cd.length > 65000) throw new Error('El ZIP pasaría de 4 GB. Comprime menos archivos a la vez');
    const f = h => { h.setUint16(0, 20, true); h.setUint16(2, 2048, true); h.setUint16(4, pack ? 8 : 0, true); h.setUint16(6, tm, true); h.setUint16(8, dt, true); h.setUint32(10, m.crc, true); h.setUint32(14, data.size, true); h.setUint32(18, src.size, true); h.setUint16(22, name.length, true); };
    const l = new ArrayBuffer(30), c = new ArrayBuffer(46); new DataView(l).setUint32(0, 0x04034b50, true); f(new DataView(l, 4)); new DataView(c).setUint32(0, 0x02014b50, true); new DataView(c).setUint16(4, 20, true); f(new DataView(c, 6)); if (dir) new DataView(c).setUint32(38, 16, true); new DataView(c).setUint32(42, off, true);
    parts.push(l, name, data); cd.push(c, name); off += 30 + name.length + data.size; onp?.(++k / items.length);
  }
  const dirB = new Blob(cd), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, items.length, true); e.setUint16(10, items.length, true); e.setUint32(12, dirB.size, true); e.setUint32(16, off, true);
  return new Blob([...parts, dirB, e.buffer], { type: 'application/zip' });
}
