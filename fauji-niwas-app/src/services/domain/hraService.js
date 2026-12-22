/**
 * 7th CPC House Rent Allowance (HRA) & Arbitrage Domain Service
 *
 * Pure business logic for computing HRA entitlements, city tier rates,
 * rank allowances, and property affordability / arbitrage scores.
 */

export const HRA_BRACKETS = Object.freeze({
  OR: 12000,
  JCO: 22000,
  Officer: 35000,
});

export const WIZARD_HRA_LIMITS = Object.freeze({
  OR: { max: 9000, label: 'Other Rank (OR)', icon: '🪖' },
  NCO: { max: 11000, label: 'NCO / Havildar', icon: '⭐' },
  JCO: { max: 15000, label: 'JCO / Sub / Nb Sub', icon: '🎖️' },
  OFFICER: { max: 28000, label: 'Officer (Lt–Col)', icon: '🌟' },
  SR_OFF: { max: 40000, label: 'Senior Officer', icon: '🏅' },
});

export const CITY_TIER_RATES = Object.freeze({
  X: { baseRate: 24, da50Rate: 30, minHra: 5400 },
  Y: { baseRate: 16, da50Rate: 20, minHra: 3600 },
  Z: { baseRate: 8, da50Rate: 10, minHra: 1800 },
});

export const CITY_HRA_CATEGORIES = Object.freeze({
  Delhi: { class: 'X', rate: 0.30 },
  Bengaluru: { class: 'X', rate: 0.30 },
  Kolkata: { class: 'X', rate: 0.30 },
  Mumbai: { class: 'X', rate: 0.30 },
  Pune: { class: 'Y', rate: 0.20 },
  Lucknow: { class: 'Y', rate: 0.20 },
  Secunderabad: { class: 'Y', rate: 0.20 },
  Jodhpur: { class: 'Y', rate: 0.20 },
  Ambala: { class: 'Y', rate: 0.20 },
  Meerut: { class: 'Y', rate: 0.20 },
  Jabalpur: { class: 'Y', rate: 0.20 },
});

/**
 * Computes monthly 7th CPC HRA entitlement for a given basic pay, DA %, and city tier.
 *
 * @param {number} basicPay
 * @param {'X' | 'Y' | 'Z'} cityTier
 * @param {number} [daPercent=50]
 * @returns {{ monthly: number, ratePercent: number }}
 */
export function calculateSeventhCpcHra(basicPay, cityTier, daPercent = 50) {
  const pay = Number(basicPay);
  const da = Number(daPercent);
  const tier = CITY_TIER_RATES[String(cityTier || 'X').toUpperCase()] || CITY_TIER_RATES.X;
  const ratePercent = Number.isFinite(da) && da >= 50 ? tier.da50Rate : tier.baseRate;

  if (!Number.isFinite(pay) || pay <= 0) {
    return { monthly: 0, ratePercent };
  }

  const computed = (pay * ratePercent) / 100;
  return {
    monthly: Math.max(tier.minHra, Math.round(computed)),
    ratePercent,
  };
}

/**
 * Returns badge color and label indicating which rank HRA bracket a rent falls into.
 *
 * @param {number} price
 * @returns {{ color: string, label: string }}
 */
export function getHraPriceBracket(price) {
  const p = Number(price) || 0;
  if (p <= 15000) return { color: '#22c55e', label: '🟢 Within OR Limit' };
  if (p <= 30000) return { color: '#f4c542', label: '🟡 Within JCO Limit' };
  return { color: '#f43f5e', label: '🔴 Officer HRA' };
}

/**
 * Evaluates HRA arbitrage value of a listing relative to user rank.
 *
 * @param {number} price
 * @param {'OR' | 'JCO' | 'Officer'} rank
 * @returns {{ label: string, color: string, text: string, pct: number, userHra: number }}
 */
export function evaluateHraArbitrage(price, rank = 'OR') {
  const userHra = HRA_BRACKETS[rank] || 15000;
  const ratio = Number(price) / userHra;

  if (!Number.isFinite(ratio) || Number.isNaN(ratio)) {
    return {
      label: '⚖️ Fair Value',
      color: '#f4c542',
      text: 'Pricing details unavailable.',
      pct: 0,
      userHra,
    };
  }

  const pct = Math.min(100, ratio * 100);
  if (ratio < 0.85) {
    return {
      label: '💎 Great Deal',
      color: '#22c55e',
      text: `This property is priced well below the average HRA for an ${rank}. Choosing this could net you significant monthly savings.`,
      pct,
      userHra,
    };
  }
  if (ratio <= 1.1) {
    return {
      label: '⚖️ Fair Value',
      color: '#f4c542',
      text: `Price is in line with the standard HRA for your rank. This represents a safe, market-rate choice.`,
      pct,
      userHra,
    };
  }
  return {
    label: '✨ Premium',
    color: '#8a2be2',
    text: `This property exceeds the standard ${rank} HRA. It may offer superior amenities or location, but will require out-of-pocket spending.`,
    pct,
    userHra,
  };
}
