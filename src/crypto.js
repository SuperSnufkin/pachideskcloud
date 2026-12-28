// Cifrado de PachiDeskCloud. Solo primitivas estándar: Argon2id, HKDF-SHA256 y AES-256-GCM.
import { argon2id } from 'hash-wasm';

const te = new TextEncoder(), td = new TextDecoder();
export const utf8 = s => te.encode(s), fromUtf8 = b => td.decode(b);
export const rand = n => crypto.getRandomValues(new Uint8Array(n));
export const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const newId = () => b64(rand(16));

const KDF = { m: 65536, t: 3, p: 1 };           // 64 MiB, 3 pasadas
const aesKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function passKey(password, kdf) {
  // Límites: una cabecera manipulada no puede pedir memoria absurda ni debilitar el cálculo.
  if (kdf.m < 19456 || kdf.m > 262144 || kdf.t < 2 || kdf.t > 10 || kdf.p !== 1) throw new Error('Cabecera de bóveda no válida');
  const raw = await argon2id({ password: password.normalize('NFC'), salt: unb64(kdf.salt), memorySize: kdf.m, iterations: kdf.t, parallelism: kdf.p, hashLength: 32, outputType: 'binary' });
  return aesKey(raw);
}
async function hkdf(raw, salt, info) {
  const k = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: utf8(info) }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// Formato: IV (12 bytes) + texto cifrado + etiqueta. `aad` ata el dato a su sitio.
export async function seal(key, data, aad) {
  const iv = rand(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(aad) }, key, data));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
export async function open(key, data, aad) {
  data = new Uint8Array(data);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: utf8(aad) }, key, data.subarray(12)));
}

// Clave de recuperación: 160 bits en base32 sin letras confusas.
const A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function recText(u) { let bits = 0, v = 0, s = ''; for (const b of u) { v = (v << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; s += A32[(v >> bits) & 31]; v &= (1 << bits) - 1; } } return s.match(/.{4}/g).join('-'); }
function recBytes(s) {
  s = s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (s.length !== 32) throw new Error('La clave de recuperación tiene 32 caracteres');
  let bits = 0, v = 0; const out = [];
  for (const c of s) { const i = A32.indexOf(c); if (i < 0) throw new Error('Carácter no válido en la clave'); v = (v << 5) | i; bits += 5; if (bits >= 8) { bits -= 8; out.push((v >> bits) & 255); v &= (1 << bits) - 1; } }
  return new Uint8Array(out);
}
const recKey = (u, id) => hkdf(u, utf8(id), 'ycd1:recuperacion');

export async function createHeader(password) {
  const master = rand(32), id = newId(), rec = rand(20);
  const h = { v: 1, id, rev: Date.now(), kdf: { ...KDF, salt: b64(rand(16)) } };
  h.pw = b64(await seal(await passKey(password, h.kdf), master, 'ycd1:pw:' + id));
  h.rec = b64(await seal(await recKey(rec, id), master, 'ycd1:rec:' + id));
  return { header: h, master, recovery: recText(rec) };
}
export async function unwrapPassword(h, password) {
  const k = await passKey(password, h.kdf);
  try { return await open(k, unb64(h.pw), 'ycd1:pw:' + h.id); } catch { throw new Error('Contraseña incorrecta'); }
}
export async function unwrapRecovery(h, text) {
  const k = await recKey(recBytes(text), h.id);
  try { return await open(k, unb64(h.rec), 'ycd1:rec:' + h.id); } catch { throw new Error('Clave de recuperación incorrecta'); }
}
export async function rewrap(h, master, password) {
  const n = { ...h, rev: Date.now(), kdf: { ...KDF, salt: b64(rand(16)) } };
  n.pw = b64(await seal(await passKey(password, n.kdf), master, 'ycd1:pw:' + h.id)); return n;
}
export async function newRecovery(h, master) {
  const rec = rand(20), n = { ...h, rev: Date.now() };
  n.rec = b64(await seal(await recKey(rec, h.id), master, 'ycd1:rec:' + h.id)); return { header: n, recovery: recText(rec) };
}

// Llavero de la sesión: ninguna llave se puede exportar una vez creada.
export async function keyring(master, id) {
  const root = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveKey']);
  const derive = (salt, info) => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: utf8(salt), info: utf8(info) }, root, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { index: await derive(id, 'ycd1:indice'), local: await derive(id, 'ycd1:local'), file: cid => derive(cid, 'ycd1:archivo') };
}

// Llave derivada de la huella (extensión PRF de WebAuthn).
export const prfKey = (bytes, id) => hkdf(new Uint8Array(bytes), utf8(id), 'ycd1:huella');
