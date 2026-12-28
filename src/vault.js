// Bóveda: árbol de archivos cifrado, contenido por partes y sincronización.
import * as C from './crypto.js';
import * as db from './db.js';

export const CHUNK = 16 * 1024 * 1024;
const MAGIC = 'YCD1', KEEP = 3;

// ---- Fusión entre dispositivos: gana el cambio más reciente de cada elemento ----
const canon = v => Array.isArray(v) ? '[' + v.map(canon) + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])) + '}' : JSON.stringify(v ?? null);
export function mergeNodes(local, remote, onConflict) {
  const out = { ...remote };
  for (const [id, a] of Object.entries(local)) {
    const b = remote[id];
    if (!b) { out[id] = a; continue; }
    const aw = a.m > b.m || (a.m === b.m && canon(a) > canon(b)), win = { ...(aw ? a : b) }, lose = aw ? b : a;
    if (win.cid && win.cid === lose.cid && !win.r && lose.r) win.r = lose.r;
    // Edición local aún sin subir que perdería contra otra: se conserva como copia.
    if (!aw && a.cid && !a.x && a.cid !== b.cid && !a.r) onConflict?.(a, out);
    out[id] = win;
  }
  return out;
}
const same = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(i => b[i] && canon(a[i]) === canon(b[i])); };

const u32 = n => new Uint8Array(new Uint32Array([n]).buffer);
async function packIndex(header, key, body) {
  const h = C.utf8(JSON.stringify(header)), ct = await C.seal(key, C.utf8(JSON.stringify(body)), 'ycd1:indice:' + header.id);
  return new Uint8Array(await new Blob([MAGIC, u32(h.length), h, ct]).arrayBuffer());
}
export function readHeader(buf) {
  buf = new Uint8Array(buf);
  if (C.fromUtf8(buf.subarray(0, 4)) !== MAGIC) throw new Error('Este archivo no es una bóveda de PachiDeskCloud');
  const n = new DataView(buf.buffer, buf.byteOffset + 4, 4).getUint32(0, true);
  return { header: JSON.parse(C.fromUtf8(buf.subarray(8, 8 + n))), ct: buf.subarray(8 + n) };
}
const openIndex = async (buf, key) => { const { header, ct } = readHeader(buf); return { header, body: JSON.parse(C.fromUtf8(await C.open(key, ct, 'ycd1:indice:' + header.id))) }; };

export class Vault extends EventTarget {
  static header = () => db.get('meta', 'header');
  static async create(password) {
    const { header, master, recovery } = await C.createHeader(password);
    const v = new Vault(header, await C.keyring(master, header.id));
    v.nodes = {}; v.prefs = { m: 1 };
    for (const n of ['Documentos', 'Fotos', 'Música', 'Videos']) v._put({ id: C.newId(), t: 'd', p: '', n, c: Date.now() });
    await db.clear(); await v._save(); await db.put('meta', 'header', header);
    return { vault: v, recovery };
  }
  static async unlock(secret, recovery) { // recovery: true = clave de recuperación, 'llave' = llave maestra ya abierta con la huella
    const header = await Vault.header();
    const master = recovery === 'llave' ? secret : await (recovery ? C.unwrapRecovery : C.unwrapPassword)(header, secret);
    const v = new Vault(header, await C.keyring(master, header.id));
    const idx = await db.get('meta', 'index');
    if (idx) { const { body } = await openIndex(idx, v.k.index); Object.assign(v, { nodes: body.nodes, prefs: body.prefs || { m: 1 }, old: body.old || [] }); }
    else { v.nodes = {}; v.prefs = { m: 1 }; }
    return { vault: v, master: recovery === true ? master : null };
  }
  constructor(header, k) { super(); this.h = header; this.k = k; this.old = []; this.remote = null; this.state = 'local'; }
  emit(t, d) { this.dispatchEvent(new CustomEvent(t, { detail: d })); }

