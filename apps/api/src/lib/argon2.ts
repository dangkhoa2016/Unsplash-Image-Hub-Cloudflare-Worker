/**
 * PBKDF2-HMAC-SHA256 password hashing using the Web Crypto API.
 *
 * The Web Crypto API is natively available in the workerd runtime,
 * unlike WASM-based hashing libraries (hash-wasm, argon2-browser, etc.)
 * which fail with "WebAssembly.compile(): Wasm code generation disallowed
 * by embedder" inside workerd's local dev mode.
 *
 * Format: $pbkdf2-sha256$iterations$base64salt$base64hash
 */

const encoder = new TextEncoder();

export const hashPassword = async (plaintext: string): Promise<string> => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(plaintext),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const hash = btoa(String.fromCharCode(...new Uint8Array(derived)));
  const saltStr = btoa(String.fromCharCode(...salt));
  return `$pbkdf2-sha256$100000$${saltStr}$${hash}`;
};

export const verifyPassword = async (hashed: string, plaintext: string): Promise<boolean> => {
  try {
    const parts = hashed.split('$');
    if (parts[1] !== 'pbkdf2-sha256') return false;
    const iterations = parseInt(parts[2], 10);
    const salt = Uint8Array.from(atob(parts[3]), (c) => c.charCodeAt(0));
    const expectedHash = Uint8Array.from(atob(parts[4]), (c) => c.charCodeAt(0));
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(plaintext),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    const computed = new Uint8Array(derived);
    if (computed.byteLength !== expectedHash.byteLength) return false;
    let result = 0;
    for (let i = 0; i < computed.byteLength; i++) result |= computed[i] ^ expectedHash[i];
    return result === 0;
  } catch {
    return false;
  }
};
