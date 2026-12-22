import React from 'react';
import ReactDOM from 'react-dom/client';
import L from 'leaflet';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { env, ROUTES, STORAGE_KEYS } from './config';
import { readStorage, writeStorage } from './utils/storage';
import { logger } from './utils/logger';
import { ErrorBoundary } from './components/common';
import App from './App';
import LandingPage from './pages/LandingPage';
import AdminPage from './pages/AdminPage';
import NotFoundPage from './pages/NotFoundPage';
import './styles/index.css';

if (typeof window !== 'undefined' && !window.L) {
  window.L = L;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <ErrorBoundary
        title="Something went wrong"
        subtitle="Please refresh the page or click below to recover."
        actionLabel="Reload App"
      >
        <BrowserRouter>
          <Routes>
            <Route path={ROUTES.HOME} element={<LandingPage />} />
            <Route path={ROUTES.APP} element={<App />} />
            <Route path="/app.html" element={<App />} />
            <Route path={ROUTES.ADMIN} element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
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
