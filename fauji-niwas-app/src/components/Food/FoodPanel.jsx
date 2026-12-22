import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FOOD_BY_CITY, SSB_DORMS } from '../../data';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { subscribeFoodReviews, addFoodReview, normalizeError } from '../../services/api';
import { sanitizeText, checkRateLimit } from '../../services/security';
import styles from './FoodPanel.module.css';

const TIFFIN_SERVICES = [
  {
    name: "Auntie's Homely Tiffin",
    rating: 4.9,
    reviews: 24,
    type: 'Veg & Non-Veg Homely Thali',
    price: '₹3,500 / month',
    diet: 'High-protein, Low-oil diet',
    special: '⚡ Free Delivery to Cantt Area',
    phone: '9876543211',
    menu: 'Roti, Rice, Dal Fry, Special Subzi / Chicken Curry (Sundays)',
  },
  {
    name: "Subedar Major's Desi Kitchen",
    rating: 4.8,
    reviews: 18,
    type: 'Pure Veg authentic North Indian',
    price: '₹2,800 / month (or ₹110/meal)',
    diet: 'Homestyle wheat rotis, fresh vegetables',
    special: '📦 Custom single-bachelor meal boxes',
    phone: '9876543212',
    menu: '4 Rotis, Seasonal Veg, Tadka Dal, Jeera Rice, Salad & Pickle',
  },
  {
    name: 'Defence Tiffin Hub',
    rating: 4.7,
    reviews: 31,
    type: 'South Indian & Dietary Specials',
    price: '₹3,200 / month',
    diet: 'Bachelors Special: Balanced calories',
    special: '🎖️ Standard home packaging',
    phone: '9876543213',
    menu: 'Idli/Dosa (Breakfast), Sambar, Rice, Thoran, Curd & Pickle',
  },
];

function StarRating({ rating, count }) {
  const num = Number(rating);
  return (
    <div className={styles.stars}>
      <span className={styles.starGold}>★</span>
      <span className={styles.starText}>
        {rating && Number.isFinite(num) ? num.toFixed(1) : 'No ratings'}
      </span>
      {count > 0 && <span className={styles.starCount}>({count})</span>}
    </div>
  );
}

