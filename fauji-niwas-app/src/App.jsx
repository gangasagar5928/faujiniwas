import { Suspense, lazy, useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { AUTH_INIT_TIMEOUT_MS, STORAGE_KEYS } from './config/constants';
import { useListings, useAuth } from './hooks';
import { useFilterStore, useUiStore } from './store';
import { readStorage, removeStorage } from './utils/storage';
import { logger } from './utils/logger';
import { UnifiedBentoDashboard } from './components/layout';
import { Loader, Toast, ErrorBoundary, ConsentBanner } from './components/common';
import { SessionGuard } from './components/auth';
const DetailModal = lazy(() => import('./components/modals/DetailModal'));
const AccessibilityModal = lazy(() => import('./components/modals/AccessibilityModal'));

const PostModal = lazy(() => import('./components/modals/PostModal'));
const ProfileModal = lazy(() => import('./components/modals/ProfileModal'));
const ReportModal = lazy(() => import('./components/modals/ReportModal'));
const TransfersModal = lazy(() => import('./components/modals/TransfersModal'));
const CompareModal = lazy(() => import('./components/modals/CompareModal'));
const FoodPanel = lazy(() => import('./components/food/FoodPanel'));
const LegalModal = lazy(() => import('./components/modals/LegalModal'));
const ChatModal = lazy(() => import('./components/modals/ChatModal'));
const AdminModal = lazy(() => import('./components/modals/AdminModal'));
const RelocationModal = lazy(() => import('./components/modals/RelocationModal'));
const AiHelperModal = lazy(() => import('./components/modals/AiHelperModal'));

export default function App() {
  useListings();
  const { loading: authLoading, isAdmin } = useAuth();
  const setActiveView = useFilterStore((s) => s.setActiveView);

  const openModal = useUiStore((s) => s.openModal);
  const detailId = useUiStore((s) => s.detailId);
  const reportId = useUiStore((s) => s.reportId);
  const chatConfig = useUiStore((s) => s.chatConfig);
  const foodCity = useUiStore((s) => s.foodCity);
  const toast = useUiStore((s) => s.toast);

  const openDetail = useUiStore((s) => s.openDetail);
  const openFood = useUiStore((s) => s.openFood);
  const openRelocation = useUiStore((s) => s.openRelocation);
  const openAccessibility = useUiStore((s) => s.openAccessibility);
  const openAiHelper = useUiStore((s) => s.openAiHelper);
  const closeAll = useUiStore((s) => s.closeAll);
  const closeFood = useUiStore((s) => s.closeFood);
  const handlePopState = useUiStore((s) => s.handlePopState);

  const [isInitTimedOut, setIsInitTimedOut] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add('app-shell');
    document.body.classList.add('app-shell');
    return () => {
      document.documentElement.classList.remove('app-shell');
      document.body.classList.remove('app-shell');
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (authLoading) {
        logger.warn('App', 'Auth initialization timed out. Force-rendering UI.');
        setIsInitTimedOut(true);
      }
    }, AUTH_INIT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [authLoading]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'dorms') setActiveView('dorms');
    else if (view === 'market') setActiveView('market');

    const search = params.get('search') || params.get('city');
    if (search) useFilterStore.getState().setSmartSearchQ(search);

    const listingId = params.get('listing');
    if (listingId) {
      const timer = setTimeout(() => {
        openDetail(listingId, { replaceHistory: true });
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [setActiveView, openDetail]);

  useEffect(() => {
    const onOpenDetailEvent = (e) => {
      const id = e?.detail?.id;
      if (id) openDetail(id);
    };
    window.openDetailModal = (id) => openDetail(id);
    window.openFoodModal = openFood;
    window.openRelocationModal = openRelocation;
    window.openAccessibilityModal = openAccessibility;
    window.openFaujiChatbot = openAiHelper;
    window.addEventListener('open-detail', onOpenDetailEvent);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('open-detail', onOpenDetailEvent);
      window.removeEventListener('popstate', handlePopState);
      delete window.openDetailModal;
      delete window.openFoodModal;
      delete window.openRelocationModal;
      delete window.openAccessibilityModal;
      delete window.openFaujiChatbot;
    };
  }, [openDetail, openFood, openRelocation, openAccessibility, openAiHelper, handlePopState]);

  useEffect(() => {
    if (!(authLoading && !isInitTimedOut)) {
      window.__APP_READY__ = true;
      window.dispatchEvent(new Event('app-ready'));
      delete window.__FN_HOLD_APP_LOADER__;
    }
  }, [authLoading, isInitTimedOut]);

  const isFromRedirect =
    typeof window !== 'undefined' && readStorage(STORAGE_KEYS.REDIRECT_FLAG, null, 'session') === 'true';

  useEffect(() => {
    if (readStorage(STORAGE_KEYS.REDIRECT_FLAG, null, 'session')) {
      const timer = setTimeout(() => removeStorage(STORAGE_KEYS.REDIRECT_FLAG, 'session'), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  if (authLoading && !isInitTimedOut && !isFromRedirect) return <Loader />;

  return (
    <>
      <Helmet>
        <title>FaujiNiwas Portal — Verified Defence Housing & Cantonment Map</title>
        <meta
          name="description"
          content="Search verified rentals, SSB candidate dorms, and zero-brokerage defence listings across India's 62+ military stations."
        />
      </Helmet>
      <SessionGuard>
        <ErrorBoundary>
          <div
            className="w-full h-full"
            style={{ animation: 'appFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
            inert={openModal || foodCity ? '' : undefined}
          >
            <UnifiedBentoDashboard />
          </div>

          <ErrorBoundary soft compact title="Modal interrupted" subtitle="Close and reopen to continue.">
            <Suspense fallback={null}>
              {openModal === 'detail' && <DetailModal id={detailId} onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'post' && <PostModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'profile' && <ProfileModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'report' && <ReportModal id={reportId} onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'transfers' && <TransfersModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'compare' && <CompareModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'legal' && <LegalModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {foodCity && <FoodPanel city={foodCity} onClose={closeFood} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'chat' && chatConfig && <ChatModal config={chatConfig} onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'admin' && isAdmin && <AdminModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'relocation' && <RelocationModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'accessibility' && <AccessibilityModal onClose={closeAll} />}
            </Suspense>
            <Suspense fallback={null}>
              {openModal === 'ai' && <AiHelperModal onClose={closeAll} />}
            </Suspense>
          </ErrorBoundary>

          {toast && <Toast msg={toast.msg} type={toast.type} />}
          <ConsentBanner onAcceptToast={(msg) => useUiStore.getState().showToast(msg, 'ok')} />
        </ErrorBoundary>
      </SessionGuard>
    </>
  );
}
