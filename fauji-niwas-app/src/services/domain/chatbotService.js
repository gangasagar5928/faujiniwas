/**
 * Fauji Sahayak Chatbot Matching Domain Service
 *
 * Encapsulates cantonment directory suggestions and rule-based listing
 * recommendations used by `AiHelperModal`.
 */
import { WIZARD_HRA_LIMITS } from './hraService.js';
import { parsePrice } from '../../utils/format.js';

export const CHATBOT_CANTONMENTS = [
  'Pune', 'Delhi', 'Ambala', 'Secunderabad', 'Bengaluru', 'Meerut', 'Lucknow',
  'Jalandhar', 'Dehradun', 'Chandigarh', 'Jodhpur', 'Jaipur', 'Mhow', 'Jabalpur',
  'Belagavi', 'Kolkata', 'Guwahati', 'Pathankot', 'Ooty', 'Ranchi', 'Srinagar',
  'Jammu', 'Kochi', 'Udhampur', 'Leh', 'Bathinda', 'Bikaner', 'Bareilly', 'Roorkee',
  'Patna', 'Shillong', 'Vizag', 'Wellington', 'Allahabad', 'Prayagraj', 'Agra',
  'Mathura', 'Bhopal', 'Hyderabad', 'Chennai', 'Mumbai', 'Nagpur', 'Vadodara',
];

/**
 * Returns up to `limit` cantonment autocomplete matches for a user query.
 */
export function suggestCantonments(query, limit = 5) {
  const lower = String(query || '').trim().toLowerCase();
  if (lower.length < 2) return [];
  return CHATBOT_CANTONMENTS.filter(
    (c) => c.toLowerCase().startsWith(lower) || c.toLowerCase().includes(lower)
  ).slice(0, limit);
}

/**
 * Resolves a free-text station input to a canonical cantonment name, or `null`.
 */
export function matchCantonmentName(input) {
  const lower = String(input || '').trim().toLowerCase();
  if (lower.length < 3) return null;
  return (
    CHATBOT_CANTONMENTS.find((c) => c.toLowerCase().startsWith(lower)) ||
    CHATBOT_CANTONMENTS.find((c) => c.toLowerCase().includes(lower) || lower.includes(c.toLowerCase())) ||
    null
  );
}

/**
 * Filters and ranks listings matching the chatbot wizard state.
 */
export function findChatbotRecommendations(allListings, wizardState, maxResults = 5) {
  const station = wizardState?.station || '';
  const bhk = wizardState?.bhk || 'any';
  const rank = wizardState?.rank || 'JCO';
  const budgetMode = wizardState?.budget || 'hra';
  const limit = WIZARD_HRA_LIMITS[rank]?.max || 15000;

  let maxPrice = limit;
  if (budgetMode === 'above') maxPrice = Math.round(limit * 1.2);
  if (budgetMode === 'all') maxPrice = 999999;

  const stationLower = station.toLowerCase();

  return (allListings || [])
    .filter((l) => {
      const cityLower = (l.city || '').toLowerCase();
      const cityMatch =
        !station ||
        cityLower === stationLower ||
        cityLower.startsWith(stationLower) ||
        stationLower.startsWith(cityLower) ||
        cityLower.includes(stationLower) ||
        (l.area || '').toLowerCase().includes(stationLower);

      const bhkMatch = bhk === 'any' || l.type === bhk;
      const priceMatch = parsePrice(l.price) <= maxPrice;
      return cityMatch && bhkMatch && priceMatch;
    })
    .sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, maxResults);
}
