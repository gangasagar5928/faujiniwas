/**
 * End-to-End Encryption (E2EE) Hook
 *
 * Manages local ECDH keypair lifecycle, public key publication via `chatApi`,
 * shared AES-GCM key derivation, and message encryption/decryption.
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { fetchUserPublicKey, publishUserPublicKey } from '../services/api';
import {
  getPrivateKey,
  storePrivateKey,
  getPublicKey,
  storePublicKey,
  generateE2EEKeyPair,
  exportPublicKeyRaw,
  importPublicKeyRaw,
  deriveSharedAesKey,
  encryptMessage,
  decryptMessage,
  calculateSafetyNumber,
} from '../services/security';
import { logger } from '../utils/logger';

export function useE2EE() {
  const { user } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [e2eeError, setE2eeError] = useState(null);
  const [localKeys, setLocalKeys] = useState(null);
  const [sharedKeyCache, setSharedKeyCache] = useState({});

  useEffect(() => {
    if (!user) {
      setLocalKeys(null);
      setIsReady(false);
      setE2eeError(null);
      return;
    }

    let active = true;

    async function initKeys() {
      try {
        let privKey = await getPrivateKey(user.uid);
        let pubKey = await getPublicKey(user.uid);

        if (!privKey || !pubKey) {
          logger.info('E2EE', 'Generating new ECDH key pair for device');
          const keys = await generateE2EEKeyPair();
          privKey = keys.privateKey;
          pubKey = keys.publicKey;

          await storePrivateKey(user.uid, privKey);
          await storePublicKey(user.uid, pubKey);

          const rawPub = await exportPublicKeyRaw(pubKey);
          const b64Pub = btoa(String.fromCharCode(...new Uint8Array(rawPub)));
          await publishUserPublicKey(user.uid, b64Pub);
        }

        if (active) {
          setLocalKeys({ privateKey: privKey, publicKey: pubKey });
          setIsReady(true);
          setE2eeError(null);
        }
      } catch (err) {
        logger.error('E2EE', 'Key initialization failed', err);
        if (active) {
          setE2eeError(err?.message || 'E2EE key initialization failed');
          setIsReady(false);
        }
      }
    }

    initKeys();
    return () => {
      active = false;
    };
  }, [user]);

  const getSharedKey = useCallback(
    async (remoteUid) => {
      if (sharedKeyCache[remoteUid]) return sharedKeyCache[remoteUid];
      if (!localKeys?.privateKey) throw new Error('Local E2EE not ready');

      const b64 = await fetchUserPublicKey(remoteUid);
      if (!b64) {
        throw new Error(`Remote user ${remoteUid} has not initialized E2EE yet.`);
      }

      const rawBytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
      const remotePubKey = await importPublicKeyRaw(rawBytes);
      const aesKey = await deriveSharedAesKey(localKeys.privateKey, remotePubKey);

      setSharedKeyCache((prev) => ({ ...prev, [remoteUid]: aesKey }));
      return aesKey;
    },
    [localKeys, sharedKeyCache]
  );

  const encryptText = useCallback(
    async (remoteUid, text) => {
      const aesKey = await getSharedKey(remoteUid);
      const { ciphertextBuffer, iv } = await encryptMessage(aesKey, text);
      return {
        ciphertextBase64: btoa(String.fromCharCode(...new Uint8Array(ciphertextBuffer))),
        ivBase64: btoa(String.fromCharCode(...new Uint8Array(iv))),
      };
    },
    [getSharedKey]
  );

  const decryptText = useCallback(
    async (remoteUid, ciphertextBase64, ivBase64) => {
      const aesKey = await getSharedKey(remoteUid);
      const ciphertextBuf = Uint8Array.from(atob(ciphertextBase64), (c) => c.charCodeAt(0)).buffer;
      const ivBuf = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0));
      return decryptMessage(aesKey, ciphertextBuf, ivBuf);
    },
    [getSharedKey]
  );

  const getSafetyNumber = useCallback(
    async (remoteUid) => {
      if (!localKeys?.publicKey) return null;
      try {
        const remoteB64 = await fetchUserPublicKey(remoteUid);
        if (!remoteB64) return null;
        const remoteRaw = Uint8Array.from(atob(remoteB64), (c) => c.charCodeAt(0)).buffer;
        const localRaw = await exportPublicKeyRaw(localKeys.publicKey);
        return await calculateSafetyNumber(localRaw, remoteRaw);
      } catch (err) {
        logger.warn('E2EE', 'Could not calculate safety number', err);
        return null;
      }
    },
    [localKeys]
  );

  return {
    isReady,
    e2eeError,
    encryptText,
    decryptText,
    getSafetyNumber,
  };
}
