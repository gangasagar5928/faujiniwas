import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

/**
 * Reusable Glassmorphic Pill Dropdown Menu
 *
 * Replaces duplicated BHK, Budget, and Sort dropdown markup across dashboard controls.
 */
export default function Dropdown({
  isOpen,
  onToggle,
  value,
  options,
  onSelect,
  triggerLabel,
  isActive = false,
  align = 'left',
  menuWidthClass = 'w-44',
  variant = 'pill',
}) {
  return (
    <div className="relative flex-shrink-0">
      {variant === 'pill' ? (
        <motion.button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle?.();
          }}
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          className={`h-[36px] px-3 rounded-full text-[11.5px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap fluid-press ${
            isActive
              ? 'liquid-glass-chip border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-xs'
              : 'liquid-glass-chip hover:border-emerald-500/40'
          }`}
          style={isActive ? undefined : { color: 'var(--text)' }}
        >
          <span>{triggerLabel}</span>
          <ChevronDown
            className={`w-3 h-3 opacity-60 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </motion.button>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle?.();
          }}
          className="text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer"
          style={{ color: 'var(--muted)' }}
        >
          <span>{triggerLabel}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      )}

      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-[calc(100%+6px)] ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuWidthClass} liquid-glass-menu rounded-xl p-1.5 flex flex-col gap-1 animate-cardFloat`}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => onSelect?.(opt.value)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#00875a] text-white font-bold shadow-xs'
                    : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
                style={selected ? undefined : { color: 'var(--text)' }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
