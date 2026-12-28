// Terminal de la bóveda: comandos al estilo Unix que trabajan sobre los archivos cifrados. No es un Linux real.
import { h, openWin, size, icon, toast, closeWin } from './ui.js';
import { V, openFile, compress, extract } from './apps.js';
import { compute } from './more.js';
import { kind } from './media.js';
import { createSHA256 } from 'hash-wasm';

const HOME = '';
const norm = (cwd, p) => { let id = /^[~/]/.test(p) ? HOME : cwd; for (const s of p.replace(/^~/, '').split('/')) { if (!s || s === '.') continue; if (s === '..') { id = V.nodes[id]?.p || HOME; continue; } if (id && V.nodes[id].t !== 'd') return null; const n = V.list(id).find(k => k.n === s); if (!n) return null; id = n.id; } return id; };
const isDir = id => id === HOME || V.nodes[id]?.t === 'd', full = id => id === HOME ? '~' : '~/' + V.path(id).map(n => n.n).join('/');
const need = (c, p) => { const id = norm(c.cwd, p); if (id === null) throw new Error(`${p}: no existe`); return id; };
const needFile = (c, p) => { const id = need(c, p); if (isDir(id)) throw new Error(`${p}: es una carpeta`); return id; };
const split = p => { const i = p.replace(/\/+$/, '').lastIndexOf('/'); p = p.replace(/\/+$/, ''); return i < 0 ? ['.', p] : [p.slice(0, i) || '/', p.slice(i + 1)]; };
const target = (c, p) => { const [d, name] = split(p), dir = need(c, d); if (!isDir(dir)) throw new Error(`${d}: no es una carpeta`); if (!name || name === '.' || name === '..') throw new Error('Falta el nombre'); return { dir, name }; };
const readText = async id => { const n = V.nodes[id]; if (n.s > 4e6) throw new Error(`${n.n}: demasiado grande para mostrarlo`); const t = await (await V.read(id)).text(); if (t.slice(0, 2000).includes('\0')) throw new Error(`${n.n}: es un archivo binario. Usa «abrir»`); return t; };
const lines = t => { const a = t.split('\n'); if (a.at(-1) === '') a.pop(); return a; };
const input = async (c, a) => a.length ? (await Promise.all(a.map(p => readText(needFile(c, p))))).join('') : c.stdin ?? (() => { throw new Error('Falta el archivo'); })();
const flags = a => { const f = new Set(), r = []; let end = false; for (const x of a) { if (!end && x === '--') end = true; else if (!end && /^-[a-zA-Z]+$/.test(x)) [...x.slice(1)].forEach(k => f.add(k)); else r.push(x); } return { f, r }; };
const nArg = (a, d) => { const i = a.findIndex(x => /^-n?\d+$/.test(x) || x === '-n'); if (i < 0) return [d, a]; const v = a[i] === '-n' ? +a[i + 1] : +a[i].replace(/^-n?/, ''); if (!(v >= 0)) throw new Error('Número no válido'); return [v, a.filter((_, j) => j !== i && !(a[i] === '-n' && j === i + 1))]; };
const walk = function* (id, pre = '') { for (const n of V.list(id).sort((a, b) => a.n.localeCompare(b.n, 'es'))) { yield [n, pre + n.n]; if (n.t === 'd') yield* walk(n.id, pre + n.n + '/'); } };
const total = id => { if (!isDir(id)) return V.nodes[id].s; let s = 0; for (const [n] of walk(id)) s += n.s || 0; return s; };
const glob = p => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
const stamp = t => new Date(t).toLocaleString('es', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const C = {
  ayuda: ['ayuda [comando]', 'Muestra los comandos', (c, a) => { if (a[0]) { const k = ALIAS[a[0]] || a[0]; if (!C[k]) throw new Error(`No conozco «${a[0]}»`); return `${C[k][0]}\n  ${C[k][1]}`; } return { text: Object.values(C).map(x => x[0].padEnd(30) + x[1]).join('\n'), help: Object.values(C) }; }],
  ls: ['ls [-l] [carpeta]', 'Lista archivos', (c, a) => { const { f, r } = flags(a), out = [], many = r.length > 1; for (const p of r.length ? r : ['.']) { const id = need(c, p), ns = isDir(id) ? V.list(id).sort((x, y) => (x.t === y.t ? x.n.localeCompare(y.n, 'es', { numeric: true }) : x.t === 'd' ? -1 : 1)) : [V.nodes[id]]; if (many) out.push(p + ':'); if (f.has('l')) ns.forEach(n => out.push(`${n.t === 'd' ? 'd' : '-'}  ${(n.t === 'd' ? '-' : size(n.s)).padStart(9)}  ${stamp(n.m).padEnd(20)}  ${n.n}${n.t === 'd' ? '/' : ''}`)); else ns.forEach(n => out.push(n.n + (n.t === 'd' ? '/' : ''))); } return { text: out.join('\n'), names: !f.has('l') }; }],
  cd: ['cd [carpeta]', 'Cambia de carpeta', (c, a) => { const id = need(c, a[0] || '~'); if (!isDir(id)) throw new Error(`${a[0]}: no es una carpeta`); c.sh.cwd = id; }],
  pwd: ['pwd', 'Dice en qué carpeta estás', c => full(c.cwd)],
  tree: ['tree [carpeta]', 'Dibuja el árbol de carpetas', (c, a) => { const id = need(c, a[0] || '.'), out = [full(id)]; const go = (i, p) => { const k = V.list(i).sort((x, y) => x.n.localeCompare(y.n, 'es')); k.forEach((n, j) => { const z = j === k.length - 1; out.push(p + (z ? '└── ' : '├── ') + n.n); if (n.t === 'd') go(n.id, p + (z ? '    ' : '│   ')); }); }; go(id, ''); return out.join('\n'); }],
  cat: ['cat archivo…', 'Muestra un texto', (c, a) => input(c, a)],
  echo: ['echo texto', 'Escribe un texto', (c, a) => a.join(' ')],
  mkdir: ['mkdir [-p] carpeta…', 'Crea carpetas', async (c, a) => { const { f, r } = flags(a); if (!r.length) throw new Error('Falta el nombre'); for (const p of r) { if (f.has('p')) { let id = /^[~/]/.test(p) ? HOME : c.cwd; for (const s of p.replace(/^~/, '').split('/').filter(Boolean)) { if (s === '..') { id = V.nodes[id]?.p || HOME; continue; } if (s === '.') continue; const k = V.list(id).find(n => n.n === s); if (k && k.t !== 'd') throw new Error(`${s}: es un archivo`); id = k ? k.id : (await V.mkdir(id, s)).id; } } else { if (norm(c.cwd, p) !== null) throw new Error(`${p}: ya existe`); const t = target(c, p); await V.mkdir(t.dir, t.name); } } }],
  touch: ['touch archivo…', 'Crea archivos vacíos', async (c, a) => { for (const p of a) if (norm(c.cwd, p) === null) { const t = target(c, p); await V.addFile(t.dir, t.name, new Blob([]), 'text/plain'); } }],
  cp: ['cp origen… destino', 'Copia', (c, a) => copyMove(c, a, true)],
  mv: ['mv origen… destino', 'Mueve o cambia de nombre', (c, a) => copyMove(c, a, false)],
  rm: ['rm [-r] archivo…', 'Manda a la papelera', async (c, a) => { const { f, r } = flags(a), ids = r.map(p => { const id = need(c, p); if (id === HOME) throw new Error('No se puede borrar la carpeta personal'); if (isDir(id) && !f.has('r')) throw new Error(`${p}: es una carpeta. Usa rm -r`); return id; }); if (!ids.length) throw new Error('Falta el archivo'); await V.toTrash(ids); if (c.cwd && !V.live(V.nodes[c.cwd])) c.sh.cwd = HOME; return `${ids.length} en la papelera`; }],
  abrir: ['abrir archivo|app', 'Abre un archivo, carpeta o app', (c, a) => { const t = a.join(' '); if (!t) throw new Error('¿Qué abro?'); const id = norm(c.cwd, t); if (id !== null && id !== HOME) { if (isDir(id)) c.files(id); else openFile(V.nodes[id]); return; } const k = c.apps.find(x => x[0] === t.toLowerCase() || x[1].toLowerCase() === t.toLowerCase()); if (!k) throw new Error(`${t}: no hay archivo ni app con ese nombre`); k[2](); }],
  apps: ['apps', 'Lista las apps', c => c.apps.map(a => a[1].padEnd(18) + a[4]).join('\n')],
  find: ['find texto|*.jpg [carpeta]', 'Busca por nombre', (c, a) => { if (!a[0]) throw new Error('¿Qué busco?'); const id = need(c, a[1] || '.'), re = /[*?]/.test(a[0]) ? glob(a[0]) : null, q = a[0].toLowerCase(), out = []; for (const [n, p] of walk(id)) if (re ? re.test(n.n) : n.n.toLowerCase().includes(q)) out.push(p + (n.t === 'd' ? '/' : '')); return out.join('\n'); }, true],
  grep: ['grep [-i] texto [archivo…]', 'Busca dentro de textos', async (c, a) => { const { f, r } = flags(a), [q, ...fs] = r; if (!q) throw new Error('¿Qué busco?'); const has = l => f.has('i') ? l.toLowerCase().includes(q.toLowerCase()) : l.includes(q); if (!fs.length && c.stdin != null) return lines(c.stdin).filter(has).join('\n'); const ns = fs.length ? fs.map(p => [V.nodes[needFile(c, p)], p]) : [...walk(c.cwd)].filter(([n]) => n.t === 'f' && kind(n) === 'text' && n.s < 2e6), out = []; for (const [n, p] of ns) { c.check(); lines(await readText(n.id)).forEach(l => { if (has(l)) out.push(ns.length > 1 ? `${p}: ${l}` : l); }); } return out.join('\n'); }],
  head: ['head [-n 10] archivo', 'Primeras líneas', async (c, a) => { const [n, r] = nArg(a, 10); return lines(await input(c, r)).slice(0, n).join('\n'); }],
  tail: ['tail [-n 10] archivo', 'Últimas líneas', async (c, a) => { const [n, r] = nArg(a, 10); return n ? lines(await input(c, r)).slice(-n).join('\n') : ''; }],
  sort: ['sort [-r] [archivo]', 'Ordena líneas', async (c, a) => { const { f, r } = flags(a), l = lines(await input(c, r)).sort((x, y) => x.localeCompare(y, 'es', { numeric: true })); return (f.has('r') ? l.reverse() : l).join('\n'); }],
  uniq: ['uniq [archivo]', 'Quita líneas repetidas seguidas', async (c, a) => lines(await input(c, a)).filter((l, i, t) => l !== t[i - 1]).join('\n')],
  wc: ['wc [archivo]', 'Cuenta líneas, palabras y letras', async (c, a) => { const t = await input(c, a); return `${lines(t).length} líneas  ${(t.match(/\S+/g) || []).length} palabras  ${[...t].length} caracteres`; }],
  du: ['du [carpeta]', 'Tamaño de cada elemento', (c, a) => { const id = need(c, a[0] || '.'); return [...(isDir(id) ? V.list(id) : [V.nodes[id]])].map(n => [total(n.id), n.n]).sort((x, y) => y[0] - x[0]).map(([s, n]) => size(s).padStart(9) + '  ' + n).join('\n') + `\n${size(total(id)).padStart(9)}  total`; }],
  df: ['df', 'Espacio del dispositivo', async () => { const e = await navigator.storage?.estimate?.(); return `Bóveda       ${size(V.usage())}` + (e ? `\nOcupado      ${size(e.usage)}\nDisponible   ${size(e.quota - e.usage)}` : ''); }],
  info: ['info archivo', 'Detalles de un archivo', (c, a) => { const id = need(c, a[0] || '.'), n = V.nodes[id]; return `Ruta       ${full(id)}\nTipo       ${isDir(id) ? 'carpeta' : n.y || kind(n)}\nTamaño     ${size(total(id))}` + (n ? `\nCreado     ${stamp(n.c)}\nCambiado   ${stamp(n.m)}` + (n.t === 'f' ? `\nNube       ${n.r ? 'sincronizado' : V.remote ? 'pendiente' : 'solo en este dispositivo'}` : '') : ''); }],
  sha256: ['sha256 archivo…', 'Huella para comparar archivos', async (c, a) => { const out = []; for (const p of a) { const x = await createSHA256(), rd = (await V.read(needFile(c, p))).stream().getReader(); for (;;) { c.check(); const { done, value } = await rd.read(); if (done) break; x.update(value); } out.push(x.digest() + '  ' + p); } return out.join('\n'); }],
  zip: ['zip archivo…', 'Comprime en ZIP', async (c, a) => { if (!a.length) throw new Error('Falta el archivo'); await compress(a.map(p => need(c, p))); }],
  unzip: ['unzip archivo.zip', 'Descomprime aquí', async (c, a) => { const id = needFile(c, a[0] || ''); await extract(id, c.cwd); }],
  calc: ['calc operación', 'Calcula: calc 2*(3+4)', (c, a) => String(compute(a.join('') || c.stdin || ''))],
  fecha: ['fecha', 'Fecha y hora', () => new Date().toLocaleString('es', { dateStyle: 'full', timeStyle: 'medium' })],
  historial: ['historial', 'Comandos anteriores', c => c.sh.hist.map((x, i) => String(i + 1).padStart(4) + '  ' + x).join('\n')],
  sistema: ['sistema', 'Resumen de tu escritorio', c => { const f = V.files(() => true).length; return ['    .--.', ' .-(    ).      PachiDeskCloud 0.6', '(___.__)__)     ─────────────────', ` ┌───────┐      Archivos   ${f}`, ` │ ▪▪▪   │      Bóveda     ${size(V.usage())}`, ` └───────┘      Nube       ${V.remote ? 'Telegram' : 'sin conectar'}`, `                Cifrado    AES-256-GCM, Argon2id`, `                Apps       ${c.apps.length}`].join('\n'); }],
  sync: ['sync', 'Sincroniza con la nube', async c => { if (!V.remote) throw new Error('Telegram no está conectado'); await c.sync(); return V.state === 'ok' ? 'Todo sincronizado' : V.info; }],
  limpiar: ['limpiar', 'Limpia la pantalla', c => { c.clear(); }],
  bloquear: ['bloquear', 'Cierra la bóveda', c => { c.lock(); }],
  salir: ['salir', 'Cierra la terminal', c => { c.close(); }],
};
const ALIAS = { help: 'ayuda', man: 'ayuda', dir: 'ls', open: 'abrir', 'xdg-open': 'abrir', date: 'fecha', history: 'historial', clear: 'limpiar', cls: 'limpiar', exit: 'salir', lock: 'bloquear', neofetch: 'sistema', uname: 'sistema', stat: 'info', sha256sum: 'sha256', bc: 'calc', ll: 'ls' };
async function copyMove(c, a, copy) {
  const { r } = flags(a); if (r.length < 2) throw new Error('Faltan origen y destino'); const dst = r.pop(), src = r.map(p => { const id = need(c, p); if (id === HOME) throw new Error('No se puede con la carpeta personal'); return id; }), to = norm(c.cwd, dst);
  if (to !== null && isDir(to)) { if (src.some(id => V.path(to).some(n => n.id === id))) throw new Error('El destino está dentro del origen'); await (copy ? V.copy(src, to) : V.move(src, to)); return; }
  if (src.length > 1) throw new Error(`${dst}: no es una carpeta`); if (to !== null) throw new Error(`${dst}: ya existe. Elige otro nombre`); const t = target(c, dst), id = src[0]; if (V.path(t.dir).some(n => n.id === id)) throw new Error('El destino está dentro del origen');
  if (copy) await V.rename((await V.copy([id], t.dir))[0], t.name); else { await V.move([id], t.dir); await V.rename(id, t.name); }
}
// Separa en palabras respetando comillas; los operadores salen como objetos.
export function lex(s) {
  const out = []; let w = null, q = '', lit = false; const push = () => { if (w !== null) out.push({ w, lit }); w = null; lit = false; };
  for (let i = 0; i < s.length; i++) { const k = s[i]; if (q) { if (k === q) q = ''; else w += k; } else if (k === '"' || k === "'") { q = k; w ??= ''; lit = true; } else if (k === '\\' && i + 1 < s.length) { w = (w ?? '') + s[++i]; lit = true; } else if (/\s/.test(k)) push(); else if (k === '|' || k === ';' || k === '>' || (k === '&' && s[i + 1] === '&')) { push(); if (k === '>' && s[i + 1] === '>') { out.push({ op: '>>' }); i++; } else if (k === '&') { out.push({ op: '&&' }); i++; } else out.push({ op: k }); } else w = (w ?? '') + k; }
  if (q) throw new Error('Falta cerrar las comillas'); push(); return out;
}
const expand = (c, t) => { if (t.lit || !/[*?]/.test(t.w)) return [t.w]; const [d, name] = split(t.w), id = norm(c.cwd, d); if (id === null || !isDir(id)) return [t.w]; const re = glob(name), pre = t.w.slice(0, t.w.length - name.length), r = V.list(id).filter(n => re.test(n.n)).map(n => pre + n.n).sort(); return r.length ? r : [t.w]; };

export function terminal(env) {
  const sh = { cwd: HOME, hist: [], at: 0, stop: false, busy: false }, out = h('div.tout', { 'aria-live': 'polite' }), inp = h('input.tin', { 'aria-label': 'Comando', autocapitalize: 'off', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }), ps = h('span.tps'), line = h('form.tline', {}, ps, inp), scr = h('div.tscr', { onclick: () => { if (!String(getSelection())) inp.focus(); } }, out, line);
  const end = () => { scr.scrollTop = scr.scrollHeight; }, prompt = () => { ps.replaceChildren(h('b', {}, 'yo@pachidesk'), ':', h('i', {}, full(sh.cwd)), '$ '); };
  const print = (t, cls) => { if (t === '' || t == null) return; const s = String(t); out.append(h('pre' + (cls ? '.' + cls : ''), {}, s.length > 4e5 ? s.slice(0, 4e5) + '\n… recortado' : s)); while (out.children.length > 600) out.firstChild.remove(); end(); };
  const show = r => { if (r?.help) { out.append(h('dl.thelp', {}, r.help.flatMap(x => [h('dt', {}, x[0]), h('dd', {}, x[1])]))); print('Une comandos con | y guarda con > o >>. Tab completa nombres y las flechas recuperan lo anterior.', 'tdim'); } else if (r?.names) { out.append(h('div.tls', {}, lines(r.text).map(n => h('span' + (n.endsWith('/') ? '.d' : /\.(jpe?g|png|webp|gif|nef|dng|cr[23]|arw|raf)$/i.test(n) ? '.p' : /\.(zip|gz|tar)$/i.test(n) ? '.z' : ''), {}, n)))); end(); } else print(r?.text ?? r); };
  async function run(src) {
    const tk = lex(src); let i = 0, ok = true;
    while (i < tk.length) {
      let stdin = null, last, redir = null; const seg = []; let cur = [];
      for (; i < tk.length && tk[i].op !== ';' && tk[i].op !== '&&'; i++) { if (tk[i].op === '|') { seg.push(cur); cur = []; } else if (tk[i].op) { const f = tk[++i]; if (!f?.w) throw new Error('Falta el archivo de destino'); redir = { add: tk[i - 1].op === '>>', p: f.w }; } else cur.push(tk[i]); } seg.push(cur); const op = tk[i++]?.op;
      if (seg.some(s => !s.length)) { if (seg.length === 1 && !redir) continue; throw new Error('Falta un comando'); }
      for (const s of seg) {
        const c = { ...env, sh, cwd: sh.cwd, stdin, check: () => { if (sh.stop) throw new Error('Interrumpido'); }, clear: () => { out.replaceChildren(); }, close: () => closeWin(win) }; c.check(); let name = s[0].w.toLowerCase(); const pre = name === 'll' ? ['-l'] : []; name = ALIAS[name] || name; if (!Object.hasOwn(C, name)) throw new Error(`${s[0].w}: no existe ese comando. Escribe «ayuda»`);
        last = await C[name][2](c, [...pre, ...s.slice(1).flatMap(t => name === 'find' || name === 'calc' ? [t.w] : expand(c, t))]); stdin = String(last?.text ?? last ?? '');
      }
      if (redir) { const c = { cwd: sh.cwd }, id = norm(sh.cwd, redir.p), txt = stdin && !stdin.endsWith('\n') ? stdin + '\n' : stdin; if (id !== null) { if (isDir(id)) throw new Error(`${redir.p}: es una carpeta`); await V.overwrite(id, new Blob([redir.add ? await readText(id) + txt : txt], { type: 'text/plain' })); } else { const t = target(c, redir.p); await V.addFile(t.dir, t.name, new Blob([txt]), 'text/plain'); } } else show(last);
      if (op === undefined) break;
    } return ok;
  }
  async function submit() {
    if (sh.busy) return; const s = inp.value; inp.value = ''; const p = h('pre.tcmd'); p.append(ps.cloneNode(true), s); out.append(p); end(); if (!s.trim()) return; if (sh.hist.at(-1) !== s) sh.hist.push(s); sh.at = sh.hist.length; sh.busy = true; sh.stop = false; line.classList.add('off');
    try { await run(s); } catch (e) { print(e.message || String(e), 'terr'); } sh.busy = false; line.classList.remove('off'); prompt(); end();
  }
  function tab() {
    const s = inp.value.slice(0, inp.selectionStart), m = s.match(/(?:[^\s"'\\]|\\.)*$/)[0], first = !s.slice(0, s.length - m.length).replace(/^.*[|;&]/, '').trim(), raw = m.replace(/\\(.)/g, '$1'); let opts, base = '';
    if (first) opts = [...Object.keys(C), ...Object.keys(ALIAS)].filter(k => k.startsWith(raw)).map(k => k + ' '); else { const j = raw.lastIndexOf('/'); base = raw.slice(0, j + 1); const id = norm(sh.cwd, base || '.'), q = raw.slice(j + 1).toLowerCase(); opts = id === null || !isDir(id) ? [] : V.list(id).filter(n => n.n.toLowerCase().startsWith(q)).map(n => n.n + (n.t === 'd' ? '/' : ' ')); }
    if (!opts.length) return; let c = opts[0]; for (const o of opts) while (!o.toLowerCase().startsWith(c.toLowerCase())) c = c.slice(0, -1); const esc = t => first ? t : t.replace(/[ "'\\|;&>*?](?!$)/g, '\\$&').replace(/(["'\\|;&>*?])$/, '\\$1'), rest = inp.value.slice(inp.selectionStart); if (opts.length > 1 && c.length <= raw.length - base.length) { print(opts.map(o => o.trim()).join('   ')); return; } const v = s.slice(0, s.length - m.length) + esc(base + c); inp.value = v + rest; inp.setSelectionRange(v.length, v.length);
  }
  const hist = d => { sh.at = Math.max(0, Math.min(sh.hist.length, sh.at + d)); inp.value = sh.hist[sh.at] || ''; setTimeout(() => inp.setSelectionRange(inp.value.length, inp.value.length)); }, stop = () => { if (sh.busy) sh.stop = true; else { const p = h('pre.tcmd'); p.append(ps.cloneNode(true), inp.value + '^C'); out.append(p); inp.value = ''; end(); } }, put = t => { const a = inp.selectionStart; inp.setRangeText(t, a, inp.selectionEnd, 'end'); inp.focus(); };
  line.onsubmit = e => { e.preventDefault(); submit(); };
  inp.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); tab(); } if (e.key === 'ArrowUp') { e.preventDefault(); hist(-1); } if (e.key === 'ArrowDown') { e.preventDefault(); hist(1); } if (e.ctrlKey && e.key === 'c' && inp.selectionStart === inp.selectionEnd && !String(getSelection())) { e.preventDefault(); stop(); } if (e.ctrlKey && e.key === 'l') { e.preventDefault(); out.replaceChildren(); } };
  const keys = h('div.tkeys', {}, [['Tab', tab], ['↑', () => hist(-1)], ['↓', () => hist(1)], ['^C', stop], ['|', () => put('|')], ['/', () => put('/')], ['~', () => put('~')], ['>', () => put('>')], ['*', () => put('*')], ['"', () => put('"')]].map(([t, f]) => h('button', { type: 'button', 'aria-label': { '↑': 'Anterior', '↓': 'Siguiente', '^C': 'Interrumpir' }[t], onpointerdown: e => e.preventDefault(), onclick: f }, t)));
  const win = openWin({ title: 'Terminal', ic: 'terminal', w: 760, h: 470, body: h('div.app.term', {}, scr, keys), onclose: () => { sh.stop = true; } }); win.onshow = () => setTimeout(() => inp.focus({ preventScroll: true }));
  prompt(); print('Terminal de PachiDeskCloud. Trabaja sobre los archivos de tu bóveda.\nEscribe «ayuda» para ver los comandos.', 'tdim'); inp.focus();
}
