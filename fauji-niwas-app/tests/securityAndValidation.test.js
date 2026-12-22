import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  AppError,
  normalizeError,
  withErrorHandling,
} from '../src/services/api/errorHandler.js';
import { checkRateLimit } from '../src/services/security/rateLimit.js';
import {
  escapeHtml,
  sanitizeText,
  sanitizeListingData,
} from '../src/services/security/sanitize.js';
import {
  isValidEmail,
  validatePasswordStrength,
  isValidIndianPhone,
  validateListingForm,
} from '../src/utils/validation.js';
import {
  CONSENT_VERSION,
  getPrivacyConsent,
  savePrivacyConsent,
  hasConsentFor,
} from '../src/utils/consent.js';

describe('errorHandler', () => {
  it('maps Firebase error codes to user-friendly AppError instances', () => {
    const err = normalizeError({ code: 'auth/wrong-password', message: 'Firebase: bad pass' });
    assert.ok(err instanceof AppError);
    assert.equal(err.code, 'auth/wrong-password');
    assert.equal(err.userMessage, 'Invalid email or password credentials.');
  });

  it('preserves existing AppError and wraps async failures in withErrorHandling', async () => {
    const existing = new AppError('dev msg', { code: 'CUSTOM', userMessage: 'Safe msg' });
    assert.equal(normalizeError(existing), existing);

    await assert.rejects(
      () => withErrorHandling('testScope', async () => {
        throw { code: 'permission-denied', message: 'denied' };
      }),
      (err) => err instanceof AppError && err.code === 'permission-denied'
    );
  });
});

describe('rateLimit', () => {
  it('enforces sliding window request limits and returns retry guidance', () => {
    const store = new Map();
    const mockSessionStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    };
    globalThis.sessionStorage = mockSessionStorage;
    globalThis.window = { sessionStorage: mockSessionStorage };

    const key = `user_${Date.now()}`;
    assert.equal(checkRateLimit('otp', key).allowed, true);
    assert.equal(checkRateLimit('otp', key).allowed, true);
    assert.equal(checkRateLimit('otp', key).allowed, true);

    const blocked = checkRateLimit('otp', key);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
    assert.match(blocked.message, /Rate limit reached for OTP requests/);
  });
});

describe('sanitize & validation', () => {
  it('strips dangerous HTML/protocols and normalizes listing payloads', () => {
    assert.equal(escapeHtml('<script>"test"</script>'), '&lt;script&gt;&quot;test&quot;&lt;/script&gt;');
    assert.equal(sanitizeText('<b>Hello</b> javascript:alert(1)'), 'Hello alert(1)');

    const clean = sanitizeListingData({
      name: '<i>Nice Home</i>',
      area: 'Cantt',
      city: 'Pune',
      type: '2BHK',
      phone: '+91 98765-43210',
      ownerType: 'broker', // disallowed -> civilian
      furnishing: 'Semi',
      petFriendly: 1,
    });
    assert.equal(clean.name, 'Nice Home');
    assert.equal(clean.phone, '+919876543210');
    assert.equal(clean.ownerType, 'civilian');
    assert.equal(clean.petFriendly, true);
  });

  it('validates email, password strength, Indian phone, and listing form fields', () => {
    assert.equal(isValidEmail('officer@army.mil.in'), true);
    assert.equal(isValidEmail('bad-email'), false);

    assert.equal(validatePasswordStrength('short1').valid, false);
    assert.equal(validatePasswordStrength('onlyletters').valid, false);
    assert.equal(validatePasswordStrength('Fauji1234').valid, true);

    assert.equal(isValidIndianPhone('+91 98765 43210'), true);
    assert.equal(isValidIndianPhone('12345'), false);

    assert.equal(validateListingForm({ name: 'A', area: 'B', city: 'C', price: -10, phone: '9876543210' }).valid, false);
    assert.equal(validateListingForm({ name: 'A', area: 'B', city: 'C', price: 12000, phone: '9876543210' }).valid, true);
  });
});

describe('privacy consent & Consent Mode v2 (2027)', () => {
  it('defaults ad personalization to denied and persists user consent choices', () => {
    const store = new Map();
    const mockLocalStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    };
    const dataLayer = [];
    globalThis.localStorage = mockLocalStorage;
    globalThis.window = {
      localStorage: mockLocalStorage,
      dataLayer,
      dispatchEvent: () => {},
    };
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    };

    const initial = getPrivacyConsent();
    assert.equal(initial.version, CONSENT_VERSION);
    assert.equal(initial.adsPersonalization, false);
    assert.equal(hasConsentFor('adsPersonalization'), false);
    assert.equal(hasConsentFor('essential'), true);

    const saved = savePrivacyConsent({ locationLookup: false, translationWidget: true, adsPersonalization: true });
    assert.equal(saved.decided, true);
    assert.equal(saved.locationLookup, false);
    assert.equal(saved.translationWidget, true);
    // Advertising personalization can never be forced on
    assert.equal(saved.adsPersonalization, false);
    assert.equal(dataLayer[0][2].ad_personalization, 'denied');
    assert.equal(dataLayer[0][2].personalization_storage, 'granted');
  });
});