  // ---- Árbol ----
  _put(n) { n.m = Math.max(Date.now(), (this.nodes[n.id]?.m || 0) + 1); this.nodes[n.id] = n; }
  async _save() { await db.put('meta', 'index', await packIndex(this.h, this.k.index, { nodes: this.nodes, prefs: this.prefs, old: this.old })); }
  // Agrupa muchos cambios seguidos para no reescribir el índice en cada uno.
  async batch(fn) { this._b = (this._b || 0) + 1; try { return await fn(); } finally { this._b--; this._last = 0; await this.commit(); } }
  async commit() { if (this._b) { if (Date.now() - (this._last || 0) < 1500) return; this._last = Date.now(); } this.emit('change'); await (this._saving = (this._saving || Promise.resolve()).catch(() => {}).then(() => this._save())); this.schedule(); }
  live(n) { for (let i = 0; n && i < 64; i++) { if (n.x || n.tr) return false; if (!n.p) return true; n = this.nodes[n.p]; } return false; }
  list(p) { return Object.values(this.nodes).filter(n => !n.x && !n.tr && n.p === p); }
  trash() { return Object.values(this.nodes).filter(n => n.tr && !n.x); }
  files(f) { return Object.values(this.nodes).filter(n => n.t === 'f' && f(n) && this.live(n)); }
  path(id) { const a = []; for (let n = this.nodes[id], i = 0; n && i < 64; n = this.nodes[n.p], i++) a.unshift(n); return a; }
  freeName(p, name, self) {
    const used = new Set(this.list(p).filter(n => n.id !== self).map(n => n.n)); if (!used.has(name)) return name;
    const m = name.match(/^(.*?)(\.[^.]+)?$/); for (let i = 2; ; i++) { const s = `${m[1]} (${i})${m[2] || ''}`; if (!used.has(s)) return s; }
  }
  async mkdir(p, name) { const n = { id: C.newId(), t: 'd', p, n: this.freeName(p, name), c: Date.now() }; this._put(n); await this.commit(); return n; }
  async rename(id, name) { const n = this.nodes[id]; this._put({ ...n, n: this.freeName(n.p, name, id) }); await this.commit(); }
  async move(ids, p) {
    for (const id of ids) { const n = this.nodes[id]; if (n.p === p || this.path(p).some(a => a.id === id)) continue; this._put({ ...n, p, n: this.freeName(p, n.n) }); }
    await this.commit();
  }
  // Copiar no duplica el contenido: ambos elementos apuntan al mismo bloque cifrado hasta que uno se edita.
  async copy(ids, p) {
    const made = [], dup = (n, to) => { const { tr, ...c } = n, id = C.newId(); this._put({ ...c, id, p: to, n: this.freeName(to, n.n), c: n.c }); made.push(id); return id; };
    const walk = (n, to) => { const kids = n.t === 'd' ? this.list(n.id) : [], id = dup(n, to); kids.forEach(k => walk(k, id)); };
    for (const id of ids) { const n = this.nodes[id]; if (!n || n.x) continue; if (this.path(p).some(a => a.id === id)) throw new Error('No se puede copiar una carpeta dentro de sí misma'); walk(n, p); }
    await this.commit(); return made;
  }
  _users(cid, except) { return Object.values(this.nodes).filter(n => n.cid === cid && !n.x && n.id !== except); }
  async toTrash(ids) { for (const id of ids) this._put({ ...this.nodes[id], tr: 1 }); await this.commit(); }
  async restore(ids) {
    for (const id of ids) { const { tr, ...n } = this.nodes[id]; if (n.p && !this.live(this.nodes[n.p])) n.p = ''; n.n = this.freeName(n.p, n.n, id); this._put(n); }
    await this.commit();
  }
  async destroy(ids) {
    const all = [], walk = id => { all.push(id); for (const n of Object.values(this.nodes)) if (n.p === id && !n.x) walk(n.id); }; ids.forEach(walk);
    for (const id of new Set(all)) { const n = this.nodes[id]; if (n.cid) await this._drop(n); this._put({ id, x: 1, p: '', n: '' }); }
    await this.commit();
  }
  setPref(k, v) { this.prefs = { ...this.prefs, [k]: v, m: Date.now() }; return this.commit(); }

  setMeta(ids, patch) { for (const id of ids) { const n = { ...this.nodes[id], ...patch }; for (const k in patch) if (patch[k] === undefined) delete n[k]; this._put(n); } return this.commit(); }
  tags() { return [...new Set(Object.values(this.nodes).filter(n => n.tags && this.live(n)).flatMap(n => n.tags))].sort((a, b) => a.localeCompare(b, 'es')); }

