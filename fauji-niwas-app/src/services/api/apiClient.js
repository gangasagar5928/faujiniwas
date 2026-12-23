/**
 * Scalable HTTP & Backend Operation Client
 *
 * Provides timeout-protected HTTP requests (`fetchJson`, `fetchBlob`) and
 * standardized Firestore/Storage operation execution (`executeOp`).
 */
import { env } from '../../config/env.js';
import { AppError, withErrorHandling } from './errorHandler.js';

/**
 * Executes an HTTP request with AbortSignal timeout and status validation.
 *
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number }} [options]
 * @returns {Promise<Response>}
 */
export async function request(url, options = {}) {
  const { timeoutMs = env.app.apiTimeoutMs, headers = {}, ...rest } = options;
  const signal =
    options.signal ||
    (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(timeoutMs)
      : undefined);

  const response = await fetch(url, {
    ...rest,
    headers,
    signal,
  });

  if (!response.ok) {
    throw new AppError(`HTTP request failed with status ${response.status}`, {
      code: `HTTP_${response.status}`,
      userMessage: 'Remote service returned an unexpected response.',
      status: response.status,
    });
  }

  return response;
}

/**
 * Performs an HTTP request and parses the JSON body safely.
 *
 * @template T
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number }} [options]
 * @returns {Promise<T>}
 */
export async function fetchJson(url, options = {}) {
  return withErrorHandling('ApiClient', async () => {
    const response = await request(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
    return await response.json();
  }, 'Failed to fetch data from remote service.');
}

/**
 * Performs an HTTP request and returns a binary Blob.
 *
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number }} [options]
 * @returns {Promise<Blob>}
 */
export async function fetchBlob(url, options = {}) {
  return withErrorHandling('ApiClient', async () => {
    const response = await request(url, options);
    return await response.blob();
  }, 'Failed to download file.');
}

/**
 * Executes a backend (Firebase/Storage) operation with unified error handling.
 *
 * @template T
 * @param {string} scope
 * @param {() => Promise<T>} operation
 * @param {string} [fallbackMessage]
 * @returns {Promise<T>}
 */
export function executeOp(scope, operation, fallbackMessage) {
  return withErrorHandling(scope, operation, fallbackMessage);
}

/**
 * Strips undefined, null, empty strings, and empty arrays from top-level
 * Firestore write payloads so documents stay compact without corrupting
 * numbers (0), booleans (false), or FieldValue sentinels.
 *
 * @template {Record<string, any>} T
 * @param {T} payload
 * @param {string[]} [omitKeys=[]]
 * @returns {Partial<T>}
 */
export function pruneFirestorePayload(payload, omitKeys = []) {
  if (!payload || typeof payload !== 'object') return {};
  const omit = new Set(omitKeys);
  const out = {};
  for (const [k, v] of Object.entries(payload)) {
    if (omit.has(k)) continue;
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out;
}
