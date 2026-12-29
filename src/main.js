import { h, $, icon, appIcon, fileIcon, ask, btn, toast, guard, confirmBox, wins, onWins, focusWin, minimize, top, closeWin, backButton, small, modal, sheet, winMenu, goSpace, space, SPACES, resetWins } from './ui.js';
import { Vault, importBackup, adoptRemote, parseLink, useLink } from './vault.js';
import * as db from './db.js';
import * as A from './apps.js';
import * as M from './more.js';
import * as G from './games.js';
import { terminal } from './terminal.js';
import * as S from './studio.js';
import * as O from './office.js';
import * as L from './life.js';
import { shares, sharing, stopAll, receive } from './share.js';
import { search as openSearch } from './search.js';
import * as bio from './bio.js';
import { viewable } from './media.js';
import { unwrapRecovery } from './crypto.js';

const root = $('#root'); let V, tg, idle, wallUrl;
const APPS = [ // id, nombre, abrir, categoría, descripción
  ['files', 'Archivos', () => A.files(), 'Sistema', 'Explora tu bóveda'], ['notes', 'Notas', () => A.notes(), 'Accesorios', 'Escribe y busca'], ['photos', 'Fotos', () => A.photos(), 'Gráficos', 'Galería con RAW'], ['music', 'Música', () => A.music(), 'Multimedia', 'Reproductor'], ['web', 'Navegador', () => M.browser(), 'Internet', 'Favoritos y web'], ['video', 'Videos', () => M.videos(), 'Multimedia', 'Mira tus clips'], ['editor', 'Editor de fotos', () => M.pickPhoto(), 'Gráficos', 'Luz, color y recorte'], ['tasks', 'Tareas', () => M.tasks(), 'Accesorios', 'Pendientes'], ['calc', 'Calculadora', () => M.calc(), 'Accesorios', 'Operaciones'], ['apps', 'Mis apps', () => M.myApps(), 'Sistema', 'Herramientas HTML'], ['settings', 'Ajustes', () => A.settings(ctx), 'Sistema', 'Seguridad y apariencia'], ['trash', 'Papelera', () => A.files('', true), 'Sistema', 'Recupera o vacía'],
  ['develop', 'Revelador RAW', () => S.develop(), 'Gráficos', 'Revela desde el sensor'], ['contact', 'Hojas de contacto', () => S.contact(), 'Gráficos', 'Para imprimir o enviar'], ['batch', 'Lote de fotos', () => S.batch(), 'Gráficos', 'Tamaño y marca de agua'], ['draw', 'Dibujo', () => S.draw(), 'Gráficos', 'Traza y anota'],
  ['film', 'Rollos', () => L.filmlog(), 'Gráficos', 'Bitácora de película'], ['calendar', 'Calendario', () => O.calendar(), 'Oficina', 'Eventos y avisos'], ['sheet', 'Hojas', () => O.sheets(), 'Oficina', 'Cálculo con fórmulas'], ['pdf', 'PDF', () => O.pdfs(), 'Oficina', 'Lee y busca'], ['code', 'Código', () => O.codes(), 'Accesorios', 'Editor con vista previa'], ['rec', 'Grabadora', () => L.recorder(), 'Multimedia', 'Notas de voz'], ['pass', 'Contraseñas', () => L.passwords(), 'Accesorios', 'Guarda y genera'], ['share', 'Compartir', () => shares(), 'Internet', 'Enlaces que caducan'],
  ['terminal', 'Terminal', () => terminal({ apps: APPS, lock, files: id => A.files(id), sync: () => V.remote ? V.sync() : null }), 'Sistema', 'Línea de comandos'], ['mines', 'Buscaminas', () => G.mines(), 'Juegos', 'Despeja el campo'], ['snake', 'Viborita', () => G.snake(), 'Juegos', 'Come rollos y crece'], ['pairs', 'Parejas', () => G.pairs(), 'Juegos', 'Memoria con imágenes tuyas'],
];
const CATS = [['Todas', 'grid'], ['Accesorios', 'edit'], ['Gráficos', 'image'], ['Internet', 'globe'], ['Juegos', 'flag'], ['Multimedia', 'music'], ['Oficina', 'text'], ['Sistema', 'tune']], ONDESK = ['files', 'trash', 'terminal', 'apps'], DOCK = ['files', 'notes', 'photos', 'music', 'web', 'editor', 'terminal', 'settings'];

