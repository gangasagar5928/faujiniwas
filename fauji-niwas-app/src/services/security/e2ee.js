/**
 * E2EE Core — Elliptic Curve Diffie-Hellman (ECDH P-256) + AES-GCM 256
 *
 * Uses the Web Crypto API for zero-dependency client-side key generation,
 * shared secret derivation, message encryption/decryption, and safety numbers.
 */
import { logger } from '../../utils/logger.js';

const CURVE_NAME = 'P-256';

export async function generateE2EEKeyPair() {
  return window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: CURVE_NAME },
    true,
    ['deriveKey', 'deriveBits']
  );
}

export async function exportPublicKeyRaw(publicKey) {
  return window.crypto.subtle.exportKey('raw', publicKey);
}

export async function importPublicKeyRaw(rawBytes) {
  return window.crypto.subtle.importKey(
    'raw',
    rawBytes,
    { name: 'ECDH', namedCurve: CURVE_NAME },
    true,
    []
  );
}

export async function deriveSharedAesKey(localPrivateKey, remotePublicKey) {
  return window.crypto.subtle.deriveKey(
    { name: 'ECDH', public: remotePublicKey },
    localPrivateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessage(aesKey, plaintextStr) {
  const encodedPlaintext = new TextEncoder().encode(plaintextStr);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encodedPlaintext
  );
  return { ciphertextBuffer, iv };
}

export async function decryptMessage(aesKey, ciphertextBuffer, iv) {
  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertextBuffer
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch (err) {
    logger.warn('E2EE', 'Decryption failed (corrupt payload or wrong key)', err);
    return '[Encrypted message unreadable]';
  }
}

export async function calculateSafetyNumber(pubKey1Raw, pubKey2Raw) {
  const toHex = (buf) =>
    Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

  const hex1 = toHex(pubKey1Raw);
  const hex2 = toHex(pubKey2Raw);
  const combined = hex1 < hex2 ? `${hex1}${hex2}` : `${hex2}${hex1}`;
  const hashBuf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(combined));
  const digits = Array.from(new Uint8Array(hashBuf))
    .slice(0, 12)
    .map((b) => String(b % 100).padStart(2, '0'))
    .join('');

  return digits.match(/.{1,4}/g)?.join(' ') || digits;
}
