/**
 * User Preferences Zustand Store
 *
 * Persists wishlist, recently viewed, contacted properties, rank bracket, and comparison list.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '../config/constants.js';

export const useUserStore = create(
  persist(
    (set, get) => ({
      wishlist: [],
      seen: [],
      contacted: [],
      rank: 'OR', // 'OR' | 'JCO' | 'Officer'
      comparison: [],

      setRank: (rank) => set({ rank }),

      toggleWishlist: (id) => {
        if (!id) return;
        const { wishlist } = get();
        set({
          wishlist: wishlist.includes(id)
            ? wishlist.filter((x) => x !== id)
            : [...wishlist, id],
        });
      },

      addSeen: (id) => {
        if (!id) return;
        const { seen } = get();
        if (!seen.includes(id)) {
          set({ seen: [id, ...seen].slice(0, 50) });
        }
      },

      addContacted: (id) => {
        if (!id) return;
        const { contacted } = get();
        if (!contacted.includes(id)) {
          set({ contacted: [id, ...contacted] });
        }
      },

      toggleComparison: (id) => {
        if (!id) return;
        const { comparison } = get();
        set({
          comparison: comparison.includes(id)
            ? comparison.filter((x) => x !== id)
            : [...comparison, id].slice(-2),
        });
      },
    }),
    { name: STORAGE_KEYS.USER_STORE }
  )
);
