// Bodega en Telegram: un bot tuyo guarda bloques ya cifrados en un canal privado tuyo.
// El bot solo alcanza ese canal; nunca toca tu cuenta ni tus chats.
import { TelegramClient, WebCryptoProvider, MemoryStorage, InputMedia, Message, PeersIndex } from '@mtcute/web';

const nice = e => {
  const t = String(e?.text || e?.message || e);
  if (/API_ID_INVALID|API_ID_PUBLISHED/.test(t)) return new Error('El api_id o el api_hash no son correctos');
  if (/ACCESS_TOKEN|BOT_TOKEN/.test(t)) return new Error('El token del bot no es correcto o fue revocado');
  if (/CHAT_ADMIN_REQUIRED|CHAT_WRITE_FORBIDDEN|CHANNEL_PRIVATE|CHANNEL_INVALID|not found in local/.test(t)) return new Error('El bot necesita ser administrador del canal, con permiso para publicar, editar y borrar mensajes');
  return e instanceof Error ? e : new Error(t);
};
const wrap = f => async (...a) => { try { return await f(...a); } catch (e) { throw nice(e); } };

export async function connect(conn, saveSession) {
  const tg = new TelegramClient({ crypto: new WebCryptoProvider({ wasmInput: new URL('mtcute.wasm', import.meta.url).href }), apiId: +conn.apiId, apiHash: conn.apiHash, storage: new MemoryStorage(), logLevel: 1 });
  const limit = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);
  try {
    if (conn.session) await tg.importSession(conn.session).catch(() => {});
    await limit(tg.start({ botToken: conn.token }), 45000, 'Telegram no responde. Revisa la conexión');
    const s = await tg.exportSession(); if (s !== conn.session) await saveSession?.(s);
  } catch (e) { tg.destroy().catch(() => {}); throw nice(e); }

  // Espera un mensaje cualquiera en el canal para saber cuál es.
  const findChannel = (ms = 180000) => new Promise((ok, no) => {
    const done = (f, v) => { clearTimeout(t); tg.onNewMessage.remove(h); f(v); };
    const h = m => { if (m.chat?.type === 'chat' && m.chat.chatType === 'channel') { if (m.chat.username) done(no, new Error('Ese canal es público. Usa uno privado')); else done(ok, { id: m.chat.id, title: m.chat.title }); } };
    const t = setTimeout(() => done(no, new Error('No llegó ningún mensaje del canal')), ms);
    tg.onNewMessage.add(h);
  });
  const chat = () => conn.chat;
  const media = async id => { const [m] = await tg.getMessages(chat(), id); if (!m?.media) throw new Error('Falta un bloque en el canal de Telegram'); return m.media; };
  return {
    findChannel,
    put: wrap(async (bytes, name) => (await tg.sendMedia(chat(), InputMedia.document(new Uint8Array(bytes), { fileName: name + '.ycd', fileMime: 'application/octet-stream' }), { silent: true })).id),
    get: wrap(async id => tg.downloadAsBuffer(await media(id))),
    del: wrap(async ids => { for (let i = 0; i < ids.length; i += 100) await tg.deleteMessagesById(chat(), ids.slice(i, i + 100)); }),
    pin: wrap(async id => { await tg.pinMessage({ chatId: chat(), message: id, notify: false }); }),
    pinned: wrap(async () => {
      const res = await tg.call({ _: 'channels.getMessages', channel: await tg.resolveChannel(chat()), id: [{ _: 'inputMessagePinned' }] });
      const raw = res.messages?.[0]; if (!raw || raw._ !== 'message') return null;
      const m = new Message(raw, PeersIndex.from(res)); return m.media?.type === 'document' && /\.ycd$/.test(m.media.fileName || '') ? { id: m.id } : null;
    }),
    close: () => tg.destroy().catch(() => {}),
  };
}
