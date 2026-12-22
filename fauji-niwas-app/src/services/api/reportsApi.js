/**
 * Reports & Moderation API Service
 *
 * Handles submitting user reports on listings, subscribing to pending moderation
 * reports, and dismissing reports by admins.
 */
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  increment,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Increments a listing's report counter and records a detailed moderation report.
 *
 * @param {object} params
 * @param {string} params.listingId
 * @param {string} params.reason
 * @param {string} [params.reportedBy]
 */
export async function submitListingReport({ listingId, reason, reportedBy = 'anonymous' }) {
  return executeOp('ReportsApi', async () => {
    await updateDoc(doc(db, COLLECTIONS.RENTALS, listingId), {
      reportCount: increment(1),
    });

    await addDoc(collection(db, COLLECTIONS.REPORTS), {
      listingId,
      reason,
      reportedBy,
      createdAt: Date.now(),
      status: 'pending',
    });
  }, 'Failed to submit report.');
}

/**
 * Subscribes to pending moderation reports sorted newest-first.
 *
 * @param {(reports: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribePendingReports(onData, onError) {
  const q = query(collection(db, COLLECTIONS.REPORTS), where('status', '==', 'pending'));
  return onSnapshot(
    q,
    (snap) => {
      const sorted = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onData(sorted);
    },
    (err) => {
      logger.warn('ReportsApi', 'Failed subscribing to pending reports', err);
      onError?.(err);
    }
  );
}

/**
 * Resets a listing's reportCount and records an admin audit log entry.
 *
 * @param {string} rentalId
 * @param {string} adminUid
 */
export async function dismissListingReports(rentalId, adminUid) {
  return executeOp('ReportsApi', async () => {
    await updateDoc(doc(db, COLLECTIONS.RENTALS, rentalId), { reportCount: 0 });
    await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
      uid: adminUid || 'system',
      action: 'dismiss_reports',
      targetId: rentalId,
      timestamp: Date.now(),
    });
  }, 'Failed to dismiss reports.');
}
