import { motion } from 'framer-motion';
import {
  Map as MapIcon,
  List,
  RotateCcw,
  ChevronRight,
  Crosshair,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useFilterStore } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';

export function MapToolbar({
  isListCollapsed,
  onExpandList,
  visibleCount,
  mapMode,
  setMapMode,
  searchAsMove,
  setSearchAsMove,
  onResetMap,
}) {
  return (
    <div className="absolute top-3 left-3 z-[1000] flex items-center gap-1.5 liquid-glass-float p-1.5 rounded-xl shadow-2xl bg-slate-900/95 dark:bg-[#0d1321]/95 border border-white/20 text-white">
      <span className="sheen-sweep" />

      {isListCollapsed && (
        <>
          <motion.button
            type="button"
            onClick={onExpandList}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold bg-[#ebfbee] dark:bg-emerald-950 text-[#00875a] dark:text-emerald-400 border border-[#86efac] dark:border-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
            title="Expand Properties List"
          >
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Show Properties ({visibleCount})</span>
          </motion.button>
          <div className="w-[1px] h-4 bg-white/25 mx-1" />
        </>
      )}

      <div className="flex items-center gap-0.5 bg-slate-800/80 dark:bg-slate-800/80 border border-white/10 p-0.5 rounded-lg">
        <motion.button
          type="button"
          onClick={() => setMapMode('map')}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11.5px] font-bold transition-all cursor-pointer ${
            mapMode === 'map' ? 'bg-[#00875a] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Map View</span>
        </motion.button>
        <motion.button
          type="button"
          onClick={() => {
            setMapMode('list');
            onExpandList();
          }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11.5px] font-bold transition-all cursor-pointer ${
            mapMode === 'list' ? 'bg-[#00875a] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          <span>List View</span>
        </motion.button>
      </div>

      <div className="w-[1px] h-4 bg-white/25 mx-1" />

      <motion.button
        type="button"
        onClick={() => setSearchAsMove(!searchAsMove)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
      >
        <div
          className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9.5px] font-bold ${
            searchAsMove
              ? 'bg-[#00875a] border-[#00875a] text-white'
              : 'border-white/40 bg-white/10 text-transparent'
          }`}
        >
          {searchAsMove && '✓'}
        </div>
        <span className="whitespace-nowrap">Search as I move the map</span>
      </motion.button>

      <div className="w-[1px] h-4 bg-white/25 mx-1" />

      <motion.button
        type="button"
        onClick={onResetMap}
        whileHover={{ scale: 1.04, rotate: -25 }}
        whileTap={{ scale: 0.96 }}
        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
        title="Recenter map"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset Map</span>
      </motion.button>
    </div>
  );
}

export function MapZoomControls({ onLocateMe }) {
  return (
    <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
      <motion.button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('map-zoom-in'))}
        whileHover={{ scale: 1.15, y: -1 }}
        whileTap={{ scale: 0.9 }}
        className="w-8 h-8 bg-white/80 dark:bg-[#0d1321]/80 backdrop-blur-md rounded-lg shadow-xs flex items-center justify-center hover:bg-white/20 dark:hover:bg-white/20 text-base font-bold transition-all cursor-pointer fluid-press"
        style={{ color: 'var(--text)' }}
        title="Zoom In"
      >
        +
      </motion.button>
      <motion.button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('map-zoom-out'))}
        whileHover={{ scale: 1.15, y: -1 }}
        whileTap={{ scale: 0.9 }}
        className="w-8 h-8 bg-white/80 dark:bg-[#0d1321]/80 backdrop-blur-md rounded-lg shadow-xs flex items-center justify-center hover:bg-white/20 dark:hover:bg-white/20 text-base font-bold transition-all cursor-pointer fluid-press"
        style={{ color: 'var(--text)' }}
        title="Zoom Out"
      >
        −
      </motion.button>
      <motion.button
        type="button"
        onClick={onLocateMe}
        whileHover={{ scale: 1.15, y: -1 }}
        whileTap={{ scale: 0.9 }}
        className="w-8 h-8 bg-white/80 dark:bg-[#0d1321]/80 backdrop-blur-md rounded-lg shadow-xs flex items-center justify-center hover:bg-white/20 dark:hover:bg-white/20 transition-all cursor-pointer fluid-press"
        style={{ color: 'var(--text)' }}
        title="Locate Me"
      >
        <Crosshair className="w-4 h-4" />
      </motion.button>
    </div>
  );
}

export function NearbyFacilitiesCard({ isOpen, setIsOpen }) {
  const showCommuteZones = useFilterStore((s) => s.showCommuteZones);
  const setShowCommuteZones = useFilterStore((s) => s.setShowCommuteZones);
  const showSchools = useFilterStore((s) => s.showSchools);
  const setShowSchools = useFilterStore((s) => s.setShowSchools);
  const showHospitals = useFilterStore((s) => s.showHospitals);
  const setShowHospitals = useFilterStore((s) => s.setShowHospitals);
  const openAccessibility = useUiStore((s) => s.openAccessibility);

  return (
    <div className="absolute bottom-4 right-4 z-20 w-[240px]">
      {!isOpen ? (
        <motion.button
          type="button"
          onClick={() => setIsOpen(true)}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          className="liquid-glass-float rounded-xl px-3 py-1.5 flex items-center gap-2 text-[11.5px] font-bold cursor-pointer fluid-press shadow-md hover:border-emerald-500/40 bg-slate-900/95 dark:bg-[#0d1321]/95 text-white border border-white/20"
        >
          <span>📍 Nearby Facilities</span>
          <span className="text-[10px] text-slate-400">▲</span>
        </motion.button>
      ) : (
        <div className="liquid-glass-float rounded-2xl p-2.5 flex flex-col gap-2 shadow-2xl bg-slate-900/95 dark:bg-[#0d1321]/95 border border-white/20 text-white animate-cardFloat">
          <div className="flex items-center justify-between pb-1 border-b border-white/15">
            <span className="text-[11.5px] font-extrabold text-white">Nearby Facilities</span>
            <motion.button
              type="button"
              onClick={() => setIsOpen(false)}
              whileHover={{ scale: 1.2, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              className="text-xs p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          <motion.button
            type="button"
            onClick={() => setShowCommuteZones(!showCommuteZones)}
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center justify-between p-2 rounded-xl border text-left transition-all cursor-pointer ${
              showCommuteZones
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold shadow-xs'
                : 'bg-slate-800/80 border-white/10 text-slate-200 hover:border-emerald-500/40 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-900/60 border border-emerald-700/50 flex items-center justify-center text-xs">
                🚆
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] leading-tight font-bold">Station Commute Zone</span>
                <span className="text-[9px] text-slate-400">5 - 15 min</span>
              </div>
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${showCommuteZones ? 'text-emerald-400' : 'text-slate-400'}`} />
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setShowSchools(!showSchools)}
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center justify-between p-2 rounded-xl border text-left transition-all cursor-pointer ${
              showSchools
                ? 'bg-blue-950/80 border-blue-500 text-blue-300 font-bold shadow-xs'
                : 'bg-slate-800/80 border-white/10 text-slate-200 hover:border-blue-500/40 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-xs">
                🏫
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] leading-tight font-bold">Army School</span>
                <span className="text-[9px] text-slate-400">5 - 10 min</span>
              </div>
            </div>
            <span className={`text-[10.5px] font-bold ${showSchools ? 'text-blue-400' : 'text-slate-400'}`}>
              {showSchools ? '✓' : '○'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setShowHospitals(!showHospitals)}
            whileHover={{ scale: 1.02, x: 2 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center justify-between p-2 rounded-xl border text-left transition-all cursor-pointer ${
              showHospitals
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 font-bold shadow-xs'
                : 'bg-slate-800/80 border-white/10 text-slate-200 hover:border-rose-500/40 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-rose-900/60 border border-rose-700/50 flex items-center justify-center text-xs">
                🏥
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] leading-tight font-bold">Military Hospital</span>
                <span className="text-[9px] text-slate-400">5 - 15 min</span>
              </div>
            </div>
            <span className={`text-[10.5px] font-bold ${showHospitals ? 'text-rose-400' : 'text-slate-400'}`}>
              {showHospitals ? '✓' : '○'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            onClick={openAccessibility}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className="text-[10.5px] font-bold text-emerald-400 hover:underline pt-0.5 text-center cursor-pointer"
          >
            View more facilities →
          </motion.button>
        </div>
      )}
    </div>
  );
}
