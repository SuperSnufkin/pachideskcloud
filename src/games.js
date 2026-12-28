// Minijuegos: Buscaminas, Viborita y Parejas. Los récords se guardan cifrados con la bóveda.
import { h, icon, btn, openWin, small, wins } from './ui.js';
import { V } from './apps.js';
import { isPhoto } from './media.js';
const best = k => V.prefs.scores?.[k], record = (k, v, low) => { const b = best(k); if (b != null && (low ? v >= b : v <= b)) return false; V.setPref('scores', { ...V.prefs.scores, [k]: v }).catch(() => {}); return true; };
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- Buscaminas ----
const LV = { facil: ['Fácil', 9, 9, 10], medio: ['Medio', 10, 14, 24], dificil: ['Difícil', 16, 16, 40] };
export function mines() {
  let lv = 'facil', W, H, N, cells, live, over, t, t0, flags, left, flagMode = false; const grid = h('div.mg', { role: 'grid', 'aria-label': 'Campo' }), cnt = h('b'), tm = h('b', {}, '0:00'), msg = h('p.gmsg', { role: 'status' }), pick = h('select.in', { 'aria-label': 'Dificultad', onchange: () => { lv = pick.value; reset(); } }, Object.entries(LV).map(([k, v]) => h('option', { value: k }, v[0]))), fb = btn('flag', 'Modo bandera', () => { flagMode = !flagMode; fb.classList.toggle('on', flagMode); fb.setAttribute('aria-pressed', String(flagMode)); });
  const near = i => { const x = i % W, y = i / W | 0, r = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) r.push((y + b) * W + x + a); return r; };
  const info = () => { cnt.textContent = String(N - flags); const b = best('minas-' + lv); msg.textContent = over || (b != null ? `Récord: ${mmss(b)}` : 'Toca para despejar. Mantén presionado para poner bandera.'); };
  function reset() {
    [, W, H, N] = LV[lv]; clearInterval(t); live = false; over = ''; flags = 0; left = W * H - N; tm.textContent = '0:00'; cells = Array.from({ length: W * H }, () => ({ m: false, o: false, f: false, n: 0 })); grid.style.cssText = `--w:${W};--h:${H}`;
    grid.replaceChildren(...cells.map((c, i) => { let hold, held; const b = h('button', { type: 'button', 'aria-label': `Fila ${(i / W | 0) + 1}, columna ${i % W + 1}`, onclick: () => { if (held) { held = false; return; } flagMode && !c.o ? flag(i) : open(i); }, oncontextmenu: e => { e.preventDefault(); if (!held && e.pointerType !== 'touch') flag(i); }, onpointerdown: e => { if (e.pointerType !== 'mouse') { held = false; hold = setTimeout(() => { held = true; flag(i); navigator.vibrate?.(20); }, 380); } }, onpointerup: () => clearTimeout(hold), onpointerleave: () => clearTimeout(hold), onpointercancel: () => clearTimeout(hold), onkeydown: e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[e.key]; if (d) { e.preventDefault(); grid.children[i + d]?.focus(); } if (e.key === 'f') flag(i); } }); return c.el = b; })); info();
  }
  function begin(i) { const no = new Set([i, ...near(i)]); shuffle([...cells.keys()].filter(k => !no.has(k))).slice(0, N).forEach(k => { cells[k].m = true; }); cells.forEach((c, k) => { c.n = near(k).filter(j => cells[j].m).length; }); live = true; t0 = Date.now(); t = setInterval(() => { if (!grid.isConnected) return clearInterval(t); tm.textContent = mmss(Math.floor((Date.now() - t0) / 1000)); }, 500); }
  const flag = i => { const c = cells[i]; if (over || c.o) return; c.f = !c.f; flags += c.f ? 1 : -1; c.el.replaceChildren(...(c.f ? [icon('flag', 16)] : [])); c.el.classList.toggle('fl', c.f); info(); };
  function open(i) {
    if (over) return; if (!live) begin(i); const c = cells[i]; if (c.f) return;
    if (c.o) { const nb = near(i); if (c.n && nb.filter(k => cells[k].f).length === c.n) nb.filter(k => !cells[k].o && !cells[k].f).forEach(k => { if (!over) dig(k); }); info(); return; } dig(i); info();
  }
  function dig(i) {
    if (cells[i].m) { finish(false, i); return; } const q = [i]; while (q.length) { const k = q.pop(), c = cells[k]; if (c.o || c.f) continue; c.o = true; left--; c.el.className = 'op n' + c.n; c.el.textContent = c.n || ''; if (!c.n) q.push(...near(k)); } if (!left) finish(true);
  }
  function finish(win, i) { clearInterval(t); const s = Math.max(1, Math.round((Date.now() - t0) / 1000)); cells.forEach((c, k) => { if (c.m && !(win && c.f)) { c.el.classList.add(win ? 'fl' : 'mn'); c.el.replaceChildren(win ? icon('flag', 16) : h('i.bomb')); if (k === i) c.el.classList.add('hit'); } }); over = win ? (record('minas-' + lv, s, true) ? `¡Ganaste en ${mmss(s)}, nuevo récord!` : `¡Ganaste en ${mmss(s)}!`) : 'Pisaste una mina. Inténtalo otra vez.'; if (win) flags = N; }
  openWin({ key: 'mines', title: 'Buscaminas', ic: 'mines', w: 460, h: 600, onclose: () => clearInterval(t), body: h('div.app.game', {}, h('div.tools', {}, pick, h('span.gs', {}, icon('flag', 15), cnt), h('span.gs', {}, tm), h('div.acts', {}, fb, btn('reload', 'Juego nuevo', reset))), h('div.gwrap', {}, grid), msg) }); if (!cells) reset(); 
}

