# Fauji Niwas Web Architecture

Architecture documentation for `fauji-niwas-app/` (React 19 + Vite 8 + Zustand 5 + Firebase 12).

## Folder Structure

```text
fauji-niwas-app/
├── src/
│   ├── config/                # Environment config, validation, constants, Firebase singleton
│   │   ├── constants.js       # Routes, storage keys, bounds, collections, photo pools
│   │   ├── env.js             # Validated `import.meta.env` / `process.env` reader
│   │   ├── firebase.js        # Single Firebase App/Auth/Firestore/Storage initialization
│   │   └── index.js
│   ├── data/                  # Static & split cantonment datasets
│   │   ├── cantonments.js     # Station coordinates & hubs
│   │   ├── dorms.js           # SSB & transit dormitories
│   │   ├── facilities.js      # APS schools, Military Hospitals, CSD canteens
│   │   ├── food.js            # Mess & tiffin directory
│   │   ├── pitchListings.js   # Seeded demo/SEO listings
│   │   ├── relocation.js      # Relocation checklists, discount pools, bulletin data
│   │   └── index.js
│   ├── hooks/                 # React hooks bridging stores, APIs, and E2EE
│   │   ├── useAsyncAction.js  # Unified async loading/error wrapper with toast feedback
│   │   ├── useAuth.js         # Auth actions, phone/OTP, Google/email auth, profile sync
│   │   ├── useE2EE.js         # Client-side end-to-end encrypted chat key lifecycle
│   │   ├── useListings.js     # Dual-collection Firestore listener + client filter selector
│   │   └── index.js
│   ├── services/
│   │   ├── api/               # Scalable backend/network access layer
│   │   │   ├── apiClient.js   # HTTP JSON/Blob fetch wrapper + Firestore `executeOp`
│   │   │   ├── errorHandler.js# `AppError`, `normalizeError`, `withErrorHandling`
│   │   │   ├── authApi.js     # Firebase Auth, reCAPTCHA, OTP, profile & account deletion
│   │   │   ├── listingsApi.js # Rental/marketplace subscriptions, normalization, creation
│   │   │   ├── reviewsApi.js  # Listing review subscriptions & submissions
│   │   │   ├── reportsApi.js  # Abuse reporting + report threshold escalation
│   │   │   ├── transfersApi.js# Mutual quarter exchange posts & claims
│   │   │   ├── chatApi.js     # Realtime message streams, read receipts, thread deletions
│   │   │   ├── adminApi.js    # Moderation queues, user verification approval
│   │   │   ├── geoApi.js      # India-bounded Nominatim geocoding & IP geolocation
│   │   │   ├── storageApi.js  # Compressed image & encrypted verification uploads
│   │   │   └── index.js
│   │   ├── domain/            # Pure framework-agnostic business logic
│   │   │   ├── hraService.js          # 7th CPC HRA math, brackets, arbitrage
│   │   │   ├── geoService.js          # Coordinate checks, Haversine distance, nearest POI
│   │   │   ├── listingFilterService.js# NLP search parsing, filtering, reputation, anti-broker
│   │   │   ├── relocationService.js   # Luggage TA/DA matrix, rent estimator, roommate match
│   │   │   ├── aiInsightService.js    # Local cantonment heuristic neighborhood scoring
│   │   │   ├── chatbotService.js      # Sahayak wizard cantonment matching & ranking
│   │   │   └── index.js
│   │   └── security/          # Defense-in-depth client security primitives
│   │       ├── e2ee.js        # ECDH/AES-GCM keygen, derive, encrypt/decrypt
│   │       ├── keyStore.js    # IndexedDB private key persistence
│   │       ├── documentEncrypt.js # Local AES-GCM encrypted KYC document locker
│   │       ├── rateLimit.js   # Sliding-window sessionStorage rate limiter
│   │       ├── sanitize.js    # XSS HTML/text escaping & listing payload sanitization
│   │       ├── sessionSecurity.js # Multi-tab/device session registration & idle checks
│   │       └── index.js
│   ├── store/                 # Zustand state slices
│   │   ├── authStore.js       # Singleton Firebase auth + Firestore user doc sync
│   │   ├── uiStore.js         # Modals, toast lifecycle, popstate history, theme/a11y DOM sync
│   │   ├── filterStore.js     # Active view, smart search query, facet filters, map layers
│   │   ├── userStore.js       # Persisted wishlist, seen, contacted, rank, comparison
│   │   └── index.js
│   ├── components/
│   │   ├── common/            # Reusable primitives (ErrorBoundary, Modal, Dropdown, Toast, Loader...)
│   │   ├── layout/            # Header, Sidebar, Bento/Mobile dashboards, MapOverlays
│   │   ├── listings/          # Reusable ListingCard, MarketCard, DormCard
│   │   ├── map/               # Leaflet MapView, MapControls, RentalMarker, DormMarker, icons
│   │   ├── auth/              # MultiMethodAuthForm, SessionGuard, DeviceLoginAlert
│   │   ├── admin/             # AdminPanel moderation UI
│   │   ├── food/              # Mess & tiffin directory panel
│   │   └── modals/            # Domain modals + sub-tab directories (`profile/`, `relocation/`)
│   ├── pages/                 # Top-level route targets (`LandingPage`, `AdminPage`)
│   ├── utils/                 # Shared helpers (`logger`, `storage`, `format`, `validation`, `tts`, `theme`)
│   ├── styles/                # Global Tailwind & landing CSS
│   ├── App.jsx                # Route & root provider orchestration
│   └── main.jsx               # Entry point mounting `<ErrorBoundary>` + `<App>`
├── tests/                     # Node native unit tests (`node --test`)
└── .env.example               # Documented environment variables
```

