import { motion } from 'framer-motion';
import { useUserStore } from '../../store/userStore';
import { getFallbackPhoto, parsePrice } from '../../utils';
import { WishlistButton } from '../common';

export default function MarketCard({ item, onClick }) {
  const price = parsePrice(item?.price);
  const wishlist = useUserStore((s) => s.wishlist) || [];
  const toggleWishlist = useUserStore((s) => s.toggleWishlist);
  const isSaved = wishlist.includes(item?.id);

  const fallbackThumb = getFallbackPhoto(item, 'market');
  const rawThumb = item?.mediaUrls?.[0];
  const thumb =
    rawThumb && typeof rawThumb === 'string' && rawThumb.trim().length > 5 && rawThumb.startsWith('http')
      ? rawThumb
      : fallbackThumb;

  const title =
    item?.name ||
    item?.title ||
    item?.itemName ||
    item?.productName ||
    (item?.type && item?.type !== 'market'
      ? `${item.type} · ${item.city || 'Defence Post'}`
      : item?.category
        ? `${item.category} · ${item.city || 'Cantt'}`
        : 'Defence Post Item');

  return (
    <motion.div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{
        y: -4,
        scale: 1.012,
        transition: { type: 'spring', stiffness: 450, damping: 25 },
      }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      className="group liquid-glass-chip fluid-press transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:border-amber-500/40"
      style={{
        display: 'flex',
        flexDirection: 'row',
        borderRadius: '16px',
        overflow: 'hidden',
        cursor: 'pointer',
        marginBottom: '10px',
        minHeight: '120px',
      }}
    >
      <div style={{ position: 'relative', width: '120px', minHeight: '120px', flexShrink: 0, background: '#1e293b', overflow: 'hidden' }}>
        <img
          src={thumb}
          loading="lazy"
          alt={item?.name || 'Market Item'}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.35s ease' }}
          className="group-hover:scale-108"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackThumb;
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 6,
            left: 6,
            padding: '2px 6px',
            borderRadius: 6,
            background: '#0284c7',
            color: '#fff',
            fontSize: 9,
            fontWeight: 800,
            textTransform: 'uppercase',
          }}
        >
          {item?.condition || 'Used'}
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 6,
            left: 6,
            padding: '3px 6px',
            borderRadius: 6,
            background: '#10b981',
            color: '#fff',
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          Defence Item
        </div>
        <WishlistButton isSaved={isSaved} onToggle={() => toggleWishlist(item?.id)} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '12px 12px 10px', minWidth: 0, gap: 4 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: 'var(--text)',
            lineHeight: 1.3,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
          }}
        >
          <span style={{ fontSize: 11 }}>🏷️</span>
          <span>{item?.category || 'General'}</span>
          <span>·</span>
          <span>📍 {item?.city || 'Cantonment'}</span>
        </div>

        <div style={{ height: 1, background: 'var(--border)', margin: '2px 0' }} />

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ lineHeight: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#f97316' }}>
              {price > 0 ? `₹${price.toLocaleString('en-IN')}` : '—'}
            </div>
            <div style={{ fontSize: 10, color: '#10b981', fontWeight: 700, marginTop: 2 }}>Direct Seller</div>
          </div>
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textAlign: 'right' }}>
            {item?.area || 'Cantt'}
            <br />
            {item?.rank ? `Rank: ${item.rank}` : 'Verified Post'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
