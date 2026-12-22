/**
 * Input Sanitization & XSS Defense
 */
import DOMPurify from 'dompurify';

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeText(str, maxLength = 1000) {
  if (!str) return '';
  const cleaned = String(str)
    .replace(/<[^>]*>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '')
    .replace(/vbscript:/gi, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeHtml(dirtyHtml) {
  if (!dirtyHtml) return '';
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span', 'ul', 'li'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style'],
    ALLOW_DATA_ATTR: false,
    SAFE_FOR_TEMPLATES: true,
  });
}

export function sanitizeListingData(form) {
  return {
    name: sanitizeText(form.name, 120),
    area: sanitizeText(form.area, 100),
    city: sanitizeText(form.city, 60),
    type: sanitizeText(form.type, 30),
    phone: sanitizeText(form.phone, 15).replace(/[^\d+]/g, ''),
    ownerType: ['defence', 'civilian', 'individual', 'family'].includes(form.ownerType)
      ? form.ownerType
      : 'civilian',
    furnishing: ['Furnished', 'Semi', 'Unfurnished'].includes(form.furnishing)
      ? form.furnishing
      : 'Semi',
    bhk: sanitizeText(form.bhk || '1', 10),
    available: sanitizeText(form.available, 50),
    petFriendly: Boolean(form.petFriendly),
    category: sanitizeText(form.category, 50),
    condition: sanitizeText(form.condition, 30),
    negotiable: Boolean(form.negotiable),
  };
}
