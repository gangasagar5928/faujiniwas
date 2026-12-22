<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.jpg">
    <img src="assets/logo-light.jpg" alt="Fauji Niwas Official Logo" width="200" style="border-radius: 20px; box-shadow: 0 8px 30px rgba(0,0,0,0.15);" />
  </picture>
  <h1>Fauji Niwas (फौजी निवास)</h1>
  <p><em>A HOME. A FAMILY. A FAUJI CONNECTION.</em></p>
  <p><strong>Zero-Brokerage Housing & Transit Relocation Network for the Indian Armed Forces</strong></p>
  <p>Connecting Army, Navy, Air Force personnel, JCOs, and Officers with verified accommodations and SSB transit stays near military stations.</p>

  <p>
    <a href="https://faujiniwas.web.app" target="_blank"><img src="https://img.shields.io/badge/Live_Web_App-faujiniwas.web.app-238636?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
    <a href="https://github.com/gangasagar5928/Faujiniwas/releases"><img src="https://img.shields.io/badge/Android_APK-GitHub_Releases-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android Release" /></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square" alt="License: MIT" />
    <img src="https://img.shields.io/badge/React-19-61DAFB.svg?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8.x-646CFF.svg?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/TailwindCSS-4.x-38B2AC.svg?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind 4" />
    <img src="https://img.shields.io/badge/Firebase-Hosting%20%7C%20Firestore-FFCA28.svg?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
    <img src="https://img.shields.io/badge/Maps-Leaflet%20%26%20Google-199900.svg?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet Maps" />
    <img src="https://img.shields.io/badge/Coverage-62%2B%20Military%20Stations-success?style=flat-square" alt="62+ Stations" />
    <img src="https://img.shields.io/badge/Brokerage-0%25%20Zero%20Broker-red?style=flat-square" alt="Zero Brokerage" />
    <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen.svg?style=flat-square" alt="PRs Welcome" />
  </p>
</div>

---

## 🎯 The Mission & Problem Space

Over **1.4 million active Indian Armed Forces personnel** and their families relocate every **2 to 3 years** across 62+ Cantonments and Military Stations nationwide.

### The Realities of Defence Relocation:
1. **Civilian Broker Exploitation:** Relocating jawans and officers lose thousands of rupees to aggressive civilian real estate brokers demanding 1–2 months' rent as brokerage.
2. **Station Proximity & Security:** Personnel need homes near specific Cantonment gates, CSD canteens, ECHS polyclinics, and Army Public Schools (APS), without exposing sensitive military details on public civilian forums.
3. **SSB & Transit Vulnerability:** Young SSB candidates and transit officers arriving at unfamiliar stations struggle to find verified, safe, budget-friendly transit dormitories.
4. **HRA & Allowance Mismatch:** Finding rentals that conform exactly to 7th Central Pay Commission (CPC) House Rent Allowance (HRA) limits (X, Y, Z category cities) without out-of-pocket loss.

**Fauji Niwas solves this with a verified peer-to-peer ecosystem built exclusively for the defence community.**

---

## ⚡ Key Platform Capabilities

| Feature | React Web App (`/fauji-niwas-app`) | Native Android App (`/android-app`) |
| :--- | :---: | :---: |
| **Interactive Station Map** | ✅ Leaflet Geo-clustering | 🚧 Coming in v2 |
| **Cantonment & Gate Search** | ✅ 62+ Stations indexed | ✅ Station proximity picker |
| **Verified Defence Listings** | ✅ P2P direct handover | ✅ Firestore-backed feed |
| **SSB Transit Candidate Dorms** | ✅ Transit stays & ratings | 🚧 Coming in v2 |
| **7th CPC HRA Calculator** | ✅ Live City Tier Filter (X/Y/Z) | ✅ In-app HRA estimator |
| **Luggage TA/DA Matrix** | ✅ Relocation reimbursement | 🚧 Coming in v2 |
| **Offline Checklists** | ✅ Web Checklist UI | 🚧 Coming in v2 |
| **Military Identity Badging** | ✅ Verified Member Badge | ✅ Verification gate |
| **Glassmorphic UI (iOS 26 / ColorOS 17)** | ✅ Liquid Glass theme | ✅ Liquid Glass Compose theme |

---

## 🏗️ Architecture & Monorepo Structure