// ---- Telegram (se descarga solo si se usa) ----
const loadTg = () => import(new URL('telegram.js', document.baseURI).href);
const ctx = {
  async connect() { const c = await V.secret('telegram'); if (!c || tg) return; const v = V; v._status('sync', 'Conectando'); try { const r = await (await loadTg()).connect(c, s => v.secret('telegram', { ...c, session: s })); if (V !== v) return r.close(); tg = r; await v.attach(tg); } catch (e) { v._status(navigator.onLine ? 'error' : 'offline', e.message); } },
  async setup(c, say) {
    if (document.documentElement.dataset.demo) throw new Error('En la demo no se puede conectar Telegram. Funciona en la versión publicada'); let sess; const r = await (await loadTg()).connect(c, async s => { sess = s; });
    try { if (!c.chat) { say('Conectado. Ahora escribe cualquier mensaje en tu canal privado para detectarlo.'); const ch = await r.findChannel(); c.chat = ch.id; c.title = ch.title; } say('Canal listo. Comprobando permisos…'); const id = await r.put(new Uint8Array(32), 'prueba'); await r.get(id); await r.del([id]); }
    catch (e) { r.close(); throw e; }
    if (!V) return { conn: { ...c, session: sess }, remote: r };
    tg = r; await V.attach(r); if (V.state === 'error') { const m = V.info; ctx.disconnect(); throw new Error(m); } await V.secret('telegram', { ...c, session: sess });
  },
  disconnect() { V.detach(); tg?.close(); tg = null; },
  async wipe() { await end(); await db.clear(); location.hash = ''; location.reload(); },
};

// ---- Entrada ----
const field = (label, o) => { const i = h('input.in', { required: true, ...o }); return [h('label', {}, label, i), i]; };
function gate(...kids) { root.replaceChildren(h('main.gate', {}, h('div.card', {}, h('div.brand', {}, appIcon('logo', 64), h('h1', {}, 'PachiDeskCloud')), ...kids))); root.querySelector('input:not([type=file])')?.focus(); }
const form = (label, fields, run, ...extra) => { const msg = h('p.fmsg', { role: 'alert' }), b = h('button.t.pri.wide', { type: 'submit' }, label); return h('form', { onsubmit: async e => { e.preventDefault(); b.disabled = true; msg.className = 'fmsg'; msg.textContent = 'Un momento…'; await new Promise(r => setTimeout(r, 40)); try { await run(t => { msg.textContent = t; }); } catch (x) { msg.textContent = x.message; msg.className = 'fmsg bad'; } b.disabled = false; } }, ...fields, b, msg, ...extra.filter(Boolean)); };
const linkBtn = (t, f) => h('button.lk', { type: 'button', onclick: f }, t);

