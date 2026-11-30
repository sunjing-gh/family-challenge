// Locks the data-repo key with the family PIN for the set-up QR code, and
// checks the PIN for grown-up actions. Uses the browser's WebCrypto.

const enc = new TextEncoder();
const dec = new TextDecoder();
const ITER = 250000;

export function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

async function pinKey(pin, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function lockWithPin(obj, pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await pinKey(pin, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return ['1', b64url(salt), b64url(iv), b64url(ct)].join('.');
}

export async function unlockWithPin(blob, pin) {
  const [v, salt, iv, ct] = String(blob).split('.');
  if (v !== '1') throw new Error('Unknown set-up code');
  const key = await pinKey(pin, unb64url(salt));
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64url(iv) }, key, unb64url(ct));
    return JSON.parse(dec.decode(pt));
  } catch {
    throw new Error('That PIN did not open the code');
  }
}

export async function hashPin(pin, saltB64) {
  const salt = saltB64 ? unb64url(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, 256);
  return { hash: b64url(bits), salt: b64url(salt) };
}

export async function checkPin(pin, settings) {
  if (!settings.pin_hash) return false;
  const { hash } = await hashPin(pin, settings.pin_salt);
  return hash === settings.pin_hash;
}
