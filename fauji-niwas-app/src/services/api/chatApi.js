/**
 * End-to-End Encrypted Chat API Service
 *
 * Encapsulates Firestore operations for chat threads, encrypted messages,
 * and ECDH public key publishing/lookup.
 */
import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  addDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp, pruneFirestorePayload } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Subscribes to all chat conversations a user participates in.
 *
 * @param {string} uid
 * @param {(chats: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeUserChats(uid, onData, onError) {
  const q = query(
    collection(db, COLLECTIONS.CHATS),
    where('participants', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      logger.warn('ChatApi', 'Failed loading user chats', err);
      onError?.(err);
    }
  );
}

/**
 * Subscribes to messages inside a specific chat thread.
 *
 * @param {string} chatId
 * @param {(messages: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeChatMessages(chatId, onData, onError) {
  const q = query(
    collection(db, COLLECTIONS.CHATS, chatId, COLLECTIONS.MESSAGES),
    orderBy('createdAt', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      logger.warn('ChatApi', 'Failed loading chat messages', err);
      onError?.(err);
    }
  );
}

/**
 * Writes an encrypted message and updates the parent chat thread metadata.
 *
 * @param {object} params
 */
export async function sendEncryptedChatMessage({
  chatId,
  participants,
  listingId,
  listingName,
  senderId,
  type,
  textCipher,
  textIv,
  mediaCipher,
  mediaIv,
}) {
  return executeOp('ChatApi', async () => {
    const chatRef = doc(db, COLLECTIONS.CHATS, chatId);
    const lastMsgText = type === 'image' ? '📷 Photo' : 'Encrypted Message';

    await setDoc(
      chatRef,
      {
        participants,
        listingId,
        listingName: listingName || 'Property Inquiry',
        lastMsg: lastMsgText,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await addDoc(
      collection(db, COLLECTIONS.CHATS, chatId, COLLECTIONS.MESSAGES),
      pruneFirestorePayload({
        senderId,
        type,
        e2ee: true,
        textCipher,
        textIv,
        mediaCipher,
        mediaIv,
        createdAt: serverTimestamp(),
      })
    );
  }, 'Failed to send message.');
}

/**
 * Publishes a user's base64-encoded ECDH public key to Firestore.
 *
 * @param {string} uid
 * @param {string} keyBase64
 */
export async function publishUserPublicKey(uid, keyBase64) {
  return executeOp(
    'ChatApi',
    () =>
      setDoc(
        doc(db, COLLECTIONS.PUBLIC_KEYS, uid),
        { keyBase64, updatedAt: Date.now() },
        { merge: true }
      ),
    'Failed to publish encryption public key.'
  );
}

/**
 * Fetches a remote user's base64-encoded ECDH public key.
 *
 * @param {string} remoteUid
 * @returns {Promise<string | null>}
 */
export async function fetchUserPublicKey(remoteUid) {
  return executeOp('ChatApi', async () => {
    const snap = await getDoc(doc(db, COLLECTIONS.PUBLIC_KEYS, remoteUid));
    return snap.exists() ? snap.data().keyBase64 : null;
  }, 'Failed to fetch remote user encryption key.');
}
