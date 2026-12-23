import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateSeventhCpcHra,
  getHraPriceBracket,
  evaluateHraArbitrage,
} from '../src/services/domain/hraService.js';
import {
  toValidLatLng,
  calculateDistanceKm,
  findNearestFacility,
  buildGoogleMapsDirUrl,
  buildGoogleMapsEmbedUrl,
} from '../src/services/domain/geoService.js';
import {
  parseSmartSearchQuery,
  filterAndSortListings,
  findSimilarListings,
  evaluateCityPriceStats,
  calculateListingReputation,
  isBrokerSubmission,
} from '../src/services/domain/listingFilterService.js';
import {
  calculateLuggageReimbursement,
  estimateCanttRent,
  evaluateRelocationHra,
  matchRoommates,
  buildClassifiedNotice,
} from '../src/services/domain/relocationService.js';
import {
  suggestCantonments,
  matchCantonmentName,
  findChatbotRecommendations,
} from '../src/services/domain/chatbotService.js';

describe('hraService', () => {
  it('computes 7th CPC HRA with DA>=50 uplift and minimum floor', () => {
    const highPay = calculateSeventhCpcHra(60000, 'X', 50);
    assert.equal(highPay.ratePercent, 30);
    assert.equal(highPay.monthly, 18000);

    const lowPayFloor = calculateSeventhCpcHra(10000, 'Y', 46);
    assert.equal(lowPayFloor.ratePercent, 16);
    assert.equal(lowPayFloor.monthly, 3600);

    const invalid = calculateSeventhCpcHra(-500, 'Z', 50);
    assert.equal(invalid.monthly, 0);
  });

  it('classifies HRA rent brackets and arbitrage tiers', () => {
    assert.match(getHraPriceBracket(12000).label, /OR Limit/);
    assert.match(getHraPriceBracket(25000).label, /JCO Limit/);
    assert.match(getHraPriceBracket(40000).label, /Officer HRA/);

    assert.match(evaluateHraArbitrage(9000, 'OR').label, /Great Deal/);
    assert.match(evaluateHraArbitrage(12000, 'OR').label, /Fair Value/);
    assert.match(evaluateHraArbitrage(20000, 'OR').label, /Premium/);
  });
});

describe('geoService', () => {
  it('validates coordinates and computes geodesic distance', () => {
    assert.deepEqual(toValidLatLng('18.52', '73.85'), [18.52, 73.85]);
    assert.equal(toValidLatLng(0, 0), null);
    assert.equal(toValidLatLng(null, 73.85), null);

    // Delhi to Mumbai ~ 1150 km
    const dist = calculateDistanceKm(28.6139, 77.209, 19.076, 72.8777);
    assert.ok(dist > 1100 && dist < 1200, `Unexpected distance: ${dist}`);
  });

  it('finds nearest facility from array or city dictionary', () => {
    const facilities = {
      Pune: [
        { name: 'MH Khadki', lat: 18.56, lng: 73.84 },
        { name: 'Far Clinic', lat: 28.61, lng: 77.2 },
      ],
    };
    const nearest = findNearestFacility(facilities, 18.5204, 73.8567);
    assert.equal(nearest.name, 'MH Khadki');
    assert.ok(Number(nearest.dist) < 10);
  });

  it('builds valid Google Maps directions and embed URLs', () => {
    const dir = buildGoogleMapsDirUrl([28.6139, 77.209], [28.5961, 77.1587]);
    assert.equal(
      dir,
      'https://www.google.com/maps/dir/?api=1&origin=28.6139,77.209&destination=28.5961,77.1587&travelmode=driving'
    );
    assert.equal(buildGoogleMapsDirUrl(null, null), '#');

    const embed = buildGoogleMapsEmbedUrl([28.6139, 77.209], [28.5961, 77.1587]);
    assert.equal(
      embed,
      'https://www.google.com/maps?saddr=28.6139,77.209&daddr=28.5961,77.1587&output=embed'
    );
    assert.equal(
      buildGoogleMapsEmbedUrl(null, [28.5961, 77.1587]),
      'https://www.google.com/maps?q=28.5961,77.1587&z=15&output=embed'
    );
  });
});

