// Prueba sin red de la lectura del mensaje fijado. Uso: node test/telegram.mjs
import { build } from 'esbuild'; import { pathToFileURL } from 'node:url'; import { rmSync } from 'node:fs'; import assert from 'node:assert';
const out = 'test/.telegram.tmp.mjs';
await build({ entryPoints: ['src/telegram.js'], bundle: true, format: 'esm', platform: 'browser', outfile: out, logLevel: 'error' });
let storage; try { ({ storage } = await import(pathToFileURL(out).href)); } finally { rmSync(out, { force: true }); }
const empty = () => Object.assign(new Error('Telegram API error 400: MESSAGE_IDS_EMPTY'), { text: 'MESSAGE_IDS_EMPTY' });
const fake = (first, pinnedMsgId) => { const calls = []; return { calls, resolveChannel: async () => ({ _: 'inputChannel' }), call: async r => { calls.push(r._ + ':' + (r.id?.[0]?._ || '')); if (r._ === 'channels.getFullChannel') return { fullChat: { pinnedMsgId } }; if (r.id[0]._ === 'inputMessagePinned') return first(); return { messages: [{ _: 'messageEmpty', id: r.id[0].id }], chats: [], users: [] }; } }; };
let t = fake(() => { throw empty(); }); assert.equal(await storage(t, () => 1).pinned(), null); assert.equal(t.calls.length, 2); console.log('OK canal nuevo sin mensaje fijado');
t = fake(() => { throw empty(); }, 7); assert.equal(await storage(t, () => 1).pinned(), null); assert.equal(t.calls.at(-1), 'channels.getMessages:inputMessageID'); console.log('OK usa el fijado que indica el canal');
t = fake(() => { throw new Error('CHANNEL_PRIVATE'); }); await assert.rejects(storage(t, () => 1).pinned()); console.log('OK los demás errores no se ocultan');
t = fake(() => ({ messages: [{ _: 'messageEmpty', id: 1 }], chats: [], users: [] })); assert.equal(await storage(t, () => 1).pinned(), null); console.log('OK respuesta vacía');
