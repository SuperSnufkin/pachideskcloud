import { h, icon, appIcon, fileIcon, menubar, btn, toast, sheet, guard, ask, modal, confirmBox, openWin, closeWin, small, size, save, wins } from './ui.js';
import { kind, isPhoto, isRaw, viewable, makeThumb, videoThumb } from './media.js';
import { editor, runApp } from './more.js';
import { readArchive, writeZip, cleanPath, isArchive } from './zip.js';
import { makeLink } from './vault.js';
import qrcode from 'qrcode-generator';
import { develop, contact, batch, draw as sketch } from './studio.js';
import { pdf, spread, code, isCode } from './office.js';
import { shareFiles } from './share.js';
import * as bio from './bio.js';
import * as db from './db.js';

export let V; export const setVault = v => { V = v; };
const coarse = () => matchMedia('(pointer: coarse)').matches;
const when = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
export const byName = (a, b) => (a.t === b.t ? a.n.localeCompare(b.n, 'es', { numeric: true }) : a.t === 'd' ? -1 : 1);
export const live = (win, f) => { const g = () => { if (!win.el.isConnected) return V.removeEventListener('change', g); f(); }; V.addEventListener('change', g); };
export const inFolder = name => V.list('').find(n => n.t === 'd' && n.n === name)?.id || '';
const KI = { app: 'grid', zip: 'zip', image: 'image', raw: 'image', audio: 'music', video: 'video', text: 'text', file: 'file' };

// Miniaturas: se cargan al aparecer en pantalla.
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); e.target._load(); } }), { rootMargin: '200px' });
let thumbQ = Promise.resolve();
export function thumbEl(n) {
  const el = h('span.th', {}, fileIcon(kind(n))); const vid = kind(n) === 'video'; if (!isPhoto(n) && !vid) return el;
  el._load = async () => {
    let b = await V.thumb(n.cid).catch(() => null);
    if (!b && await V.isLocal(n)) b = await (thumbQ = thumbQ.catch(() => {}).then(async () => { const t = await (vid ? videoThumb(await V.read(n.id)) : makeThumb(n, await V.read(n.id))); await V.setThumb(n.cid, t); return t; })).catch(() => null);
    if (!b) return; const u = URL.createObjectURL(b); el.replaceChildren(h('img', { src: u, alt: '', onload: () => URL.revokeObjectURL(u) })); if (isRaw(n) || vid) el.append(h('b', {}, vid ? '▶' : 'RAW'));
  }; seen.observe(el); return el;
}

export async function importFiles(files, p) {
  files = [...files]; if (!files.length) return []; const made = []; const bar = h('i'), txt = h('span'), box = h('div.prog', {}, txt, h('div', {}, bar)); document.body.append(box); let ok = 0;
  await V.batch(async () => { for (const [i, f] of files.entries()) {
    txt.textContent = `Cifrando ${f.name} · ${i + 1} de ${files.length}`; bar.style.width = '0';
    try { const n = await V.addFile(p, f.name, f, f.type, x => { bar.style.width = x * 100 + '%'; }); ok++; made.push(n); if (isPhoto(n) || kind(n) === 'video') await (isPhoto(n) ? makeThumb(n, f) : videoThumb(f)).then(t => V.setThumb(n.cid, t)).then(() => V.emit('change')).catch(() => {}); }
    catch (e) { toast(`${f.name}: ${e.message}`, true); }
  } });
  box.remove(); if (ok) toast(ok === 1 ? 'Archivo guardado y cifrado' : `${ok} archivos guardados y cifrados`); navigator.storage?.persist?.(); return made;
}