  // ---- Registros: eventos, rollos, claves, álbumes. Viven en el índice cifrado y se fusionan uno por uno ----
  recs(kind) { return Object.values(this.nodes).filter(n => n.t === 'r' && n.rk === kind && !n.x); }
  async putRec(kind, d, id = C.newId()) { this._put({ id, t: 'r', p: '@', n: '', rk: kind, c: this.nodes[id]?.c || Date.now(), d }); await this.commit(); return id; }
  async delRec(id) { this._put({ id, x: 1, p: '', n: '' }); await this.commit(); }
  masterFrom(password) { return C.unwrapPassword(this.h, password); }

  // ---- Contenido ----
  async _drop(n) { // borra el contenido local y apunta el remoto para borrarlo después
    if (this._users(n.cid, n.id).length) return; // una copia todavía lo usa
    for (let i = 0; i < n.k; i++) await db.del('chunks', n.cid + '/' + i);
    await db.del('cids', n.cid); await db.del('thumbs', n.cid);
    if (n.r) await db.put('meta', 'gc', [...(await db.get('meta', 'gc') || []), ...n.r]);
  }
  async _store(blob, onp) {
    const cid = C.newId(), key = await this.k.file(cid), k = Math.max(1, Math.ceil(blob.size / CHUNK));
    try {
      for (let i = 0; i < k; i++) {
        const plain = await blob.slice(i * CHUNK, (i + 1) * CHUNK).arrayBuffer();
        await db.put('chunks', cid + '/' + i, await C.seal(key, plain, `${cid}:${i}/${k}`)); onp?.((i + 1) / k);
      }
    } catch (e) { for (let i = 0; i < k; i++) await db.del('chunks', cid + '/' + i).catch(() => {}); throw e; }
    await db.put('cids', cid, { s: blob.size, k, at: Date.now() });
    return { cid, k, s: blob.size };
  }
  async addFile(p, name, blob, mime, onp) {
    const c = await this._store(blob, onp), n = { id: C.newId(), t: 'f', p, n: this.freeName(p, name), y: mime || blob.type || '', c: Date.now(), ...c, r: null };
    this._put(n); await this.commit(); return n;
  }
  async overwrite(id, blob) {
    const old = this.nodes[id], c = await this._store(blob), cur = this.nodes[id];
    this._put({ ...cur, ...c, r: null }); await this._drop(old); await this.commit();
  }
  async read(id, onp) {
    const n = this.nodes[id], key = await this.k.file(n.cid), parts = []; let fetched = false;
    for (let i = 0; i < n.k; i++) {
      let ct = await db.get('chunks', n.cid + '/' + i);
      if (!ct) {
        if (!n.r) throw new Error('Este archivo todavía se está subiendo desde otro dispositivo');
        if (!this.remote) throw new Error('Este archivo está en la nube y ahora no hay conexión');
        ct = await this.remote.get(n.r[i]); fetched = true;
        await db.put('chunks', n.cid + '/' + i, ct).catch(() => {});
      }
      try { parts.push(new Blob([await C.open(key, ct, `${n.cid}:${i}/${n.k}`)])); } catch { throw new Error('El archivo está dañado o fue modificado'); }
      onp?.((i + 1) / n.k);
    }
    await db.put('cids', n.cid, { s: n.s, k: n.k, at: Date.now() }).catch(() => {});
    if (fetched) this.trim();
    return new Blob(parts, { type: n.y });
  }
  // Lee un tramo sin abrir el archivo entero: videos largos y envíos directos.
  async readRange(id, start, end) {
    const n = this.nodes[id]; end = Math.min(end, n.s); const out = new Uint8Array(Math.max(0, end - start)); let o = 0;
    while (start < end) { const i = Math.floor(start / CHUNK), p = await this._plain(n, i), a = start - i * CHUNK, b = Math.min(p.length, end - i * CHUNK); if (b <= a) throw new Error('Tramo no válido'); out.set(p.subarray(a, b), o); o += b - a; start += b - a; } return out;
  }
  _plain(n, i) {
    const k = n.cid + '/' + i; this._pc ??= new Map(); if (this._pc.has(k)) return this._pc.get(k);
    const job = (async () => {
      let ct = await db.get('chunks', k); if (!ct) { if (!n.r) throw new Error('Este archivo todavía se está subiendo desde otro dispositivo'); if (!this.remote) throw new Error('Este archivo está en la nube y ahora no hay conexión'); ct = await this.remote.get(n.r[i]); await db.put('chunks', k, ct).then(() => db.get('cids', n.cid)).then(c => c && !c.part || db.put('cids', n.cid, { s: n.s, k: n.k, at: Date.now(), part: 1 })).catch(() => {}); }
      return C.open(await this.k.file(n.cid), ct, `${n.cid}:${i}/${n.k}`);
    })(); this._pc.set(k, job); job.catch(() => this._pc.delete(k)); while (this._pc.size > 3) this._pc.delete(this._pc.keys().next().value); return job;
  }
  async setThumb(cid, blob) { await db.put('thumbs', cid, await C.seal(this.k.local, await blob.arrayBuffer(), 'mini:' + cid)); }
  async thumb(cid) { const t = await db.get('thumbs', cid); return t && new Blob([await C.open(this.k.local, t, 'mini:' + cid)], { type: 'image/webp' }); }
  async isLocal(n) { const c = await db.get('cids', n.cid); return !!c && !c.part; }