function welcome() {
  const [l1, a] = field('Crea una contraseña', { type: 'password', minLength: 10, autocomplete: 'new-password' }), [l2, b] = field('Repítela', { type: 'password', autocomplete: 'new-password' });
  gate(h('p', {}, 'Tu escritorio privado. Todo se cifra aquí, en tu navegador, antes de guardarse.'), form('Crear mi bóveda', [l1, h('p.hint', {}, 'Mínimo 10 caracteres. Cuatro o cinco palabras al azar funcionan muy bien.'), l2], async () => {
    if (a.value !== b.value) throw new Error('Las contraseñas no coinciden'); const r = await Vault.create(a.value); await A.showRecovery(r.recovery, true); start(r.vault);
  }, linkBtn('Ya tengo una bóveda', existing)));
}
function existing() {
  const file = h('input', { type: 'file', hidden: true, onchange: guard(async () => { toast('Restaurando…'); await importBackup(file.files[0]); unlock(); }) }), [l, i] = field('Enlace de vinculación', { autocomplete: 'off' });
  gate(h('h2', {}, 'Abrir una bóveda que ya existe'), h('p', {}, 'Lo más fácil: en tu otro dispositivo abre Ajustes, toca Vincular dispositivo y escanea el código con la cámara de este.'),
    form('Usar enlace', [l], async () => linkGate(parseLink(i.value.trim().split('vincular=').pop()))), h('button.t.wide', { type: 'button', onclick: () => file.click() }, 'Restaurar una copia de seguridad'), file,
    h('details', {}, h('summary', {}, 'Perdí mis dispositivos, pero tengo Telegram'), A.tgForm('Buscar mi bóveda', async (c, say) => { say('Conectando con Telegram…'); const { conn, remote } = await ctx.setup(c, say), pin = await remote.pinned(); if (!pin) { remote.close(); throw new Error('Ese canal no contiene una bóveda'); } await adoptRemote(await remote.get(pin.id)); remote.close(); unlock(false, conn); }, { find: true })), linkBtn('Volver', welcome));
}
function linkGate(link) {
  const [l, p] = field('Contraseña', { type: 'password', autocomplete: 'current-password' });
  gate(h('p', {}, 'Escribe la contraseña de tu bóveda para vincular este dispositivo.'), form('Vincular', [l], async say => { const { vault } = await useLink(link, p.value); say(''); start(vault); }), linkBtn('Cancelar', () => boot()));
}
function unlock(rec = false, conn) {
  const [l, p] = field(rec ? 'Clave de recuperación' : 'Contraseña', { type: rec ? 'text' : 'password', autocomplete: rec ? 'off' : 'current-password' });
  gate(form('Entrar', [l], async () => {
    const r = await Vault.unlock(p.value, rec); if (conn) await r.vault.secret('telegram', conn);
    if (rec) { const [a1, a] = field('Contraseña nueva (mínimo 10 caracteres)', { type: 'password', minLength: 10, autocomplete: 'new-password' }), [b1, b] = field('Repítela', { type: 'password', autocomplete: 'new-password' }); return gate(h('p', {}, 'Clave correcta. Elige una contraseña nueva.'), form('Guardar y entrar', [a1, b1], async () => { if (a.value !== b.value) throw new Error('Las contraseñas no coinciden'); await r.vault.resetPassword(r.master, a.value); start(r.vault); })); }
    start(r.vault);
  }, !rec && h('div.bio'), linkBtn(rec ? 'Usar mi contraseña' : 'Olvidé mi contraseña', () => unlock(!rec, conn))));
  if (!rec) bio.has().then(on => { const b = $('.bio'); if (on && b) b.replaceChildren(h('button.t.wide', { type: 'button', onclick: guard(async () => { const hd = await Vault.header(), r = await Vault.unlock(await bio.open(hd.id), 'llave'); start(r.vault); }) }, icon('finger', 20), ' Entrar con huella')); });
  const q = new URLSearchParams(location.search).get('recibido'); if (+q > 0) toast(`${q} ${+q === 1 ? 'elemento recibido y cifrado' : 'elementos recibidos y cifrados'}. Entra para guardarlo`);
}

