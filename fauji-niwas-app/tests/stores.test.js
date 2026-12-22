import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { useFilterStore, getFilteredListings } from '../src/store/filterStore.js';
import { useUserStore } from '../src/store/userStore.js';
import { useUiStore } from '../src/store/uiStore.js';

describe('Zustand stores', () => {
  beforeEach(() => {
    useFilterStore.setState({
      listings: [],
      activeView: 'rentals',
      typeFilter: 'all',
      smartSearchQ: '',
      furnishFilter: 'all',
      bhkFilter: 'all',
    });
    useUserStore.setState({
      wishlist: [],
      seen: [],
      contacted: [],
      rank: 'OR',
      comparison: [],
    });
    useUiStore.getState().closeAll();
    useUiStore.getState().clearToast();
  });

  it('filterStore normalizes search query, resets advanced facets, and filters derived listings', () => {
    const s = useFilterStore.getState();
    s.setListings([
      { id: 'r1', name: 'Cantt Flat', city: 'Ambala', type: '2BHK', price: '14000', furnishing: 'Semi', _collection: 'rentals' },
      { id: 'r2', name: 'Villa', city: 'Delhi', type: '3BHK', price: '45000', furnishing: 'Furnished', _collection: 'rentals' },
    ]);
    s.setSmartSearchQ('  Ambala  ');
    s.setFurnishFilter('Semi');
    assert.equal(useFilterStore.getState().smartSearchQ, 'ambala');
    assert.equal(getFilteredListings(useFilterStore.getState()).length, 1);

    useFilterStore.getState().resetAdvancedFilters();
    assert.equal(useFilterStore.getState().furnishFilter, 'all');
  });

  it('userStore manages wishlist, capped comparison list, and seen/contacted history', () => {
    const u = useUserStore.getState();
    u.toggleWishlist('a');
    u.toggleWishlist('b');
    u.toggleWishlist('a');
    assert.deepEqual(useUserStore.getState().wishlist, ['b']);

    u.toggleComparison('x');
    u.toggleComparison('y');
    u.toggleComparison('z'); // keeps latest 2
    assert.deepEqual(useUserStore.getState().comparison, ['y', 'z']);

    u.addSeen('p1');
    u.addContacted('p1');
    assert.deepEqual(useUserStore.getState().seen, ['p1']);
    assert.deepEqual(useUserStore.getState().contacted, ['p1']);
  });

  it('uiStore manages modal navigation, chat/food drawers, and toast lifecycle', () => {
    const ui = useUiStore.getState();
    ui.openDetail('listing-42');
    assert.equal(useUiStore.getState().openModal, 'detail');
    assert.equal(useUiStore.getState().detailId, 'listing-42');

    ui.openChat({ listingId: 'listing-42', sellerId: 'u2' });
    assert.deepEqual(useUiStore.getState().chatConfig, { listingId: 'listing-42', sellerId: 'u2' });

    ui.showToast('Saved successfully', 'ok', 5000);
    assert.deepEqual(useUiStore.getState().toast, { msg: 'Saved successfully', type: 'ok' });

    ui.clearToast();
    assert.equal(useUiStore.getState().toast, null);

    ui.closeAll();
    assert.equal(useUiStore.getState().openModal, null);
    assert.equal(useUiStore.getState().chatConfig, null);

    ui.setActiveRoute({ from: [18.5, 73.8], to: [18.55, 73.85], fromLabel: 'Home', toLabel: 'CSD', distKm: '4.2' });
    assert.equal(useUiStore.getState().activeRoute.toLabel, 'CSD');
    ui.clearActiveRoute();
    assert.equal(useUiStore.getState().activeRoute, null);
  });
});