// ---- Acciones sobre archivos, iguales en todas las apps ----
let clip = null; // elementos copiados o cortados
const count = k => k === 1 ? '1 elemento' : k + ' elementos';
export const take = (ids, cut) => { clip = { ids: [...ids], cut }; V.emit('change'); toast(`${count(ids.length)} para ${cut ? 'mover' : 'copiar'}. En Archivos, abre la carpeta de destino y toca Pegar`); };
export const remove = guard(async ids => { ids = [...ids]; await V.toTrash(ids); toast(`${count(ids.length)} en la papelera`, false, { label: 'Deshacer', on: guard(() => V.restore(ids)) }); });
const working = (t, f) => async (...a) => { const tx = h('span', {}, t), bar = h('i'), box = h('div.prog', {}, tx, h('div', {}, bar)); document.body.append(box); try { return await f((x, s) => { bar.style.width = x * 100 + '%'; if (s) tx.textContent = s; }, ...a); } finally { box.remove(); } };
export const compress = guard(async ids => {
  const ns = [...ids].map(i => V.nodes[i]), p = ns[0].p, name = await ask('Comprimir en ZIP', (ns.length === 1 ? ns[0].n.replace(/(.)\.[^.]+$/, '$1') : V.nodes[p]?.n || 'Archivos') + '.zip'); if (!name) return;
  await working('Comprimiendo…', async say => {
    const items = [], walk = (n, pre) => { if (n.t === 'd') { items.push({ path: pre + n.n + '/', date: n.c }); V.list(n.id).forEach(k => walk(k, pre + n.n + '/')); } else items.push({ path: pre + n.n, date: n.c, blob: () => V.read(n.id) }); }; ns.forEach(n => walk(n, ''));
    const z = await writeZip(items, x => say(x * .95)); const f = await V.addFile(p, /\.zip$/i.test(name) ? name : name + '.zip', z, 'application/zip'); toast(`Creado ${f.n} · ${size(f.s)}`);
  })();
});
export const extract = guard(async (id, into) => {
  const n = V.nodes[id], dest = into ?? n.p;
  return working('Descomprimiendo ' + n.n, async say => {
    const list = await readArchive(n.n, await V.read(id)), total = list.reduce((a, e) => a + e.size, 0), est = await navigator.storage?.estimate?.().catch(() => null);
    if (!list.length) throw new Error('El archivo está vacío'); if (list.some(e => e.locked)) throw new Error('El ZIP tiene contraseña y todavía no se puede abrir aquí'); if (list.length > 20000) throw new Error('El ZIP tiene demasiados archivos'); if (est && total > est.quota - est.usage) throw new Error(`Descomprimido ocupa ${size(total)} y no cabe en este dispositivo`);
    const tops = new Set(list.map(e => cleanPath(e.path)[0])), one = tops.size === 1 && list.some(e => cleanPath(e.path).length > 1), base = n.n.replace(/\.(zip|tar\.gz|tgz|tar|gz)$/i, ''); let root;
    await V.batch(async () => {
      root = await V.mkdir(dest, one ? [...tops][0] : base); const dirs = new Map([['', root.id]]);
      const dir = async ps => { const k = ps.join('/'); if (!dirs.has(k)) { const up = await dir(ps.slice(0, -1)); dirs.set(k, (await V.mkdir(up, ps.at(-1))).id); } return dirs.get(k); };
      try { for (const [i, e] of list.entries()) { const ps = cleanPath(e.path).slice(one ? 1 : 0); if (!ps.length) continue; say(i / list.length, `Descomprimiendo ${i + 1} de ${list.length}`); if (e.dir) { await dir(ps); continue; } const b = await e.blob(), nm = ps.pop(); await V.addFile(await dir(ps), nm, b, mimeOf(nm)); } }
      catch (e) { await V.destroy([root.id]); throw e; }
    });
    toast(`Listo: carpeta ${root.n} con ${list.filter(e => !e.dir).length} archivos`); return root;
  })();
});
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac', txt: 'text/plain', md: 'text/markdown', html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', pdf: 'application/pdf', wasm: 'application/wasm' };
const mimeOf = n => MIME[n.split('.').pop().toLowerCase()] || '';
export function itemMenu(n) {
  const f = n.t === 'f', k = f && kind(n), pic = f && isPhoto(n);
  sheet(n.n, [f && { ic: 'file', label: 'Abrir', on: () => openFile(n) }, k === 'raw' && { ic: 'tune', label: 'Revelar RAW', on: () => develop(n) }, pic && { ic: 'tune', label: 'Editar foto', on: () => editor(n) }, pic && { ic: 'edit', label: 'Dibujar encima', on: () => sketch(n) }, k === 'app' && { ic: 'text', label: 'Editar código', on: () => code(n) }, k === 'sheet' && { ic: 'text', label: 'Abrir como texto', on: () => note(n.id) },
    { ic: 'star', label: n.fav ? 'Quitar estrella' : 'Marcar con estrella', on: () => star([n.id], !n.fav) }, { ic: 'tag', label: 'Etiquetas…', on: () => tagBox([n.id]) }, pic && { ic: 'album', label: 'Agregar a álbum…', on: () => toAlbum([n.id]) }, f && { ic: 'share', label: 'Compartir con enlace', on: () => shareFiles([n]) }, '-', k === 'zip' && { ic: 'zip', label: 'Descomprimir', on: () => extract(n.id) },
    { ic: 'edit', label: 'Renombrar', on: guard(async () => { const t = await ask('Renombrar', n.n); if (t) await V.rename(n.id, t); }) }, { ic: 'copy', label: 'Copiar', on: () => take([n.id], false) }, { ic: 'cut', label: 'Cortar', on: () => take([n.id], true) }, { ic: 'move', label: 'Mover a…', on: guard(async () => { const d = await chooseFolder([n.id]); if (d) await V.move([n.id], d.p); }) },
    k !== 'zip' && { ic: 'zip', label: 'Comprimir en ZIP', on: () => compress([n.id]) }, f && { ic: 'download', label: 'Descargar', on: guard(async () => save(await fetchFile(n), n.n)) }, { ic: 'trash', label: 'Eliminar', danger: true, on: () => remove([n.id]) }]);
}
// ---- Estrellas, etiquetas y álbumes ----
export const star = guard(async (ids, on) => { await V.setMeta(ids, { fav: on ? 1 : undefined }); });
export const tagBox = guard(async ids => {
  const cur = new Set(ids.flatMap(i => V.nodes[i].tags || [])), i = h('input.in', { placeholder: 'boda, 35mm, cliente', autocomplete: 'off', value: ids.length === 1 ? [...cur].join(', ') : '' }), all = V.tags(), chips = h('div.chips', {}, all.slice(0, 30).map(t => h('button.t', { type: 'button', onclick: () => { const v = i.value.split(',').map(x => x.trim()).filter(Boolean); i.value = (v.includes(t) ? v.filter(x => x !== t) : [...v, t]).join(', '); } }, t)));
  if (!await modal('Etiquetas', [h('label', {}, ids.length > 1 ? `Agregar a ${ids.length} elementos (separa con comas)` : 'Separa con comas', i), chips], [{ label: 'Cancelar' }, { label: 'Guardar', value: () => true }])) return; const v = [...new Set(i.value.split(',').map(x => x.trim().replace(/^#/, '').slice(0, 40)).filter(Boolean))];
  if (ids.length === 1) await V.setMeta(ids, { tags: v.length ? v : undefined }); else await V.batch(async () => { for (const id of ids) await V.setMeta([id], { tags: [...new Set([...(V.nodes[id].tags || []), ...v])] }); });
});
export const toAlbum = guard(async ids => {
  const al = V.recs('album').sort((a, b) => a.d.n.localeCompare(b.d.n, 'es')), s = h('select.in', {}, h('option', { value: '' }, 'Álbum nuevo'), al.map(a => h('option', { value: a.id }, a.d.n))), i = h('input.in', { placeholder: 'Nombre del álbum nuevo', autocomplete: 'off' }); if (al.length) s.value = al[0].id; const up = () => { i.hidden = !!s.value; }; s.onchange = up; up();
  if (!await modal('Agregar a álbum', [h('label', {}, 'Álbum', s), i], [{ label: 'Cancelar' }, { label: 'Agregar', value: () => true }])) return; const a = V.nodes[s.value], n = a ? a.d.n : i.value.trim(); if (!n) throw new Error('Escribe el nombre del álbum'); await V.putRec('album', { n, ids: [...new Set([...(a?.d.ids || []), ...ids])] }, a?.id); toast(`${count(ids.length)} en el álbum ${n}. Las fotos siguen en su carpeta`);
});
export const withMenu = (el, n) => h('div.wm', {}, el, h('button.dots', { type: 'button', 'aria-label': 'Opciones de ' + n.n, onclick: () => itemMenu(n) }, icon('dots', 20)));

export const pick = (accept, cb) => { const i = h('input', { type: 'file', multiple: true, accept }); i.onchange = () => cb(i.files); i.click(); };
export async function fetchFile(n) { const t = h('div.prog', {}, h('span', {}, 'Abriendo ' + n.n), h('div', {}, h('i'))); const k = setTimeout(() => document.body.append(t), 250); try { return await V.read(n.id, x => { t.querySelector('i').style.width = x * 100 + '%'; }); } finally { clearTimeout(k); t.remove(); } }

export const openFile = guard(async n => {
  const k = kind(n);
  if (k === 'image' || k === 'raw') return photoViewer(n, V.list(n.p).filter(isPhoto).sort(byName));
  if (k === 'audio') return music(n.id); if (k === 'pdf') return pdf(n); if (k === 'sheet') return spread(n); if (isCode(n) && k !== 'app' && n.s < 3e6) return code(n); if (k === 'text' && n.s < 2e6) return note(n.id); if (k === 'video') return video(n); if (k === 'app') return runApp(n);
  if (k === 'zip') { if (await confirmBox(n.n, `Se creará una carpeta con su contenido (${size(n.s)} comprimido).`, 'Descomprimir')) await extract(n.id); return; }
  if (/\.(rar|7z)$/i.test(n.n)) throw new Error('RAR y 7z todavía no se pueden abrir aquí. Sí ZIP, TAR y GZ');
  if (await confirmBox(n.n, `Este tipo de archivo no se puede abrir aquí todavía. Puedes descargarlo (${size(n.s)}).`, 'Descargar')) save(await fetchFile(n), n.n);
});
async function chooseFolder(skip) {
  const opts = [['', 'Carpeta personal']], walk = (p, d) => V.list(p).filter(n => n.t === 'd' && !skip.includes(n.id)).sort(byName).forEach(n => { opts.push([n.id, ' '.repeat(d * 3) + n.n]); walk(n.id, d + 1); }); walk('', 1);
  const s = h('select.in', {}, opts.map(o => h('option', { value: o[0] }, o[1]))); return modal('Mover a', [h('label', {}, 'Carpeta', s)], [{ label: 'Cancelar' }, { label: 'Mover', value: () => ({ p: s.value }) }]);
}

const DT = 'application/x-ycd', dropIn = (e, p) => { const d = e.dataTransfer.getData(DT); if (!d) return false; guard(() => V.move(JSON.parse(d), p))(); return true; };

// ---- Archivos ----
const alive = f => Object.values(V.nodes).filter(n => (n.t === 'f' || n.t === 'd') && !n.x && f(n) && V.live(n)), starred = () => alive(n => n.fav), tagged = t => alive(n => n.tags?.includes(t));
export function files(start = '', trashMode = false) {
  const virt = () => cwd === '★' || cwd[0] === '#', here = () => virt() ? '' : cwd; let cwd = start, sel = new Set(), picking = false; const crumbs = h('nav.crumbs'), list = h('div.files'), acts = h('div.acts'), foot = h('footer.foot'), side = h('aside.places', { 'aria-label': 'Lugares' });
  const setView = guard(async (k, v) => { await V.setPref(k, v); draw(); });
  const bar = menubar([
    ['Archivo', () => [{ ic: 'newfolder', label: 'Nueva carpeta', off: trashMode, on: () => mk() }, { ic: 'text', label: 'Nueva nota', off: trashMode, on: () => note(null, here()) }, { ic: 'upload', label: 'Subir archivos', off: trashMode, on: () => pick('', f => importFiles(f, here())) }, '-', { ic: 'close', label: 'Cerrar ventana', on: () => closeWin(win) }]],
    ['Editar', () => [{ ic: 'copy', label: 'Copiar', off: trashMode || !sel.size, on: () => grab(false) }, { ic: 'cut', label: 'Cortar', off: trashMode || !sel.size, on: () => grab(true) }, { ic: 'paste', label: 'Pegar', off: trashMode || !clip, on: () => paste() }, '-', { ic: 'select', label: 'Seleccionar todo', on: () => { items().forEach(n => sel.add(n.id)); mark(); } }, !trashMode && { ic: 'trash', label: 'Eliminar', danger: true, off: !sel.size, on: () => { const i = [...sel]; clear(); remove(i); } }]],
    ['Ver', () => [{ ic: 'grid', label: 'Iconos', on: () => setView('fview', 'iconos') }, { ic: 'list', label: 'Lista detallada', on: () => setView('fview', 'lista') }, '-', ...[['nombre', 'nombre'], ['fecha', 'fecha'], ['tamaño', 'tamaño']].map(([v, t]) => ({ ic: (V.prefs.fsort || 'nombre') === v ? 'check' : '', label: 'Ordenar por ' + t, on: () => setView('fsort', v) }))]],
    ['Ir', () => [{ ic: 'up', label: 'Subir un nivel', off: !cwd, on: () => go(V.nodes[cwd]?.p || '') }, { ic: 'home', label: 'Carpeta personal', on: () => trashMode ? files() : go('') }, '-', ...V.list('').filter(n => n.t === 'd').sort(byName).slice(0, 9).map(n => ({ ic: 'folder', label: n.n, on: () => trashMode ? files(n.id) : go(n.id) }))]],
  ]);
  const mk = guard(async () => { const n = await ask('Nueva carpeta', 'Carpeta'); if (n) await V.mkdir(here(), n); });
  const go = p => { cwd = p; sel.clear(); picking = false; draw(); };
  const body = h('div.app', { onkeydown: e => { if (trashMode || !(e.ctrlKey || e.metaKey) || e.target.matches('input,textarea')) return; const k = e.key.toLowerCase(); if ((k === 'c' || k === 'x') && sel.size) { e.preventDefault(); grab(k === 'x'); body.focus(); } if (k === 'v' && clip) { e.preventDefault(); paste(); } if (k === 'a') { e.preventDefault(); items().forEach(n => sel.add(n.id)); mark(); } }, tabIndex: -1, ondragover: e => { if (!trashMode) e.preventDefault(); }, ondrop: e => { e.preventDefault(); e.stopPropagation(); if (!trashMode && !dropIn(e, here())) importFiles(e.dataTransfer.files, here()); } }, bar, h('div.tools', {}, btn('up', 'Subir un nivel', () => { if (cwd) go(V.nodes[cwd]?.p || ''); }, { cls: 'upb' }), crumbs, acts), h('div.fmain', {}, side, list), foot);
  const items = () => { const s = V.prefs.fsort || 'nombre'; return (trashMode ? V.trash() : cwd === '★' ? starred() : cwd[0] === '#' ? tagged(cwd.slice(1)) : V.list(cwd)).sort((a, b) => s === 'nombre' || a.t !== b.t ? byName(a, b) : s === 'fecha' ? b.m - a.m : (b.s || 0) - (a.s || 0)); };
  const picked = () => [...sel].map(i => V.nodes[i]).filter(Boolean);
  const grab = cut => { const ids = [...sel]; sel.clear(); picking = false; take(ids, cut); draw(); };
  const paste = guard(async () => { if (!clip) return; const ids = clip.ids.filter(i => V.nodes[i] && !V.nodes[i].x); if (clip.cut) { await V.move(ids, here()); clip = null; } else await V.copy(ids, here()); draw(); }), clear = () => { sel.clear(); picking = false; draw(); };
  function actions() {
    const s = picked(), one = s.length === 1 && s[0], a = [];
    if (trashMode) { if (s.length) a.push(btn('restore', 'Restaurar', guard(async () => { await V.restore([...sel]); sel.clear(); draw(); }), { text: 1 })); if (items().length) a.push(btn('trash', s.length ? 'Borrar' : 'Vaciar', guard(async () => { const ids = s.length ? [...sel] : items().map(n => n.id); if (await confirmBox('Borrar para siempre', `Se borrarán ${ids.length} elementos. No se puede deshacer.`, 'Borrar', true)) { await V.destroy(ids); sel.clear(); draw(); } }), { text: 1 })); }
    else if (s.length) {
      if (one) a.push(btn('edit', 'Renombrar', guard(async () => { const n = await ask('Renombrar', one.n); if (n) await V.rename(one.id, n); })));
      if (one && isPhoto(one)) a.push(btn('tune', 'Editar foto', () => editor(one)));
      a.push(btn('more', 'Más acciones', () => { const ids = [...sel]; sheet(count(ids.length), [{ ic: 'star', label: 'Marcar con estrella', on: () => star(ids, true) }, { ic: 'tag', label: 'Etiquetas…', on: () => tagBox(ids) }, { ic: 'share', label: 'Compartir con enlace', on: () => shareFiles(s) }, s.every(isPhoto) && { ic: 'album', label: 'Agregar a álbum…', on: () => toAlbum(ids) }]); }));
      a.push(btn('copy', 'Copiar', () => grab(false)), btn('cut', 'Cortar', () => grab(true)), btn('zip', 'Comprimir en ZIP', () => { const i = [...sel]; clear(); compress(i); }));
      a.push(btn('move', 'Mover', guard(async () => { const d = await chooseFolder([...sel]); if (d) { await V.move([...sel], d.p); sel.clear(); draw(); } })));
      if (s.every(n => n.t === 'f')) a.push(btn('download', 'Descargar', guard(async () => { for (const n of s) save(await fetchFile(n), n.n); })));
      a.push(btn('trash', 'Eliminar', () => { const i = [...sel]; clear(); remove(i); }, { text: 1, cls: 'del' }), btn('close', 'Quitar selección', clear));
    } else if (picking) a.push(h('small', {}, 'Toca los elementos'), btn('close', 'Cancelar', clear)); else a.push(items().length > 0 && btn('select', 'Seleccionar', () => { picking = true; mark(); }), clip && btn('paste', 'Pegar', paste, { text: 1 }), btn(V.prefs.fview === 'lista' ? 'grid' : 'list', V.prefs.fview === 'lista' ? 'Ver iconos' : 'Ver lista', () => setView('fview', V.prefs.fview === 'lista' ? 'iconos' : 'lista')), btn('newfolder', 'Nueva carpeta', mk), btn('text', 'Nueva nota', () => note(null, here())), btn('upload', 'Subir', () => pick('', f => importFiles(f, here())), { text: 1, cls: 'pri' }));
    acts.replaceChildren(...a.filter(Boolean));
  }
  function mark() { [...list.children].forEach(e => e.classList?.toggle('sel', sel.has(e.dataset.id))); actions(); const s = picked(); foot.textContent = s.length ? `${s.length} seleccionados · ${size(s.reduce((a, n) => a + (n.s || 0), 0))}` : trashMode ? `${items().length} elementos` : `${items().length} elementos · bóveda: ${size(V.usage())}`; }
  function draw() {
    if (cwd && !virt() && !V.live(V.nodes[cwd])) cwd = ''; list.classList.toggle('lst', V.prefs.fview === 'lista');
    const pl = (ic, t, on, act, p) => h('button' + (act ? '.on' : ''), { type: 'button', onclick: on, ondragover: e => { if (p != null) e.preventDefault(); }, ondrop: e => { if (p != null && dropIn(e, p)) { e.preventDefault(); e.stopPropagation(); } } }, icon(ic, 17), h('span', {}, t)), use = V.usage(), KF = { Documentos: 'text', Fotos: 'image', Música: 'music', Videos: 'video', Apps: 'grid' };
    side.replaceChildren(...[h('h3', {}, 'Lugares'), pl('home', 'Carpeta personal', () => trashMode ? files() : go(''), !trashMode && !cwd, ''), ...V.list('').filter(n => n.t === 'd').sort(byName).slice(0, 12).map(n => pl(KF[n.n] || 'folder', n.n, () => trashMode ? files(n.id) : go(n.id), cwd === n.id, n.id)), starred().length > 0 && pl('star', 'Con estrella', () => trashMode ? files('★') : go('★'), cwd === '★'), ...V.tags().slice(0, 12).map(t => pl('tag', t, () => trashMode ? files('#' + t) : go('#' + t), cwd === '#' + t)), pl('trash', 'Papelera', () => files('', true), trashMode), h('h3', {}, 'Dispositivos'), h('div.disk', {}, icon(V.remote ? 'cloud' : 'device', 17), h('span', {}, V.remote ? 'Telegram' : 'Este dispositivo'), h('small', {}, size(use) + ' usados'))].filter(Boolean));
    crumbs.replaceChildren(...(trashMode ? [h('span', {}, 'Papelera')] : [h('button', { type: 'button', onclick: () => go('') }, 'Inicio'), ...(virt() ? [icon('fwd', 12), h('span', {}, cwd === '★' ? 'Con estrella' : cwd)] : []), ...V.path(cwd).flatMap(n => [icon('fwd', 12), h('button', { type: 'button', onclick: () => go(n.id) }, n.n)])]));
    const its = items(); for (const i of sel) if (!its.some(n => n.id === i)) sel.delete(i);
    list.replaceChildren(...its.map(n => {
      let hold, held; const tog = add => { if (!add) sel.clear(); sel.has(n.id) && add ? sel.delete(n.id) : sel.add(n.id); mark(); }, openIt = () => { if (trashMode) return tog(true); n.t === 'd' ? go(n.id) : openFile(n); };
      const el = h('button.f', { type: 'button', title: n.n, draggable: !coarse() && !trashMode, ondragstart: e => { if (!sel.has(n.id)) tog(false); e.dataTransfer.setData(DT, JSON.stringify([...sel])); }, ondrop: e => { if (n.t === 'd' && dropIn(e, n.id)) { e.preventDefault(); e.stopPropagation(); } }, onclick: e => { if (held) { held = false; return; } if (picking) return tog(true); if (coarse()) sel.size ? tog(true) : openIt(); else tog(e.ctrlKey || e.metaKey || e.shiftKey); }, ondblclick: () => { if (!coarse()) openIt(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); openIt(); } if (e.key === 'Delete' && !trashMode) { remove([n.id]); } },
        onpointerdown: () => { if (coarse()) hold = setTimeout(() => { held = true; tog(true); navigator.vibrate?.(15); }, 450); }, onpointerup: () => clearTimeout(hold), onpointercancel: () => clearTimeout(hold), onpointerleave: () => clearTimeout(hold), oncontextmenu: e => { e.preventDefault(); if (!coarse() && !trashMode) { tog(false); itemMenu(n); } } },
        n.t === 'd' ? h('span.th', {}, fileIcon('dir', 62)) : thumbEl(n), n.fav ? h('i.fav', { 'aria-label': 'Con estrella' }, '★') : '', h('span.fn', {}, n.n), h('small', {}, n.t === 'd' ? `${V.list(n.id).length} elementos` : size(n.s)), h('small.fd', {}, when(n.m)));
      const box = trashMode ? h('div.wm', {}, el) : withMenu(el, n); box.dataset.id = n.id; return box;
    }));
    if (!its.length) list.append(h('p.empty', {}, trashMode ? 'La papelera está vacía.' : coarse() ? 'Carpeta vacía. Toca Subir para guardar algo.' : 'Carpeta vacía. Arrastra archivos aquí o usa Subir.')); mark();
  }
  const win = openWin({ key: trashMode ? 'trash' : null, title: trashMode ? 'Papelera' : 'Archivos', ic: trashMode ? 'trash' : 'files', w: 860, h: 530, body, onback: () => { if (sel.size || picking) { clear(); return true; } if (cwd) { go(V.nodes[cwd]?.p || ''); return true; } } });
  live(win, draw); draw(); return win;
}

// ---- Notas ----
export function notes() {
  const list = h('div.nlist'), find = h('input.nname', { placeholder: 'Buscar notas', 'aria-label': 'Buscar notas', oninput: () => draw() }), body = h('div.app', {}, h('div.tools', {}, find, h('div.acts', {}, btn('plus', 'Nueva nota', () => note(null), { text: 1, cls: 'pri' }))), list);
  const draw = () => { const q = find.value.trim().toLowerCase(), a = V.files(n => kind(n) === 'text' && !isCode(n) && n.n !== 'Tareas.md' && n.n.toLowerCase().includes(q)).sort((x, y) => y.m - x.m); list.replaceChildren(...a.map(n => withMenu(h('button.nrow', { type: 'button', onclick: () => note(n.id) }, icon('text'), h('span', {}, n.n.replace(/\.(md|txt)$/, '')), h('small', {}, when(n.m))), n))); if (!a.length) list.append(h('p.empty', {}, q ? 'Ninguna nota tiene ese título.' : 'Aún no hay notas. Se guardan como archivos de texto en tu carpeta Documentos.')); };
  const win = openWin({ key: 'notes', title: 'Notas', ic: 'notes', w: 520, h: 460, body }); live(win, draw); draw();
}
export const note = guard(async (id, folder) => {
  if (id && wins.some(w => w.key === 'n:' + id)) return openWin({ key: 'n:' + id });
  let txt = id ? await (await fetchFile(V.nodes[id])).text() : '', cid = id && V.nodes[id].cid, t, busy = Promise.resolve(), dirty = false, saving = false;
  const ta = h('textarea.note', { value: txt, spellcheck: true, placeholder: 'Escribe aquí…', 'aria-label': 'Texto de la nota' }), st = h('span'), nm = h('input.nname', { value: id ? V.nodes[id].n : '', placeholder: 'Título', 'aria-label': 'Título' });
  const write = () => (busy = busy.catch(() => {}).then(guard(async () => {
    clearTimeout(t); if (!dirty) return; dirty = false; saving = true; try { const b = new Blob([ta.value], { type: 'text/plain' });
    let name = nm.value.trim() || ta.value.trim().split('\n')[0].slice(0, 40).replace(/[\\/:*?"<>|#]/g, '').trim() || 'Nota'; if (!/\.[a-z0-9]{1,5}$/i.test(name)) name += '.md';
    if (!id) { const p = folder ?? V.list('').find(n => n.t === 'd' && n.n === 'Documentos')?.id ?? ''; const n = await V.addFile(p, name, b, 'text/markdown'); id = n.id; win.key = 'n:' + id; }
    else { if (ta.value !== txt) await V.overwrite(id, b); if (nm.value.trim() && name !== V.nodes[id].n) await V.rename(id, name); }
    txt = ta.value; cid = V.nodes[id].cid; nm.value = V.nodes[id].n; win.setTitle(V.nodes[id].n); st.textContent = 'Guardada y cifrada'; } catch (e) { dirty = true; st.textContent = 'No se pudo guardar'; throw e; } finally { saving = false; }
  })));
  const touch = () => { dirty = true; st.textContent = 'Editando…'; clearTimeout(t); t = setTimeout(write, 1200); }; ta.oninput = nm.oninput = touch;
  const win = openWin({ key: id ? 'n:' + id : null, title: id ? V.nodes[id].n : 'Nota nueva', ic: 'notes', w: 600, h: 460, body: h('div.app', {}, h('div.tools', {}, nm), ta, h('footer.foot', {}, st)), onclose: async () => { await write(); return !dirty; } });
  win.flush = write;
  live(win, guard(async () => { const n = id && V.nodes[id]; if (!n || dirty || saving || n.x || n.cid === cid) return; cid = n.cid; txt = await (await V.read(id)).text(); if (!dirty) { ta.value = txt; st.textContent = 'Actualizada desde otro dispositivo'; } }));
  if (!id) ta.focus();
});

// ---- Fotos ----
export function photos() {
  let sel = new Set(), picking = false, last, fil = ''; const chips = h('div.chips.fch'); const grid = h('div.pgrid'), tt = h('strong', {}, 'Fotos'), acts = h('div.acts'), body = h('div.app', {}, h('div.tools', {}, tt, acts), chips, grid), all = () => { const al = fil[0] === '@' && V.nodes[fil.slice(1)], in2 = al && new Set(al.d?.ids); return V.files(n => isPhoto(n) && (!fil || (fil === '★' ? n.fav : al ? in2.has(n.id) : n.tags?.includes(fil.slice(1))))).sort((x, y) => y.c - x.c); };
  const clear = () => { sel.clear(); picking = false; mark(); }, tog = id => { sel.has(id) ? sel.delete(id) : sel.add(id); picking = true; mark(); };
  const add = () => pick('image/*,.nef,.nrw,.cr2,.cr3,.arw,.raf,.orf,.rw2,.dng,.pef', f => importFiles(f, inFolder('Fotos')));
  function mark() {
    tt.textContent = picking ? `${sel.size} seleccionadas` : 'Fotos'; [...grid.children].forEach(e => { e.classList.toggle('sel', sel.has(e.dataset.id)); if (e.dataset.id) e.setAttribute('aria-pressed', String(sel.has(e.dataset.id))); });
    acts.replaceChildren(...(picking ? [sel.size > 0 && btn('download', 'Descargar', guard(async () => { for (const i of sel) save(await fetchFile(V.nodes[i]), V.nodes[i].n); })), sel.size > 0 && btn('more', 'Más acciones', () => { const ids = [...sel], ns = ids.map(i => V.nodes[i]), al = fil[0] === '@' && V.nodes[fil.slice(1)]; sheet(`${ids.length} fotos`, [{ ic: 'star', label: 'Marcar con estrella', on: () => star(ids, true) }, { ic: 'tag', label: 'Etiquetas…', on: () => tagBox(ids) }, { ic: 'album', label: 'Agregar a álbum…', on: () => toAlbum(ids) }, al && { ic: 'close', label: 'Quitar de este álbum', on: guard(() => V.putRec('album', { ...al.d, ids: al.d.ids.filter(x => !ids.includes(x)) }, al.id)) }, '-', { ic: 'grid', label: 'Hoja de contacto', on: () => contact(ns) }, { ic: 'tune', label: 'Tamaño y marca de agua', on: () => batch(ns) }, { ic: 'zip', label: 'Comprimir en ZIP', on: () => compress(ids) }, { ic: 'share', label: 'Compartir con enlace', on: () => shareFiles(ns) }]); }), sel.size > 0 && btn('trash', 'Eliminar', () => { const i = [...sel]; clear(); remove(i); }, { text: 1, cls: 'del' }), btn('close', 'Cancelar', clear)] : [grid.querySelector('.ph') && btn('select', 'Seleccionar', () => { picking = true; mark(); }, { text: 1 }), btn('upload', 'Agregar', add, { text: 1, cls: 'pri' })]).filter(Boolean));
  }
  const bar = () => {
    const al = V.recs('album').sort((x, y) => x.d.n.localeCompare(y.d.n, 'es')), tg = [...new Set(V.files(isPhoto).flatMap(n => n.tags || []))].sort(), any = V.files(n => isPhoto(n) && n.fav).length; if (fil && !(fil === '★' ? any : fil[0] === '@' ? al.some(x => '@' + x.id === fil) : tg.includes(fil.slice(1)))) fil = '';
    const c = (v, t, m) => h('button.t' + (fil === v ? '.pri' : ''), { type: 'button', onclick: () => { fil = v; last = null; draw(); }, oncontextmenu: m }, t); chips.hidden = !any && !al.length && !tg.length; const cur = fil[0] === '@' && V.nodes[fil.slice(1)];
    chips.replaceChildren(...[c('', 'Todas'), any > 0 && c('★', '★'), ...al.map(x => c('@' + x.id, x.d.n)), ...tg.map(t => c('#' + t, '#' + t)), cur && h('button.t', { type: 'button', onclick: () => sheet(cur.d.n, [{ ic: 'edit', label: 'Renombrar álbum', on: guard(async () => { const t = await ask('Renombrar álbum', cur.d.n); if (t) await V.putRec('album', { ...cur.d, n: t }, cur.id); }) }, { ic: 'trash', label: 'Eliminar álbum', danger: true, on: guard(async () => { if (await confirmBox('Eliminar álbum', 'Las fotos no se borran.', 'Eliminar', true)) await V.delRec(cur.id); }) }]) }, 'Álbum ⋯')].filter(Boolean));
  };
  const draw = () => {
    bar();
    const a = all(), k = a.map(n => n.cid + n.n + n.id + (n.fav || '')).join(); for (const i of sel) if (!a.some(n => n.id === i)) sel.delete(i); if (k === last && !grid.querySelector('.th:not(:has(img))')) return; last = k;
    grid.replaceChildren(...a.map(n => { let hold, held; const e = h('button.ph', { type: 'button', 'aria-label': n.n, onclick: () => { if (held) { held = false; return; } picking ? tog(n.id) : photoViewer(n, a); }, onpointerdown: v => { if (v.pointerType !== 'mouse') hold = setTimeout(() => { held = true; tog(n.id); navigator.vibrate?.(15); }, 450); }, onpointerup: () => clearTimeout(hold), onpointercancel: () => clearTimeout(hold), onpointerleave: () => clearTimeout(hold), oncontextmenu: v => { v.preventDefault(); if (!coarse()) itemMenu(n); } }, thumbEl(n), n.fav && h('i.fav', {}, '★')); e.dataset.id = n.id; return e; }));
    if (!a.length) grid.append(h('p.empty', {}, 'Aquí aparecen todas las fotos de la bóveda, también los RAW.')); mark();
  };
  const win = openWin({ key: 'photos', title: 'Fotos', ic: 'photos', w: 820, h: 560, body, onback: () => { if (picking) { clear(); return true; } } }); live(win, draw); draw();
}
function photoViewer(n, all) {
  let i = all.findIndex(x => x.id === n.id), url, zoom = 1, x = 0, y = 0, tok = 0; const img = h('img', { alt: '', draggable: false }), msg = h('p.vmsg'), cap = h('span.vcap');
  const place = () => { img.style.transform = `translate(${x}px,${y}px) scale(${zoom})`; }, setZ = z => { zoom = Math.max(1, Math.min(8, z)); if (zoom === 1) x = y = 0; place(); };
  const stage = h('div.stage', { onwheel: e => { e.preventDefault(); setZ(zoom * (e.deltaY < 0 ? 1.18 : .85)); }, ondblclick: () => setZ(zoom > 1 ? 1 : 2.5) }, img, msg), P = new Map(); let d0, z0, sx;
  stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); P.set(e.pointerId, e); sx = e.clientX; if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = zoom; sx = null; } };
  stage.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1 && zoom > 1) { x += e.clientX - p.clientX; y += e.clientY - p.clientY; place(); } P.set(e.pointerId, e); if (P.size === 2) { const [a, b] = [...P.values()]; setZ(z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d0); } };
  stage.onpointerup = stage.onpointercancel = e => { P.delete(e.pointerId); if (zoom === 1 && sx != null && Math.abs(e.clientX - sx) > 60) step(e.clientX < sx ? 1 : -1); sx = null; };
  const step = d => { if (all.length > 1) { i = (i + d + all.length) % all.length; show(); } };
  async function show() {
    const cur = all[i], t = ++tok; setZ(1); msg.textContent = 'Descifrando…'; cap.textContent = `${i + 1} de ${all.length} · ${isRaw(cur) ? (small() ? 'RAW · ' : 'vista previa del RAW · ') : ''}${size(cur.s)}`; win.setTitle(cur.n);
    try { const raw = await V.read(cur.id), b = await viewable(cur, raw); if (t !== tok) return; const u = URL.createObjectURL(b); img.src = u; await img.decode(); if (url) URL.revokeObjectURL(url); url = u; msg.textContent = ''; if (!(await V.thumb(cur.cid))) makeThumb(cur, raw).then(k => V.setThumb(cur.cid, k)).then(() => V.emit('change')).catch(() => {}); }
    catch (e) { if (t === tok) { img.removeAttribute('src'); msg.textContent = e.message; } }
  }
  const win = openWin({ title: n.n, ic: 'photos', w: 860, h: 600, onclose: () => { tok++; if (url) URL.revokeObjectURL(url); }, body: h('div.app.dark', { tabIndex: -1, onkeydown: e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); } }, stage, h('div.vbar', {}, btn('back', 'Anterior', () => step(-1)), cap, btn('more', 'Más acciones', () => itemMenu(V.nodes[all[i].id])), btn('tune', 'Editar', () => { closeWin(win); (isRaw(all[i]) ? develop : editor)(all[i]); }), btn('trash', 'Eliminar', () => { const id = all[i].id; all = all.filter(x => x.id !== id); remove([id]); if (!all.length) return closeWin(win); i %= all.length; show(); }), btn('wall', 'Usar como fondo', guard(async () => { await V.setPref('wall', all[i].id); toast('Fondo cambiado'); })), btn('download', 'Descargar', guard(async () => save(await V.read(all[i].id), all[i].n))), btn('fwd', 'Siguiente', () => step(1)))) });
  win.el.querySelector('.app').focus(); show();
}
const streams = new Map(); navigator.serviceWorker?.addEventListener('message', async e => { if (e.data?.ycd !== 'tramo') return; const n = V && V.nodes[streams.get(e.data.id)], p = e.ports[0]; if (!n || n.x) return p.postMessage(null); const { start, end } = e.data; if (start >= n.s) return p.postMessage({ size: n.s }); try { const b = await V.readRange(n.id, start, Math.min(end ?? n.s, start + 2097152, n.s)); p.postMessage({ buf: b.buffer, start, size: n.s, type: n.y || 'video/mp4' }, [b.buffer]); } catch (x) { toast(x.message, true); p.postMessage(null); } });
export const video = guard(async n => {
  const big = navigator.serviceWorker?.controller && (n.s > 2.4e7 || !await V.isLocal(n)), tok = crypto.randomUUID?.() || String(Math.random()); let u; if (big) { streams.set(tok, n.id); u = new URL('stream/' + tok, document.baseURI).href; } else u = URL.createObjectURL(await fetchFile(n)); // grande o en la nube: se descifra mientras se ve
  const v = h('video', { src: u, controls: true, autoplay: true, playsInline: true }); v.onerror = () => { if (v.isConnected) toast('Este navegador no puede reproducir el formato de este video', true); }; openWin({ title: n.n, ic: 'video', w: 860, h: 560, body: h('div.app.dark', {}, h('div.stage', {}, v)), onclose: () => { v.pause(); v.removeAttribute('src'); v.load(); if (big) { streams.delete(tok); V.trim(); } else URL.revokeObjectURL(u); } });
});

