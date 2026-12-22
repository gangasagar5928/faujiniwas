/**
 * IndexedDB KeyStore
 *
 * Persists user ECDH private/public CryptoKeys locally in IndexedDB.
 */

const DB_NAME = 'faujiniwas_e2ee';
const STORE_NAME = 'keys';

function getDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runKeyTx(mode, fn) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function storePrivateKey(uid, privateKey) {
  return runKeyTx('readwrite', (store) => store.put(privateKey, `priv_${uid}`));
}

export function getPrivateKey(uid) {
  return runKeyTx('readonly', (store) => store.get(`priv_${uid}`));
}

export function storePublicKey(uid, publicKey) {
  return runKeyTx('readwrite', (store) => store.put(publicKey, `pub_${uid}`));
}

export function getPublicKey(uid) {
  return runKeyTx('readonly', (store) => store.get(`pub_${uid}`));
}
