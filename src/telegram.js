// Bodega en Telegram: un bot tuyo guarda bloques ya cifrados en un canal privado tuyo.
// El bot solo alcanza ese canal; nunca toca tu cuenta ni tus chats.
import { TelegramClient, WebCryptoProvider, MemoryStorage, InputMedia, Message, PeersIndex, networkMiddlewares } from '@mtcute/web';

const nice = e => {
  const t = String(e?.text || e?.message || e);
  if (/API_ID_INVALID|API_ID_PUBLISHED/.test(t)) return new Error('Paso 2: el api_id o el api_hash no son correctos');
  if (/ACCESS_TOKEN|BOT_TOKEN/.test(t)) return new Error('Paso 1: el token del bot no es correcto o fue revocado');
  if (/CHAT_ADMIN_REQUIRED|CHAT_WRITE_FORBIDDEN|CHANNEL_PRIVATE|CHANNEL_INVALID|not found in local/.test(t)) return new Error('Tu bot todavía no puede usar el canal. Hazlo administrador, con permiso para publicar, editar y borrar mensajes');
  const f = t.match(/FLOOD(?:_PREMIUM)?_WAIT_(\d+)/)?.[1] ?? e?.seconds; if (f) return new Error(`Telegram pide una pausa de ${Math.ceil(f / 60)} min. Se reanudará solo`);
  return e instanceof Error ? e : new Error(t);
};
const wrap = f => async (...a) => { try { return await f(...a); } catch (e) { throw nice(e); } };

export async function connect(conn, saveSession) {
  const tg = new TelegramClient({ crypto: new WebCryptoProvider({ wasmInput: new URL('mtcute.wasm', import.meta.url).href }), apiId: +conn.apiId, apiHash: conn.apiHash, storage: new MemoryStorage(), logLevel: 1, network: { middlewares: networkMiddlewares.basic({ floodWaiter: { maxWait: 90000, maxRetries: 10 } }) } }); // si Telegram pide ir más despacio, espera y sigue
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
    const t = setTimeout(() => done(no, new Error('No llegó ningún mensaje del canal. Revisa que tu bot sea administrador (paso 3) y escribe en el canal, no en el chat del bot')), ms);
    tg.onNewMessage.add(h);
  });
  return { findChannel, ...storage(tg, () => conn.chat), close: () => tg.destroy().catch(() => {}) };
}

// Operaciones sobre el canal. Separadas para poder probarlas sin red.
export function storage(tg, chat) {
  const media = async id => { const [m] = await tg.getMessages(chat(), id); if (!m?.media) throw new Error('Falta un bloque en el canal de Telegram'); return m.media; };
  return {
    put: wrap(async (bytes, name) => (await tg.sendMedia(chat(), InputMedia.document(new Uint8Array(bytes), { fileName: name + '.ycd', fileMime: 'application/octet-stream' }), { silent: true })).id),
    get: wrap(async id => tg.downloadAsBuffer(await media(id))),
    del: wrap(async ids => { for (let i = 0; i < ids.length; i += 100) await tg.deleteMessagesById(chat(), ids.slice(i, i + 100)); }),
    pin: wrap(async id => { await tg.pinMessage({ chatId: chat(), message: id, notify: false }); }),
    // El índice de la bóveda es el mensaje fijado. En un canal recién creado no hay ninguno, y Telegram
    // responde con el error MESSAGE_IDS_EMPTY: se confirma con los datos del canal antes de darlo por vacío.
    pinned: wrap(async () => {
      const channel = await tg.resolveChannel(chat()), read = id => tg.call({ _: 'channels.getMessages', channel, id: [id] }); let res;
      try { res = await read({ _: 'inputMessagePinned' }); }
      catch (e) {
        if (!/MESSAGE_IDS_EMPTY/.test(String(e?.text || e?.message || e))) throw e;
        const full = await tg.call({ _: 'channels.getFullChannel', channel }), id = full.fullChat?.pinnedMsgId; if (!id) return null; res = await read({ _: 'inputMessageID', id });
      }
      const raw = res.messages?.[0]; if (!raw || raw._ !== 'message') return null;
      const m = new Message(raw, PeersIndex.from(res)); return m.media?.type === 'document' && /\.ycd$/.test(m.media.fileName || '') ? { id: m.id } : null;
    }),
  };
}
