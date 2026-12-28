// Más apps: editor de fotos, videos, navegador, tareas, calculadora y apps HTML propias.
import { h, icon, btn, toast, guard, ask, modal, openWin, closeWin, size, appIcon } from './ui.js';
import { V, byName, live, thumbEl, pick, fetchFile, importFiles, inFolder, note, openFile, video, withMenu, extract } from './apps.js';
import { kind, isPhoto, isRaw, viewable } from './media.js';
const demo = () => document.documentElement.dataset.demo;

// ---- Editor de fotos (no toca el original: guarda una copia) ----
const ZERO = { exp: 0, con: 0, hi: 0, sh: 0, tmp: 0, sat: 0, bw: 0, vig: 0, gr: 0 };
const SL = [['exp', 'Exposición'], ['con', 'Contraste'], ['hi', 'Luces'], ['sh', 'Sombras'], ['tmp', 'Temperatura'], ['sat', 'Saturación'], ['vig', 'Viñeta', 0], ['gr', 'Grano', 0]];
const PRE = [['Original', {}], ['Blanco y negro', { bw: 1 }], ['ByN duro', { bw: 1, con: 45, sh: -15, gr: 25 }], ['ByN suave', { bw: 1, con: -15, sh: 25 }], ['Cálido', { tmp: 28, sat: 8, sh: 10 }], ['Frío', { tmp: -28, con: 8 }], ['Desvaído', { con: -28, sat: -25, sh: 25, tmp: 8 }], ['Intenso', { con: 22, sat: 30, vig: 20 }]];
// Dibuja giro, espejo, enderezado y recorte. `k` es la escala respecto al original.
function geometry(src, s, k, crop = s.crop) {
  const turn = s.rot % 2, W = (turn ? src.height : src.width) * k, H = (turn ? src.width : src.height) * k, c = document.createElement('canvas'), a = s.ang * Math.PI / 180;
  c.width = Math.max(1, Math.round(W * crop.w)); c.height = Math.max(1, Math.round(H * crop.h)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
  x.translate(W / 2 - crop.x * W, H / 2 - crop.y * H); x.rotate(a); const z = Math.cos(a) + Math.abs(Math.sin(a)) * Math.max(W / H, H / W); x.scale(z * k * (s.flip ? -1 : 1), z * k); x.rotate(s.rot * Math.PI / 2); x.drawImage(src, -src.width / 2, -src.height / 2); return c;
}
function develop(c, s) {
  if (!Object.keys(ZERO).some(k => s[k])) return c; const x = c.getContext('2d'), W = c.width, H = c.height, lut = g => { const t = new Float32Array(256), e = 2 ** (s.exp / 100 * 2 / 2.2), q = Math.tan((s.con / 100 * .7 + 1) * Math.PI / 4); for (let i = 0; i < 256; i++) t[i] = ((i * e * g / 255 - .5) * q + .5) * 255; return t; };
  const w = s.tmp / 100 * .22, R = lut(1 + w), G = lut(1), B = lut(1 - w), sat = s.bw ? 0 : 1 + s.sat / 100, hi = s.hi / 100 * 70, sh = s.sh / 100 * 90, vg = s.vig / 100 * .75, gr = s.gr / 100 * 46; let seed = 7;
  const gs = Math.max(1, Math.round(Math.max(W, H) / 1600)); // el grano mantiene su tamaño aparente al guardar en grande
  for (let y0 = 0; y0 < H; y0 += 256) {
    const im = x.getImageData(0, y0, W, Math.min(256, H - y0)), d = im.data;
    for (let i = 0, n = d.length; i < n; i += 4) {
      let r = R[d[i]], g = G[d[i + 1]], b = B[d[i + 2]], L = r * .299 + g * .587 + b * .114, l = L < 0 ? 0 : L > 255 ? 1 : L / 255, add = hi * l * l + sh * (1 - l) * (1 - l) * Math.min(1, l * 6 + .15);
      const p = i >> 2, px = p % W, py = y0 + (p / W | 0);
      if (gr) { if (gs === 1) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; add += ((seed >> 8 & 255) / 255 - .5) * gr; } else { let q = Math.imul((px / gs | 0) + 1, 374761393) + Math.imul((py / gs | 0) + 1, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); add += (((q ^ (q >>> 16)) & 255) / 255 - .5) * gr; } }
      let m = 1; if (vg) { const u = px / W - .5, v = py / H - .5; m = 1 - vg * Math.min(1, (u * u + v * v) * 2) ** 1.3; }
      d[i] = (L + (r - L) * sat + add) * m; d[i + 1] = (L + (g - L) * sat + add) * m; d[i + 2] = (L + (b - L) * sat + add) * m;
    }
    x.putImageData(im, 0, y0);
  } return c;
}
export const editor = guard(async n => {
  const full = await createImageBitmap(await viewable(n, await fetchFile(n))), pk = Math.min(1, 1300 / Math.max(full.width, full.height)), sm = await createImageBitmap(full, { resizeWidth: Math.max(1, Math.round(full.width * pk)), resizeHeight: Math.max(1, Math.round(full.height * pk)), resizeQuality: 'high' });
  const FULL = { x: 0, y: 0, w: 1, h: 1 }; let s = { ...ZERO, rot: 0, flip: 0, ang: 0, crop: FULL }, tab = 'luz', ratio = 0, raf, hist = [], saved = true, canvas; const stage = h('div.estage'), box = h('div.epanel'), tabs = h('div.etabs', { role: 'tablist' });
  const snap = () => { const j = JSON.stringify(s); if (hist.at(-1) !== j) hist.push(j); if (hist.length > 60) hist.shift(); }, touch = () => { saved = false; cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
  function paint(orig) { const c = orig === true ? geometry(sm, { ...s, ...ZERO }, 1) : develop(geometry(sm, s, 1, tab === 'corte' ? FULL : s.crop), s); stage.replaceChildren(canvas = c); if (tab === 'corte') cropper(); }
  function cropper() {
    const o = h('div.crop', {}, ...['nw', 'ne', 'sw', 'se'].map(k => h('i.' + k))), put = () => { const c = s.crop, a = canvas.getBoundingClientRect(), b = stage.getBoundingClientRect(); o.style.cssText = `left:${a.left - b.left + c.x * a.width}px;top:${a.top - b.top + c.y * a.height}px;width:${c.w * a.width}px;height:${c.h * a.height}px`; };
    o.onpointerdown = e => { e.preventDefault(); snap(); o.setPointerCapture(e.pointerId); const a = canvas.getBoundingClientRect(), c = { ...s.crop }, k = e.target.className, X = e.clientX, Y = e.clientY;
      o.onpointermove = v => { let dx = (v.clientX - X) / a.width, dy = (v.clientY - Y) / a.height, r = { ...c }; const cl = (q, lo, hi) => Math.max(lo, Math.min(hi, q)); if (k === 'crop') { r.x = cl(c.x + dx, 0, 1 - c.w); r.y = cl(c.y + dy, 0, 1 - c.h); } else { const L = k[1] === 'w', T = k[0] === 'n', x2 = c.x + c.w, y2 = c.y + c.h; r.w = cl(c.w + (L ? -dx : dx), .06, L ? x2 : 1 - c.x); r.h = cl(c.h + (T ? -dy : dy), .06, T ? y2 : 1 - c.y); if (ratio) { const q = ratio * a.height / a.width; r.h = r.w / q; const mh = T ? y2 : 1 - c.y; if (r.h > mh) { r.h = mh; r.w = r.h * q; } } r.x = L ? x2 - r.w : c.x; r.y = T ? y2 - r.h : c.y; } s.crop = r; saved = false; put(); };
      o.onpointerup = o.onpointercancel = () => { o.onpointermove = null; }; };
    stage.append(o); put(); requestAnimationFrame(put);
  }
  const setRatio = r => { snap(); ratio = r; const A = canvas.width / canvas.height; if (!r) s.crop = FULL; else { const w = Math.min(1, r / A), hh = Math.min(1, A / r); s.crop = { x: (1 - w) / 2, y: (1 - hh) / 2, w, h: hh }; } panel(); touch(); };
  const turn = d => { snap(); s.rot = (s.rot + d + 4) % 4; s.crop = FULL; ratio = 0; panel(); touch(); };
  const slider = (k, t, min = -100, max = 100, step = 1) => { const out = h('output', {}, String(s[k])), i = h('input.seek', { type: 'range', min, max, step, value: s[k], onpointerdown: snap, onkeydown: snap, oninput: () => { s[k] = +i.value; out.textContent = i.value; touch(); }, ondblclick: () => { s[k] = 0; i.value = 0; out.textContent = '0'; touch(); } }); i.value = s[k]; return h('label.sl', {}, h('span', {}, t), i, out); };
  function panel() {
    tabs.replaceChildren(...[['luz', 'Ajustes'], ['filtro', 'Filtros'], ['corte', 'Recorte']].map(([k, t]) => h('button' + (tab === k ? '.on' : ''), { type: 'button', role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; panel(); paint(); } }, t)));
    if (tab === 'luz') box.replaceChildren(...SL.map(([k, t, lo]) => slider(k, t, lo ?? -100)), h('p.hint', {}, 'Doble toque en un control para volver a cero.'));
    if (tab === 'filtro') box.replaceChildren(h('div.pre', {}, PRE.map(([t, p]) => { const g = geometry(sm, s, 150 / Math.max(sm.width, sm.height)); develop(g, { ...ZERO, ...p }); return h('button', { type: 'button', onclick: () => { snap(); Object.assign(s, ZERO, p); touch(); } }, g, h('span', {}, t)); })));
    if (tab === 'corte') box.replaceChildren(h('div.chips', {}, [['Libre', 0], ['1:1', 1], ['3:2', 1.5], ['2:3', 2 / 3], ['4:5', .8], ['4:3', 4 / 3], ['16:9', 16 / 9], ['9:16', 9 / 16]].map(([t, r]) => h('button.t' + (ratio === r ? '.pri' : ''), { type: 'button', onclick: () => setRatio(r) }, t))), slider('ang', 'Enderezar', -15, 15, .1), h('div.row', {}, btn('rotl', 'Girar a la izquierda', () => turn(-1)), btn('rotr', 'Girar a la derecha', () => turn(1)), btn('flip', 'Reflejar', () => { snap(); s.flip ^= 1; touch(); })));
  }
  const store = guard(async () => {
    const t = h('div.prog', {}, h('span', {}, 'Guardando en tamaño completo…')); document.body.append(t); await new Promise(r => setTimeout(r, 60));
    try { const k = Math.min(1, Math.sqrt(4e7 / (full.width * full.height))), c = develop(geometry(full, s, k), s), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!b) throw new Error('No alcanzó la memoria para guardar esta foto'); const f = await V.addFile(V.live(V.nodes[n.p]) ? n.p : inFolder('Fotos'), n.n.replace(/\.[^.]+$/, '') + ' (editada).jpg', b, 'image/jpeg'); saved = true; toast(`Guardada: ${f.n} · ${c.width} × ${c.height}`); } finally { t.remove(); }
  });
  const undo = () => { if (!hist.length) return; s = JSON.parse(hist.pop()); panel(); touch(); };
  const cmp = btn('eye', 'Mantén para ver el original', null); cmp.onpointerdown = e => { cmp.setPointerCapture(e.pointerId); if (tab !== 'corte') paint(true); }; cmp.onpointerup = cmp.onpointercancel = () => paint(); cmp.oncontextmenu = e => e.preventDefault();
  const win = openWin({ title: 'Editar: ' + n.n, ic: 'editor', w: 980, h: 640, body: h('div.app.dark.ed', { onkeydown: e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') undo(); } }, h('div.tools', {}, h('small', {}, isRaw(n) ? 'Desde la vista previa del RAW' : `${full.width} × ${full.height}`), h('div.acts', {}, btn('restore', 'Deshacer', undo), cmp, btn('check', 'Guardar copia', store, { text: 1, cls: 'pri' }))), h('div.emain', {}, stage, h('div.eside', {}, tabs, box))),
    onclose: async () => { if (!saved) { const r = await modal('Cambios sin guardar', [h('p', {}, 'La foto original no cambia. ¿Guardar una copia con tus ajustes?')], [{ label: 'Seguir editando' }, { label: 'Descartar', value: () => 'no' }, { label: 'Guardar copia', value: () => 'si' }]); if (!r) return false; if (r === 'si') { await store(); if (!saved) return false; } } ro.disconnect(); full.close(); sm.close(); } });
  const ro = new ResizeObserver(() => { if (tab === 'corte' && canvas) { stage.querySelector('.crop')?.remove(); cropper(); } }); ro.observe(stage); panel(); paint();
});
export function pickPhoto() {
  const grid = h('div.pgrid'), draw = () => { const a = V.files(isPhoto).sort((x, y) => y.c - x.c); grid.replaceChildren(...a.map(n => h('button.ph', { type: 'button', 'aria-label': n.n, onclick: () => { closeWin(win); editor(n); } }, thumbEl(n)))); if (!a.length) grid.append(h('p.empty', {}, 'Agrega una foto para empezar a editar.')); };
  const win = openWin({ key: 'pick', title: 'Editor de fotos', ic: 'editor', w: 720, h: 500, body: h('div.app', {}, h('div.tools', {}, h('strong', {}, 'Elige una foto'), h('div.acts', {}, btn('upload', 'Agregar', () => pick('image/*,.nef,.nrw,.cr2,.cr3,.arw,.raf,.orf,.rw2,.dng,.pef', f => importFiles(f, inFolder('Fotos'))), { text: 1, cls: 'pri' }))), grid) }); live(win, draw); draw();
}

// ---- Videos ----
export function videos() {
  const grid = h('div.vgrid'), draw = () => { const a = V.files(n => kind(n) === 'video').sort((x, y) => y.c - x.c); grid.replaceChildren(...a.map(n => withMenu(h('button.vd', { type: 'button', onclick: () => video(n) }, thumbEl(n), h('span', {}, n.n), h('small', {}, size(n.s))), n))); if (!a.length) grid.append(h('p.empty', {}, 'Agrega videos MP4 o WebM. Otros formatos dependen de tu navegador.')); };
  const win = openWin({ key: 'videos', title: 'Videos', ic: 'video', w: 760, h: 500, body: h('div.app', {}, h('div.tools', {}, h('strong', {}, 'Videos'), h('div.acts', {}, btn('upload', 'Agregar', () => pick('video/*', f => importFiles(f, inFolder('Videos'))), { text: 1, cls: 'pri' }))), grid) }); live(win, draw); draw();
}

// ---- Navegador ----
const MARKS = [['Wikipedia', 'https://es.wikipedia.org/wiki/Portada'], ['Mapa', 'https://www.openstreetmap.org/export/embed.html?bbox=-118,14,-86,33&layer=mapnik'], ['Internet Archive', 'https://archive.org/'], ['itch.io', 'https://itch.io/games/html5'], ['Buscador', 'https://duckduckgo.com/']];
const ytId = u => { const m = u.href.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/); return m && m[1]; };
function toUrl(t) { t = t.trim(); if (!/^[a-z][a-z\d+.-]*:/i.test(t) && /^[^\s/]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(t)) t = 'https://' + t; try { const u = new URL(t); if (u.protocol === 'http:') u.protocol = 'https:'; if (u.protocol === 'https:') return { u }; } catch { /* es una búsqueda */ } return { u: new URL('https://duckduckgo.com/?q=' + encodeURIComponent(t)), search: true }; }
export function browser(start) {
  let cur = null, past = []; const addr = h('input.in', { placeholder: 'Dirección, búsqueda o enlace de YouTube', 'aria-label': 'Dirección', inputMode: 'url', autocapitalize: 'off', spellcheck: false }), view = h('div.bview'), marks = () => V.prefs.marks || MARKS;
  const tabLink = (u, t) => h('a.t', { href: u, target: '_blank', rel: 'noopener noreferrer' }, icon('ext', 16), t);
  const go = (t, back) => {
    const { u, search } = toUrl(t); if (cur && !back) past.push(cur); cur = u.href; addr.value = cur;
    if (u.origin === location.origin) { view.replaceChildren(h('p.empty', {}, 'Por seguridad, las páginas de este mismo sitio no se abren aquí dentro.')); return; }
    const yt = ytId(u), closed = !yt && (search || /(^|\.)(duckduckgo|google|youtube|facebook|instagram|x|twitter|github|codeberg|whatsapp|telegram|netflix|tiktok|reddit|itch)\.(com|io|org)$/.test(u.hostname));
    if (closed || demo()) { view.replaceChildren(h('div.empty', {}, h('p', {}, demo() ? 'La demo no permite abrir otros sitios aquí dentro.' : `${u.hostname} no permite mostrarse dentro de otra página.`), h('a.t.pri', { href: cur, target: '_blank', rel: 'noopener noreferrer' }, search ? 'Buscar en una pestaña' : 'Abrir en una pestaña'))); return; }
    const f = h('iframe', { title: u.hostname, sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation', allow: 'fullscreen; encrypted-media; picture-in-picture', referrerPolicy: yt ? 'strict-origin-when-cross-origin' : 'no-referrer' }); f.src = yt ? 'https://www.youtube-nocookie.com/embed/' + yt : cur; view.replaceChildren(f, h('div.bhint', {}, h('span', {}, '¿Sale en blanco o bloqueado?'), tabLink(cur, 'Abrir en una pestaña')));
  };
  const home = () => { cur = null; past = []; addr.value = ''; view.replaceChildren(h('div.bhome', {}, h('div.marks', {}, marks().map(([t, u], i) => h('div.mk', {}, h('button', { type: 'button', onclick: () => go(u) }, h('b', {}, t[0].toUpperCase()), h('span', {}, t)), h('button.mx', { type: 'button', 'aria-label': 'Quitar ' + t, onclick: guard(async () => { await V.setPref('marks', marks().filter((_, j) => j !== i)); home(); }) }, icon('close', 13))))), h('p.hint', {}, 'Muchos sitios prohíben mostrarse dentro de otra página. Esos se abren en una pestaña normal. Tus favoritos se guardan cifrados; lo que visitas sí lo ve tu proveedor de internet.'))); };
  const back = () => { if (past.length) { go(past.pop(), true); return true; } if (cur) { home(); return true; } };
  const win = openWin({ key: 'web', title: 'Navegador', ic: 'web', w: 940, h: 620, onback: back, body: h('div.app', {}, h('form.tools', { onsubmit: e => { e.preventDefault(); if (addr.value.trim()) go(addr.value); addr.blur(); } }, btn('back', 'Atrás', back), btn('grid', 'Inicio', home), addr, btn('star', 'Guardar en favoritos', guard(async () => { if (!cur) return toast('Abre primero una página'); const t = await ask('Guardar favorito', new URL(cur).hostname.replace(/^www\./, '')); if (t) { await V.setPref('marks', [...marks(), [t, cur]]); toast('Favorito guardado'); } }))), view) });
  if (!win.go) { win.go = go; home(); } if (start) win.go(start);
}

// ---- Tareas: un archivo Tareas.md con casillas, legible en cualquier editor ----
export const tasks = guard(async () => {
  let items = [], id, cid, q = Promise.resolve(); const list = h('div.nlist'), inp = h('input.in', { placeholder: 'Nueva tarea', 'aria-label': 'Nueva tarea', maxLength: 300 }), foot = h('footer.foot');
  const load = async () => { const n = V.files(x => x.n === 'Tareas.md')[0]; if (!n) { id = cid = null; items = []; return; } if (n.cid === cid) return; id = n.id; cid = n.cid; items = (await (await V.read(id)).text()).split('\n').map(l => l.match(/^- \[( |x)\] (.*)$/i)).filter(Boolean).map(m => ({ d: m[1] !== ' ', t: m[2] })); };
  const store = () => { draw(); const b = new Blob([items.map(i => `- [${i.d ? 'x' : ' '}] ${i.t}`).join('\n') + '\n'], { type: 'text/markdown' }); return q = q.catch(() => {}).then(guard(async () => { cid = 'guardando'; if (id) await V.overwrite(id, b); else id = (await V.addFile(inFolder('Documentos'), 'Tareas.md', b, 'text/markdown')).id; cid = V.nodes[id].cid; })); };
  const draw = () => { const o = items.map((x, i) => [x, i]).sort((a, b) => a[0].d - b[0].d); list.replaceChildren(...o.map(([x, i]) => h('div.nrow.tk' + (x.d ? '.done' : ''), {}, h('label', {}, h('input', { type: 'checkbox', checked: x.d, onchange: () => { items[i].d = !x.d; store(); } }), h('span', {}, x.t)), btn('trash', 'Borrar tarea', () => { items.splice(i, 1); store(); })))); if (!items.length) list.append(h('p.empty', {}, 'Nada pendiente. Escribe una tarea arriba.')); foot.textContent = `${items.filter(x => !x.d).length} pendientes de ${items.length}`; };
  await load();
  const win = openWin({ key: 'tasks', title: 'Tareas', ic: 'tasks', w: 460, h: 500, onclose: async () => { await q; }, body: h('div.app', {}, h('form.tools', { onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (t) { items.push({ d: false, t }); inp.value = ''; store(); } } }, inp, h('button.b.pri', { type: 'submit', 'aria-label': 'Agregar tarea' }, icon('plus'))), list, foot) });
  win.flush = () => q; live(win, guard(async () => { if (cid === 'guardando') return; await load(); draw(); })); draw();
});

// ---- Calculadora: analizador propio, sin ejecutar código ----
export function compute(src) {
  const t = src.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[-+*/^()%√π]|\S/gi) || []; let i = 0;
  const sum = () => { let v = mul(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; }, mul = () => { let v = una(); while (t[i] === '*' || t[i] === '/' || t[i] === '(' || t[i] === '√' || t[i] === 'π') { const o = t[i] === '*' || t[i] === '/' ? t[i++] : '*', w = una(); v = o === '*' ? v * w : v / w; } return v; };
  const una = () => t[i] === '-' ? (i++, -una()) : t[i] === '+' ? (i++, una()) : pow(), pow = () => { const v = post(); return t[i] === '^' ? (i++, v ** una()) : v; }, post = () => { let v = atom(); while (t[i] === '%') { i++; v /= 100; } return v; };
  const atom = () => { const k = t[i++]; if (k === '(') { const v = sum(); if (t[i++] !== ')') throw new Error('Falta un paréntesis'); return v; } if (k === '√') return Math.sqrt(atom()); if (k === 'π') return Math.PI; if (k && /^[\d.]/.test(k)) return +k; throw new Error('Revisa la operación'); };
  const v = sum(); if (i < t.length) throw new Error('Revisa la operación'); if (!isFinite(v)) throw new Error('Resultado no válido'); return +v.toPrecision(12);
}
export function calc() {
  const inp = h('input.cin', { 'aria-label': 'Operación', inputMode: 'none', autocomplete: 'off' }), out = h('output.cout', {}, '\u00a0'), eq = () => { try { inp.value = String(compute(inp.value)); out.textContent = '\u00a0'; } catch (e) { out.textContent = e.message; } }, live = () => { try { out.textContent = inp.value ? '= ' + compute(inp.value) : '\u00a0'; } catch { out.textContent = '\u00a0'; } }; inp.oninput = live;
  const put = k => { if (k === 'C') inp.value = ''; else if (k === '⌫') inp.value = inp.value.slice(0, -1); else if (k === '=') return eq(); else inp.value += k; live(); };
  openWin({ key: 'calc', title: 'Calculadora', ic: 'calc', w: 320, h: 470, body: h('form.app.calc', { onsubmit: e => { e.preventDefault(); eq(); } }, inp, out, h('div.keys', {}, ['C', '(', ')', '⌫', '√', '^', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', 'π', '='].map(k => h('button' + (k === '=' ? '.eq' : /\d|\./.test(k) ? '' : '.op'), { type: 'button', 'aria-label': { '⌫': 'Borrar', C: 'Limpiar' }[k], onclick: () => put(k) }, k)))) });
}

// ---- Mis apps: programas HTML guardados en la bóveda y ejecutados aislados ----
// Una app de varios archivos vive en su propia carpeta dentro de Apps y solo recibe los archivos de esa carpeta.
const appRoot = n => { const a = V.path(n.id); return a.length > 2 && a[0].n === 'Apps' ? a[1] : null; };
const appName = n => /^index\.html?$/i.test(n.n) && n.p ? V.nodes[n.p].n : n.n.replace(/\.html?$/i, '');
// Marco aislado con los archivos y datos de la app. Sin `n`, ejecuta un código suelto.
export async function appFrame(n, html, quiet) {
  const root = n && appRoot(n), files = []; let sum = 0;
  if (root) { const walk = async (p, pre) => { for (const k of V.list(p)) { if (k.t === 'd') await walk(k.id, pre + k.n + '/'); else if (k.id !== n.id) { sum += k.s; if (sum > 4e8) throw new Error('Esta app pesa demasiado para abrirla en el navegador (máximo 400 MB)'); files.push({ path: pre + k.n, blob: await V.read(k.id) }); } } }; await walk(n.p, ''); }
  const key = n && 'app:' + n.id, store = key && await V.secret(key) || {}, vault = V, f = h('iframe', { title: n?.n || 'Vista previa', sandbox: 'allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock', allow: 'fullscreen; autoplay; gamepad' });
  const on = e => { if (e.source !== f.contentWindow) return; if (e.data === 'ycd-listo') { f.contentWindow.postMessage({ html, files, store }, '*'); if (!quiet) f.focus(); } else if (e.data?.ycd === 'store' && key && V === vault) { const s = e.data.store; if (s && typeof s === 'object' && JSON.stringify(s).length < 5e6) vault.secret(key, s).catch(() => {}); } };
  addEventListener('message', on); f.src = 'runner.html'; return { el: f, stop: () => removeEventListener('message', on) };
}
export const runApp = guard(async n => {
  const f = await appFrame(n, await (await fetchFile(n)).text()); openWin({ key: 'app:' + n.id, title: appName(n), ic: 'apps', w: 860, h: 600, body: h('div.app', {}, h('div.bview', {}, f.el)), onclose: async () => { await new Promise(r => setTimeout(r, 350)); f.stop(); } });
});
export function myApps() {
  const list = h('div.files'), add = guard(async fs => {
    const p = inFolder('Apps') || (await V.mkdir('', 'Apps')).id, made = await importFiles(fs, p);
    for (const n of made) if (kind(n) === 'zip') { const r = await extract(n.id, p); if (r) { await V.destroy([n.id]); const has = q => V.list(q).some(k => k.t === 'd' ? has(k.id) : kind(k) === 'app'); if (!has(r.id)) toast('Ese ZIP no contiene ninguna página HTML para abrir', true); } }
  });
  // En una app de varios archivos se muestra solo su página principal.
  const main = n => { const r = appRoot(n); if (!r) return true; const inside = V.files(k => kind(k) === 'app').filter(k => appRoot(k)?.id === r.id).sort((a, b) => /^index\./i.test(b.n) - /^index\./i.test(a.n) || V.path(a.id).length - V.path(b.id).length || byName(a, b)); return inside[0].id === n.id; };
  const draw = () => { const a = V.files(n => kind(n) === 'app').filter(main).sort((x, y) => appName(x).localeCompare(appName(y), 'es')); list.replaceChildren(...a.map(n => withMenu(h('button.f', { type: 'button', onclick: () => runApp(n) }, h('span.th', {}, appIcon('apps', 54)), h('span.fn', {}, appName(n)), h('small', {}, appRoot(n) ? 'varios archivos' : size(n.s))), appRoot(n) || n))); if (!a.length) list.append(h('p.empty', {}, 'Agrega herramientas y juegos HTML: un archivo .html, o un .zip con su index.html. Corren aislados y no pueden leer tu bóveda.')); };
  const win = openWin({ key: 'myapps', title: 'Mis apps', ic: 'apps', w: 620, h: 460, body: h('div.app', {}, h('div.tools', {}, h('strong', {}, 'Mis apps'), h('div.acts', {}, btn('plus', 'Agregar .html o .zip', () => pick('.html,.htm,.zip', add), { text: 1, cls: 'pri' }))), list) }); live(win, draw); draw();
}