// ---- Escritorio ----
let releaseLock, find = () => {};
async function start(v) {
  if (navigator.locks) { const got = await new Promise(r => navigator.locks.request('ycd-vault', { ifAvailable: true }, l => { r(!!l); return l && new Promise(k => { releaseLock = k; }); }).catch(() => r(true))); if (!got) { toast('La bóveda ya está abierta en otra pestaña', true); return unlock(); } }
  V = v; A.setVault(v);
  const by = id => APPS.find(a => a[0] === id), docked = () => V.prefs.dock || DOCK;
  const clock = h('button.clock', { type: 'button', 'aria-label': 'Calendario', onclick: () => toggleCal() }), tasks = h('div.tasks'), pager = h('div.pager', { role: 'group', 'aria-label': 'Áreas de trabajo' }), cal = h('div.cal', { hidden: true }), status = h('button.st', { type: 'button', onclick: () => A.settings(ctx) }), dock = h('nav.dock', { 'aria-label': 'Lanzador' });
  const pin = id => ({ ic: 'star', label: docked().includes(id) ? 'Quitar del lanzador' : 'Agregar al lanzador', on: guard(() => V.setPref('dock', docked().includes(id) ? docked().filter(x => x !== id) : [...docked(), id])) });
  const appCtx = a => e => { e.preventDefault(); if (!small()) sheet(a[1], [{ ic: 'play', label: 'Abrir', on: a[2] }, pin(a[0])], e); };
  let dk; const drawDock = () => { const d = docked().map(by).filter(Boolean), k = d.map(a => a[0]).join(); if (k === dk) return; dk = k; dock.replaceChildren(...d.map(a => h('button', { type: 'button', 'aria-label': a[1], title: a[1], 'data-app': a[0], onclick: a[2], oncontextmenu: appCtx(a) }, appIcon(a[0], 42)))); };
  // Menú de aplicaciones: búsqueda, lista y categorías
  let cat = 'Todas'; const search = h('input.in', { placeholder: 'Buscar apps y archivos', 'aria-label': 'Buscar', oninput: () => fill(), onkeydown: e => { if (e.key === 'Enter') res.querySelector('.nrow')?.click(); if (e.key === 'Escape') toggle(false); } }), res = h('div.mres'), cats = h('div.cats'), desk = h('div', { id: 'desk' }), toggle = o => { desk.classList.toggle('menuopen', o); if (desk.classList.contains('menuopen')) { search.value = ''; cat = 'Todas'; fill(); if (!small()) search.focus(); } };
  const fill = () => {
    const q = search.value.trim().toLowerCase(), row = (ic, t, d, f, c) => h('button.nrow', { type: 'button', oncontextmenu: c, onclick: () => { toggle(false); f(); } }, ic, h('span', {}, t, d && h('small', {}, d)));
    cats.replaceChildren(...CATS.map(([c, ic]) => h('button' + (c === cat && !q ? '.on' : ''), { type: 'button', onclick: () => { cat = c; search.value = ''; fill(); } }, icon(ic, 17), h('span', {}, c))));
    res.replaceChildren(...APPS.filter(a => q ? a[1].toLowerCase().includes(q) : cat === 'Todas' || a[3] === cat).map(a => row(appIcon(a[0], 32), a[1], a[4], a[2], appCtx(a))), ...(q ? V.files(n => n.n.toLowerCase().includes(q)).slice(0, 30).map(n => row(icon('file'), n.n, '', () => A.openFile(n))) : [])); if (!res.children.length) res.append(h('p.empty', {}, 'Sin resultados')); res.scrollTop = 0;
  };
  const menu = h('div.menu', {}, search, h('div.mcols', {}, res, cats), h('div.mfoot', {}, btn('tune', 'Ajustes', () => { toggle(false); A.settings(ctx); }, { text: 1 }), btn('lock', 'Bloquear', () => lock(), { text: 1 })));
  find = () => { toggle(false); openSearch({ apps: APPS, settings: x => A.settings(ctx, x) }); };
  const tap = () => small() || matchMedia('(pointer: coarse)').matches, wall = h('div.wall'), area = h('div', { id: 'area' }, wall, h('div.dicons', {}, h('button.pill', { type: 'button', onclick: () => find() }, icon('search', 18), 'Buscar en todo'), APPS.map(a => h('button' + (ONDESK.includes(a[0]) ? '.dk' : ''), { type: 'button', 'data-app': a[0], ondblclick: () => { if (!tap()) a[2](); }, onclick: () => { if (tap()) a[2](); }, onkeydown: e => { if (e.key === 'Enter') a[2](); }, oncontextmenu: appCtx(a) }, a[0] === 'files' ? h('span.homei', {}, fileIcon('dir', 52)) : null, appIcon(a[0], 48), h('span', {}, a[1])))));
  area.addEventListener('contextmenu', e => { if (small() || e.target !== wall && !e.target.classList.contains('dicons')) return; e.preventDefault(); sheet('', [{ ic: 'newfolder', label: 'Crear carpeta', on: guard(async () => { const n = await ask('Nueva carpeta', 'Carpeta'); if (n) { await V.mkdir('', n); A.files(); } }) }, { ic: 'text', label: 'Crear nota', on: () => A.note(null) }, { ic: 'upload', label: 'Subir archivos', on: () => A.pick('', f => A.importFiles(f, '')) }, '-', { ic: 'term', label: 'Abrir terminal', on: by('terminal')[2] }, { ic: 'folder', label: 'Abrir Archivos', on: by('files')[2] }, '-', { ic: 'wall', label: 'Cambiar fondo y tema', on: () => A.settings(ctx, 'Apariencia') }, { ic: 'grid', label: 'Aplicaciones', on: () => toggle(true) }], e); });
  desk.append(h('header.panel', {}, h('button.mbtn', { type: 'button', 'aria-label': 'Aplicaciones', onclick: () => toggle() }, appIcon('logo', 22), h('span', {}, 'Aplicaciones')), h('i.sep'), tasks, pager, h('i.sep'), btn('search', 'Buscar en todo', () => find()), status, clock, btn('lock', 'Bloquear', () => lock())), area, menu, cal, dock); root.replaceChildren(desk);
  area.addEventListener('pointerdown', () => { toggle(false); cal.hidden = true; }); area.addEventListener('dragover', e => e.preventDefault()); area.addEventListener('drop', e => { e.preventDefault(); A.importFiles(e.dataTransfer.files, ''); });
  let month; const drawCal = () => { const now = new Date(), y = month.getFullYear(), m = month.getMonth(), n = new Date(y, m + 1, 0).getDate(), pad = (new Date(y, m, 1).getDay() + 6) % 7, mv = d => () => { month = new Date(y, m + d, 1); drawCal(); }; cal.replaceChildren(h('div.ch', {}, btn('back', 'Mes anterior', mv(-1)), h('b', {}, month.toLocaleDateString('es', { month: 'long', year: 'numeric' })), btn('fwd', 'Mes siguiente', mv(1))), h('div.cg', {}, ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map(d => h('small', {}, d)), Array.from({ length: pad }, () => h('i')), Array.from({ length: n }, (_, i) => h('span' + (i + 1 === now.getDate() && m === now.getMonth() && y === now.getFullYear() ? '.hoy' : ''), {}, String(i + 1))))); }, toggleCal = () => { cal.hidden = !cal.hidden; const d = new Date(); month = new Date(d.getFullYear(), d.getMonth(), 1); drawCal(); };
  onWins(() => {
    const here = wins.filter(w => small() || w.ws === space); tasks.replaceChildren(...here.map(w => h('button' + (w === top() ? '.on' : '') + (w.min ? '.mn' : ''), { type: 'button', title: w.title, onclick: () => w === top() ? minimize(w) : focusWin(w), oncontextmenu: e => { e.preventDefault(); winMenu(w, e); }, onauxclick: e => { if (e.button === 1) closeWin(w); } }, appIcon(w.ic, 18), h('span', {}, w.title)))); desk.classList.toggle('busy', !!top());
    const r = area.getBoundingClientRect(); pager.replaceChildren(...Array.from({ length: SPACES }, (_, i) => h('button' + (i === space ? '.on' : ''), { type: 'button', 'aria-label': `Área de trabajo ${i + 1}`, 'aria-pressed': String(i === space), onclick: () => goSpace(i) }, wins.filter(w => w.ws === i && !w.min).map(w => { const s = w.el, c = s.classList, L = c.contains('max') || c.contains('tl') ? 0 : c.contains('tr') ? 50 : parseFloat(s.style.left) / r.width * 100, T = /\b(max|tl|tr)\b/.test(s.className) ? 0 : parseFloat(s.style.top) / r.height * 100, w1 = c.contains('max') ? 100 : c.contains('tl') || c.contains('tr') ? 50 : parseFloat(s.style.width) / r.width * 100, h1 = /\b(max|tl|tr)\b/.test(s.className) ? 100 : parseFloat(s.style.height) / r.height * 100; return h('i', { style: `left:${L}%;top:${T}%;width:${w1}%;height:${h1}%` }); }))));
  }); goSpace(0);
  const tick = () => { const d = new Date(), t = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); clock.textContent = small() ? t : d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }) + '  ' + t; }; tick(); V._clock = setInterval(tick, 10000);
  const stat = () => { const m = { local: ['device', 'Solo en este dispositivo'], sync: ['cloud', V.info || 'Sincronizando'], ok: ['cloudok', 'Todo sincronizado'], offline: ['device', 'Sin conexión'], error: ['warn', V.info] }[V.state]; status.className = 'st ' + V.state; status.replaceChildren(icon(m[0]), h('span', {}, V.state === 'sync' ? m[1] : '')); status.title = m[1]; status.setAttribute('aria-label', m[1]); }; V.addEventListener('status', stat); stat();
  let wid; const look = async () => { const D = document.documentElement.dataset; D.theme = V.prefs.theme || 'claro'; D.accent = V.prefs.accent || 'azul'; wall.dataset.paper = V.prefs.paper || 'ondas'; drawDock(); const id = V.prefs.wall || ''; if (id === wid) return; wid = id; try { const n = V.nodes[id]; const u = n && !n.x ? URL.createObjectURL(await viewable(n, await V.read(id))) : null; if (wallUrl) URL.revokeObjectURL(wallUrl); wallUrl = u; wall.style.backgroundImage = u ? `url(${u})` : ''; } catch { wid = null; } }; V.addEventListener('change', look); look();
  poke(); navigator.storage?.persist?.(); ctx.connect(); inbox(); V._al = setInterval(O.alarms, 20000); O.alarms(); setTimeout(async () => { if (V === v && await A.backupDue()) toast(V.remote ? 'Hace tiempo que no guardas una copia de seguridad' : 'Tus archivos solo están en este dispositivo. Guarda una copia', false, { label: 'Ver', on: () => A.settings(ctx, 'Copia de seguridad') }); }, 2500);
  V._poll = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) V.remote ? V.sync() : ctx.connect(); }, 60000);
}
// Atajos: Ctrl+Alt+T terminal, Ctrl+Alt+flechas áreas, Alt+F2 menú
addEventListener('keydown', e => { if (!V || small()) return; if (e.ctrlKey && e.altKey) { const k = e.key.toLowerCase(); if (k === 't') { e.preventDefault(); APPS.find(a => a[0] === 'terminal')[2](); } if (k === 'arrowright' || k === 'arrowleft') { e.preventDefault(); goSpace(space + (k === 'arrowright' ? 1 : -1)); } } if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); find(); } if (e.altKey && e.key === 'F2') { e.preventDefault(); $('.mbtn')?.click(); } });
async function end() { if (!V) return; for (const w of [...wins]) { await w.flush?.(); } for (const w of [...wins]) { w.el.remove(); } resetWins(); A.stopMusic(); document.querySelectorAll('.mbg,.prog').forEach(e => e.remove()); clearInterval(V._clock); clearInterval(V._poll); clearInterval(V._al); stopAll(); clearTimeout(V._t); await V._saving; tg?.close(); tg = null; V.remote = null; if (wallUrl) { URL.revokeObjectURL(wallUrl); wallUrl = null; } V = null; A.setVault(null); releaseLock?.(); releaseLock = null; }
async function lock() { if (!V) return; await end(); location.reload(); } // recargar borra de la memoria llaves y textos
function poke() { clearTimeout(idle); const m = V?.prefs.lock ?? 15; if (V && m) idle = setTimeout(() => { const playing = navigator.mediaSession?.playbackState === 'playing' || V?.state === 'sync' || sharing() > 0; playing ? poke() : lock(); }, m * 60000); }
['pointerdown', 'keydown'].forEach(t => addEventListener(t, poke, { passive: true, capture: true }));
addEventListener('hashchange', () => { if (/vincular=|recibir=/.test(location.hash)) location.reload(); });
addEventListener('online', () => V && (V.remote ? V.sync() : ctx.connect()));
document.addEventListener('visibilitychange', () => { if (V) document.visibilityState === 'visible' ? V.schedule(300) : wins.forEach(w => w.flush?.()); });

