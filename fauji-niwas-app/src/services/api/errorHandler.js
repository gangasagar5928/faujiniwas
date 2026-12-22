/**
 * Unified API & Application Error Normalization
 *
 * Translates Firebase Auth/Firestore errors, HTTP errors, and unexpected
 * runtime exceptions into consistent `AppError` instances with safe user messages.
 */
import { logger } from '../../utils/logger.js';

const FIREBASE_ERROR_MESSAGES = {
  'auth/wrong-password': 'Invalid email or password credentials.',
  'auth/invalid-credential': 'Invalid email or password credentials.',
  'auth/email-already-in-use': 'An account already exists with this email. Please sign in.',
  'auth/user-not-found': 'No account found with this email. Please create an account.',
  'auth/invalid-verification-code': 'Wrong OTP. Please check and retry.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'Network error. Check your internet connection and retry.',
  'auth/popup-closed-by-user': 'Sign-in window was closed before completing login.',
  'permission-denied': 'You do not have permission to perform this action.',
  'unavailable': 'Service temporarily unavailable. Please try again shortly.',
  'deadline-exceeded': 'Request timed out. Please try again.',
};

export class AppError extends Error {
  /**
   * @param {string} message - Developer/log message
   * @param {object} [options]
   * @param {string} [options.code] - Machine-readable error code
   * @param {string} [options.userMessage] - Safe user-facing description
   * @param {number} [options.status] - Optional HTTP status code
   * @param {unknown} [options.cause] - Original thrown error
   */
  constructor(message, { code = 'APP_ERROR', userMessage, status = null, cause = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.userMessage = userMessage || message;
    this.status = status;
    this.cause = cause;
  }
}

/**
 * Converts any thrown value into a standardized `AppError`.
 *
 * @param {unknown} error
 * @param {string} [fallbackMessage]
 * @returns {AppError}
 */
export function normalizeError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (error instanceof AppError) return error;

  const code = error?.code || error?.name || 'UNKNOWN_ERROR';
  const mappedMessage = FIREBASE_ERROR_MESSAGES[code];
  const rawMessage = error?.message || (typeof error === 'string' ? error : fallbackMessage);

  return new AppError(rawMessage, {
    code,
    userMessage: mappedMessage || rawMessage || fallbackMessage,
    status: error?.status ?? null,
    cause: error,
  });
}

/**
 * Wraps an async operation with error normalization and scoped logging.
 *
 * @template T
 * @param {string} scope
 * @param {() => Promise<T>} fn
 * @param {string} [fallbackMessage]
 * @returns {Promise<T>}
 */
export async function withErrorHandling(scope, fn, fallbackMessage) {
  try {
    return await fn();
  } catch (err) {
    const normalized = normalizeError(err, fallbackMessage);
    logger.warn(scope, normalized.message, { code: normalized.code });
    throw normalized;
  }
}
