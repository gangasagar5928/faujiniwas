/**
 * Formatting & Media Fallback Utilities
 *
 * Centralizes deterministic hashing, currency/price parsing, relative dates,
 * and fallback property photo selection previously duplicated across cards and modals.
 */
import { PHOTO_POOLS } from '../config/constants.js';

/**
 * Computes a deterministic integer hash for a string.
 *
 * @param {string} value
 * @returns {number}
 */
export function hashString(value) {
  const str = String(value || '');
  let acc = 0;
  for (let i = 0; i < str.length; i += 1) {
    acc += str.charCodeAt(i);
  }
  return Math.abs(acc);
}

/**
 * Parses a numeric price from mixed string/number input.
 *
 * @param {number | string | null | undefined} rawPrice
 * @returns {number}
 */
export function parsePrice(rawPrice) {
  if (typeof rawPrice === 'number') {
    return Number.isFinite(rawPrice) ? rawPrice : 0;
  }
  const cleaned = Number(String(rawPrice ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(cleaned) ? cleaned : 0;
}

/**
 * Formats an INR amount with Indian locale grouping.
 *
 * @param {number | string} amount
 * @returns {string}
 */
export function formatInr(amount) {
  const num = parsePrice(amount);
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Formats a timestamp into a concise relative string ('Today', '2d ago', '3w ago').
 *
 * @param {number | null | undefined} timestampMs
 * @returns {string}
 */
export function formatRelativeAge(timestampMs) {
  if (!timestampMs) return 'Unknown';
  const days = Math.floor((Date.now() - Number(timestampMs)) / 86400000);
  if (!Number.isFinite(days) || Number.isNaN(days) || days < 0) return 'Unknown';
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return `${Math.ceil(days / 7)}w ago`;
}

/**
 * Returns a deterministic fallback thumbnail URL for a listing/item.
 *
 * @param {object} item
 * @param {'rentals' | 'market' | 'dorms'} [category='rentals']
 * @returns {string}
 */
export function getFallbackPhoto(item, category = 'rentals') {
  const pool = PHOTO_POOLS[category] || PHOTO_POOLS.rentals;
  const seed = hashString(`${item?.id || ''}${item?.name || ''}`);
  return pool[seed % pool.length];
}

/**
 * Returns an ordered gallery of fallback photos for detail views.
 *
 * @param {number} [seed=0]
 * @param {number} [count=5]
 * @returns {string[]}
 */
export function getFallbackPhotos(seed = 0, count = 5) {
  const pool = PHOTO_POOLS.rentals;
  const start = Math.abs(Number(seed) || 0) % pool.length;
  return Array.from({ length: count }, (_, i) => pool[(start + i) % pool.length]);
}

/**
 * Computes user contributor tier from Fauji Points.
 *
 * @param {number} points
 * @returns {{ label: string, colorVar: string, progressPct: number }}
 */
export function getFaujiTier(points = 0) {
  const pts = Number(points) || 0;
  if (pts < 100) {
    return { label: 'Rookie', colorVar: 'var(--muted)', progressPct: Math.min(100, pts) };
  }
  if (pts < 500) {
    return { label: 'Veteran', colorVar: 'var(--accent)', progressPct: Math.min(100, (pts / 500) * 100) };
  }
  return { label: 'Legend', colorVar: 'var(--green)', progressPct: Math.min(100, (pts / 1000) * 100) };
}
