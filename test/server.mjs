// Servidor de prueba: sirve docs/ y simula el canal de Telegram en memoria.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const M = new Map(); let next = 1, pin = 0; const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), id = +u.searchParams.get('id');
  if (u.pathname === '/mock') { const b = []; for await (const c of q) b.push(c); const op = u.searchParams.get('op');
    if (op === 'put') { M.set(next, Buffer.concat(b)); return r.end(String(next++)); } if (op === 'get') { if (!M.has(id)) { r.statusCode = 404; return r.end(); } return r.end(M.get(id)); } if (op === 'pin') { pin = id; return r.end(); } if (op === 'pinned') return r.end(String(pin)); if (op === 'del') { JSON.parse(Buffer.concat(b)).forEach(i => M.delete(i)); return r.end(); } if (op === 'dump') return r.end(JSON.stringify({ ids: [...M.keys()], pin })); if (op === 'all') return r.end(Buffer.concat([...M.values()])); }
  const f = path.join('docs', u.pathname === '/' ? 'index.html' : u.pathname); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
}).listen(4173, () => console.log('listo'));
