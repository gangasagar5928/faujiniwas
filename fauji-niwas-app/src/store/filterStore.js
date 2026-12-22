/**
 * Listings & Search Filter Zustand Store
 *
 * Holds active view, search query, map layer toggles, and fetched listings state.
 * Pure filtering and NLP parsing live in `services/domain/listingFilterService.js`.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_COORDS, MAX_PRICE_FILTER, STORAGE_KEYS } from '../config/constants.js';
import { filterAndSortListings } from '../services/domain/listingFilterService.js';
import { useUserStore } from './userStore.js';

export const useFilterStore = create(
  persist(
    (set) => ({
      // Listings data & async status
      listings: [],
      listingsLoading: true,
      listingsError: null,
      isPending: false,

      setIsPending: (v) => set({ isPending: v }),
      setListingsLoading: (v) => set({ listingsLoading: v }),
      setListingsError: (err) => set({ listingsError: err }),
      setListings: (listings) => {
        set({ listings });
        if (typeof window !== 'undefined') {
          window.__fauji_listings = listings;
          window.state = window.state || {};
          window.state.listings = listings;
        }
      },

      // Active navigation view: 'rentals' | 'market' | 'dorms' | 'saved'
      activeView: 'rentals',
      setActiveView: (v) => set({ activeView: v }),

      // Filter facets
      typeFilter: 'all',
      smartSearchQ: '',
      sortPref: 'new',
      maxPrice: MAX_PRICE_FILTER,
      furnishFilter: 'all',
      availFilter: 'all',
      sqftFilter: 'all',
      ownerFilter: 'all',
      termFilter: 'all',
      bhkFilter: 'all',
      petFilter: 'all',
      categoryFilter: 'all',

      // Map facility layer visibility
      showCommuteZones: true,
      showHospitals: true,
      showSchools: true,
      showCanteens: true,
      sidebarOpen: false,

      setTypeFilter: (v) => set({ typeFilter: v }),
      setSmartSearchQ: (v) => set({ smartSearchQ: String(v || '').toLowerCase().trim() }),
      setSortPref: (v) => set({ sortPref: v }),
      setMaxPrice: (v) => set({ maxPrice: Number(v) }),
      setFurnishFilter: (v) => set({ furnishFilter: v }),
      setAvailFilter: (v) => set({ availFilter: v }),
      setSqftFilter: (v) => set({ sqftFilter: v }),
      setOwnerFilter: (v) => set({ ownerFilter: v }),
      setTermFilter: (v) => set({ termFilter: v }),
      setBhkFilter: (v) => set({ bhkFilter: v }),
      setPetFilter: (v) => set({ petFilter: v }),
      setCategoryFilter: (v) => set({ categoryFilter: v }),
      setShowCommuteZones: (v) => set({ showCommuteZones: v }),
      setShowHospitals: (v) => set({ showHospitals: v }),
      setShowSchools: (v) => set({ showSchools: v }),
      setShowCanteens: (v) => set({ showCanteens: v }),
      setSidebarOpen: (v) => set({ sidebarOpen: v }),

      resetAdvancedFilters: () =>
        set({
          furnishFilter: 'all',
          availFilter: 'all',
          sqftFilter: 'all',
          ownerFilter: 'all',
          termFilter: 'all',
          bhkFilter: 'all',
          petFilter: 'all',
          categoryFilter: 'all',
        }),

      draftCoords: { ...DEFAULT_COORDS.INDIA_CENTER },
      setDraftCoords: (coords) => set({ draftCoords: coords }),

      currentReportId: null,
      setCurrentReportId: (id) => set({ currentReportId: id }),
    }),
    {
      name: STORAGE_KEYS.FILTER_STORE,
      partialize: (state) => ({
        activeView: state.activeView,
        typeFilter: state.typeFilter,
        smartSearchQ: state.smartSearchQ,
        sortPref: state.sortPref,
        maxPrice: state.maxPrice,
        furnishFilter: state.furnishFilter,
        availFilter: state.availFilter,
        sqftFilter: state.sqftFilter,
        ownerFilter: state.ownerFilter,
        termFilter: state.termFilter,
        bhkFilter: state.bhkFilter,
        petFilter: state.petFilter,
        categoryFilter: state.categoryFilter,
        draftCoords: state.draftCoords,
        sidebarOpen: state.sidebarOpen,
      }),
    }
  )
);

/**
 * Selector helper computing filtered and sorted listings using domain logic.
 */
export function getFilteredListings(state) {
  const savedIds = state.activeView === 'saved' ? useUserStore.getState().wishlist : [];
  return filterAndSortListings(state, savedIds);
}
