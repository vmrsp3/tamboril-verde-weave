const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Comparação em tempo constante compatível com Cloudflare Workers e Node/Vitest.
 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i++) {
    const byteA = i < bytesA.length ? bytesA[i] : 0;
    const byteB = i < bytesB.length ? bytesB[i] : 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

async function deriveAesGcmKey(masterKey: string): Promise<CryptoKey> {
  if (!masterKey || masterKey.trim().length < 16) {
    throw new Error('SITE_ENCRYPTION_KEY ausente ou muito curta (mínimo 16 caracteres).');
  }
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(masterKey));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptSecret(plaintext: string, masterKey: string): Promise<string> {
  const key = await deriveAesGcmKey(masterKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext),
  );
  return `enc:v1:${bytesToBase64Url(iv)}.${bytesToBase64Url(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(stored: string, masterKey: string): Promise<string> {
  if (!stored) return '';
  if (!stored.startsWith('enc:v1:')) {
    return stored;
  }
  const body = stored.slice('enc:v1:'.length);
  const parts = body.split('.');
  if (parts.length !== 2) {
    throw new Error('Formato de segredo cifrado inválido.');
  }
  const key = await deriveAesGcmKey(masterKey);
  const iv = base64UrlToBytes(parts[0]);
  const cipherBytes = base64UrlToBytes(parts[1]);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    cipherBytes as unknown as BufferSource,
  );
  return decoder.decode(decrypted);
}

export async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

export interface VerifyEncriptaSignatureInput {
  secret: string;
  timestampHeader: string | null;
  rawBody: string;
  signatureHeader: string | null;
  nowUnixSeconds?: number;
  maxSkewSeconds?: number;
}

export interface VerifyEncriptaSignatureResult {
  ok: boolean;
  reason?: 'missing_secret' | 'missing_headers' | 'invalid_timestamp' | 'timestamp_expired' | 'invalid_format' | 'invalid_signature';
}

export async function verifyEncriptaSignature(
  input: VerifyEncriptaSignatureInput,
): Promise<VerifyEncriptaSignatureResult> {
  if (!input.secret) {
    return { ok: false, reason: 'missing_secret' };
  }
  if (!input.timestampHeader || !input.signatureHeader) {
    return { ok: false, reason: 'missing_headers' };
  }

  const tsNum = Number(input.timestampHeader.trim());
  if (!Number.isFinite(tsNum) || !Number.isInteger(tsNum) || tsNum <= 0) {
    return { ok: false, reason: 'invalid_timestamp' };
  }

  const now = input.nowUnixSeconds ?? Math.floor(Date.now() / 1000);
  const maxSkew = input.maxSkewSeconds ?? 300;
  if (Math.abs(now - tsNum) > maxSkew) {
    return { ok: false, reason: 'timestamp_expired' };
  }

  const sigMatch = /^v1=([0-9a-fA-F]{64})$/.exec(input.signatureHeader.trim());
  if (!sigMatch) {
    return { ok: false, reason: 'invalid_format' };
  }
  const providedHex = sigMatch[1].toLowerCase();
  const expectedHex = await computeHmacSha256Hex(input.secret, `${tsNum}.${input.rawBody}`);

  if (!timingSafeEqualStr(expectedHex, providedHex)) {
    return { ok: false, reason: 'invalid_signature' };
  }

  return { ok: true };
}

export async function signSessionToken(secret: string, ttlSeconds = 60 * 60 * 12): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const nonceBytes = crypto.getRandomValues(new Uint8Array(12));
  const payload = `${exp}.${bytesToBase64Url(nonceBytes)}`;
  const sig = await computeHmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expectedSig = await computeHmacSha256Hex(secret, `${expStr}.${nonce}`);
  return timingSafeEqualStr(expectedSig, sig.toLowerCase());
}
