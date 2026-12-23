/**
 * Reviews API Service
 *
 * Handles property reviews (`rentals/{id}/reviews`, `marketplace/{id}/reviews`)
 * and city food vendor reviews (`food_reviews`).
 */
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp, pruneFirestorePayload } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Subscribes to reviews for a specific listing.
 *
 * @param {string} collectionRoot - `'rentals'` or `'marketplace'`
 * @param {string} listingId
 * @param {(reviews: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeListingReviews(collectionRoot, listingId, onData, onError) {
  const q = query(
    collection(db, collectionRoot, listingId, COLLECTIONS.REVIEWS),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      logger.warn('ReviewsApi', 'Failed loading listing reviews', err);
      onError?.(err);
    }
  );
}

/**
 * Submits a new review for a listing.
 *
 * @param {object} params
 * @param {string} params.collectionRoot
 * @param {string} params.listingId
 * @param {string} params.uid
 * @param {string} params.userName
 * @param {number} params.rating
 * @param {string} params.text
 */
export async function addListingReview({ collectionRoot, listingId, uid, userName, rating, text }) {
  return executeOp(
    'ReviewsApi',
    () =>
      addDoc(
        collection(db, collectionRoot, listingId, COLLECTIONS.REVIEWS),
        pruneFirestorePayload({
          uid,
          userName,
          rating,
          text,
          createdAt: Date.now(),
        })
      ),
    'Failed to submit review.'
  );
}

/**
 * Subscribes to aggregated food vendor ratings for a city.
 *
 * @param {string} cityKey
 * @param {(summary: Record<string, { avg: number, count: number }>) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeFoodReviews(cityKey, onData, onError) {
  const q = query(collection(db, COLLECTIONS.FOOD_REVIEWS), where('city', '==', cityKey), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const agg = {};
      snap.docs.forEach((d) => {
        const r = d.data();
        if (!agg[r.vendorId]) agg[r.vendorId] = { sum: 0, count: 0 };
        agg[r.vendorId].sum += Number(r.rating) || 0;
        agg[r.vendorId].count += 1;
      });
      const results = {};
      Object.keys(agg).forEach((vk) => {
        results[vk] = { avg: agg[vk].sum / agg[vk].count, count: agg[vk].count };
      });
      onData(results);
    },
    (err) => {
      logger.warn('ReviewsApi', 'Failed loading food reviews', err);
      onError?.(err);
    }
  );
}

/**
 * Submits a food vendor rating & comment.
 *
 * @param {object} params
 * @param {string} params.vendorId
 * @param {string} params.cityKey
 * @param {string} params.uid
 * @param {number} params.rating
 * @param {string} params.comment
 */
export async function addFoodReview({ vendorId, cityKey, uid, rating, comment }) {
  return executeOp(
    'ReviewsApi',
    () =>
      addDoc(
        collection(db, COLLECTIONS.FOOD_REVIEWS),
        pruneFirestorePayload({
          vendorId,
          city: cityKey,
          uid,
          rating,
          comment,
          createdAt: serverTimestamp(),
        })
      ),
    'Failed to submit rating.'
  );
}
