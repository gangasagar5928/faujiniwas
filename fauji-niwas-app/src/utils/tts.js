/**
 * Text-to-Speech (TTS) Utility
 *
 * Speaks listing summaries when accessibility TTS mode is enabled.
 */
import { STORAGE_KEYS } from '../config/constants.js';
import { readStorage } from './storage.js';
import { logger } from './logger.js';

/**
 * Speaks a concise summary of a property listing if TTS mode is active.
 *
 * @param {{ title: string, price: number, location: string }} summary
 */
export function speakListingSummary({ title, price, location }) {
  if (typeof window === 'undefined') return;
  const isTtsActive = window.fn_tts_active || readStorage(STORAGE_KEYS.TTS_ENABLED) === 'true';
  if (!isTtsActive || !('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
    const priceClause = price ? `${price.toLocaleString()} rupees per month` : 'price on request';
    const text = `${title}. Rent is ${priceClause}. Located at ${location}.`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    logger.warn('TTS', 'Speech synthesis failed', err);
  }
}
