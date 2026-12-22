import { useMemo, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShieldCheck, Users, Tag } from 'lucide-react';
import { DEFAULT_COORDS } from '../../config/constants';
import { useFilterStore, getFilteredListings } from '../../store/filterStore';
import { useUserStore } from '../../store/userStore';
import { useUiStore } from '../../store/uiStore';
import { SSB_DORMS } from '../../data';
import { logger } from '../../utils/logger';
import { MapView } from '../map';
import { ListingCard, MarketCard, DormCard } from '../listings';
import { Dropdown, EmptyState } from '../common';
import DesktopHeader from './DesktopHeader';
import DesktopSidebar from './DesktopSidebar';
import { MapToolbar, MapZoomControls, NearbyFacilitiesCard } from './MapOverlays';
import MobileDashboard from './MobileDashboard';

const SORT_OPTIONS = [
  { value: 'new', label: 'Relevance' },
  { value: 'priceAsc', label: 'Price: Low to High' },
  { value: 'priceDesc', label: 'Price: High to Low' },
];

export default function UnifiedBentoDashboard() {
  const allState = useFilterStore((s) => s);
  const { activeView, smartSearchQ, sortPref, setSortPref } = allState;
  const rawWishlist = useUserStore((s) => s.wishlist);
  const wishlist = useMemo(() => rawWishlist || [], [rawWishlist]);
  const showToast = useUiStore((s) => s.showToast);
  const openDetail = useUiStore((s) => s.openDetail);
  const openFood = useUiStore((s) => s.openFood);

  const listings = getFilteredListings(allState);

  const [isFacilitiesOpen, setIsFacilitiesOpen] = useState(true);
  const [visibleIds, setVisibleIds] = useState(null);
  const [activeTab, setActiveTab] = useState('homes');
  const [mapMode, setMapMode] = useState('map');
  const [searchAsMove, setSearchAsMove] = useState(true);
  const [bhkDropdownOpen, setBhkDropdownOpen] = useState(false);
  const [budgetDropdownOpen, setBudgetDropdownOpen] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [isListCollapsed, setIsListCollapsed] = useState(false);

  useEffect(() => {
    if (activeView === 'dorms') setActiveTab('dorms');
    else if (activeView === 'market') setActiveTab('market');
    else if (activeView === 'saved') setActiveTab('saved');
    else setActiveTab('homes');
  }, [activeView]);

  const items = useMemo(() => {
    if (activeTab === 'dorms') {
      if (!smartSearchQ) return SSB_DORMS;
      const q = smartSearchQ.toLowerCase();
      return SSB_DORMS.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.ssb.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.area.toLowerCase().includes(q)
      );
    }
    if (activeTab === 'saved') {
      return listings.filter((l) => wishlist.includes(l.id));
    }
    return listings;
  }, [activeTab, listings, smartSearchQ, wishlist]);

  const handleBoundsChange = useCallback(
    (ids) => {
      if (searchAsMove) setVisibleIds(ids);
    },
    [searchAsMove]
  );

  const visibleItems = useMemo(() => {
    if (!searchAsMove || !visibleIds || !visibleIds.length) return items;
    const set = new Set(visibleIds);
    const inView = items.filter((item) => set.has(item.id));
    return inView.length > 0 ? inView : items;
  }, [items, visibleIds, searchAsMove]);

  useEffect(() => {
    const handleClose = () => {
      setBhkDropdownOpen(false);
      setBudgetDropdownOpen(false);
      setSortDropdownOpen(false);
    };
    window.addEventListener('click', handleClose);
    return () => window.removeEventListener('click', handleClose);
  }, []);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported on this device', 'err');
      window.dispatchEvent(new CustomEvent('map-recenter'));
      return;
    }
    showToast('Locating your position...', 'ok');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        window.dispatchEvent(
          new CustomEvent('map-recenter', {
            detail: { lat: coords.latitude, lng: coords.longitude },
          })
        );
        showToast('Found your location!', 'ok');
      },
      (err) => {
        logger.warn('Dashboard', 'Geolocation error', err);
        showToast('Please enable location access in browser', 'err');
        window.dispatchEvent(new CustomEvent('map-recenter'));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetMap = () => {
    window.dispatchEvent(
      new CustomEvent('map-recenter', {
        detail: { lat: DEFAULT_COORDS.PUNE_CITY.lat, lng: DEFAULT_COORDS.PUNE_CITY.lng },
      })
    );
    setVisibleIds(null);
    showToast('Map position reset', 'ok');
  };

  const sortLabel =
    sortPref === 'priceAsc'
      ? 'Price: Low to High'
      : sortPref === 'priceDesc'
        ? 'Price: High to Low'
        : 'Relevance';

  return (
    <>
      <div className="block md:hidden w-full h-[100dvh] overflow-hidden">
        <MobileDashboard items={items} />
      </div>

      <div
        className="hidden md:flex flex-col relative w-full h-[100dvh] overflow-hidden select-none font-['Plus_Jakarta_Sans',sans-serif]"
        style={{ color: 'var(--text)' }}
      >
        <div className="aurora-bg" aria-hidden="true" />

        <DesktopHeader
          bhkDropdownOpen={bhkDropdownOpen}
          setBhkDropdownOpen={setBhkDropdownOpen}
          budgetDropdownOpen={budgetDropdownOpen}
          setBudgetDropdownOpen={setBudgetDropdownOpen}
        />

        <div className="flex-1 flex overflow-hidden relative min-h-0">
          <DesktopSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

          <section
            className={`liquid-glass border-r-0 relative flex flex-col flex-shrink-0 z-10 overflow-hidden h-full min-h-0 transition-all duration-[300ms] ease-[cubic-bezier(0.34,1.15,0.64,1)] ${
              isListCollapsed ? 'w-0 opacity-0 pointer-events-none' : 'w-[430px] opacity-100'
            }`}
          >
            <div className="p-3.5 pb-2.5 flex items-center justify-between flex-shrink-0 liquid-glass-chip border-x-0 border-t-0">
              <span className="text-[13.5px] font-extrabold" style={{ color: 'var(--text)' }}>
                {visibleItems.length} Properties Found
              </span>

              <div className="flex items-center gap-2">
                <Dropdown
                  variant="text"
                  align="right"
                  isOpen={sortDropdownOpen}
                  onToggle={() => setSortDropdownOpen(!sortDropdownOpen)}
                  value={sortPref}
                  options={SORT_OPTIONS}
                  onSelect={(val) => {
                    setSortPref(val);
                    setSortDropdownOpen(false);
                  }}
                  triggerLabel={
                    <>
                      Sorted by: <strong style={{ color: 'var(--text)' }}>{sortLabel}</strong>
                    </>
                  }
                />

                <button
                  type="button"
                  onClick={() => setIsListCollapsed(true)}
                  className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors border border-transparent hover:border-white/30 dark:hover:border-white/20"
                  style={{ color: 'var(--muted)' }}
                  title="Collapse Properties List"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 custom-scrollbar min-h-0">
              {visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  if (activeTab === 'dorms') {
                    return (
                      <DormCard
                        key={item.id}
                        dorm={item}
                        onFoodClick={() => openFood(item.city)}
                        onClick={() => openDetail(item.id)}
                      />
                    );
                  }
                  if (activeTab === 'market') {
                    return (
                      <MarketCard
                        key={item.id}
                        item={item}
                        onClick={() => openDetail(item.id)}
                      />
                    );
                  }
                  return (
                    <ListingCard
                      key={item.id}
                      listing={item}
                      onClick={() => openDetail(item.id)}
                    />
                  );
                })
              ) : (
                <EmptyState
                  icon="📍"
                  description="No properties match your filters. Try broadening your search."
                />
              )}
            </div>
          </section>

          <main className="flex-1 relative overflow-hidden flex flex-col min-h-0 h-full">
            <div className="w-full h-full relative z-0">
              <MapView properties={items} onBoundsChange={handleBoundsChange} />
            </div>

            {isListCollapsed && (
              <motion.button
                type="button"
                onClick={() => setIsListCollapsed(false)}
                whileHover={{ scale: 1.06, x: 2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                className="absolute top-1/2 -translate-y-1/2 left-0 z-[1000] bg-white/85 dark:bg-[#0d1321]/85 backdrop-blur-md border-l-0 border-[#00875a] shadow-2xl py-6 px-2.5 rounded-r-2xl flex flex-col items-center justify-center text-[#00875a] hover:bg-[#ebfbee] dark:hover:bg-[#064e3b]/30 cursor-pointer transition-all gap-1.5 font-extrabold fluid-press"
                title="Expand Properties List"
              >
                <ChevronRight className="w-5 h-5 stroke-[3]" />
                <span
                  className="text-[10px] font-extrabold [writing-mode:vertical-lr] tracking-wider uppercase"
                  style={{ color: 'var(--text)' }}
                >
                  List
                </span>
              </motion.button>
            )}

            <MapToolbar
              isListCollapsed={isListCollapsed}
              onExpandList={() => setIsListCollapsed(false)}
              visibleCount={visibleItems.length}
              mapMode={mapMode}
              setMapMode={setMapMode}
              searchAsMove={searchAsMove}
              setSearchAsMove={setSearchAsMove}
              onResetMap={handleResetMap}
            />

            <MapZoomControls onLocateMe={handleLocateMe} />

            <NearbyFacilitiesCard isOpen={isFacilitiesOpen} setIsOpen={setIsFacilitiesOpen} />
          </main>
        </div>

        <footer className="h-[40px] px-6 liquid-glass-nav relative flex items-center justify-between z-30 flex-shrink-0 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="flex items-center gap-5 flex-shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold whitespace-nowrap">
              <span className="text-base leading-none">🛡️</span>
              <span>Verified Property</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold whitespace-nowrap">
              <span className="text-base leading-none">🏢</span>
              <span>BHK Options</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold whitespace-nowrap">
              <span className="text-base leading-none">🛏️</span>
              <span>PG / Rooms</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold whitespace-nowrap">
              <span className="text-base leading-none">🏥</span>
              <span>Nearby Facilities</span>
            </span>
          </div>

          <div className="flex items-center gap-5 overflow-hidden flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span className="text-[11px] font-extrabold whitespace-nowrap">Secure &amp; Verified</span>
              <span className="text-[10px] font-semibold hidden xl:inline whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                — 100% Defence Auth
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span className="text-[11px] font-extrabold whitespace-nowrap">For Defence Community</span>
              <span className="text-[10px] font-semibold hidden xl:inline whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                — Jawans, JCOs &amp; Officers
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span className="text-[11px] font-extrabold whitespace-nowrap">Best Prices</span>
              <span className="text-[10px] font-semibold hidden xl:inline whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                — Zero Brokerage
              </span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
