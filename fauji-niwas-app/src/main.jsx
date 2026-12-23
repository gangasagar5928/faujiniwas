/* eslint-disable react-refresh/only-export-components */
import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { env, ROUTES, STORAGE_KEYS } from './config';
import { readStorage, writeStorage } from './utils/storage';
import { logger } from './utils/logger';
import { ErrorBoundary } from './components/common';
import './styles/index.css';

const App = lazy(() => import('./App'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <ErrorBoundary
        title="Something went wrong"
        subtitle="Please refresh the page or click below to recover."
        actionLabel="Reload App"
      >
        <BrowserRouter>
          <Suspense fallback={null}>
            <Routes>
              <Route path={ROUTES.HOME} element={<LandingPage />} />
              <Route path={ROUTES.APP} element={<App />} />
              <Route path="/app.html" element={<App />} />
              <Route path={ROUTES.ADMIN} element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </HelmetProvider>
  </React.StrictMode>
);

if (window.location.pathname === '/' || window.location.pathname === '') {
  window.__APP_READY__ = true;
  window.dispatchEvent(new Event('app-ready'));
} else {
  window.__FN_HOLD_APP_LOADER__ = true;
}

if ('serviceWorker' in navigator && env.isProd) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'activated') {
              const last = Number(readStorage(STORAGE_KEYS.SW_RELOAD_TS, 0));
              const now = Date.now();
              if (now - last > 10000) {
                writeStorage(STORAGE_KEYS.SW_RELOAD_TS, now);
                logger.info('PWA', 'New version activated — reloading.');
                window.location.reload();
              }
            }
          });
        });
        reg.update();
      })
      .catch((err) => {
        logger.error('PWA', 'Service Worker registration failed', err);
      });
  });
}
