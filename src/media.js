// Tipos de archivo, vista previa de RAW y miniaturas.
const RAW = /\.(nef|nrw|cr2|cr3|arw|srf|sr2|raf|orf|rw2|pef|dng|raw|srw|3fr|iiq|x3f)$/i;
export const isRaw = n => RAW.test(n.n);
export const kind = n => isRaw(n) ? 'raw' : /\.(zip|tar|tgz|gz)$/i.test(n.n) ? 'zip' : /\.html?$/i.test(n.n) ? 'app' : /\.pdf$/i.test(n.n) || n.y === 'application/pdf' ? 'pdf' : /\.(csv|tsv)$/i.test(n.n) ? 'sheet' : /^image\//.test(n.y) || /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(n.n) ? 'image' : /^audio\//.test(n.y) || /\.(mp3|m4a|ogg|oga|opus|flac|wav|aac)$/i.test(n.n) ? 'audio' : /^video\//.test(n.y) || /\.(mp4|webm|mov|mkv|m4v)$/i.test(n.n) ? 'video' : /^text\//.test(n.y) || /\.(txt|md|json|csv|js|py|html|css|xml|ini|log|kt|ino)$/i.test(n.n) ? 'text' : 'file';
export const isPhoto = n => { const k = kind(n); return k === 'image' || k === 'raw'; };

// Los RAW llevan dentro uno o varios JPEG: se busca el más grande que un navegador pueda mostrar.
export function rawPreview(u8) {
  let best = null; const n = u8.length - 4, u16 = o => (u8[o] << 8) | u8[o + 1];
  for (let i = u8.indexOf(0xff); i >= 0 && i < n; i = u8.indexOf(0xff, i + 1)) {
    if (u8[i + 1] !== 0xd8 || u8[i + 2] !== 0xff) continue;
    let o = i + 2, w = 0, hh = 0, ok = false;
    while (o < n && u8[o] === 0xff) {
      const m = u8[o + 1]; if (m === 0xff) { o++; continue; } const len = u16(o + 2);
      if (m === 0xc0 || m === 0xc1 || m === 0xc2) { if (u8[o + 4] !== 8) break; hh = u16(o + 5); w = u16(o + 7); } else if (m === 0xc3) break; // JPEG sin pérdida: son los datos del sensor
      if (m === 0xda) { ok = w > 0; o += 2 + len; break; } if (len < 2) break; o += 2 + len;
    }
    if (!ok || (best && w * hh <= best.w * best.h)) continue;
    for (; o < n + 2; o++) if (u8[o] === 0xff && u8[o + 1] !== 0 && u8[o + 1] !== 0xff && !(u8[o + 1] >= 0xd0 && u8[o + 1] <= 0xd7)) { if (u8[o + 1] === 0xd9) { best = { s: i, e: o + 2, w, h: hh }; break; } if (u8[o + 1] === 0xc4 || u8[o + 1] === 0xda) { o += 1 + u16(o + 2); continue; } break; }
  }
  if (!best) return null;
  return { blob: new Blob([u8.subarray(best.s, best.e)], { type: 'image/jpeg' }), w: best.w, h: best.h, orient: tiffOrient(u8), own: exifOrient(u8.subarray(best.s, best.e)) };
}
function tiffOrient(u) {
  const le = u[0] === 0x49; if (!((le && u[1] === 0x49) || (u[0] === 0x4d && u[1] === 0x4d))) return 1;
  const d = new DataView(u.buffer, u.byteOffset, u.length); let o = d.getUint32(4, le); if (o + 2 > u.length) return 1;
  for (let i = 0, c = d.getUint16(o, le); i < c && o + 14 + i * 12 <= u.length; i++) if (d.getUint16(o + 2 + i * 12, le) === 0x112) return d.getUint16(o + 10 + i * 12, le) || 1; return 1;
}
function exifOrient(j) { let o = 2; while (o < j.length - 12 && j[o] === 0xff) { const len = (j[o + 2] << 8) | j[o + 3]; if (j[o + 1] === 0xe1 && j[o + 4] === 0x45 && j[o + 5] === 0x78) return tiffOrient(j.subarray(o + 10, o + 2 + len)); if (j[o + 1] === 0xda) break; o += 2 + len; } return 0; }

// Devuelve algo que <img> puede mostrar.
export async function viewable(node, blob) {
  if (kind(node) !== 'raw') return blob;
  const p = rawPreview(new Uint8Array(await blob.arrayBuffer())); if (!p) throw new Error('Este RAW no trae una vista previa que se pueda mostrar');
  if (p.orient < 2 || p.own > 0) return p.blob;
  const b = await createImageBitmap(p.blob), deg = { 3: 180, 6: 90, 8: 270 }[p.orient]; if (!deg) return p.blob;
  const c = document.createElement('canvas'), sw = deg !== 180; c.width = sw ? b.height : b.width; c.height = sw ? b.width : b.height;
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(deg * Math.PI / 180); x.drawImage(b, -b.width / 2, -b.height / 2);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
export async function makeThumb(node, blob) {
  const img = await createImageBitmap(await viewable(node, blob)), k = Math.min(1, 320 / Math.min(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, img.width * k); c.height = Math.max(1, img.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise(r => c.toBlob(r, 'image/webp', .78));
}

export function videoThumb(blob) {
  return new Promise((ok, no) => {
    const v = document.createElement('video'), u = URL.createObjectURL(blob), end = (f, x) => { clearTimeout(t); v.removeAttribute('src'); URL.revokeObjectURL(u); f(x); }, t = setTimeout(() => end(no, new Error('sin vista previa')), 12000);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onerror = () => end(no, new Error('formato no compatible'));
    v.onloadeddata = () => { v.currentTime = Math.min(1, (isFinite(v.duration) ? v.duration : 2) / 3); };
    v.onseeked = () => { const k = Math.min(1, 320 / v.videoHeight), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => end(ok, b), 'image/webp', .78); };
    v.src = u;
  });
}
