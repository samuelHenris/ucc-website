// Password hashing, shared by the sign-in page and scripts/admin-password.mjs (plain JS so Node runs it as is).
const ITERATIONS = 100_000; // the most Workers allow

/** @param {Uint8Array} b */
export const toB64 = (b) => btoa(String.fromCharCode(...b));

/**
 * @param {string} password
 * @param {Uint8Array} [salt]
 */
export async function hashPassword(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: /** @type {BufferSource} */ (salt), iterations: ITERATIONS }, key, 256);
  return { hash: toB64(new Uint8Array(bits)), salt: toB64(salt) };
}
