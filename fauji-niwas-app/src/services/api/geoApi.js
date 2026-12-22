/**
 * Geolocation & Geocoding API Client
 *
 * Wraps Nominatim forward geocoding and IP-based location fallback using
 * configured endpoints in `env.maps`.
 */
import { env, DEFAULT_COORDS, INDIA_BOUNDS } from '../../config/index.js';
import { fetchJson } from './apiClient.js';
import { logger } from '../../utils/logger.js';

/**
 * Validates that coordinates fall inside Indian territory bounds.
 *
 * @param {number} lat
 * @param {number} lng
 * @returns {boolean}
 */
export function isWithinIndiaBounds(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.MIN_LAT &&
    lat <= INDIA_BOUNDS.MAX_LAT &&
    lng >= INDIA_BOUNDS.MIN_LNG &&
    lng <= INDIA_BOUNDS.MAX_LNG
  );
}

/**
 * Geocodes an area + city string in India using Nominatim.
 * Returns `{ lat, lng, precise }` and safely falls back to India center on failure.
 *
 * @param {string} area
 * @param {string} city
 * @returns {Promise<{ lat: number, lng: number, precise: boolean }>}
 */
export async function geocodeAddress(area, city) {
  try {
    const query = encodeURIComponent(`${area}, ${city}, India`);
    const data = await fetchJson(`${env.maps.nominatimUrl}?format=json&q=${query}`, {
      timeoutMs: 5000,
    });
    if (Array.isArray(data) && data[0]) {
      const lat = Number.parseFloat(data[0].lat);
      const lng = Number.parseFloat(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng, precise: true };
      }
    }
  } catch (err) {
    logger.warn('GeoApi', 'Address geocoding unavailable, using fallback coordinates', err);
  }
  return { ...DEFAULT_COORDS.INDIA_CENTER, precise: false };
}

/**
 * Resolves approximate location via IP geolocation, restricted to India (`IN`).
 *
 * @returns {Promise<{ lat: number, lng: number, city?: string, source: 'ip' } | null>}
 */
export async function detectIpLocation() {
  try {
    const data = await fetchJson(env.maps.ipGeoUrl, { timeoutMs: 2500 });
    const lat = Number(data?.latitude);
    const lng = Number(data?.longitude);
    const country = String(data?.country_code || data?.country || '').toUpperCase();
    if (country === 'IN' && isWithinIndiaBounds(lat, lng)) {
      return { lat, lng, city: data.city, source: 'ip' };
    }
  } catch (err) {
    logger.warn('GeoApi', 'IP geolocation failed', err);
  }
  return null;
}
