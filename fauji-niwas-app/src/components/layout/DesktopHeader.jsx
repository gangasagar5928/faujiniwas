import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Plus, User, Sun, Moon } from 'lucide-react';
import { useFilterStore } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';
import { useAuth } from '../../hooks/useAuth';
import { Dropdown } from '../common';

const BHK_OPTIONS = [
  { value: 'all', label: 'All BHK' },
  { value: '1', label: '1 BHK' },
  { value: '2', label: '2 BHK' },
  { value: '3', label: '3 BHK' },
  { value: '4', label: '4+ BHK' },
];

const BUDGET_OPTIONS = [
  { value: 100000, label: 'All Budgets' },
  { value: 15000, label: 'Under ₹15,000 / mo' },
  { value: 25000, label: 'Under ₹25,000 / mo' },
  { value: 35000, label: 'Under ₹35,000 / mo' },
  { value: 50000, label: 'Under ₹50,000 / mo' },
  { value: 75000, label: 'Under ₹75,000 / mo' },
];

export default function DesktopHeader({
  bhkDropdownOpen,
  setBhkDropdownOpen,
  budgetDropdownOpen,
  setBudgetDropdownOpen,
}) {
  const { user } = useAuth();
  const smartSearchQ = useFilterStore((s) => s.smartSearchQ);
  const setSmartSearchQ = useFilterStore((s) => s.setSmartSearchQ);
  const bhkFilter = useFilterStore((s) => s.bhkFilter);
  const setBhkFilter = useFilterStore((s) => s.setBhkFilter);
  const maxPrice = useFilterStore((s) => s.maxPrice);
  const setMaxPrice = useFilterStore((s) => s.setMaxPrice);

  const openPost = useUiStore((s) => s.openPost);
  const openProfile = useUiStore((s) => s.openProfile);
  const openAccessibility = useUiStore((s) => s.openAccessibility);
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  const isDark = theme === 'dark';

  return (
    <header className="h-[58px] min-h-[58px] px-5 lg:px-6 gap-3 liquid-glass-nav relative flex items-center justify-between z-50 flex-shrink-0">
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          window.location.href = '/';
        }}
        className="flex items-center gap-2.5 no-underline group cursor-pointer flex-shrink-0"
      >
        <img
          src="/logo-light.jpg"
          alt="FaujiNiwas"
          className="w-9 h-9 rounded-full object-contain border border-white/30 dark:border-white/20 block dark:hidden"
        />
        <img
          src="/logo-dark.jpg"
          alt="FaujiNiwas"
          className="w-9 h-9 rounded-full object-contain border border-white/30 dark:border-white/20 hidden dark:block"
        />
        <div className="flex flex-col">
          <span className="text-[16px] font-extrabold tracking-tight leading-tight" style={{ color: 'var(--text)' }}>
            FaujiNiwas
          </span>
          <span className="text-[10.5px] font-semibold leading-tight" style={{ color: 'var(--muted)' }}>
            Defence Housing Rentals
          </span>
        </div>
      </a>

      <div className="flex items-center gap-2 flex-1 max-w-[620px] mx-4 min-w-0">
        <div className="relative flex-1 min-w-[160px] group">
          <input
            type="text"
            placeholder="Search cantonment, area or city..."
            value={smartSearchQ}
            onChange={(e) => setSmartSearchQ(e.target.value)}
            className="w-full h-[36px] pl-3.5 pr-8 text-[12px] font-medium bg-white/40 dark:bg-white/10 backdrop-blur-xl border border-slate-200/70 dark:border-white/20 rounded-full focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 hover:border-emerald-500/40 focus:shadow-[0_0_16px_rgba(16,185,129,0.2)] transition-all placeholder:text-slate-400"
            style={{ color: 'var(--text)' }}
          />
          <Search
            className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none group-hover:text-emerald-500 transition-colors"
            style={{ color: 'var(--muted)' }}
          />
          {smartSearchQ && (
            <button
              type="button"
              onClick={() => setSmartSearchQ('')}
              className="absolute right-7 top-1/2 -translate-y-1/2 text-[11px] cursor-pointer hover:scale-125 transition-transform"
              style={{ color: 'var(--muted)' }}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <Dropdown
          isOpen={bhkDropdownOpen}
          onToggle={() => {
            setBhkDropdownOpen(!bhkDropdownOpen);
            setBudgetDropdownOpen(false);
          }}
          value={bhkFilter}
          options={BHK_OPTIONS}
          onSelect={(val) => {
            setBhkFilter(val);
            setBhkDropdownOpen(false);
          }}
          triggerLabel={bhkFilter === 'all' ? 'All BHK' : `${bhkFilter} BHK`}
          isActive={bhkFilter !== 'all'}
          menuWidthClass="w-36"
        />

        <Dropdown
          isOpen={budgetDropdownOpen}
          onToggle={() => {
            setBudgetDropdownOpen(!budgetDropdownOpen);
            setBhkDropdownOpen(false);
          }}
          value={maxPrice}
          options={BUDGET_OPTIONS}
          onSelect={(val) => {
            setMaxPrice(val);
            setBudgetDropdownOpen(false);
          }}
          triggerLabel={maxPrice >= 100000 ? 'All Budgets' : `≤ ₹${(maxPrice / 1000).toFixed(0)}K`}
          isActive={maxPrice < 100000}
          menuWidthClass="w-44"
        />

        <motion.button
          type="button"
          onClick={openAccessibility}
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          className="h-[36px] px-3 rounded-full border border-slate-200/70 dark:border-white/20 bg-white/40 dark:bg-white/10 backdrop-blur-xl text-[11.5px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap hover:bg-white/60 dark:hover:bg-white/20 hover:border-amber-500/40 flex-shrink-0"
          style={{ color: 'var(--text)' }}
          title="Accessibility, Font and Contrast Settings"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>More Filters</span>
        </motion.button>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <motion.button
          type="button"
          onClick={openPost}
          whileHover={{ scale: 1.04, y: -1, boxShadow: '0 6px 20px rgba(0, 135, 90, 0.45)' }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          className="h-[36px] px-3.5 rounded-xl text-[12px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shadow-none hover:opacity-95"
          style={{ backgroundColor: '#00875a', color: '#ffffff' }}
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" style={{ color: '#ffffff' }} />
          <span style={{ color: '#ffffff', fontWeight: 800 }}>Post Property</span>
        </motion.button>

        <motion.button
          type="button"
          onClick={openProfile}
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          className="h-[36px] px-3 border border-slate-200/70 dark:border-white/20 bg-white/40 dark:bg-white/10 backdrop-blur-xl rounded-xl text-[12px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shadow-none hover:bg-white/60 dark:hover:bg-white/20 hover:border-emerald-500/40"
          style={{ color: 'var(--text)' }}
        >
          <User className="w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
          <span>{user ? 'Profile' : 'Sign In / Sign Up'}</span>
        </motion.button>

        <motion.button
          type="button"
          onClick={toggleTheme}
          whileHover={{ scale: 1.15, rotate: 20 }}
          whileTap={{ scale: 0.9, rotate: -25 }}
          transition={{ type: 'spring', stiffness: 450, damping: 18 }}
          className="w-[36px] h-[36px] rounded-full border border-slate-200/70 dark:border-white/20 bg-white/40 dark:bg-white/10 backdrop-blur-xl flex items-center justify-center flex-shrink-0 cursor-pointer transition-colors hover:bg-white/60 dark:hover:bg-white/20 hover:border-amber-500/40"
          style={{ color: 'var(--text)' }}
          title="Toggle Light / Dark mode"
          aria-label="Toggle Light or Dark mode"
        >
          {isDark ? (
            <Moon className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
          )}
        </motion.button>
      </div>
    </header>
  );
}