describe('listingFilterService', () => {
  const sampleListings = [
    {
      id: 'l1',
      name: 'Defence Colony 2BHK',
      area: 'Camp',
      city: 'Pune',
      type: '2BHK',
      price: '14000',
      furnishing: 'Semi',
      ownerType: 'defence',
      verified: true,
      rating: 4.8,
      phone: '9876543210',
      _collection: 'rentals',
      createdAt: 100,
    },
    {
      id: 'l2',
      name: 'Ghorpuri Studio',
      area: 'Ghorpuri',
      city: 'Pune',
      type: '1BHK',
      price: '12000',
      furnishing: 'Furnished',
      ownerType: 'civilian',
      reportCount: 0,
      phone: '9876543210',
      _collection: 'rentals',
      createdAt: 200,
    },
    {
      id: 'l3',
      name: 'Reported Spam Flat',
      city: 'Pune',
      type: '2BHK',
      price: '10000',
      reportCount: 5,
      _collection: 'rentals',
      createdAt: 300,
    },
    {
      id: 'm1',
      name: 'Teak Dining Table',
      city: 'Pune',
      category: 'Furniture',
      price: '8000',
      _collection: 'marketplace',
      createdAt: 400,
    },
  ];

  it('parses natural language queries for BHK, budget, and furnishing', () => {
    const parsed = parseSmartSearchQuery({ smartSearchQ: '2bhk under 15k semi in Pune' });
    assert.equal(parsed.searchBhk, '2');
    assert.equal(parsed.searchMaxPrice, 15000);
    assert.equal(parsed.searchFurnish, 'semi');
    assert.equal(parsed.searchQ, 'pune');
  });

  it('filters reported listings, routes collections, and sorts by price/date', () => {
    const rentals = filterAndSortListings({
      listings: sampleListings,
      activeView: 'rentals',
      smartSearchQ: '2bhk pune',
      typeFilter: 'all',
      sortPref: 'new',
    });
    assert.deepEqual(rentals.map((x) => x.id), ['l1']);

    const market = filterAndSortListings({
      listings: sampleListings,
      activeView: 'market',
      typeFilter: 'all',
      categoryFilter: 'Furniture',
    });
    assert.deepEqual(market.map((x) => x.id), ['m1']);

    const saved = filterAndSortListings(
      { listings: sampleListings, activeView: 'saved', typeFilter: 'all' },
      ['l2', 'm1']
    );
    assert.equal(saved.length, 2);
  });

  it('evaluates reputation, price stats, similarity, and zero-brokerage policy', () => {
    const rep = calculateListingReputation(sampleListings[0]);
    assert.equal(rep.score, 100);
    assert.equal(rep.isCommandRecommended, true);

    const similar = findSimilarListings(sampleListings, sampleListings[0]);
    assert.equal(similar[0].id, 'l2');

    const stats = evaluateCityPriceStats(
      [
        { city: 'Delhi', price: '15000', _collection: 'rentals' },
        { city: 'Delhi', price: '16000', _collection: 'rentals' },
        { city: 'Delhi', price: '17000', _collection: 'rentals' },
      ],
      { city: 'Delhi', price: '30000', _collection: 'rentals' }
    );
    assert.equal(stats.isOutlier, true);

    assert.equal(isBrokerSubmission(sampleListings, '9876543210', 'civilian'), false);
    assert.equal(isBrokerSubmission(sampleListings, '9999999999', 'broker'), true);
    assert.equal(
      isBrokerSubmission(
        [
          { phone: '9876543210', _collection: 'rentals' },
          { phone: '9876543210', _collection: 'rentals' },
          { phone: '9876543210', _collection: 'marketplace' },
          { phone: '9876543210', _collection: 'rentals' },
          { phone: '9876543210', _collection: 'rentals' },
        ],
        '9876543210',
        'civilian'
      ),
      true
    );
  });
});

describe('relocationService & chatbotService', () => {
  it('calculates luggage allowance, rent estimates, and HRA coverage', () => {
    const luggage = calculateLuggageReimbursement({
      rank: 'JCO',
      distanceKm: 1000,
      luggageWeightKg: 9000, // clamped to 6000
      packersCost: 25000,
    });
    assert.equal(luggage.govReimbursement, 34000);
    assert.equal(luggage.budgetVariance, 9000);

    const est = estimateCanttRent({ city: 'Pune', bhk: '2BHK', furnishing: 'Semi', rank: 'JCO' });
    assert.equal(est.avg, 11000);

    const relHra = evaluateRelocationHra({ rank: 'JCO', city: 'Pune', bhk: '2BHK', furnishing: 'Semi' });
    assert.equal(relHra.calculatedHra, 11000);
    assert.equal(relHra.coverage, true);
  });

  it('matches roommates and builds formatted notice entries', () => {
    const vegOfficers = matchRoommates({ rank: 'Officer', veg: 'veg' });
    assert.equal(vegOfficers.length, 1);
    assert.equal(vegOfficers[0].name, 'Lt. Amit Sharma');

    const notice = buildClassifiedNotice('Urgent blood needed at MH Ambala');
    assert.equal(notice.type, 'blood');
    assert.match(notice.title, /URGENT/);
    assert.ok(notice.id > 0);
  });

  it('suggests cantonments and ranks chatbot recommendations', () => {
    assert.ok(suggestCantonments('pu').includes('Pune'));
    assert.equal(matchCantonmentName('Secunderabad Cantt'), 'Secunderabad');

    const recs = findChatbotRecommendations(
      [
        { id: '1', city: 'Pune', type: '2BHK', price: '14000', verified: false, createdAt: 10 },
        { id: '2', city: 'Pune', type: '2BHK', price: '13000', verified: true, createdAt: 5 },
        { id: '3', city: 'Pune', type: '2BHK', price: '28000', verified: true, createdAt: 50 },
      ],
      { station: 'Pune', bhk: '2BHK', rank: 'JCO', budget: 'hra' }
    );
    assert.deepEqual(recs.map((r) => r.id), ['2', '1']);
  });
});
