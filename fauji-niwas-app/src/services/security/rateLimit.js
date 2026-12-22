/**
 * Client-Side Sliding Window Rate Limiter
 *
 * Mitigates spam, credential stuffing, and OTP exhaustion using safe sessionStorage.
 */
import { readJsonStorage, writeJsonStorage } from '../../utils/storage.js';

const RATE_LIMIT_CONFIGS = Object.freeze({
  otp: { maxRequests: 3, windowMs: 5 * 60 * 1000, name: 'OTP requests' },
  listing: { maxRequests: 5, windowMs: 10 * 60 * 1000, name: 'Listing submissions' },
  review: { maxRequests: 5, windowMs: 60 * 1000, name: 'Reviews' },
  report: { maxRequests: 3, windowMs: 5 * 60 * 1000, name: 'Reports' },
  chat: { maxRequests: 25, windowMs: 60 * 1000, name: 'Chat messages' },
  login: { maxRequests: 5, windowMs: 5 * 60 * 1000, name: 'Login attempts' },
});

/**
 * Checks and records an action attempt under sliding window rate limits.
 *
 * @param {string} actionType
 * @param {string} [customKey='']
 * @returns {{ allowed: boolean, message?: string, retryAfterSeconds?: number }}
 */
export function checkRateLimit(actionType, customKey = '') {
  const config = RATE_LIMIT_CONFIGS[actionType] || {
    maxRequests: 10,
    windowMs: 60 * 1000,
    name: actionType,
  };
  const storageKey = `_fn_rl_${actionType}${customKey ? `_${customKey}` : ''}`;
  const now = Date.now();

  const stored = readJsonStorage(storageKey, [], 'session');
  const validList = Array.isArray(stored) ? stored : [];

  const windowStart = now - config.windowMs;
  const recent = validList.filter((t) => typeof t === 'number' && t > windowStart);

  if (recent.length >= config.maxRequests) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((recent[0] + config.windowMs - now) / 1000)
    );
    return {
      allowed: false,
      message: `Rate limit reached for ${config.name}. Please wait ${retryAfterSeconds}s before trying again.`,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  writeJsonStorage(storageKey, recent, 'session');
  return { allowed: true };
}
