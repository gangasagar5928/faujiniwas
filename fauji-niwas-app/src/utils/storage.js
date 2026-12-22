/**
 * Safe Web Storage Helpers
 *
 * Wraps `localStorage` and `sessionStorage` with JSON serialization and
 * graceful error handling for private browsing, quota limits, or SSR/Node.
 */
import { logger } from './logger.js';

function getStorage(kind = 'local') {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function readStorage(key, fallback = null, kind = 'local') {
  const store = getStorage(kind);
  if (!store) return fallback;
  try {
    const value = store.getItem(key);
    return value === null ? fallback : value;
  } catch (err) {
    logger.warn('Storage', `Failed reading key "${key}"`, err);
    return fallback;
  }
}

export function writeStorage(key, value, kind = 'local') {
  const store = getStorage(kind);
  if (!store) return false;
  try {
    store.setItem(key, String(value));
    return true;
  } catch (err) {
    logger.warn('Storage', `Failed writing key "${key}"`, err);
    return false;
  }
}

export function removeStorage(key, kind = 'local') {
  const store = getStorage(kind);
  if (!store) return false;
  try {
    store.removeItem(key);
    return true;
  } catch (err) {
    logger.warn('Storage', `Failed removing key "${key}"`, err);
    return false;
  }
}

export function readJsonStorage(key, fallback = null, kind = 'local') {
  const raw = readStorage(key, null, kind);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    logger.warn('Storage', `Corrupt JSON for key "${key}"`, err);
    return fallback;
  }
}

export function writeJsonStorage(key, value, kind = 'local') {
  try {
    return writeStorage(key, JSON.stringify(value), kind);
  } catch (err) {
    logger.warn('Storage', `Failed serializing key "${key}"`, err);
    return false;
  }
}
