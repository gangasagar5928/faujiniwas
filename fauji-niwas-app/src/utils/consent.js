/**
 * Privacy & Google Consent Mode v2 Preferences Utility
 *
 * Aligns web storage, optional third-party integrations (Google Translate, IP geolocation),
 * and Google Consent Mode v2 signals with 2027 global & DPDP Act privacy rules.
 * Advertising personalization and cross-site ad storage remain permanently `'denied'`.
 */
import { STORAGE_KEYS } from '../config/constants.js';
import { readJsonStorage, writeJsonStorage } from './storage.js';

export const CONSENT_VERSION = '2027.1';

export const DEFAULT_CONSENT = Object.freeze({
  version: CONSENT_VERSION,
  decided: false,
  updatedAt: null,
  essential: true,
  locationLookup: true,
  translationWidget: false,
  analytics: false,
  adsPersonalization: false,
});

/**
 * Emits standardized Google Consent Mode v2 defaults/updates if `gtag`/`dataLayer` exists.
 *
 * @param {object} consent
 */
export function syncGoogleConsentMode(consent) {
  if (typeof window === 'undefined') return;
  const payload = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: consent.analytics ? 'granted' : 'denied',
    functionality_storage: 'granted',
    personalization_storage: consent.translationWidget ? 'granted' : 'denied',
    security_storage: 'granted',
  };

  window.__fnConsentState = payload;
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push(['consent', consent.decided ? 'update' : 'default', payload]);
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', consent.decided ? 'update' : 'default', payload);
  }
}

/**
 * Reads stored user privacy consent, returning defaults if undecided.
 */
export function getPrivacyConsent() {
  const stored = readJsonStorage(STORAGE_KEYS.PRIVACY_CONSENT, null);
  if (!stored || typeof stored !== 'object') {
    return { ...DEFAULT_CONSENT };
  }
  return {
    ...DEFAULT_CONSENT,
    ...stored,
    essential: true,
    adsPersonalization: false,
  };
}

/**
 * Persists privacy preferences, synchronizes Consent Mode v2, and notifies listeners.
 *
 * @param {Partial<typeof DEFAULT_CONSENT>} patch
 */
export function savePrivacyConsent(patch = {}) {
  const current = getPrivacyConsent();
  const next = {
    ...current,
    ...patch,
    version: CONSENT_VERSION,
    decided: true,
    essential: true,
    adsPersonalization: false,
    updatedAt: new Date().toISOString(),
  };
  writeJsonStorage(STORAGE_KEYS.PRIVACY_CONSENT, next);
  syncGoogleConsentMode(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('privacy-consent-change', { detail: next }));
  }
  return next;
}

/**
 * Checks whether a specific optional integration has user consent.
 *
 * @param {'locationLookup' | 'translationWidget' | 'analytics'} key
 * @returns {boolean}
 */
export function hasConsentFor(key) {
  if (key === 'adsPersonalization') return false;
  if (key === 'essential') return true;
  const consent = getPrivacyConsent();
  return Boolean(consent[key]);
}
