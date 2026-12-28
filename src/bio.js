// Entrar con huella: el lector del dispositivo entrega un secreto (WebAuthn PRF) que abre la llave maestra.
// La huella nunca sale del dispositivo y la contraseña sigue funcionando.
import * as C from './crypto.js';
import * as db from './db.js';
const err = e => e.name === 'NotAllowedError' ? new Error('Se canceló o no se reconoció la huella') : e;
async function ask(id, salt) { const c = await navigator.credentials.get({ publicKey: { challenge: C.rand(32), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', extensions: { prf: { eval: { first: salt } } } } }); return c.getClientExtensionResults().prf?.results?.first; }
export const has = async () => !!window.PublicKeyCredential && !!(await db.get('meta', 'bio'));
export async function enroll(V, password) {
  if (!window.PublicKeyCredential || !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) throw new Error('Este dispositivo o navegador no ofrece huella ni bloqueo de pantalla para páginas web');
  const master = await V.masterFrom(password), salt = C.rand(32);
  try {
    const c = await navigator.credentials.create({ publicKey: { challenge: C.rand(32), rp: { name: 'PachiDeskCloud' }, user: { id: C.rand(16), name: 'Mi bóveda', displayName: 'PachiDeskCloud' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' }, extensions: { prf: { eval: { first: salt } } } } });
    const p = c.getClientExtensionResults().prf, sec = p?.results?.first ?? (p?.enabled ? await ask(new Uint8Array(c.rawId), salt) : null); if (!sec) throw new Error('Tu navegador reconoce la huella, pero no permite usarla para cifrar. Sigue con tu contraseña');
    await db.put('meta', 'bio', { id: new Uint8Array(c.rawId), salt, w: await C.seal(await C.prfKey(sec, V.h.id), master, 'ycd1:huella:' + V.h.id) });
  } catch (e) { throw err(e); }
}
export const remove = () => db.del('meta', 'bio');
export async function open(vaultId) {
  const b = await db.get('meta', 'bio'); let sec; try { sec = await ask(b.id, b.salt); } catch (e) { throw err(e); } if (!sec) throw new Error('No se pudo leer la huella. Usa tu contraseña');
  try { return await C.open(await C.prfKey(sec, vaultId), b.w, 'ycd1:huella:' + vaultId); } catch { throw new Error('Esta huella ya no abre la bóveda. Usa tu contraseña y vuelve a activarla'); }
}
