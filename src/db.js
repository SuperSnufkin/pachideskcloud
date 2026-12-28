// IndexedDB: aquí solo entra contenido ya cifrado, más la cabecera pública de la bóveda.
let dbp;
const db = () => dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open('yourcloudedesk', 1);
  r.onupgradeneeded = () => { for (const s of ['meta', 'chunks', 'cids', 'thumbs']) r.result.createObjectStore(s); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('No hay espacio en el dispositivo'));
  });
}
export const get = (s, k) => tx(s, 'readonly', o => o.get(k));
export const put = (s, k, v) => tx(s, 'readwrite', o => o.put(v, k));
export const del = (s, k) => tx(s, 'readwrite', o => o.delete(k));
export const keys = s => tx(s, 'readonly', o => o.getAllKeys());
export const clear = async () => { for (const s of ['meta', 'chunks', 'cids', 'thumbs']) await tx(s, 'readwrite', o => o.clear()); };