  // Con nube, lo guardado en el dispositivo es una caché: se conservan los archivos más recientes.
  async trim(limit = (this.prefs.cacheMB || 1024) * 1e6) {
    if (!this.remote) return;
    const safe = new Map(Object.values(this.nodes).filter(n => n.cid).map(n => [n.cid, n])); let sum = 0;
    const all = (await Promise.all((await db.keys('cids')).map(async c => ({ c, ...(await db.get('cids', c)) })))).sort((a, b) => b.at - a.at);
    for (const x of all) { sum += x.s; if (sum > limit && safe.get(x.c)?.r) { for (let i = 0; i < x.k; i++) await db.del('chunks', x.c + '/' + i); await db.del('cids', x.c); } }
  }
  usage() { let s = 0; for (const n of Object.values(this.nodes)) if (n.t === 'f' && !n.x) s += n.s; return s; }

  // ---- Llaves ----
  async changePassword(cur, next) { const m = await C.unwrapPassword(this.h, cur); await this._header(await C.rewrap(this.h, m, next)); }
  async resetPassword(master, next) { await this._header(await C.rewrap(this.h, master, next)); }
  async renewRecovery(pw) { const r = await C.newRecovery(this.h, await C.unwrapPassword(this.h, pw)); await this._header(r.header); return r.recovery; }
  async _header(h) { this.h = h; await db.put('meta', 'header', h); this._force = true; await this.commit(); }

  // ---- Secretos locales (datos de conexión) ----
  async secret(name, val) {
    if (val === undefined) { const s = await db.get('meta', 's:' + name); return s ? JSON.parse(C.fromUtf8(await C.open(this.k.local, s, 'sec:' + name))) : null; }
    if (val === null) return db.del('meta', 's:' + name);
    return db.put('meta', 's:' + name, await C.seal(this.k.local, C.utf8(JSON.stringify(val)), 'sec:' + name));
  }