// ---- Viborita ----
export function snake() {
  const S = 17, cv = h('canvas', { 'aria-label': 'Tablero de Viborita', tabIndex: 0 }), sc = h('b', {}, '0'), hi = h('b', {}, String(best('viborita') || 0)), msg = h('div.over'); let body, dir, q, food, on = false, dead = false, last = 0, raf, pts, px = 0, sx, sy;
  const place = () => { const free = []; for (let i = 0; i < S * S; i++) if (!body.some(b => b[1] * S + b[0] === i)) free.push(i); if (!free.length) return null; const k = free[Math.random() * free.length | 0]; return [k % S, k / S | 0]; };
  const reset = () => { body = [[8, 8], [7, 8], [6, 8]]; dir = [1, 0]; q = []; pts = 0; dead = false; on = false; food = place(); sc.textContent = '0'; say('Desliza o usa las flechas para empezar'); draw(); };
  const say = t => { msg.textContent = t; msg.hidden = !t; }, pause = () => { if (on) { on = false; say('En pausa. Muévete para seguir'); } };
  const turn = (x, y) => { if (dead) return; const l = q.at(-1) || dir; if (x === -l[0] && y === -l[1] && (on || pts)) return; if (!on && x === -dir[0] && y === -dir[1]) return; if ((x !== l[0] || y !== l[1]) && q.length < 3) q.push([x, y]); if (!on) { on = true; say(''); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } };
  function step() {
    if (q.length) dir = q.shift(); const n = [body[0][0] + dir[0], body[0][1] + dir[1]], eat = food && n[0] === food[0] && n[1] === food[1];
    if (n[0] < 0 || n[1] < 0 || n[0] >= S || n[1] >= S || body.slice(0, eat ? undefined : -1).some(b => b[0] === n[0] && b[1] === n[1])) { on = false; dead = true; const r = record('viborita', pts); hi.textContent = String(best('viborita') || 0); say(r && pts ? `¡Nuevo récord: ${pts}! Toca para jugar otra vez` : `Hiciste ${pts}. Toca para jugar otra vez`); navigator.vibrate?.(60); return; }
    body.unshift(n); if (eat) { pts++; sc.textContent = String(pts); food = place(); if (!food) { on = false; dead = true; record('viborita', pts); say('¡Llenaste el tablero!'); } } else body.pop();
  }
  const tick = t => { if (!on || !cv.isConnected) return; const w = Math.max(75, 170 - pts * 3); if (t - last >= w) { last = t; step(); draw(); } raf = requestAnimationFrame(tick); };
  function draw() {
    const r = Math.min(cv.parentNode?.clientWidth || 300, cv.parentNode?.clientHeight || 300), d = devicePixelRatio || 1, k = Math.floor((r - 24) * d / S); if (k < 2) return; if (px !== k) { px = k; cv.width = cv.height = k * S; cv.style.width = cv.style.height = k * S / d + 'px'; }
    const x = cv.getContext('2d'); for (let i = 0; i < S * S; i++) { x.fillStyle = (i % S + (i / S | 0)) % 2 ? '#223a2a' : '#1e3425'; x.fillRect(i % S * k, (i / S | 0) * k, k, k); }
    if (food) { const [a, b] = [food[0] * k, food[1] * k]; x.fillStyle = '#e9b23c'; x.beginPath(); x.roundRect(a + k * .2, b + k * .22, k * .52, k * .62, k * .08); x.fill(); x.fillStyle = '#2a2320'; x.fillRect(a + k * .16, b + k * .16, k * .6, k * .12); x.fillRect(a + k * .16, b + k * .78, k * .6, k * .12); x.fillRect(a + k * .36, b + k * .04, k * .2, k * .14); x.fillStyle = '#d2563f'; x.fillRect(a + k * .2, b + k * .44, k * .52, k * .16); } // un rollo de película
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = dead ? '#8b9a86' : '#9bd866'; x.lineWidth = k * .72; x.beginPath(); body.forEach(([a, b], i) => { x[i ? 'lineTo' : 'moveTo']((a + .5) * k, (b + .5) * k); }); x.stroke(); const [a, b] = body[0]; x.fillStyle = '#14281a'; for (const s of [-1, 1]) { x.beginPath(); x.arc((a + .5 + dir[0] * .12 + dir[1] * .18 * s) * k, (b + .5 + dir[1] * .12 + dir[0] * .18 * s) * k, k * .08, 0, 7); x.fill(); }
  }
  const K = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }, wrap = h('div.gwrap.sn', { onpointerdown: e => { sx = e.clientX; sy = e.clientY; cv.focus(); if (dead) { reset(); sx = null; } }, onpointermove: e => { if (sx == null || !e.buttons) return; const x = e.clientX - sx, y = e.clientY - sy; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; Math.abs(x) > Math.abs(y) ? turn(Math.sign(x), 0) : turn(0, Math.sign(y)); sx = e.clientX; sy = e.clientY; } }, cv, msg);
  const had = wins.some(w => w.key === 'snake'), win = openWin({ key: 'snake', title: 'Viborita', ic: 'snake', w: 460, h: 560, onclose: () => { on = false; ro.disconnect(); document.removeEventListener('visibilitychange', pause); }, body: h('div.app.game', { onkeydown: e => { const k = K[e.key] || K[e.key.toLowerCase()]; if (k) { e.preventDefault(); if (dead) reset(); turn(...k); } if (e.key === ' ') { e.preventDefault(); dead ? reset() : pause(); } } }, h('div.tools', {}, h('span.gs', {}, 'Rollos ', sc), h('span.gs', {}, 'Récord ', hi), h('div.acts', {}, btn('pause', 'Pausa', pause), btn('reload', 'Juego nuevo', reset))), wrap) }); if (had) return;
  const ro = new ResizeObserver(() => { px = 0; draw(); if (win.min) pause(); }); ro.observe(wrap); document.addEventListener('visibilitychange', pause); reset(); cv.focus();
}

