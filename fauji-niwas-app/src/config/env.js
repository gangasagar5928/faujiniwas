/**
 * Centralized Runtime Environment Configuration
 *
 * Reads Vite (`import.meta.env`) or Node (`process.env`) environment variables
 * into a single frozen configuration object so application modules never access
 * `import.meta.env` directly.
 */

const rawEnv =
  (typeof import.meta !== 'undefined' && import.meta.env) ||
  (typeof process !== 'undefined' && process.env) ||
  {};

const toBool = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
};

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = Object.freeze({
  mode: rawEnv.MODE || rawEnv.NODE_ENV || 'development',
  isDev: Boolean(rawEnv.DEV) || rawEnv.NODE_ENV === 'development',
  isProd: Boolean(rawEnv.PROD) || rawEnv.NODE_ENV === 'production',

  firebase: Object.freeze({
    apiKey: rawEnv.VITE_FIREBASE_API_KEY || '',
    authDomain: rawEnv.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: rawEnv.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: rawEnv.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: rawEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: rawEnv.VITE_FIREBASE_APP_ID || '',
  }),

  maps: Object.freeze({
    googleMapsApiKey: rawEnv.VITE_GOOGLE_MAPS_API_KEY || '',
    nominatimUrl: rawEnv.VITE_NOMINATIM_API_URL || 'https://nominatim.openstreetmap.org/search',
    ipGeoUrl: rawEnv.VITE_IP_GEO_API_URL || 'https://ipapi.co/json/',
    lightTileUrl:
      rawEnv.VITE_MAP_TILE_LIGHT_URL ||
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    darkTileUrl:
      rawEnv.VITE_MAP_TILE_DARK_URL ||
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  }),

  app: Object.freeze({
    name: rawEnv.VITE_APP_NAME || 'FaujiNiwas',
    url: rawEnv.VITE_APP_URL || 'https://faujiniwas.web.app',
    supportEmail: rawEnv.VITE_SUPPORT_EMAIL || 'faujiniwashq@gmail.com',
    apiTimeoutMs: toNumber(rawEnv.VITE_API_TIMEOUT_MS, 8000),
  }),

  features: Object.freeze({
    enableDevMockAuth: toBool(rawEnv.VITE_ENABLE_DEV_MOCK_AUTH, true),
  }),
});

/**
 * Validates required runtime configuration and returns missing variable keys.
 * Logs a warning in browser runtime when required Firebase keys are absent.
 *
 * @returns {{ valid: boolean, missing: string[] }}
 */
export function validateEnv() {
  const required = [
    ['VITE_FIREBASE_API_KEY', env.firebase.apiKey],
    ['VITE_FIREBASE_PROJECT_ID', env.firebase.projectId],
    ['VITE_FIREBASE_AUTH_DOMAIN', env.firebase.authDomain],
    ['VITE_FIREBASE_APP_ID', env.firebase.appId],
  ];

  const missing = required.filter(([, value]) => !value).map(([key]) => key);

  if (missing.length > 0 && typeof window !== 'undefined') {
    console.warn(
      `[Config] Missing Firebase environment variables: ${missing.join(', ')}. Populate .env from .env.example.`
    );
  }

  return { valid: missing.length === 0, missing };
}
