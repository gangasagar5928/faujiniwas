import { motion } from 'framer-motion';
import { useUiStore } from '../../store/uiStore';

/**
 * Reusable Wishlist Bookmark Button
 *
 * Shared across desktop listing, market, and dorm cards.
 */
export default function WishlistButton({ isSaved, onToggle }) {
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle?.();
        useUiStore.getState().showToast(isSaved ? 'Removed from shortlist' : 'Saved to shortlist ♥', 'ok');
      }}
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.85 }}
      transition={{ type: 'spring', stiffness: 500, damping: 15 }}
      aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
      style={{
        position: 'absolute',
        top: 6,
        right: 6,
        width: 26,
        height: 26,
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        background: 'rgba(255,255,255,0.9)',
        border: '1px solid rgba(255,255,255,0.55)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
        cursor: 'pointer',
        color: isSaved ? '#f43f5e' : '#94a3b8',
      }}
    >
      {isSaved ? '♥' : '♡'}
    </motion.button>
  );
}