```text
Faujiniwas/
├── docs/                        # 📘 Platform Architecture & Security Guides
├── fauji-niwas-app/             # 🌐 React 19 + Vite Web Application
│   ├── public/                  # SEO landing templates, static assets & icons
│   ├── src/
│   │   ├── config/              # Validated env config, constants & Firebase singleton
│   │   ├── data/                # Split cantonment, dorm, school/hospital & listing data
│   │   ├── store/               # Zustand state slices (auth, ui, filter, user)
│   │   ├── services/
│   │   │   ├── api/             # Scalable Firebase & HTTP APIs + AppError normalization
│   │   │   ├── domain/          # Pure business logic (HRA, geo, filtering, relocation)
│   │   │   └── security/        # E2EE, AES document locker, sanitization & rate limiting
│   │   ├── hooks/               # Auth, E2EE, listings & async action hooks
│   │   ├── components/          # Modular UI primitives, layout, listings, map & modals
│   │   ├── pages/               # Route entry views (LandingPage, AdminPage)
│   │   ├── utils/               # Logger, storage, formatting, validation, theme, TTS
│   │   └── styles/              # Tailwind & landing stylesheets
│   ├── tests/                   # Node native unit test suite (`npm test`)
│   └── package.json             # Web dependencies & scripts (`dev`, `build`, `lint`, `test`)
│
├── android-app/                 # 📱 Native Android Application (Kotlin + Compose)
│   ├── app/src/main/java/       # Kotlin glass design system, screens & ViewModels
│   ├── app/build.gradle.kts     # Android Gradle build (AGP + Compose + Firebase BoM)
│   └── gradlew                  # Gradle wrapper
│
├── .github/                     # ⚙️ Automation & Community Standards
│   ├── workflows/               # CI/CD pipelines & Firebase deploy
│   └── ISSUE_TEMPLATE/          # Standardized bug & feature request templates
│
├── firestore.rules              # 🛡️ Military-grade Firestore security rules
├── firebase.json                # 🚀 Fast zero-downtime routing & security headers
└── scripts/                     # 🔧 Development & maintenance scripts
```

---

## 🚀 Quickstart & Local Setup

### 1. React Web Application

```bash
# Navigate to web application directory
cd fauji-niwas-app

# Install dependencies
npm install

# Launch local development server
npm run dev

# Build production bundle with automated City SEO generation
npm run build
```

The web app will run locally at `http://localhost:5173`.

---

### 2. Native Android Application

```bash
# Navigate to the native Android app directory
cd android-app

# Build a debug APK (requires JDK 17 + Android SDK)
./gradlew assembleDebug

# Production release APK (sign automatically via keystore.properties when present)
./gradlew assembleRelease
```

*Generated APK:* `android-app/app/build/outputs/apk/debug/app-debug.apk`
*Mobile-web alternative:* open `https://faujiniwas.web.app` on any phone and use **"Add to Home Screen"** to install the PWA.

---

## 📦 Automated Releases & CI/CD

- **Pull Requests & Commits:** Continuous Integration (`.github/workflows/ci.yml`) builds and validates the React web app on every push/PR to `main`.
- **Android APK Releases:** Every tagged release (`git tag v1.0.0 && git push --tags`) triggers `.github/workflows/release-apk.yml`, which builds the native Android app with Gradle and publishes the APK to [GitHub Releases](https://github.com/gangasagar5928/Faujiniwas/releases).
- **Web Continuous Deployment:** Merges to `main` automatically deploy to [Firebase Hosting](https://faujiniwas.web.app) via `.github/workflows/deploy.yml`.

---

## 🛡️ Security & Defence Privacy Standards

Fauji Niwas adheres strictly to operational security best practices:
- **Zero Tactical Data:** No military unit numbers, tactical coordinates, or sensitive personnel records are ever requested or stored.
- **Client-Side Sanitization:** All user inputs and listings are sanitized using `DOMPurify` before DOM injection.
- **Strict Firestore Rules:** Unauthorized write attempts are blocked at the rule level.
- Read our complete [SECURITY.md](SECURITY.md) for responsible vulnerability disclosure.

---

## 🤝 Contributing

Contributions from the developer and defence community are warmly welcome. Please read our [CONTRIBUTING.md](CONTRIBUTING.md) before submitting pull requests.

1. Fork the repo.
2. Create your branch (`git checkout -b feat/station-enhancement`).
3. Verify your changes (`npm run build` in `fauji-niwas-app` or `./gradlew assembleDebug` in `android-app`).
4. Commit your changes (`git commit -m 'feat: add ECHS polyclinic distance filter'`).
5. Push to branch and open a Pull Request.

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

<div align="center">
  <p>Jai Hind 🇮🇳 • Built with dedication for the Indian Armed Forces Community</p>
  <p><strong>Live Web Application:</strong> <a href="https://faujiniwas.web.app">https://faujiniwas.web.app</a></p>
</div>
