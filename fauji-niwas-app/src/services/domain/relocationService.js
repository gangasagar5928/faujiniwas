/**
 * PCS & Relocation Domain Service
 *
 * Pure business logic for TA/DA luggage reimbursement, smart rent estimation,
 * HRA coverage comparison, roommate matching, and cantonment notice classification.
 */
import { CITY_HRA_CATEGORIES } from './hraService.js';

export const LUGGAGE_LIMITS = Object.freeze({
  OR: { weight: 3000, label: 'Other Ranks (OR)', allowance: 18000, basicPay: 32000 },
  JCO: { weight: 6000, label: 'Junior Commissioned Officers', allowance: 34000, basicPay: 55000 },
  Officer: { weight: 12000, label: 'Commissioned Officers', allowance: 78000, basicPay: 98000 },
});

export const CITY_BASELINES = Object.freeze({
  Pune: 11000,
  Delhi: 16000,
  Secunderabad: 9500,
  Lucknow: 9000,
  Ambala: 7500,
  Jodhpur: 8000,
  Jabalpur: 7000,
  Meerut: 6500,
  Kolkata: 12000,
  Bengaluru: 15000,
});

const ROOMMATE_PROFILES = [
  { name: 'Lt. Amit Sharma', rank: 'Officer', age: 24, cantt: 'Pune Camp', preference: 'Veg Only', smoke: 'No', contact: 'UID-8291' },
  { name: 'Nb Sub Baldev Singh', rank: 'JCO', age: 38, cantt: 'Ambala', preference: 'Any Food', smoke: 'No', contact: 'UID-3810' },
  { name: 'Havildar R. K. Nair', rank: 'OR', age: 31, cantt: 'Secunderabad', preference: 'Any Food', smoke: 'No', contact: 'UID-1940' },
  { name: 'Capt. Vikram Rathore', rank: 'Officer', age: 27, cantt: 'Pune Camp', preference: 'Non-Veg Bias', smoke: 'No', contact: 'UID-5520' },
];

/**
 * Calculates government luggage reimbursement and budget variance against movers quote.
 */
export function calculateLuggageReimbursement({ rank, distanceKm, luggageWeightKg, packersCost }) {
  const govLimit = LUGGAGE_LIMITS[rank] || LUGGAGE_LIMITS.JCO;
  const clampedWeight = Math.min(Number(luggageWeightKg) || 0, govLimit.weight);
  const govReimbursement = Math.round(
    govLimit.allowance * ((Number(distanceKm) || 0) / 1000) * (clampedWeight / govLimit.weight)
  );
  return {
    govLimit,
    govReimbursement,
    budgetVariance: govReimbursement - (Number(packersCost) || 0),
  };
}

/**
 * Estimates monthly rent band for a cantonment city, BHK, furnishing, and rank.
 */
export function estimateCanttRent({ city, bhk, furnishing, rank }) {
  const baseline = CITY_BASELINES[city] || 9000;
  const bhkMult = bhk === '1BHK' ? 0.75 : bhk === '2BHK' ? 1.0 : bhk === '3BHK' ? 1.4 : 0.45;
  const furnMult = furnishing === 'Unfurnished' ? 0.85 : furnishing === 'Semi' ? 1.0 : 1.25;
  const rankMult = rank === 'OR' ? 0.9 : rank === 'JCO' ? 1.0 : 1.15;

  const avg = baseline * bhkMult * furnMult * rankMult;
  return {
    min: Math.round((avg * 0.9) / 500) * 500,
    max: Math.round((avg * 1.1) / 500) * 500,
    avg: Math.round(avg),
  };
}

/**
 * Compares rank-based HRA entitlement against estimated rent in a city.
 */
export function evaluateRelocationHra({ rank, city, bhk, furnishing }) {
  const basicPay = (LUGGAGE_LIMITS[rank] || LUGGAGE_LIMITS.JCO).basicPay;
  const hraConfig = CITY_HRA_CATEGORIES[city] || { class: 'Y', rate: 0.20 };
  const calculatedHra = Math.round(basicPay * hraConfig.rate);
  const estimate = estimateCanttRent({ city, bhk, furnishing, rank });

  return {
    basicPay,
    calculatedHra,
    class: hraConfig.class,
    ratePct: Math.round(hraConfig.rate * 100),
    coverage: calculatedHra >= estimate.avg,
    diff: calculatedHra - estimate.avg,
    estimate,
  };
}

/**
 * Matches verified roommate candidates by rank and dietary preference.
 */
export function matchRoommates({ rank = 'any', veg = 'any' }) {
  return ROOMMATE_PROFILES.filter((d) => {
    const rankMatch = rank === 'any' || d.rank === rank;
    const foodMatch =
      veg === 'any' || (veg === 'veg' ? d.preference === 'Veg Only' : d.preference !== 'Veg Only');
    return rankMatch && foodMatch;
  });
}

/**
 * Classifies a bulletin notice text into alert category and title.
 */
export function buildClassifiedNotice(rawText) {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();

  let type = 'event';
  let title = '📢 Station Notice';

  if (lower.includes('blood') || lower.includes('emergency') || lower.includes('urgent')) {
    type = 'blood';
    title = '🔴 URGENT: Community Alert';
  } else if (lower.includes('canteen') || lower.includes('card')) {
    type = 'lost';
    title = '🎫 Community Lost & Found';
  } else if (lower.includes('school') || lower.includes('aps')) {
    type = 'school';
    title = '🏫 Education Announcement';
  }

  return {
    id: Date.now(),
    type,
    title,
    body: text,
    date: 'Just now',
    votes: 1,
  };
}
