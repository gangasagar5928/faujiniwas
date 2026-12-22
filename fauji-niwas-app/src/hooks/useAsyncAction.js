/**
 * Reusable Async Action Hook
 *
 * Standardizes loading state, normalized error capture, and optional toast
 * notifications for UI event handlers.
 */
import { useState, useCallback } from 'react';
import { normalizeError } from '../services/api';
import { useUiStore } from '../store/uiStore';

export function useAsyncAction(asyncFn, { successMessage, errorPrefix } = {}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const showToast = useUiStore((s) => s.showToast);

  const run = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      try {
        const result = await asyncFn(...args);
        if (successMessage) {
          showToast(successMessage, 'ok');
        }
        return result;
      } catch (err) {
        const normalized = normalizeError(err);
        const msg = errorPrefix ? `${errorPrefix}: ${normalized.userMessage}` : normalized.userMessage;
        setError(msg);
        showToast(msg, 'err');
        return null;
      } finally {
        setLoading(false);
      }
    },
    [asyncFn, successMessage, errorPrefix, showToast]
  );

  return { run, loading, error, clearError: () => setError(null) };
}
