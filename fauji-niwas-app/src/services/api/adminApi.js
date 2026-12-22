/**
 * Admin, Verification & Audit API Service
 *
 * Encapsulates verification queue management, audit logging, listing moderation,
 * and Admin RSA key metadata in Firestore.
 */
import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp, fetchBlob } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Subscribes to users awaiting ID verification (`users.verified === 'pending'`).
 *
 * @param {(users: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribePendingUserVerifications(onData, onError) {
  const q = query(collection(db, COLLECTIONS.USERS), where('verified', '==', 'pending'));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      logger.warn('AdminApi', 'Failed subscribing to pending verifications', err);
      onError?.(err);
    }
  );
}

/**
 * Fetches pending verification documents from the `verifications` collection.
 *
 * @returns {Promise<object[]>}
 */
export async function fetchPendingVerifications() {
  return executeOp('AdminApi', async () => {
    const q = query(collection(db, COLLECTIONS.VERIFICATIONS), where('status', '==', 'pending'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }, 'Failed to load pending verifications.');
}

/**
 * Fetches the most recent audit log entries.
 *
 * @param {number} [maxEntries=50]
 * @returns {Promise<object[]>}
 */
export async function fetchAuditLogs(maxEntries = 50) {
  return executeOp('AdminApi', async () => {
    const q = query(
      collection(db, COLLECTIONS.AUDIT_LOGS),
      orderBy('timestamp', 'desc'),
      limit(maxEntries)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }, 'Failed to load audit logs.');
}

/**
 * Approves or rejects a user's military verification and propagates verified status to listings.
 *
 * @param {object} params
 * @param {string} params.userId
 * @param {boolean} params.approved
 * @param {string} params.adminUid
 * @param {string} [params.reason]
 * @param {boolean} [params.updateVerificationDoc]
 */
export async function setUserVerificationStatus({
  userId,
  approved,
  adminUid,
  reason = 'Verification failed. Please upload a clearer ID.',
  updateVerificationDoc = false,
}) {
  return executeOp('AdminApi', async () => {
    const userRef = doc(db, COLLECTIONS.USERS, userId);
    await updateDoc(userRef, {
      verified: approved,
      verificationStatusChanged: Date.now(),
      notification: approved ? 'Your Fauji ID has been verified! 🎖️' : reason,
    });

    if (updateVerificationDoc) {
      await updateDoc(doc(db, COLLECTIONS.VERIFICATIONS, userId), {
        status: approved ? 'approved' : 'rejected',
        processedAt: Date.now(),
      });
    }

    await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
      uid: adminUid || 'system',
      action: approved ? 'approve_verification' : 'reject_verification',
      targetId: userId,
      reason: approved ? 'Verified military status' : reason,
      timestamp: Date.now(),
    });

    if (approved) {
      const q = query(collection(db, COLLECTIONS.RENTALS), where('uid', '==', userId));
      const snaps = await getDocs(q);
      await Promise.all(snaps.docs.map((d) => updateDoc(d.ref, { verified: true })));
    }
  }, 'Failed to update verification status.');
}

/**
 * Deletes a rental listing and records an audit log entry.
 *
 * @param {string} rentalId
 * @param {string} adminUid
 */
export async function deleteListingByAdmin(rentalId, adminUid) {
  return executeOp('AdminApi', async () => {
    await deleteDoc(doc(db, COLLECTIONS.RENTALS, rentalId));
    await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
      uid: adminUid || 'system',
      action: 'delete_listing',
      targetId: rentalId,
      timestamp: Date.now(),
    });
  }, 'Failed to delete listing.');
}

/**
 * Fetches the active Admin RSA public key JWK from Firestore.
 *
 * @returns {Promise<object | null>}
 */
export async function fetchActiveAdminPublicKey() {
  return executeOp('AdminApi', async () => {
    const snap = await getDoc(doc(db, COLLECTIONS.ADMIN_KEYS, 'active'));
    return snap.exists() ? snap.data().publicKeyJwk : null;
  }, 'Failed to load active security keys.');
}

/**
 * Publishes a new Admin RSA public key JWK to Firestore.
 *
 * @param {object} publicKeyJwk
 */
export async function publishActiveAdminPublicKey(publicKeyJwk) {
  return executeOp(
    'AdminApi',
    () =>
      setDoc(doc(db, COLLECTIONS.ADMIN_KEYS, 'active'), {
        publicKeyJwk,
        createdAt: Date.now(),
      }),
    'Failed to publish Admin public key.'
  );
}

/**
 * Submits verification document metadata after encrypted Storage upload.
 *
 * @param {object} params
 */
export async function submitVerificationMetadata({ uid, fileUrl, ivHex, hexKey }) {
  return executeOp('AdminApi', async () => {
    await setDoc(doc(db, COLLECTIONS.VERIFICATIONS, uid), {
      status: 'pending',
      fileUrl,
      iv: ivHex,
      hexKey,
      uploadedAt: Date.now(),
    });

    await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
      verified: 'pending',
      verificationIdUrl: fileUrl,
    });

    await setDoc(doc(db, COLLECTIONS.AUDIT_LOGS, `${uid}_${Date.now()}`), {
      uid,
      action: 'uploaded_verification_id',
      status: 'success',
      timestamp: Date.now(),
    });
  }, 'Failed to record verification submission.');
}

/**
 * Downloads an encrypted verification document blob from Storage.
 *
 * @param {string} fileUrl
 * @returns {Promise<Blob>}
 */
export function fetchEncryptedVerificationBlob(fileUrl) {
  return fetchBlob(fileUrl, { timeoutMs: 15000 });
}
