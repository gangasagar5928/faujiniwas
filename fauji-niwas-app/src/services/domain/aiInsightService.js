/**
 * AI Neighborhood Insight Service
 *
 * Generates deterministic, contextual neighborhood analysis for a property
 * using proximity metrics and HRA bracket classification.
 */
import { hashString, parsePrice } from '../../utils/format.js';

const NEIGHBORHOOD_ADVANTAGES = [
  'known for excellent water supply',
  'part of a highly secure community zone',
  'featuring 24/7 power backup',
  'convenient for grocery and canteen runs',
  'popular among newly posted officers',
  'in a peaceful, traffic-free enclave',
];

/**
 * Generates a human-readable AI neighborhood summary for a property listing.
 *
 * @param {object | null} listing
 * @param {{ nearestSchool?: object | null, nearestHosp?: object | null }} [proximity={}]
 * @returns {string}
 */
export function generateNeighborhoodInsight(listing, proximity = {}) {
  if (!listing) return 'AI insight currently unavailable for this property.';

  const area = listing.area || 'this area';
  const type = listing.type?.toUpperCase() || 'property';
  const owner = listing.ownerType === 'defence' ? 'Defence-owned' : 'Civilian-owned';

  const distance = Number.parseFloat(listing.distance) || 0;
  const price = parsePrice(listing.price);
  const hra =
    price <= 15000
      ? 'within OR limits'
      : price <= 30000
        ? 'within JCO limits'
        : 'in the Officer bracket';

  const hash = hashString(listing.id);
  const advantage = NEIGHBORHOOD_ADVANTAGES[hash % NEIGHBORHOOD_ADVANTAGES.length];

  let insight = `🤖 AI Analysis: This ${owner} ${type} in ${area} is highly competitive. `;

  if (distance > 0 && distance < 4) {
    insight += `Located just ${distance}km from the Cantt, it offers an incredibly short commute. `;
  } else if (distance >= 4) {
    insight += `At ${distance}km out, you trade a slightly longer commute for a quieter suburban environment. `;
  }

  if (proximity.nearestSchool) {
    insight += `Strategic location: only ${proximity.nearestSchool.dist}km from ${proximity.nearestSchool.name}. `;
  }
  if (proximity.nearestHosp) {
    insight += `Immediate healthcare access: ${proximity.nearestHosp.name} is within ${proximity.nearestHosp.dist}km. `;
  }

  insight += `Pricing is firmly ${hra}. The neighborhood is ${advantage}.`;
  return insight;
}
