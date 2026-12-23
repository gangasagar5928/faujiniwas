/**
 * Listings & Marketplace API Service
 *
 * Handles Firestore subscriptions, normalization, creation, and policy
 * enforcement for `rentals` and `marketplace` collections.
 */
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS, DEFAULT_COORDS, POINTS_PER_LISTING } from '../../config/constants.js';
import { executeOp, pruneFirestorePayload } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Normalizes a Firestore document snapshot into a consistent listing record.
 *
 * @param {import('firebase/firestore').DocumentSnapshot} docSnap
 * @param {string} collectionName
 * @returns {object | null}
 */
export function normalizeListingDoc(docSnap, collectionName) {
  if (!docSnap.exists()) return null;
  const data = docSnap.data();

  const hash = docSnap.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const fallbackDistance = ((hash % 30) / 10 + 0.5).toFixed(1);

  const rawLat = Number(data.lat);
  const rawLng = Number(data.lng);
  const rawPrice = Number(data.price);

  return {
    id: docSnap.id,
    ...data,
    lat: data.lat != null && Number.isFinite(rawLat) ? rawLat : DEFAULT_COORDS.INDIA_CENTER.lat,
    lng: data.lng != null && Number.isFinite(rawLng) ? rawLng : DEFAULT_COORDS.INDIA_CENTER.lng,
    price: data.price != null && Number.isFinite(rawPrice) ? rawPrice : 0,
    createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : Number(data.createdAt) || Date.now(),
    distance: data.distance || fallbackDistance,
    _collection: collectionName,
  };
}

/**
 * Subscribes to live updates from a listings collection (`rentals` or `marketplace`).
 *
 * @param {string} collectionName
 * @param {(items: object[]) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeListingsCollection(collectionName, onData, onError) {
  const q = query(collection(db, collectionName), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => normalizeListingDoc(d, collectionName)).filter(Boolean);
      onData(items);
    },
    (err) => {
      logger.error('ListingsApi', `Subscription error on ${collectionName}`, err);
      onError?.(err);
    }
  );
}

/**
 * Creates a new rental or marketplace listing and awards Fauji Points.
 *
 * @param {object} params
 * @param {'rentals' | 'marketplace'} params.collectionName
 * @param {object} params.payload
 * @param {string} params.uid
 * @returns {Promise<string>} Newly created listing document ID
 */
export async function createListing({ collectionName, payload, uid }) {
  return executeOp('ListingsApi', async () => {
    const compactPayload = pruneFirestorePayload(
      {
        ...payload,
        createdAt: Date.now(),
        reportCount: 0,
        uid: uid || 'unknown',
      },
      ['_collection']
    );
    const docRef = await addDoc(collection(db, collectionName), compactPayload);

    if (uid) {
      await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
        points: increment(POINTS_PER_LISTING),
      });
    }

    return docRef.id;
  }, 'Failed to publish listing.');
}
