/**
 * Centralized Authentication Zustand Store
 *
 * Maintains a single shared Firebase Auth + Firestore user profile subscription
 * across the entire application, eliminating duplicate `onAuthStateChanged` listeners.
 */
import { create } from 'zustand';
import { env, AUTH_INIT_TIMEOUT_MS, STORAGE_KEYS } from '../config/index.js';
import { subscribeAuthState, subscribeUserProfile, logoutUser } from '../services/api/index.js';
import { registerDeviceSession } from '../services/security/index.js';
import { readJsonStorage } from '../utils/storage.js';
import { logger } from '../utils/logger.js';

let _unsubAuth = null;
let _unsubDb = null;
let _initTimeout = null;
let _initialized = false;

export const useAuthStore = create((set, get) => ({
  user: undefined, // undefined = initializing, null = signed out, object = signed in
  dbUser: null,
  session: null,
  newDeviceAlert: null,
  authError: null,

  clearNewDeviceAlert: () => set({ newDeviceAlert: null }),

  signOut: async () => {
    await logoutUser();
    set({ user: null, dbUser: null, session: null, newDeviceAlert: null });
  },

  /**
   * Initializes the singleton auth listener once per app lifecycle.
   * Safe to call from multiple route roots (`App`, `AdminPage`).
   */
  initAuth: () => {
    if (_initialized) return;
    _initialized = true;

    if (env.isDev && env.features.enableDevMockAuth) {
      const mockUser = readJsonStorage(STORAGE_KEYS.MOCK_USER, null, 'local');
      if (mockUser && mockUser.uid) {
        set({
          user: mockUser,
          dbUser: {
            uid: mockUser.uid,
            name: mockUser.displayName || 'Lt. Col. Sandeep Mehta (Retd.)',
            phone: mockUser.phoneNumber || '+919999999999',
            role: 'admin',
            points: 120,
            verified: true,
          },
        });
        return;
      }
    }

    _initTimeout = setTimeout(() => {
      if (get().user === undefined) {
        logger.warn('AuthStore', 'Auth initialization timed out; falling back to unauthenticated state');
        set({ user: null });
      }
    }, AUTH_INIT_TIMEOUT_MS);

    try {
      _unsubAuth = subscribeAuthState(async (u) => {
        if (_initTimeout) clearTimeout(_initTimeout);
        set({ user: u, authError: null });

        if (_unsubDb) {
          _unsubDb();
          _unsubDb = null;
        }

        if (!u) {
          set({ dbUser: null, session: null });
          return;
        }

        try {
          const sessionInfo = await registerDeviceSession(u.uid);
          set({
            session: sessionInfo,
            newDeviceAlert: sessionInfo?.isNewDevice ? sessionInfo : null,
          });
        } catch (err) {
          logger.warn('AuthStore', 'Device session registration failed', err);
        }

        _unsubDb = subscribeUserProfile(
          u,
          (data) => set({ dbUser: data }),
          (err) => set({ authError: err.message })
        );
      });
    } catch (err) {
      logger.error('AuthStore', 'Failed to subscribe to auth state', err);
      if (_initTimeout) clearTimeout(_initTimeout);
      set({ user: null, authError: err?.message || 'Auth initialization failed' });
    }
  },

  /**
   * Tears down listeners (primarily for tests or clean unmount).
   */
  destroyAuth: () => {
    if (_unsubAuth) _unsubAuth();
    if (_unsubDb) _unsubDb();
    if (_initTimeout) clearTimeout(_initTimeout);
    _unsubAuth = null;
    _unsubDb = null;
    _initTimeout = null;
    _initialized = false;
  },
}));

/**
 * Computes admin authorization from auth + Firestore profile state.
 */
export function selectIsAdmin(state) {
  const { user, dbUser } = state;
  return Boolean(
    user &&
      (dbUser?.role === 'admin' ||
        (env.isDev && user.phoneNumber === '+919999999999'))
  );
}