// El código de vinculación sale de la barra de direcciones y del historial en cuanto se lee.
let linkCode = location.hash.match(/vincular=([\w-]+)/);
if (linkCode) history.replaceState(null, '', location.pathname + location.search);
// Lo que otras apps compartieron con PachiDeskCloud, ya cifrado, se guarda en Recibidos.
const inbox = guard(async () => {
  const v = V, q = new URLSearchParams(location.search).get('recibido'); if (q !== null) history.replaceState(history.state, '', location.pathname); if (q === 'error') toast('No se pudo recibir lo que compartiste', true); await v.readyInbox(); const got = await v.takeInbox(); if (!got.length || V !== v) return;
  const p = A.inFolder('Recibidos') || (await v.mkdir('', 'Recibidos')).id; for (const x of got) { const n = await A.importFiles([x.file], p); if (n.length) await v.dropInbox(x.key); } A.files(p);
});
const recv = location.hash.match(/recibir=([\w-]+)/)?.[1]; if (recv) history.replaceState(null, '', location.pathname);
async function boot() {
  if (recv) return receive(recv, (...k) => gate(...k));
  const m = linkCode; linkCode = null;
  try { const has = await Vault.header(); if (m) { const l = parseLink(m[1]); if (has && has.id !== l.header.id && !await confirmBox('Este dispositivo ya tiene una bóveda', 'Si continúas, se reemplazará por la que estás vinculando.', 'Continuar', true)) return unlock(); return linkGate(l); } has ? unlock() : welcome(); if (!has && new URLSearchParams(location.search).get('recibido')) toast('Primero crea tu bóveda y vuelve a compartir', true); }
  catch (e) { gate(h('p.fmsg.bad', {}, m ? e.message : 'Este navegador no permite guardar datos aquí. Prueba fuera del modo incógnito.')); }
}
if (!window.isSecureContext || !crypto.subtle) gate(h('p.fmsg.bad', {}, 'PachiDeskCloud necesita abrirse con https:// para poder cifrar.')); else { backButton(); boot(); }
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
if (location.hostname === 'localhost') globalThis.__ycd = { // solo para las pruebas
  get vault() { return V; }, attach: r => { tg = r; return V.attach(r); }, get state() { return V?.state; }, get info() { return V?.info; }, sync: () => V.sync() };