// ---- Música ----
const au = new Audio(); let cur = null, aurl, queue = [];
export function stopMusic() { au.pause(); au.removeAttribute('src'); if (aurl) URL.revokeObjectURL(aurl); cur = aurl = null; }
export function music(playId) {
  const list = h('div.nlist'), title = h('strong.ptitle', {}, 'Nada en reproducción'), pos = h('input.seek', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Posición' }), tm = h('small', {}, '0:00'), pp = btn('play', 'Reproducir', () => cur ? (au.paused ? au.play() : au.pause()) : queue[0] && play(queue[0].id));
  const f = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  const step = d => { const i = queue.findIndex(n => n.id === cur); if (queue.length) play(queue[(i + d + queue.length) % queue.length].id); };
  const play = guard(async id => { const n = V.nodes[id], b = await fetchFile(n); stopMusic(); cur = id; aurl = URL.createObjectURL(b); au.src = aurl; draw(); if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: n.n.replace(/\.[^.]+$/, ''), artist: 'PachiDeskCloud' }); navigator.mediaSession.setActionHandler('nexttrack', () => step(1)); navigator.mediaSession.setActionHandler('previoustrack', () => step(-1)); } await au.play(); });
  const st = () => { pp.replaceChildren(icon(au.paused ? 'play' : 'pause', 26)); pp.setAttribute('aria-label', au.paused ? 'Reproducir' : 'Pausar'); };
  au.onplay = au.onpause = st; au.onended = () => step(1); au.onerror = () => { if (cur) toast('Este navegador no puede reproducir ese formato', true); }; au.ontimeupdate = () => { if (!pos.matches(':active')) pos.value = au.duration ? au.currentTime / au.duration * 1000 : 0; tm.textContent = `${f(au.currentTime)} / ${f(au.duration)}`; }; pos.oninput = () => { if (au.duration) au.currentTime = pos.value / 1000 * au.duration; };
  const draw = () => { queue = V.files(n => kind(n) === 'audio').sort(byName); title.textContent = cur && V.nodes[cur]?.n ? V.nodes[cur].n.replace(/\.[^.]+$/, '') : 'Nada en reproducción'; list.replaceChildren(...queue.map(n => withMenu(h('button.nrow' + (n.id === cur ? '.on' : ''), { type: 'button', onclick: () => play(n.id) }, icon(n.id === cur ? 'play' : 'music'), h('span', {}, n.n.replace(/\.[^.]+$/, '')), h('small', {}, size(n.s))), n))); if (!queue.length) list.append(h('p.empty', {}, 'Agrega canciones y aparecerán aquí. La música sigue sonando al minimizar.')); st(); };
  const had = wins.some(w => w.key === 'music'), win = openWin({ key: 'music', title: 'Música', ic: 'music', w: 460, h: 520, onclose: stopMusic, body: h('div.app', {}, h('div.tools', {}, h('strong', {}, 'Música'), h('div.acts', {}, btn('upload', 'Agregar', () => pick('audio/*', x => importFiles(x, inFolder('Música'))), { text: 1, cls: 'pri' }))), list, h('div.player', {}, title, h('div.seekrow', {}, pos, tm), h('div.pbtns', {}, btn('prev', 'Anterior', () => step(-1)), pp, btn('next', 'Siguiente', () => step(1))))) });
  if (had) { win.play?.(playId); return; } win.play = id => id && play(id); live(win, draw); draw(); if (playId) play(playId);
}

