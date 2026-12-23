/**
 * Geospatial & Proximity Domain Service
 *
 * Pure coordinate validation, Haversine distance, and nearest-facility lookup.
 */

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Validates that lat/lng values are finite non-zero coordinates.
 *
 * @param {unknown} lat
 * @param {unknown} lng
 * @returns {[number, number] | null}
 */
export function toValidLatLng(lat, lng) {
  if (lat == null || lng == null) return null;
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (
    Number.isNaN(nLat) ||
    Number.isNaN(nLng) ||
    !Number.isFinite(nLat) ||
    !Number.isFinite(nLng) ||
    (nLat === 0 && nLng === 0)
  ) {
    return null;
  }
  return [nLat, nLng];
}

/**
 * Calculates geodesic distance in kilometers between two coordinates.
 *
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number}
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Finds the nearest facility entry in a dictionary/array to `(lat, lng)`.
 *
 * @param {Array | Record<string, Array>} facilitySource
 * @param {number} lat
 * @param {number} lng
 * @returns {(object & { dist: string }) | null}
 */
export function findNearestFacility(facilitySource, lat, lng) {
  const origin = toValidLatLng(lat, lng);
  if (!origin || !facilitySource) return null;

  const list = Array.isArray(facilitySource)
    ? facilitySource
    : Object.values(facilitySource).flat();

  let minKm = Infinity;
  let nearest = null;

  for (const item of list) {
    const coords = toValidLatLng(item?.lat, item?.lng);
    if (!coords) continue;
    const km = calculateDistanceKm(origin[0], origin[1], coords[0], coords[1]);
    if (Number.isFinite(km) && km < minKm) {
      minKm = km;
      nearest = { ...item, dist: km.toFixed(1) };
    }
  }

  return nearest;
}

/**
 * Builds a shareable Google Maps directions URL (`origin` -> `destination`).
 *
 * @param {[number, number] | null} originLatLng
 * @param {[number, number] | null} destLatLng
 * @returns {string}
 */
export function buildGoogleMapsDirUrl(originLatLng, destLatLng) {
  const dest = destLatLng ? toValidLatLng(destLatLng[0], destLatLng[1]) : null;
  if (!dest) return '#';
  const origin = originLatLng ? toValidLatLng(originLatLng[0], originLatLng[1]) : null;
  const originParam = origin ? `&origin=${origin[0]},${origin[1]}` : '';
  return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${dest[0]},${dest[1]}&travelmode=driving`;
}

/**
 * Builds an embeddable Google Maps iframe URL rendering driving route & distance
 * between `originLatLng` (`saddr`) and `destLatLng` (`daddr`).
 *
 * @param {[number, number] | null} originLatLng
 * @param {[number, number] | null} destLatLng
 * @returns {string | null}
 */
export function buildGoogleMapsEmbedUrl(originLatLng, destLatLng) {
  const dest = destLatLng ? toValidLatLng(destLatLng[0], destLatLng[1]) : null;
  if (!dest) return null;
  const origin = originLatLng ? toValidLatLng(originLatLng[0], originLatLng[1]) : null;
  if (origin && (origin[0] !== dest[0] || origin[1] !== dest[1])) {
    return `https://www.google.com/maps?saddr=${origin[0]},${origin[1]}&daddr=${dest[0]},${dest[1]}&output=embed`;
  }
  return `https://www.google.com/maps?q=${dest[0]},${dest[1]}&z=15&output=embed`;
}