  // ---- Bandeja de entrada: lo que llega con la bóveda cerrada se cifra con una llave pública ----
  async readyInbox() {
    if (await db.get('meta', 'inboxPub') && await this.secret('inbox')) return; const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    await this.secret('inbox', await crypto.subtle.exportKey('jwk', k.privateKey)); await db.put('meta', 'inboxPub', new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
  }
  async takeInbox() {
    const ks = (await db.keys('meta')).filter(k => String(k).startsWith('in:')); if (!ks.length) return []; const priv = await crypto.subtle.importKey('jwk', await this.secret('inbox'), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']), out = [];
    for (const k of ks.sort()) { const m = await db.get('meta', k), pub = await crypto.subtle.importKey('raw', m.epk, { name: 'ECDH', namedCurve: 'P-256' }, false, []), key = await crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']), dec = (iv, d) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, d); const i = JSON.parse(C.fromUtf8(await dec(m.iv1, m.info))); out.push({ key: k, file: new File([await dec(m.iv2, m.data)], i.name, { type: i.type }) }); } return out;
  }
  dropInbox(k) { return db.del('meta', k); }

  // ---- Sincronización ----
  attach(remote) { this.remote = remote; this._status('sync'); return this.sync(); }
  detach() { this.remote = null; clearTimeout(this._t); this._status('local'); }
  _status(s, info = '') { this.state = s; this.info = info; this.emit('status'); }
  schedule(ms = 4000) { if (this.remote) { clearTimeout(this._t); this._t = setTimeout(() => this.sync(), ms); } }
  sync() { return this._run ??= this._sync().finally(() => { this._run = null; if (this._again) { this._again = false; this.schedule(1500); } }); }
  async _sync() {
    const R = this.remote; if (!R) return;
    try {
      this._status('sync');
      let remoteNodes = null, pin = await R.pinned();
      if (pin) remoteNodes = await this._pull(pin);
      const pending = Object.values(this.nodes).filter(n => n.cid && !n.x && !n.r);
      for (let j = 0; j < pending.length; j++) {
        const n = pending[j]; if (this.nodes[n.id]?.r || !(await db.get('cids', n.cid))) continue;
        const ids = await db.get('meta', 'up:' + n.cid) || [];
        let gone = false;
        for (let i = ids.length; i < n.k; i++) {
          this._status('sync', `Subiendo ${n.n} · ${j + 1} de ${pending.length}`);
          const ct = await db.get('chunks', n.cid + '/' + i); if (!ct) { gone = true; break; }
          ids.push(await R.put(ct, C.newId())); await db.put('meta', 'up:' + n.cid, ids);
        }
        const users = gone ? [] : this._users(n.cid);
        if (users.length) for (const u of users) this.nodes[u.id] = { ...u, r: ids };
        else await db.put('meta', 'gc', [...(await db.get('meta', 'gc') || []), ...ids]);
        await db.del('meta', 'up:' + n.cid);
      }
      await this._save(); this._status('sync', 'Guardando cambios');
      if (!remoteNodes || this._force || this.prefs.m !== this._remotePrefs || !same(this.nodes, remoteNodes)) {
        const again = await R.pinned(); // otro dispositivo pudo publicar mientras subíamos
        if (again && again.id !== pin?.id) await this._pull(again);
        const snap = { ...this.nodes }, prefsM = this.prefs.m, drop = this.old.slice(0, -KEEP); this.old = this.old.slice(-KEEP);
        const prev = again?.id; if (prev && !this.old.includes(prev)) this.old.push(prev);
        this._force = false;
        const id = await R.put(await packIndex(this.h, this.k.index, { nodes: snap, prefs: this.prefs, old: this.old }), 'indice');
        await R.pin(id); this._seen = id; this._remoteNodes = snap; this._remotePrefs = prefsM;
        if (drop.length) await R.del(drop).catch(() => {});
        await this._save();
        if (!same(this.nodes, snap)) this._again = true;
      }
      const gc = await db.get('meta', 'gc') || [];
      const used = new Set(Object.values(this.nodes).filter(n => !n.x && n.r).flatMap(n => n.r)), dead = gc.filter(i => !used.has(i));
      if (gc.length) { if (dead.length) await R.del(dead); await db.put('meta', 'gc', (await db.get('meta', 'gc') || []).filter(i => !gc.includes(i))); }
      this._status('ok'); this.trim();
    } catch (e) { console.warn(e); this._status(navigator.onLine ? 'error' : 'offline', e.message || String(e)); }
  }
  async _pull(pin) {
    if (pin.id === this._seen) return this._remoteNodes;
    const { header, body } = await openIndex(await R_get(this.remote, pin.id), this.k.index);
    if (header.id !== this.h.id) throw new Error('El canal contiene otra bóveda');
    if (header.rev > this.h.rev) { this.h = header; await db.put('meta', 'header', header); } else if (header.rev < this.h.rev) this._force = true;
    this.nodes = mergeNodes(this.nodes, body.nodes, (a, out) => { const id = C.newId(), m = a.n.match(/^(.*?)(\.[^.]+)?$/); out[id] = { ...a, id, m: Date.now(), n: `${m[1]} (copia en conflicto)${m[2] || ''}` }; });
    // Copia hecha aquí cuyo original se borró en otro dispositivo: se vuelve a subir desde lo guardado aquí.
    const liveCids = new Set(Object.values(body.nodes).filter(n => n.cid && !n.x).map(n => n.cid));
    for (const n of Object.values(this.nodes)) if (n.cid && !n.x && n.r && !body.nodes[n.id] && !liveCids.has(n.cid) && await this.isLocal(n)) this.nodes[n.id] = { ...n, r: null };
    if ((body.prefs?.m || 0) > this.prefs.m) this.prefs = body.prefs;
    this.old = body.old || []; this._seen = pin.id; this._remoteNodes = body.nodes; this._remotePrefs = body.prefs?.m;
    await this._save(); this.emit('change'); return body.nodes;
  }

  // ---- Copia de seguridad en un solo archivo, cifrada ----
  async exportBackup(onp) {
    const idx = await packIndex(this.h, this.k.index, { nodes: this.nodes, prefs: this.prefs, old: [] }), parts = ['YCDBAK1\n', u32(idx.length), idx];
    const ns = Object.values(this.nodes).filter(n => n.cid && !n.x); let missing = 0;
    for (let j = 0; j < ns.length; j++) {
      const n = ns[j];
      for (let i = 0; i < n.k; i++) {
        const k = C.utf8(n.cid + '/' + i), ct = await db.get('chunks', n.cid + '/' + i) || (n.r && this.remote ? await this.remote.get(n.r[i]) : null);
        if (!ct) { missing++; continue; } parts.push(u32(k.length), k, u32(ct.length), new Blob([ct]));
      }
      onp?.((j + 1) / ns.length);
    }
    return { blob: new Blob(parts, { type: 'application/octet-stream' }), missing };
  }
}
const R_get = (r, id) => r.get(id);

export async function importBackup(file, onp) {
  const rd = async (o, n) => new Uint8Array(await file.slice(o, o + n).arrayBuffer()), num = async o => new DataView((await rd(o, 4)).buffer).getUint32(0, true);
  if (C.fromUtf8(await rd(0, 8)) !== 'YCDBAK1\n') throw new Error('No es una copia de PachiDeskCloud');
  let o = 8, n = await num(o); const idx = await rd(o + 4, n), { header } = readHeader(idx); o += 4 + n;
  await db.clear(); const cids = {};
  while (o < file.size) {
    n = await num(o); const k = C.fromUtf8(await rd(o + 4, n)); o += 4 + n;
    n = await num(o); const ct = await rd(o + 4, n); o += 4 + n; if (ct.length !== n) throw new Error('La copia está incompleta');
    await db.put('chunks', k, ct); const c = k.split('/')[0]; cids[c] ??= { s: 0, k: 0, at: Date.now() }; cids[c].s += n - 28; cids[c].k++; onp?.(o / file.size);
  }
  for (const c in cids) await db.put('cids', c, cids[c]);
  await db.put('meta', 'index', idx); await db.put('meta', 'header', header);
}
export async function adoptRemote(buf) { const { header } = readHeader(buf); await db.clear(); await db.put('meta', 'header', header); return header; }

// ---- Vincular otro dispositivo: los datos de conexión viajan cifrados con la bóveda ----
export async function makeLink(v, conn) {
  const { kdf, id, rev, pw } = v.h;
  return C.b64(C.utf8(JSON.stringify([1, id, rev, kdf.salt, kdf.m, kdf.t, pw, C.b64(await C.seal(v.k.index, C.utf8(JSON.stringify(conn)), 'enlace:' + id))])));
}
export function parseLink(s) {
  try { const [v, id, rev, salt, m, t, pw, conn] = JSON.parse(C.fromUtf8(C.unb64(s))); if (v !== 1) throw 0; return { header: { v: 1, id, rev, kdf: { m, t, p: 1, salt }, pw, rec: '' }, conn }; }
  catch { throw new Error('El código de vinculación no es válido'); }
}
export async function useLink(link, password) {
  const master = await C.unwrapPassword(link.header, password), k = await C.keyring(master, link.header.id);
  const conn = JSON.parse(C.fromUtf8(await C.open(k.index, C.unb64(link.conn), 'enlace:' + link.header.id)));
  await db.clear(); await db.put('meta', 'header', { ...link.header, rev: 1 }); // la cabecera completa llega con la primera sincronización
  const v = new Vault({ ...link.header, rev: 1 }, k); v.nodes = {}; v.prefs = { m: 0 }; await v.secret('telegram', conn);
  return { vault: v, conn };
}
