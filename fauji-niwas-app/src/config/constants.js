/**
 * Application-Wide Domain & UI Constants
 *
 * Single source of truth for storage keys, default coordinates, fallback media,
 * route paths, and defence-housing policy thresholds.
 */

export const ROUTES = Object.freeze({
  HOME: '/',
  APP: '/app',
  ADMIN: '/admin',
});

export const STORAGE_KEYS = Object.freeze({
  THEME: 'fn_theme',
  FONT_SIZE: 'fn_fontsize',
  SENIOR_MODE: 'fn_senior',
  ELDERLY_MODE: 'fn_elderly',
  LANGUAGE: 'fn_lang',
  TTS_ENABLED: 'fn_tts',
  PRIVACY_CONSENT: 'fn_privacy_consent',
  POST_DRAFT: '_fn_post_draft',
  RELOCATION_TASKS: 'fn_relocation_tasks',
  MOCK_USER: 'fn_mock_user',
  REDIRECT_FLAG: 'fn_redirect',
  SESSION_LOC: 'fauji_loc_v2',
  SW_RELOAD_TS: '_fn_sw_ts',
  FILTER_STORE: 'fauji_filters_v2',
  USER_STORE: 'faujiniwas-user-prefs',
});

export const DEFAULT_COORDS = Object.freeze({
  INDIA_CENTER: Object.freeze({ lat: 22.5, lng: 82.0 }),
  PUNE_CANTT: Object.freeze({ lat: 18.5089, lng: 73.8797, city: 'Pune' }),
  PUNE_CITY: Object.freeze({ lat: 18.5204, lng: 73.8567, city: 'Pune' }),
});

export const INDIA_BOUNDS = Object.freeze({
  MIN_LAT: 8.0,
  MAX_LAT: 37.5,
  MIN_LNG: 68.0,
  MAX_LNG: 97.5,
});

export const COLLECTIONS = Object.freeze({
  RENTALS: 'rentals',
  MARKETPLACE: 'marketplace',
  USERS: 'users',
  CHATS: 'chats',
  MESSAGES: 'messages',
  REVIEWS: 'reviews',
  FOOD_REVIEWS: 'food_reviews',
  REPORTS: 'reports',
  TRANSFERS: 'transfers',
  VERIFICATIONS: 'verifications',
  ADMIN_KEYS: 'admin_keys',
  AUDIT_LOGS: 'audit_logs',
  PUBLIC_KEYS: 'public_keys',
  SESSIONS: 'sessions',
});

export const MAX_REPORT_THRESHOLD = 3;
export const BROKER_PHONE_LISTING_LIMIT = 5;
export const MAX_PRICE_FILTER = 100000;
export const POINTS_PER_LISTING = 50;
export const AUTH_INIT_TIMEOUT_MS = 3500;

export const PHOTO_POOLS = Object.freeze({
  rentals: [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1de2d9d00c?w=600&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=600&q=80',
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80',
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&q=80',
    'https://images.unsplash.com/photo-1598228723793-52759bba239c?w=600&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&q=80',
  ],
  market: [
    'https://images.unsplash.com/photo-1555529771-835f59bfc50c?w=400&q=80',
    'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&q=80',
    'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=400&q=80',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80',
  ],
  dorms: [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=400&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=400&q=80',
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=400&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&q=80',
  ],
});

export const REPORT_REASONS = Object.freeze([
  'Wrong information',
  'Duplicate listing',
  'Scam / Fraud',
  'Inappropriate content',
  'No longer available',
]);
