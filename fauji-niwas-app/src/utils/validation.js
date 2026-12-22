/**
 * Input Validation Helpers
 *
 * Shared form & credential validation rules used across Auth, Post, and Profile flows.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates an email address string.
 *
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

/**
 * Validates password strength for account creation (min 8 chars, letter + digit).
 *
 * @param {string} password
 * @returns {{ valid: boolean, message?: string }}
 */
export function validatePasswordStrength(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' };
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return { valid: false, message: 'Password must contain both letters and numbers' };
  }
  return { valid: true };
}

/**
 * Validates an Indian 10-digit mobile number.
 *
 * @param {string} phone
 * @returns {boolean}
 */
export function isValidIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10;
}

/**
 * Validates required listing submission fields.
 *
 * @param {object} form
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateListingForm(form) {
  if (!form?.name?.trim() || !form?.area?.trim() || !form?.city?.trim() || !form?.price || !form?.phone?.trim()) {
    return { valid: false, message: 'Please fill all required fields' };
  }
  const price = Number(form.price);
  if (!Number.isFinite(price) || price <= 0) {
    return { valid: false, message: 'Please enter a valid positive price' };
  }
  return { valid: true };
}