// ---- Ajustes ----
export const PAPERS = [['ondas', 'Ondas'], ['cordillera', 'Cordillera'], ['cuarto', 'Cuarto oscuro']];
const pw2 = () => { const a = h('input.in', { type: 'password', required: true, minLength: 10, autocomplete: 'new-password' }), b = h('input.in', { type: 'password', required: true, autocomplete: 'new-password' }); return { a, b }; };
export const backupDue = async () => { const d = V.prefs.remind ?? 7; if (!d || !V.usage()) return false; const b = await V.secret('copia'), first = b?.at || Math.min(...Object.values(V.nodes).map(n => n.c || Infinity)); return Date.now() - first > d * 864e5; };
export const showRecovery = (rec, first) => modal('Tu clave de recuperación', [h('p', {}, 'Es la única forma de entrar si olvidas la contraseña. Anótala en papel o guárdala fuera de esta bóveda; no se volverá a mostrar.'), h('code.rec', {}, rec), h('button.t', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(rec); toast('Copiada'); } catch { toast('No se pudo copiar. Anótala a mano', true); } } }, 'Copiar')], [{ label: first ? 'Ya la guardé, entrar' : 'Ya la guardé' }]);

// Guía para conectar Telegram: cada dato se pega en el mismo paso donde se consigue.
// find: ya existe una bóveda en el canal y solo se busca. draft: guarda (cifrado) lo escrito al ir y venir de Telegram.
export function tgForm(submitLabel, onsubmit, { find = false, draft } = {}) {
  const f = (l, o) => { const i = h('input.in', { autocomplete: 'off', autocapitalize: 'off', spellcheck: false, ...o }); return [h('label', {}, l, i), i]; }, b = t => h('b', {}, t), li = (...k) => h('li', {}, ...k), ext = (u, t) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t);
  const step = (n, t, ...k) => h('section.step', {}, h('h4', {}, h('span', { 'aria-hidden': 'true' }, String(n)), t), ...k), help = (t, ...k) => h('details.help', {}, h('summary', {}, t), h('ul', {}, ...k));
  const [l1, tok] = f('Token del bot', { type: 'password', placeholder: '123456789:ABC…' }), [l2, id] = f('api_id', { inputMode: 'numeric', placeholder: 'Solo números' }), [l3, hash] = f('api_hash', { type: 'password', placeholder: '32 letras y números' }), [l4, ch] = f('Enlace de un mensaje del canal', { inputMode: 'url', placeholder: 'https://t.me/c/…' });
  const all = { tok, id, hash, ch }, msg = h('p.fmsg', { role: 'status' }), go = h('button.t.pri', { type: 'submit' }, submitLabel), bad = (el, t) => { el.focus(); throw new Error(t); };
  const read = () => {  // acepta que se pegue el mensaje completo y saca de ahí el dato
    const token = tok.value.match(/\d{6,}:[\w-]{30,}/)?.[0], apiId = id.value.match(/\d{4,}/)?.[0], apiHash = hash.value.match(/\b[0-9a-f]{32}\b/i)?.[0], url = ch.value.trim(), chat = url.match(/t\.me\/c\/(\d+)/)?.[1];
    if (!token) bad(tok, 'Paso 1: el token no está completo. Son números, dos puntos y muchas letras'); if (!apiId) bad(id, 'Paso 2: el api_id es un número, sin letras'); if (!apiHash) bad(hash, 'Paso 2: el api_hash tiene 32 letras y números. Cópialo completo');
    if (url && !chat) bad(ch, /t\.me\//.test(url) ? 'Paso 4: ese enlace no es de un canal privado. Debe empezar con https://t.me/c/' : 'Paso 4: pega el enlace de un mensaje. Empieza con https://t.me/c/'); if (find && !chat) bad(ch, 'Paso 3: pega el enlace de un mensaje de tu canal');
    return { token, apiId, apiHash, ...(chat && { chat: -1000000000000 - +chat }) };
  };
  let timer; const remember = () => { clearTimeout(timer); timer = setTimeout(() => draft?.save(Object.fromEntries(Object.entries(all).map(([k, i]) => [k, i.value]))).catch(() => {}), 300); };
  draft?.load().then(d => { if (d) for (const k in all) if (!all[k].value) all[k].value = d[k] || ''; }).catch(() => {});
  const link = [h('ol', {}, li('Dentro del canal, ', b(find ? 'toca cualquier mensaje' : 'escribe «hola» y envíalo'), '.'), li(find ? 'Elige ' : 'Toca ese mensaje y elige ', b('Copiar enlace'), '.'), li('Pégalo aquí. Debe empezar con ', b('https://t.me/c/'), '.')), l4];
  const steps = find ? [
    step(1, 'El token de tu bot', h('ol', {}, li('Abre ', ext('https://t.me/BotFather', '@BotFather'), ' y envía ', b('/mybots'), '.'), li('Elige el bot que ya usabas y toca ', b('API Token'), '.')), l1),
    step(2, 'Tus claves de Telegram', h('p', {}, 'Entra a ', ext('https://my.telegram.org/apps', 'my.telegram.org/apps'), ' y copia las dos. El código para entrar llega como mensaje dentro de Telegram.'), l2, l3),
    step(3, 'El canal donde está tu bóveda', h('p', {}, 'Usa el mismo canal de antes. No crees uno nuevo.'), ...link),
  ] : [
    step(1, 'Crea tu bot', h('ol', {}, li('Abre ', ext('https://t.me/BotFather', '@BotFather'), ' en Telegram y toca ', b('Iniciar'), '.'), li('Envía ', b('/newbot'), '.'), li('Escribe un nombre, el que quieras.'), li('Escribe un usuario que termine en ', b('bot'), ', por ejemplo mi_boveda_27_bot. Apúntalo: lo usarás en el paso 3.'), li('Copia el ', b('token'), ' que te responde y pégalo aquí.')), l1),
    step(2, 'Consigue tus dos claves', h('ol', {}, li('Entra a ', ext('https://my.telegram.org/apps', 'my.telegram.org/apps'), ' y escribe tu número con el código de tu país, por ejemplo +52.'), li('El código llega ', b('como mensaje dentro de Telegram'), ', no por SMS. Escríbelo en esa página.'), li('Si te pide crear una aplicación, pon un título y un nombre corto de 5 letras o más, sin espacios. Lo demás puede quedar vacío.'), li('Copia ', b('api_id'), ' y ', b('api_hash'), '.')), l2, l3,
      help('No me llega el código', li('Busca en Telegram el chat oficial llamado «Telegram», con palomita azul.'), li('No lo pidas muchas veces: Telegram te bloquea por varias horas. Si ya pasó, espera e inténtalo una sola vez.'))),
    step(3, 'Crea el canal y agrega tu bot', h('ol', {}, li('En Telegram toca el lápiz y elige ', b('Nuevo canal'), '. Ponle un nombre.'), li('Elige ', b('Canal privado'), '. No invites a nadie.'), li('Abre el canal, toca su nombre y entra a ', b('Administradores'), ' → ', b('Añadir administrador'), '.'), li('Con la lupa busca el ', b('usuario'), ' de tu bot y tócalo.'), li('Deja activado ', b('publicar, editar y eliminar mensajes'), ' y guarda.')),
      help('No encuentro mi bot', li('Búscalo por su usuario, el que termina en «bot», no por su nombre.'), li('Si no lo recuerdas, envía /mybots a @BotFather.'))),
    step(4, 'Copia el enlace del canal', ...link, help('No aparece «Copiar enlace»', li('Revisa que estés en el canal y no en el chat del bot. El bot no contesta, y es normal.'), li('También puedes dejarlo vacío: toca Conectar y escribe otro mensaje en el canal antes de 3 minutos.'))),
  ];
  return h('form.tg', { novalidate: true, oninput: remember, onsubmit: async e => { e.preventDefault(); go.disabled = true; msg.className = 'fmsg'; msg.textContent = ''; try { const c = read(); await onsubmit(c, t => { msg.textContent = t; }); clearTimeout(timer); await draft?.save(null); } catch (x) { msg.textContent = x.message; msg.className = 'fmsg bad'; } go.disabled = false; } },
    h('p.warn', {}, b('No compartas estos datos con nadie.'), ' El token y el api_hash son como contraseñas. Pégalos solo aquí.'), ...steps, go, msg,
    !find && h('p.after', {}, 'Cuando termine, no borres los archivos .ycd del canal ni fijes otros mensajes: ahí está tu bóveda, cifrada.'));
}
export function settings(ctx, goTo) {
  const box = h('div.set'), win = openWin({ key: 'settings', title: 'Ajustes', ic: 'settings', w: 620, h: 580, body: h('div.app', {}, box) });
  const sec = (t, ...k) => h('section', {}, h('h3', {}, t), ...k), B = (t, f, c = '') => h('button.t' + c, { type: 'button', onclick: guard(f) }, t);
  async function draw() {
    const conn = await V.secret('telegram'), hasBio = await bio.has(), bk = await V.secret('copia'), est = await navigator.storage?.estimate?.().catch(() => null), sel = (k, d, o) => { const s = h('select.in', { onchange: guard(() => V.setPref(k, isNaN(s.value) ? s.value : +s.value)) }, o.map(([v, t]) => h('option', { value: v, selected: String(V.prefs[k] ?? d) === String(v) }, t))); return s; };
    box.replaceChildren(
      sec('Almacenamiento', h('p', {}, `Tu bóveda ocupa ${size(V.usage())}.` + (est ? ` En este dispositivo se usan ${size(est.usage || 0)}.` : '')), conn
        ? [h('p', {}, h('b', {}, 'Telegram: '), conn.title || 'canal privado', '. ', h('span', {}, { ok: 'Todo sincronizado.', sync: 'Sincronizando…', offline: 'Sin conexión.', error: V.info, local: 'Desconectado.' }[V.state])), h('label', {}, 'Archivos recientes disponibles sin internet', sel('cacheMB', 1024, [[256, 'Hasta 256 MB'], [1024, 'Hasta 1 GB'], [4096, 'Hasta 4 GB'], [20480, 'Hasta 20 GB']])), h('div.row', {}, B('Sincronizar ahora', () => V.remote ? V.sync() : ctx.connect()), B('Desconectar', async () => { if (await confirmBox('Desconectar Telegram', 'Los archivos del canal no se borran, pero los que no estén en este dispositivo dejarán de abrirse aquí.', 'Desconectar')) { ctx.disconnect(); await V.secret('telegram', null); draw(); } }))]
        : [h('p.note2', {}, 'Ahora todo está solo en este dispositivo. Si borras los datos del navegador, se pierde. Conecta Telegram o descarga una copia.'), h('details', {}, h('summary', {}, 'Conectar Telegram paso a paso'), h('p', {}, 'Toma unos 10 minutos y se hace una sola vez. Un bot tuyo guardará tus archivos, ya cifrados, en un canal privado tuyo. No tiene acceso a tus chats. Puedes ir a Telegram y volver: lo que pegues aquí se conserva.'), tgForm('Conectar', async (c, say) => { say('Conectando con Telegram…'); await ctx.setup(c, say); toast('Telegram conectado'); draw(); }, { draft: { load: () => V.secret('tgdraft'), save: d => V.secret('tgdraft', d) } }))]),
      sec('Otro dispositivo', conn ? [h('p', {}, 'Muestra un código para escanearlo con la cámara del teléfono o la tableta. Allí solo tendrás que escribir tu contraseña.'), B('Vincular dispositivo', async () => link(conn))] : h('p', {}, 'Para usar la misma bóveda en varios dispositivos, primero conecta Telegram.')),
      sec('Copia de seguridad', h('p', {}, 'Un solo archivo con toda la bóveda, cifrado. Se abre con tu contraseña en cualquier PachiDeskCloud.'), h('p', {}, bk ? `Última copia desde aquí: ${when(bk.at)}.` : 'Todavía no has descargado una copia en este dispositivo.'), h('label', {}, 'Recordármelo', sel('remind', 7, [[7, 'Cada semana'], [30, 'Cada mes'], [0, 'Nunca']])), B('Descargar copia', async () => { toast('Preparando la copia…'); const r = await V.exportBackup(); save(r.blob, `PachiDeskCloud-${new Date().toISOString().slice(0, 10)}.ycdbak`); if (!r.missing) await V.secret('copia', { at: Date.now() }); draw(); if (r.missing) toast('Atención: faltan bloques que no están en este dispositivo. Conéctate y vuelve a intentarlo', true); })),
      sec('Seguridad', hasBio ? h('p', {}, 'La entrada con huella está activa en este dispositivo. ', B('Quitar huella', async () => { await bio.remove(); toast('Huella desactivada'); draw(); })) : h('p', {}, B('Activar entrada con huella', async () => { const p = await ask('Confirma tu contraseña', '', 'Contraseña', 'password'); if (!p) return; await bio.enroll(V, p); toast('Listo: la próxima vez entra con tu huella'); draw(); })), h('label', {}, 'Bloquear tras inactividad', sel('lock', 15, [[5, '5 minutos'], [15, '15 minutos'], [60, '1 hora'], [0, 'Nunca']])), h('div.row', {}, B('Cambiar contraseña', async () => { const c = h('input.in', { type: 'password', required: true, autocomplete: 'current-password' }), { a, b } = pw2(), r = await modal('Cambiar contraseña', [h('label', {}, 'Contraseña actual', c), h('label', {}, 'Nueva (mínimo 10 caracteres)', a), h('label', {}, 'Repite la nueva', b)], [{ label: 'Cancelar' }, { label: 'Cambiar', value: () => true }]); if (!r) return; if (a.value !== b.value) throw new Error('Las contraseñas nuevas no coinciden'); await V.changePassword(c.value, a.value); toast('Contraseña cambiada'); }), B('Nueva clave de recuperación', async () => { const p = await ask('Confirma tu contraseña', '', 'Contraseña', 'password'); if (p) await showRecovery(await V.renewRecovery(p)); }))),
      sec('Apariencia', h('label', {}, 'Tema', sel('theme', 'claro', [['claro', 'Claro'], ['oscuro', 'Oscuro']])), h('b', {}, 'Color'), h('div.sw', { role: 'group', 'aria-label': 'Color' }, [['azul', '#2a7fb8'], ['verde', '#3c8a55'], ['ambar', '#b0701c'], ['rojo', '#b5473c'], ['violeta', '#7457a8']].map(([k, c]) => h('button' + ((V.prefs.accent || 'azul') === k ? '.on' : ''), { type: 'button', 'aria-label': k, 'aria-pressed': String((V.prefs.accent || 'azul') === k), style: 'background:' + c, onclick: guard(async () => { await V.setPref('accent', k); draw(); }) }))), h('b', {}, 'Fondo'), h('div.papers', {}, PAPERS.map(([k, t]) => h('button' + (!V.prefs.wall && (V.prefs.paper || 'ondas') === k ? '.on' : ''), { type: 'button', onclick: guard(async () => { V.prefs = { ...V.prefs, wall: '' }; await V.setPref('paper', k); draw(); }) }, h('img', { src: `wall-${k}.svg`, alt: '' }), h('span', {}, t)))), h('p', {}, 'También puedes usar una foto tuya: ábrela y toca el icono de pantalla.')),
      sec('Este dispositivo', B('Borrar la bóveda de este dispositivo', async () => { if (await confirmBox('Borrar de este dispositivo', conn ? 'Se quitará de aquí. Lo que ya se sincronizó sigue en tu canal de Telegram.' : 'No hay copia en la nube: perderás todos los archivos salvo que hayas descargado una copia.', 'Borrar', true)) ctx.wipe(); }, '.danger')));
  }
  async function link(conn) {
    const { session, ...c } = conn, url = location.href.split('#')[0] + '#vincular=' + await makeLink(V, c), q = qrcode(0, 'L'); q.addData(url); q.make(); const d = h('div.qr'); d.innerHTML = q.createSvgTag({ scalable: true, margin: 3 });
    await modal('Vincular dispositivo', [h('p', {}, 'Escanéalo con la cámara. No compartas este código: quien lo tenga puede intentar adivinar tu contraseña.'), d, h('button.t', { type: 'button', onclick: guard(async () => { await navigator.clipboard.writeText(url); toast('Enlace copiado'); }) }, 'Copiar enlace')], [{ label: 'Listo' }]);
  }
  const jump = () => goTo && [...box.querySelectorAll('h3')].find(x => x.textContent === goTo)?.scrollIntoView(); if (win.on) [...win.el.querySelectorAll('h3')].find(x => x.textContent === goTo)?.scrollIntoView();
  if (!win.on) { win.on = true; V.addEventListener('status', () => { if (win.el.isConnected && !box.querySelector('details[open]') && !box.contains(document.activeElement)) draw(); }); draw().then(jump); }
}
