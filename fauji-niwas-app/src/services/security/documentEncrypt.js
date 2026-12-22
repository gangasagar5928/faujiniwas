/**
 * Hybrid Document Encryption (AES-GCM 256 + RSA-OAEP 2048 + PBKDF2 Key Backup)
 *
 * Encrypts military ID verification documents client-side before upload.
 */

const DB_NAME = 'FaujiNiwasCryptoDB';
const STORE_NAME = 'AdminKeys';

export function openKeyDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

export async function storeAdminPrivateKey(privateKey) {
  const db = await openKeyDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const request = tx.objectStore(STORE_NAME).put(privateKey, 'adminPrivateKey');
    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e.target.error);
  });
}

export async function getAdminPrivateKey() {
  const db = await openKeyDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get('adminPrivateKey');
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

export async function generateAdminRsaKeys() {
  const keyPair = await window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['wrapKey', 'unwrapKey']
  );

  const publicKeyJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  await storeAdminPrivateKey(keyPair.privateKey);
  return { publicKeyJwk, privateKey: keyPair.privateKey };
}

async function derivePassphraseKey(passphrase, salt, iterations = 600000) {
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

const bufferToHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const hexToBytes = (hex) => {
  const matches = String(hex || '').match(/.{1,2}/g);
  if (!matches) throw new Error('Invalid hexadecimal key material.');
  return new Uint8Array(matches.map((b) => Number.parseInt(b, 16)));
};

export async function exportAdminKeyBackup(passphrase) {
  const privateKey = await getAdminPrivateKey();
  if (!privateKey) throw new Error('No private key found in this browser.');

  const jwk = await window.crypto.subtle.exportKey('jwk', privateKey);
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encKey = await derivePassphraseKey(passphrase, salt, 600000);

  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    encKey,
    new TextEncoder().encode(JSON.stringify(jwk))
  );

  return JSON.stringify({
    version: '2.0',
    app: 'FaujiNiwas',
    kdf: 'PBKDF2-HMAC-SHA256',
    iterations: 600000,
    salt: bufferToHex(salt),
    iv: bufferToHex(iv),
    payload: bufferToHex(ciphertext),
    exportedAt: Date.now(),
  });
}

export async function importAdminKeyBackup(backupJsonString, passphrase) {
  const backup = typeof backupJsonString === 'string' ? JSON.parse(backupJsonString) : backupJsonString;
  if (!backup?.salt || !backup?.iv || !backup?.payload) {
    throw new Error('Invalid backup file format.');
  }

  const salt = hexToBytes(backup.salt);
  const iv = hexToBytes(backup.iv);
  const ciphertext = hexToBytes(backup.payload);
  const iterations = backup.iterations || 100000;

  const encKey = await derivePassphraseKey(passphrase, salt, iterations);
  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    encKey,
    ciphertext
  );

  const jwk = JSON.parse(new TextDecoder().decode(decrypted));
  const privateKey = await window.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['unwrapKey']
  );

  await storeAdminPrivateKey(privateKey);
  return privateKey;
}

export async function encryptFileForAdmin(fileBytes, adminPublicKeyJwk) {
  const adminPublicKey = await window.crypto.subtle.importKey(
    'jwk',
    adminPublicKeyJwk,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['wrapKey']
  );

  const aesKey = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    fileBytes
  );

  const wrappedKeyBuffer = await window.crypto.subtle.wrapKey(
    'raw',
    aesKey,
    adminPublicKey,
    { name: 'RSA-OAEP' }
  );

  return {
    ciphertextBlob: new Blob([ciphertextBuffer]),
    ivHex: bufferToHex(iv),
    wrappedKeyHex: bufferToHex(wrappedKeyBuffer),
  };
}

export async function decryptUserFile(ciphertextBlob, wrappedKeyHex, ivHex, adminPrivateKey) {
  const wrappedKeyBuffer = hexToBytes(wrappedKeyHex).buffer;
  const iv = hexToBytes(ivHex);

  const aesKey = await window.crypto.subtle.unwrapKey(
    'raw',
    wrappedKeyBuffer,
    adminPrivateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const ciphertextBuffer = await ciphertextBlob.arrayBuffer();
  const plaintextBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertextBuffer
  );

  return new Blob([plaintextBuffer], { type: 'image/webp' });
}

export async function encryptFileBytes(fileBytes, adminPublicKeyJwk) {
  const result = await encryptFileForAdmin(fileBytes, adminPublicKeyJwk);
  return {
    ciphertext: result.ciphertextBlob,
    ivHex: result.ivHex,
    hexKey: result.wrappedKeyHex,
  };
}

export function decryptFileBytes(ciphertextBlob, wrappedKeyHex, ivHex, adminPrivateKey) {
  return decryptUserFile(ciphertextBlob, wrappedKeyHex, ivHex, adminPrivateKey);
}
