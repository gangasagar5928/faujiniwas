/**
 * Movement / Transfer Alerts API Service
 *
 * Manages real-time posting transfer announcements in the `transfers` collection.
 */
import { collection, query, orderBy, limit, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Subscribes to live movement alerts sorted newest-first.
 *
 * @param {(transfers: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeTransfers(onData, onError) {
  const q = query(collection(db, COLLECTIONS.TRANSFERS), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      logger.warn('TransfersApi', 'Failed loading transfer alerts', err);
      onError?.(err);
    }
  );
}

/**
 * Publishes a new movement alert.
 *
 * @param {object} params
 * @param {string} params.uid
 * @param {string} params.userName
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.message
 */
export async function createTransferAlert({ uid, userName, from, to, message }) {
  return executeOp(
    'TransfersApi',
    () =>
      addDoc(collection(db, COLLECTIONS.TRANSFERS), {
        uid,
        userName,
        from,
        to,
        message,
        createdAt: Date.now(),
      }),
    'Failed to post movement alert.'
  );
}