// ---- Parejas: con miniaturas de tus propias fotos cuando hay suficientes ----
const SHAPES = ['M24 8l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', 'M8 17h8l3-5h10l3 5h8v21H8zM24 20a7 7 0 100 14 7 7 0 000-14z', 'M24 6a18 18 0 100 36 18 18 0 000-36zM24 14a10 10 0 010 20z', 'M10 38L24 10l14 28z', 'M12 12h24v24H12zM18 18h12v12H18z', 'M24 41C4 27 10 9 24 18c14-9 20 9 0 23z', 'M27 5L12 27h10l-3 16 17-23H25z', 'M33 34a15 15 0 01-6-27 17 17 0 106 27z', 'M24 7c10 13 12 17 12 22a12 12 0 01-24 0c0-5 2-9 12-22z', 'M7 21h34v6H7zM21 7h6v34h-6z'], COL = ['#d9a02c', '#4a6fa5', '#c2563f', '#3f8f6b', '#7a5aa8', '#c74a72', '#d0741e', '#50618c', '#2f8fa3', '#7c8b32'];
export function pairs() {
  let n = 8, first, lock, moves, found, urls = []; const grid = h('div.pg'), mv = h('b', {}, '0'), msg = h('p.gmsg', { role: 'status' }), pick = h('select.in', { 'aria-label': 'Tamaño', onchange: () => { n = +pick.value; reset(); } }, [[6, '6 pares'], [8, '8 pares'], [10, '10 pares']].map(([v, t]) => h('option', { value: v, selected: v === 8 }, t)));
  const free = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
  async function reset() {
    free(); first = null; lock = false; moves = found = 0; mv.textContent = '0'; const imgs = []; for (const f of shuffle(V.files(isPhoto))) { if (imgs.length >= n) break; if (imgs.some(i => i.cid === f.cid)) continue; const b = await V.thumb(f.cid).catch(() => null); if (b) { const u = URL.createObjectURL(b); urls.push(u); imgs.push({ cid: f.cid, u }); } }
    const own = imgs.length, faces = Array.from({ length: n }, (_, i) => () => { if (imgs[i]) return h('img', { src: imgs[i].u, alt: 'Foto ' + (i + 1), draggable: false }); const d = h('span.shape', { role: 'img', 'aria-label': 'Figura ' + (i + 1) }); d.innerHTML = `<svg viewBox="0 0 48 48"><path fill-rule="evenodd" fill="${COL[i]}" d="${SHAPES[i]}"/></svg>`; return d; }), b = best('parejas-' + n);
    msg.textContent = (b ? `Récord: ${b} intentos. ` : '') + (own >= n ? 'Todas son fotos tuyas.' : own ? `Con ${own} fotos tuyas; agrega más para completarlas.` : 'Agrega fotos a la bóveda y aparecerán aquí.'); grid.style.setProperty('--c', n === 6 ? 3 : 4);
    grid.replaceChildren(...shuffle([...Array(n * 2).keys()]).map((k, i) => { const v = k % n, c = h('button.cd', { type: 'button', 'aria-label': `Carta ${i + 1}, boca abajo`, onclick: () => flip(c, v, i) }, h('span.in3', {}, h('span.bk', {}, icon('image', 24)), h('span.fr', {}, faces[v]()))); return c; }));
  }
  function flip(c, v, i) {
    if (lock || c.classList.contains('up')) return; c.classList.add('up'); c.setAttribute('aria-label', `Carta ${i + 1}, imagen ${v + 1}`); if (!first) { first = { c, v, i }; return; } moves++; mv.textContent = String(moves); const a = first; first = null;
    if (a.v === v) { a.c.classList.add('ok'); c.classList.add('ok'); if (++found === n) msg.textContent = record('parejas-' + n, moves, true) ? `¡Listo en ${moves} intentos, nuevo récord!` : `¡Listo en ${moves} intentos!`; return; } lock = true; setTimeout(() => { for (const x of [a, { c, i }]) { x.c.classList.remove('up'); x.c.setAttribute('aria-label', `Carta ${x.i + 1}, boca abajo`); } lock = false; }, 850);
  }
  const had = wins.some(w => w.key === 'pairs'); openWin({ key: 'pairs', title: 'Parejas', ic: 'pairs', w: 480, h: 620, onclose: free, body: h('div.app.game', {}, h('div.tools', {}, pick, h('span.gs', {}, 'Intentos ', mv), h('div.acts', {}, btn('reload', 'Juego nuevo', reset))), h('div.gwrap', {}, grid), msg) }); if (!had) reset();
}
