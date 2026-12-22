/**
 * Listing Filtering, NLP Query Parsing, and Market Policy Domain Service
 *
 * Pure functions operating on listing arrays, completely decoupled from UI and Zustand.
 */
import { BROKER_PHONE_LISTING_LIMIT, MAX_PRICE_FILTER, MAX_REPORT_THRESHOLD } from '../../config/constants.js';
import { parsePrice } from '../../utils/format.js';

const THREE_MONTHS_MS = 90 * 24 * 60 * 60 * 1000;

export const isMarketListing = (item) =>
  item?._collection === 'market' || item?._collection === 'marketplace';

/**
 * Extracts structured filters (BHK, maxPrice, furnishing, cleaned search text)
 * from a natural-language query string (e.g. `"2bhk under 15k semi Pune"`).
 *
 * @param {object} filterState
 * @returns {{ searchQ: string, searchBhk: string, searchMaxPrice: number, searchFurnish: string }}
 */
export function parseSmartSearchQuery(filterState) {
  let searchQ = String(filterState.smartSearchQ || '').toLowerCase();
  let searchBhk = filterState.bhkFilter || 'all';
  let searchMaxPrice = Number(filterState.maxPrice ?? MAX_PRICE_FILTER);
  let searchFurnish = filterState.furnishFilter || 'all';

  const bhkMatch = searchQ.match(/([1-4])\s*bhk/i);
  if (bhkMatch) {
    searchBhk = bhkMatch[1];
    searchQ = searchQ.replace(bhkMatch[0], '');
  }

  const priceMatch = searchQ.match(/(?:under|below|max|budget|within)\s*(?:rs\.?)?\s*(\d+)\s*(k)?/i);
  if (priceMatch) {
    let limit = Number.parseInt(priceMatch[1], 10);
    if (priceMatch[2] && priceMatch[2].toLowerCase() === 'k') {
      limit *= 1000;
    }
    if (limit > 0) {
      searchMaxPrice = limit;
    }
    searchQ = searchQ.replace(priceMatch[0], '');
  }

  if (searchQ.includes('unfurnished')) {
    searchFurnish = 'unfurnished';
    searchQ = searchQ.replace('unfurnished', '');
  } else if (
    searchQ.includes('fully') ||
    searchQ.includes('full furnished') ||
    searchQ.includes('fully furnished')
  ) {
    searchFurnish = 'fully';
    searchQ = searchQ.replace(/fully|full furnished|fully furnished/g, '');
  } else if (searchQ.includes('semi') || searchQ.includes('semi furnished')) {
    searchFurnish = 'semi';
    searchQ = searchQ.replace(/semi|semi furnished/g, '');
  }

  searchQ = searchQ
    .replace(/\b(in|near|close to|at|under|below|for|flat|room|house|rent|agreement)\b/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ');

  return { searchQ, searchBhk, searchMaxPrice, searchFurnish };
}

/**
 * Filters and sorts listings according to active view, search NLP, and facet filters.
 *
 * @param {object} state - Filter store slice
 * @param {string[]} [savedIds=[]] - Saved wishlist IDs when `activeView === 'saved'`
 * @returns {object[]}
 */
export function filterAndSortListings(state, savedIds = []) {
  const listings = Array.isArray(state?.listings) ? state.listings : [];
  const isMarket = state.activeView === 'market';
  const isSaved = state.activeView === 'saved';

  const { searchQ, searchBhk, searchMaxPrice, searchFurnish } = parseSmartSearchQuery(state);
  const typeFilter = state.typeFilter || 'all';
  const availFilter = state.availFilter || 'all';
  const sqftFilter = state.sqftFilter || 'all';
  const ownerFilter = state.ownerFilter || 'all';
  const termFilter = state.termFilter || 'all';
  const petFilter = state.petFilter || 'all';
  const categoryFilter = state.categoryFilter || 'all';
  const now = new Date();

  const filtered = listings.filter((r) => {
    if (!r) return false;
    if (isSaved && !savedIds.includes(r.id)) return false;
    if (isMarket && !isMarketListing(r)) return false;
    if (!isMarket && !isSaved && r._collection !== 'rentals') return false;
    if ((r.reportCount || 0) >= MAX_REPORT_THRESHOLD) return false;
    if (searchMaxPrice < MAX_PRICE_FILTER && parsePrice(r.price) > searchMaxPrice) return false;

    const typeOk = typeFilter === 'all' || r.type === typeFilter;
    const searchOk =
      !searchQ ||
      r.name?.toLowerCase().includes(searchQ) ||
      r.area?.toLowerCase().includes(searchQ) ||
      r.city?.toLowerCase().includes(searchQ);

    const furnishOk =
      searchFurnish === 'all' ||
      (r.furnishing || r.furnish || '').toLowerCase() === searchFurnish.toLowerCase();

    let availOk = true;
    if (availFilter === 'now') {
      const availDate = r.available ? new Date(r.available) : null;
      availOk = !availDate || Number.isNaN(availDate.getTime()) || availDate <= now;
    } else if (availFilter === '3mo') {
      const availDate = r.available ? new Date(r.available) : null;
      const diff = availDate && !Number.isNaN(availDate.getTime()) ? availDate - now : Infinity;
      availOk = !availDate || Number.isNaN(availDate.getTime()) || diff <= THREE_MONTHS_MS;
    }

    const sqft = Number.parseInt(r.sqft, 10) || 0;
    let sqftOk = true;
    if (sqftFilter === 'lt500') sqftOk = sqft > 0 && sqft < 500;
    else if (sqftFilter === '500to1000') sqftOk = sqft >= 500 && sqft <= 1000;
    else if (sqftFilter === 'gt1000') sqftOk = sqft > 1000;

    const ownerOk =
      ownerFilter === 'all' ||
      (ownerFilter === 'defence' && r.ownerType === 'defence') ||
      (ownerFilter === 'nobroker' && r.ownerType !== 'broker');

    const termOk = termFilter === 'all' || r.term === termFilter;
    const bhkOk = searchBhk === 'all' || String(r.bhk || r.type || '').includes(searchBhk);
    const petOk =
      petFilter === 'all' ||
      (petFilter === 'yes' ? Boolean(r.petFriendly) : !r.petFriendly);
    const categoryOk = categoryFilter === 'all' || r.category === categoryFilter;

    return (
      typeOk &&
      searchOk &&
      furnishOk &&
      availOk &&
      sqftOk &&
      ownerOk &&
      termOk &&
      bhkOk &&
      petOk &&
      categoryOk
    );
  });

  filtered.sort((a, b) => {
    const aPrice = parsePrice(a.price);
    const bPrice = parsePrice(b.price);
    if (state.sortPref === 'priceAsc') return aPrice - bPrice;
    if (state.sortPref === 'priceDesc') return bPrice - aPrice;
    return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
  });

  return filtered;
}

/**
 * Finds up to `limit` similar listings in the same city within ±30% price range.
 */
export function findSimilarListings(listings, target, limit = 3) {
  if (!target) return [];
  const price = parsePrice(target.price);
  return (listings || [])
    .filter(
      (l) =>
        l.id !== target.id &&
        l.city?.toLowerCase() === target.city?.toLowerCase() &&
        parsePrice(l.price) >= price * 0.7 &&
        parsePrice(l.price) <= price * 1.3
    )
    .slice(0, limit);
}

/**
 * Computes city market average and whether a listing's price is a statistical outlier.
 */
export function evaluateCityPriceStats(listings, target) {
  if (!target) return { cityAvg: 0, isOutlier: false };
  const price = parsePrice(target.price);
  const peers = (listings || []).filter(
    (l) => l.city === target.city && parsePrice(l.price) > 0 && l._collection === target._collection
  );
  const cityAvg = peers.length
    ? peers.reduce((sum, l) => sum + parsePrice(l.price), 0) / peers.length
    : 0;
  const isOutlier =
    Boolean(cityAvg) && peers.length >= 3 && (price > cityAvg * 1.45 || price < cityAvg * 0.55);

  return { cityAvg, isOutlier };
}

/**
 * Computes Trust Graph reputation score (0-100) for a listing.
 */
export function calculateListingReputation(listing) {
  const hasVerifiedBadge = Boolean(listing?.verified);
  const isDefenceOwner = listing?.ownerType === 'defence';
  const hasHighRating = (Number(listing?.rating) || 5) >= 4.5;
  const score = (hasVerifiedBadge ? 30 : 10) + (isDefenceOwner ? 30 : 15) + (hasHighRating ? 40 : 20);
  return {
    score,
    isCommandRecommended: score >= 90,
  };
}

/**
 * Computes average rent for listings matching city and property type.
 */
export function getCityTypeAverageRent(listings, city, type) {
  if (!city) return null;
  const peers = (listings || []).filter(
    (l) => l.city?.toLowerCase() === city.toLowerCase() && l.type === type
  );
  if (peers.length === 0) return null;
  return Math.round(peers.reduce((acc, l) => acc + parsePrice(l.price), 0) / peers.length);
}

/**
 * Enforces Fauji Niwas Zero-Brokerage Policy before listing submission.
 */
export function isBrokerSubmission(listings, phone, ownerType) {
  if (ownerType === 'broker') return true;
  const matchingCount = (listings || []).filter((l) => l.phone === phone && l._collection).length;
  return matchingCount >= BROKER_PHONE_LISTING_LIMIT;
}
