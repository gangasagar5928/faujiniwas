/**
 * Structured Client Logger
 *
 * Centralizes diagnostic output so production builds or future telemetry hooks
 * have a single interception point without scattered raw console calls.
 */
import { env } from '../config/env.js';

function formatPrefix(scope) {
  return scope ? `[${scope}]` : '[App]';
}

export const logger = {
  info(scope, message, ...meta) {
    if (env.isDev) {
      console.info(formatPrefix(scope), message, ...meta);
    }
  },
  warn(scope, message, ...meta) {
    console.warn(formatPrefix(scope), message, ...meta);
  },
  error(scope, message, ...meta) {
    console.error(formatPrefix(scope), message, ...meta);
  },
};