## Architectural Principles

1. **Separation of Concerns**:
   - **UI (`components/`, `pages/`)** renders state and triggers actions without raw Firestore SDK calls or ad-hoc `fetch()`.
   - **Business Logic (`services/domain/`)** holds pure JavaScript functions (HRA calculations, smart-search NLP parsing, proximity math, anti-brokerage checks, relocation math) testable in Node with zero DOM dependencies.
   - **API Access (`services/api/`)** routes all Firebase Auth/Firestore/Storage and HTTP requests (`geoApi`) through `errorHandler.js` (`AppError`, `normalizeError`, `withErrorHandling`) and `apiClient.js`.

2. **Centralized Environment Config (`src/config/env.js`)**:
   - All runtime variables (`VITE_FIREBASE_*`, `VITE_GMAPS_KEY`, `VITE_NOMINATIM_URL`, `VITE_IPGEO_URL`, `VITE_TILE_URL_*`, app/feature flags) are read in `env.js` (supporting both Vite `import.meta.env` and Node `process.env`) with startup validation warnings via `validateEnv()`.

3. **Zustand State Management (`src/store/`)**:
   - `authStore`: singleton `initAuth()` prevents duplicate `onAuthStateChanged` / user listeners across components.
   - `uiStore`: centralizes modal routing + `history.pushState` / `popstate` handling, toasts, and theme/accessibility DOM synchronization.
   - `filterStore` & `userStore`: persisted slices (`STORAGE_KEYS`) cleanly separated from derived filtering selectors (`getFilteredListings`).

4. **Error Handling & Resilience**:
   - Root UI wrapped in `<ErrorBoundary>` with safe recovery controls.
   - All service calls normalize errors into `AppError` with machine codes and safe `userMessage` strings surfaced consistently via `uiStore.showToast(..., 'err')`.

5. **Verification Commands**:
   - `npm test` — Runs `node --test "tests/*.test.js"` covering domain logic, sanitization, validation, rate limiting, error normalization, and Zustand stores.
   - `npm run lint` — Runs ESLint across application source and test files.
   - `npm run build` — Builds production bundles via Vite and runs `generate_seo_pages.cjs`.
