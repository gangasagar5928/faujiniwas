/**
 * Live Listings Subscription Hook
 *
 * Subscribes to Firestore `rentals` and `marketplace` feeds via `listingsApi`,
 * merges with offline `PITCH_LISTINGS` demo records, and tracks loading/error state.
 */
import { useEffect } from 'react';
import { COLLECTIONS } from '../config/constants';
import { subscribeListingsCollection } from '../services/api';
import { useFilterStore } from '../store/filterStore';

let cachedPitchListings = null;
let pitchLoadPromise = null;

function loadPitchListings() {
  if (cachedPitchListings) return Promise.resolve(cachedPitchListings);
  if (!pitchLoadPromise) {
    pitchLoadPromise = import('../data/pitchListings.js')
      .then((mod) => {
        cachedPitchListings = Array.isArray(mod.PITCH_LISTINGS) ? mod.PITCH_LISTINGS : [];
        return cachedPitchListings;
      })
      .catch(() => []);
  }
  return pitchLoadPromise;
}

const _distCache = new Map();

export function useListings() {
  const setListings = useFilterStore((s) => s.setListings);
  const setListingsLoading = useFilterStore((s) => s.setListingsLoading);
  const setListingsError = useFilterStore((s) => s.setListingsError);

  useEffect(() => {
    let cancelled = false;
    let merged = [];
    let rentalDone = false;
    let marketDone = false;

    const flush = () => {
      if (cancelled) return;
      const fireIds = new Set(merged.map((m) => m.id));
      const pitchSource = cachedPitchListings || [];
      const healthyPitch = pitchSource.filter(
        (p) => p && p.id && p.lat && p.lng && !fireIds.has(p.id)
      ).map((p) => {
        if (!_distCache.has(p.id)) {
          const hash = p.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          _distCache.set(p.id, ((hash % 30) / 10 + 0.5).toFixed(1));
        }
        return { ...p, distance: p.distance || _distCache.get(p.id) };
      });

      setListings([...merged, ...healthyPitch]);
      if (rentalDone && marketDone) {
        setListingsLoading(false);
      }
    };

    setListingsLoading(true);
    setListingsError(null);
    loadPitchListings().then(() => {
      if (!cancelled) flush();
    });
    flush();

    const unsubRentals = subscribeListingsCollection(
      COLLECTIONS.RENTALS,
      (rentals) => {
        merged = [...rentals, ...merged.filter((l) => l._collection !== COLLECTIONS.RENTALS)];
        rentalDone = true;
        flush();
      },
      (err) => {
        setListingsError(err?.message || 'Failed to sync rentals');
        rentalDone = true;
        flush();
      }
    );

    const unsubMarket = subscribeListingsCollection(
      COLLECTIONS.MARKETPLACE,
      (market) => {
        merged = [
          ...merged.filter((l) => l._collection !== 'market' && l._collection !== COLLECTIONS.MARKETPLACE),
          ...market,
        ];
        marketDone = true;
        flush();
      },
      (err) => {
        setListingsError(err?.message || 'Failed to sync marketplace');
        marketDone = true;
        flush();
      }
    );

    return () => {
      cancelled = true;
      unsubRentals();
      unsubMarket();
    };
  }, [setListings, setListingsLoading, setListingsError]);
}