export default function FoodPanel({ city, onClose }) {
  const { user } = useAuth();
  const showToast = useUiStore((s) => s.showToast);

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [reviews, setReviews] = useState({});
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const cityLower = city?.toLowerCase() || '';
  const key = Object.keys(FOOD_BY_CITY).find((k) => cityLower.includes(k.toLowerCase()));
  const opts = key ? FOOD_BY_CITY[key] : [];

  const stays = (SSB_DORMS || []).filter(
    (d) =>
      d.city?.toLowerCase().includes(cityLower) || cityLower.includes(d.city?.toLowerCase())
  );

  useEffect(() => {
    if (!key || !opts.length) return;
    const unsub = subscribeFoodReviews(key, setReviews, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => unsub();
  }, [key, opts.length, showToast]);

  const handleRate = async () => {
    if (!user) return showToast('Login to rate', 'err');
    if (submitting) return;
    const rl = checkRateLimit('review');
    if (!rl.allowed) return showToast(rl.message, 'err');

    setSubmitting(true);
    try {
      const vendorId = `${key}_${selectedVendor.name}`;
      await addFoodReview({
        vendorId,
        cityKey: key,
        uid: user.uid,
        rating: Math.min(5, Math.max(1, Number(newReview.rating) || 5)),
        comment: sanitizeText(newReview.comment, 500),
      });
      showToast('Rating submitted! 🍽️', 'ok');
      setSelectedVendor(null);
      setNewReview({ rating: 5, comment: '' });
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className={`${styles.backdrop} ${styles.open}`} onClick={onClose} />
      <motion.div
        className={`${styles.panel} ${styles.open} liquid-glass`}
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      >
        <div className={styles.handle} />
        <div className={styles.header}>
          <h3>🍽️ Mess &amp; Hotels in {city}</h3>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            ✕
          </button>
        </div>

        {selectedVendor ? (
          <div className={styles.reviewForm}>
            <button type="button" className={styles.backBtn} onClick={() => setSelectedVendor(null)}>
              ← Back
            </button>
            <h4>Rate {selectedVendor.name}</h4>
            <div className={styles.starInput}>
              {[1, 2, 3, 4, 5].map((s) => (
                <span
                  key={s}
                  className={newReview.rating >= s ? styles.starBigActive : styles.starBig}
                  onClick={() => setNewReview((r) => ({ ...r, rating: s }))}
                >
                  ★
                </span>
              ))}
            </div>
            <textarea
              className="fi"
              placeholder="How was the food/ambience?"
              value={newReview.comment}
              onChange={(e) => setNewReview((r) => ({ ...r, comment: e.target.value }))}
            />
            <button type="button" className="bp" onClick={handleRate} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        ) : !opts.length && !stays.length ? (
          <div className={styles.empty}>No hospitality data yet for {city} 😔</div>
        ) : (
          <div className={styles.scrollArea}>
            {stays.length > 0 && (
              <div className={styles.staysSection}>
                <h4 className={styles.sectionTitle}>🏨 Recommended Candidate Stays</h4>
                <div className={styles.stayGrid}>
                  {stays.map((s) => (
                    <div key={s.id} className={styles.stayCard}>
                      <div className={styles.stayName}>{s.name}</div>
                      <div className={styles.stayMeta}>
                        {s.type} · ₹{s.price}/night
                      </div>
                      <div className={styles.stayNote}>🎯 {s.ssb}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h4 className={styles.sectionTitle} style={{ marginTop: 20 }}>
              🍽️ Local Mess &amp; Dhabas
            </h4>
            <div className={styles.grid}>
              {opts.map((f, i) => {
                const vendorId = `${key}_${f.name}`;
                const r = reviews[vendorId] || { avg: 0, count: 0 };
                const cls =
                  f.budget === '₹' ? styles.fpLo : f.budget === '₹₹' ? styles.fpMid : styles.fpHi;
                return (
                  <div
                    key={i}
                    className={`${styles.card} fluid-press`}
                    onClick={() => setSelectedVendor(f)}
                  >
                    <div className={styles.fname}>{f.name}</div>
                    <div className={styles.ftype}>{f.type}</div>
                    <StarRating rating={r.avg} count={r.count} />
                    <div className={`${styles.fprice} ${cls}`}>
                      {f.budget} — {f.note}
                    </div>
                    <div className={styles.rateHint}>Tap to rate ⭐️</div>
                  </div>
                );
              })}
            </div>

            <h4
              className={styles.sectionTitle}
              style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              🎖️ Home Tiffin Services
              <span
                className="tag"
                style={{
                  fontSize: 9,
                  color: 'var(--gold)',
                  borderColor: 'var(--gold)',
                  padding: '1px 6px',
                  textTransform: 'uppercase',
                }}
              >
                Verified Home Cooks
              </span>
            </h4>
            <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12 }}>
              Home-cooked, hygienic thalis with free delivery inside Cantonment limits.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              {TIFFIN_SERVICES.map((t, idx) => (
                <div
                  key={idx}
                  className={`${styles.card} liquid-glass`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    cursor: 'default',
                    border: '1px solid var(--border2)',
                    background: 'var(--card)',
                    padding: 14,
                    borderRadius: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{t.name}</span>
                      <span
                        className="tag"
                        style={{
                          marginLeft: 8,
                          fontSize: 9,
                          color: 'var(--green)',
                          borderColor: 'var(--green)',
                          padding: '1px 6px',
                        }}
                      >
                        Welfare Vetted
                      </span>
                    </div>
                    <StarRating rating={t.rating} count={t.reviews} />
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                      fontSize: 11,
                      color: 'var(--muted)',
                      borderBottom: '1px solid var(--border2)',
                      paddingBottom: 8,
                    }}
                  >
                    <div style={{ textAlign: 'left' }}>
                      <b>🍴 Menu:</b> {t.menu}
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <b>🏋️ Diet:</b> {t.diet}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 6,
                      fontSize: 11,
                    }}
                  >
                    <div style={{ color: 'var(--gold)', fontWeight: 800 }}>🏷️ Price: {t.price}</div>
                    <div style={{ fontStyle: 'italic', color: 'var(--accent)' }}>{t.special}</div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                    <a
                      href={`tel:+91${t.phone}`}
                      className="bp fluid-press"
                      style={{
                        padding: '8px 10px',
                        fontSize: 12,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      📞 Call {t.phone}
                    </a>
                    <button
                      type="button"
                      className="bp fluid-press"
                      style={{
                        padding: '8px 10px',
                        fontSize: 12,
                        background: 'rgba(34,197,94,0.1)',
                        borderColor: 'var(--green)',
                        color: 'var(--green)',
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                      onClick={() => {
                        const text = encodeURIComponent(
                          `Hi, I'm interested in subscribing to your tiffin service: ${t.name}. I am stationed in the local Cantt area.`
                        );
                        window.open(`https://wa.me/91${t.phone}?text=${text}`, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      💬 WhatsApp
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}
