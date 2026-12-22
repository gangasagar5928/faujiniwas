import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useUserStore } from '../../store/userStore';
import { getFallbackPhoto, parsePrice, speakListingSummary } from '../../utils';

export default function ListingCard({ listing, item, onClick }) {
  const r = listing || item || {};
  const price = parsePrice(r.price);
  const fallbackThumb = getFallbackPhoto(r, 'rentals');
  const thumb = r.mediaUrls?.[0] || fallbackThumb;

  const wishlist = useUserStore((s) => s.wishlist) || [];
  const toggleWishlist = useUserStore((s) => s.toggleWishlist);
  const isSaved = wishlist.includes(r.id);

  const [activeDot] = useState(0);

  const bhkText = r.bhk
    ? `${r.bhk} BHK`
    : r.name && r.name.match(/\b([1-4])\s*BHK\b/i)
      ? `${r.name.match(/\b([1-4])\s*BHK\b/i)[1]} BHK`
      : r.type === 'PG/Room'
        ? 'PG/Room'
        : '2 BHK';

  const sqftText = r.sqft
    ? `${r.sqft} sq.ft`
    : r.type === 'PG/Room'
      ? '150 sq.ft'
      : bhkText.includes('3')
        ? '669 sq.ft'
        : bhkText.includes('1')
          ? '821 sq.ft'
          : '747 sq.ft';

  const locationText = r.city
    ? r.city.toLowerCase().includes('cantt')
      ? r.city
      : `${r.city} Cantt`
    : r.area
      ? `${r.area} Cantt`
      : 'Pune Cantt';

  const titleText = r.name || `${bhkText} ${locationText}`;

  const handleClick = () => {
    speakListingSummary({ title: titleText, price, location: locationText });
    onClick?.();
  };

  return (
    <motion.div
      onClick={handleClick}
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
        padding: '10px',
        gap: '12px',
        position: 'relative',
        minHeight: '118px',
        height: '118px',
        flexShrink: 0,
        boxSizing: 'border-box',
        cursor: 'pointer',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '126px',
          height: '98px',
          flexShrink: 0,
          borderRadius: '12px',
          overflow: 'hidden',
          background: '#f1f5f9',
        }}
      >
        <img
          src={thumb}
          loading="lazy"
          alt={titleText}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
          className="group-hover:scale-105"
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
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            padding: '2px 6px',
            borderRadius: 6,
            background: 'rgba(0,0,0,0.65)',
            color: '#fbbf24',
            fontSize: 10,
            fontWeight: 800,
            backdropFilter: 'blur(4px)',
          }}
        >
          <span>4.8</span>
          <span style={{ fontSize: 9 }}>★</span>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 6,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 4,
            alignItems: 'center',
          }}
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              style={{
                width: dot === activeDot ? 12 : 5,
                height: 5,
                borderRadius: 99,
                background: dot === activeDot ? '#ffffff' : 'rgba(255,255,255,0.6)',
                transition: 'all 0.2s',
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 800,
              color: 'var(--text)',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {titleText}
          </div>

          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(r.id);
            }}
            whileHover={{ scale: 1.35 }}
            whileTap={{ scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 17,
              color: isSaved ? '#ef4444' : 'var(--muted)',
              padding: '0 2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
              flexShrink: 0,
            }}
            title={isSaved ? 'Remove from saved' : 'Save property'}
          >
            {isSaved ? '♥' : '♡'}
          </motion.button>
        </div>

        <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ fontSize: 11 }}>📍</span>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {locationText}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text2)',
              background: 'var(--card2)',
              border: '1px solid var(--border2)',
              borderRadius: 6,
              padding: '2px 7px',
            }}
          >
            {bhkText}
          </span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text2)',
              background: 'var(--card2)',
              border: '1px solid var(--border2)',
              borderRadius: 6,
              padding: '2px 7px',
            }}
          >
            {sqftText}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 900, color: '#ea580c', letterSpacing: '-0.2px' }}>
              ₹{price > 0 ? price.toLocaleString('en-IN') : '14,000'}
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 500 }}>/mo</span>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10,
              fontWeight: 800,
              color: '#059669',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: 6,
              padding: '2px 8px',
              lineHeight: 1,
            }}
          >
            <span>✓</span>
            <span>Verified</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}
