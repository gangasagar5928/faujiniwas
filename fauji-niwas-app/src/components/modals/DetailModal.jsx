import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { useFilterStore } from '../../store/filterStore';
import { useUserStore } from '../../store/userStore';
import { useUiStore } from '../../store/uiStore';
import { useAuth } from '../../hooks/useAuth';
import { ARMY_SCHOOLS, MILITARY_HOSPITALS, CANTEENS, SSB_DORMS } from '../../data';
import { subscribeListingReviews, addListingReview, normalizeError, fetchDrivingRoute } from '../../services/api';
import {
  evaluateHraArbitrage,
  getHraPriceBracket,
  findNearestFacility,
  findSimilarListings,
  evaluateCityPriceStats,
  calculateListingReputation,
  generateNeighborhoodInsight,
  toValidLatLng,
  buildGoogleMapsDirUrl,
  buildGoogleMapsEmbedUrl,
} from '../../services/domain';
import { sanitizeText } from '../../services/security';
import { getFallbackPhotos, formatRelativeAge, parsePrice } from '../../utils/format';
import styles from './DetailModal.module.css';

export default function DetailModal({ id, onClose }) {
  const listings = useFilterStore((s) => s.listings);
  const { user, isAdmin } = useAuth();
  const showToast = useUiStore((s) => s.showToast);
  const openDetail = useUiStore((s) => s.openDetail);
  const openFood = useUiStore((s) => s.openFood);
  const openChat = useUiStore((s) => s.openChat);
  const openReport = useUiStore((s) => s.openReport);
  const openPost = useUiStore((s) => s.openPost);
  const setActiveRoute = useUiStore((s) => s.setActiveRoute);

  const [imgIdx, setImgIdx] = useState(0);
  const carRef = useRef(null);
  const [reviews, setReviews] = useState([]);
  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [fallbackPitch, setFallbackPitch] = useState(null);
  const [routeModal, setRouteModal] = useState(null);

  const addSeen = useUserStore((s) => s.addSeen);
  const addContacted = useUserStore((s) => s.addContacted);
  const rank = useUserStore((s) => s.rank);
  const comparison = useUserStore((s) => s.comparison) || [];
  const toggleComparison = useUserStore((s) => s.toggleComparison);

  const isComparing = comparison.includes(id);
  const currentListing =
    (listings || []).find((l) => l.id === id) ||
    (SSB_DORMS || []).find((d) => d.id === id) ||
    (fallbackPitch?.id === id ? fallbackPitch : null);

  useEffect(() => {
    const existsInMemory =
      (listings || []).some((l) => l.id === id) ||
      (SSB_DORMS || []).some((d) => d.id === id);
    if (!id || existsInMemory) return;

    let cancelled = false;
    import('../../data/pitchListings.js')
      .then((mod) => {
        if (cancelled) return;
        const hit = (mod.PITCH_LISTINGS || []).find((p) => p.id === id) || null;
        if (hit) setFallbackPitch(hit);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, listings]);

  const isMarketItem =
    currentListing?._collection === 'market' ||
    currentListing?._collection === COLLECTIONS.MARKETPLACE;
  const reviewRoot = isMarketItem ? COLLECTIONS.MARKETPLACE : COLLECTIONS.RENTALS;

  useLayoutEffect(() => {
    setImgIdx(0);
    setRouteModal(null);
    const content = document.getElementById('detail-content');
    if (content) content.scrollTop = 0;
    if (carRef.current) carRef.current.scrollLeft = 0;
  }, [id]);

  useEffect(() => {
    if (!id) return;
    addSeen(id);
    const unsub = subscribeListingReviews(reviewRoot, id, setReviews, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => unsub();
  }, [id, addSeen, reviewRoot, showToast]);

  const submitReview = async () => {
    if (!user) return showToast('Login to review', 'err');
    if (!revText.trim()) return showToast('Write a comment', 'err');
    setSubmittingRev(true);
    try {
      await addListingReview({
        collectionRoot: reviewRoot,
        listingId: id,
        uid: user.uid,
        userName: user.displayName || user.phoneNumber || 'Anonymous',
        rating: revRating,
        text: sanitizeText(revText, 800),
      });
      setRevText('');
      setRevRating(5);
      showToast('Review added! ⭐', 'ok');
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setSubmittingRev(false);
    }
  };

  if (!currentListing) return null;

  const r = currentListing;
  const displayName = r.name || r.title || 'Untitled Listing';
  const fallbackGallery = getFallbackPhotos(r.createdAt);
  const images = r.mediaUrls?.length >= 1 ? r.mediaUrls : fallbackGallery;
  const price = parsePrice(r.price);
  const { color: hraColor, label: hraText } = getHraPriceBracket(price);
  const postedTxt = formatRelativeAge(r.createdAt);

  const similar = findSimilarListings(listings, r, 3);
  const arbResult = evaluateHraArbitrage(price, rank);
  const { cityAvg, isOutlier: isPriceOutlier } = evaluateCityPriceStats(listings, r);
  const { isCommandRecommended } = calculateListingReputation(r);

  const nearestSchool = findNearestFacility(ARMY_SCHOOLS, r.lat, r.lng);
  const nearestHosp = findNearestFacility(MILITARY_HOSPITALS, r.lat, r.lng);
  const nearestCanteen = findNearestFacility(CANTEENS, r.lat, r.lng);
  const closestFacility =
    [nearestCanteen, nearestHosp, nearestSchool]
      .filter((f) => f && Number.isFinite(Number(f.dist)))
      .sort((a, b) => Number(a.dist) - Number(b.dist))[0] || null;
  const aiInsight = generateNeighborhoodInsight(r, { nearestSchool, nearestHosp });

  const openFacilityRoute = ({ icon = '🧭', label, name, destCoords, straightDistKm }) => {
    const dest = destCoords ? toValidLatLng(destCoords[0], destCoords[1]) : null;
    if (!dest) {
      showToast('Exact facility coordinates are unavailable for routing.', 'err');
      return;
    }
    const origin = toValidLatLng(r.lat, r.lng);
    const embedUrl = buildGoogleMapsEmbedUrl(origin, dest);
    const mapsUrl = buildGoogleMapsDirUrl(origin, dest);
    const parsedDist = Number(straightDistKm);
    const fallbackMins = Number.isFinite(parsedDist) ? Math.max(1, Math.round(parsedDist * 3)) : null;

    setRouteModal({
      icon,
      label,
      toLabel: name || label,
      fromLabel: displayName,
      origin,
      dest,
      straightDistKm: Number.isFinite(parsedDist) ? parsedDist.toFixed(1) : null,
      roadDistKm: null,
      roadMins: fallbackMins,
      roadCoords: null,
      loadingRoute: Boolean(origin),
      iframeReady: false,
      embedUrl,
      mapsUrl,
    });

    if (origin) {
      fetchDrivingRoute(origin, dest).then((road) => {
        if (!road) {
          setRouteModal((prev) => (prev ? { ...prev, loadingRoute: false } : null));
          return;
        }
        setRouteModal((prev) =>
          prev && prev.dest[0] === dest[0] && prev.dest[1] === dest[1]
            ? {
                ...prev,
                roadDistKm: road.distanceKm,
                roadMins: road.durationMins,
                roadCoords: road.coordinates,
                loadingRoute: false,
              }
            : prev
        );
      });
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Helmet>
        <title>{displayName} - Fauji Niwas</title>
        <meta property="og:title" content={`${displayName} in ${r.city}`} />
        <meta
          property="og:description"
          content={`📍 ${r.area}, ${r.city} • ₹${price.toLocaleString('en-IN')}${isMarketItem ? '' : '/month'}`}
        />
        {images[0] && <meta property="og:image" content={images[0]} />}
        <meta property="og:url" content={`${window.location.origin}/app?listing=${r.id}`} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': isMarketItem ? 'Product' : 'RealEstateListing',
            name: displayName,
            description: `📍 ${r.area}, ${r.city} • ₹${price.toLocaleString('en-IN')}${isMarketItem ? '' : '/month'}`,
            image: images[0] || 'https://faujiniwas.web.app/og-image.jpg',
            url: `${window.location.origin}/app?listing=${r.id}`,
            offers: { '@type': 'Offer', priceCurrency: 'INR', price },
          })}
        </script>
      </Helmet>

      <div className="mc glass-tactical" style={{ display: 'flex', flexDirection: 'column', height: '88vh' }}>
        <div className={styles.content} id="detail-content" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <div className={styles.carWrap}>
            <div
              className={styles.car}
              ref={carRef}
              onScroll={(e) => setImgIdx(Math.round(e.target.scrollLeft / e.target.clientWidth))}
            >
              {images.map((u, i) => (
                <img
                  key={i}
                  src={u}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding={i === 0 ? 'sync' : 'async'}
                  crossOrigin="anonymous"
                  alt={`${r.name} photo ${i + 1}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = fallbackGallery[0];
                  }}
                />
              ))}
            </div>
            <div className={styles.carBadge}>
              {imgIdx + 1}/{images.length} 📷
            </div>
            <div className={styles.dots}>
              {images.map((_, i) => (
                <div key={i} className={i === imgIdx ? `${styles.dot} ${styles.dotOn}` : styles.dot} />
              ))}
            </div>
          </div>

          <div className={styles.body}>
            <div className={styles.actionStrip}>
              <button
                type="button"
                className={styles.shareBtn}
                onClick={async () => {
                  const url = `${window.location.origin}/app?listing=${r.id}`;
                  if (navigator.share) {
                    try {
                      await navigator.share({ title: displayName, url });
                    } catch {
                      navigator.clipboard?.writeText(url);
                      showToast('Link copied!', 'ok');
                    }
                  } else {
                    navigator.clipboard?.writeText(url);
                    showToast('Link copied!', 'ok');
                  }
                }}
              >
                🔗 Share
              </button>
              <button
                type="button"
                className={styles.reportBtn}
                style={
                  isComparing
                    ? { color: '#14b8a6', borderColor: '#14b8a6', background: 'rgba(20,184,166,0.1)' }
                    : {}
                }
                onClick={() => {
                  toggleComparison(r.id);
                  if (isComparing) {
                    showToast('Removed from comparison list.', 'ok');
                  } else if (comparison.length >= 1) {
                    showToast('2 listings selected for comparison! 🔁', 'ok', 5000);
                  } else {
                    showToast('Added to compare (1/2) — select one more.', 'ok');
                  }
                }}
              >
                {isComparing ? '🗸 Comparing' : '🔁 Compare'}
              </button>
              <button
                type="button"
                className={styles.reportBtn}
                onClick={() => {
                  if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    const speechText = `${displayName}. Rent is ${price ? price.toLocaleString() : ''} rupees per month. Located at ${r.area}, ${r.city}. ${r.bhk ? `${r.bhk} BHK.` : ''} ${r.furnishing ? `${r.furnishing} furnishings.` : ''}`;
                    const msg = new SpeechSynthesisUtterance(speechText);
                    msg.lang = 'en-IN';
                    msg.rate = 1.0;
                    window.speechSynthesis.speak(msg);
                    showToast('Reading listing details...', 'ok');
                  } else {
                    showToast('Voice speech not supported', 'err');
                  }
                }}
              >
                🗣️ Listen
              </button>
              <button
                type="button"
                className={styles.reportBtn}
                onClick={() => openChat({ listingId: r.id, recipientId: r.uid, name: displayName })}
              >
                💬 Chat
              </button>
              <button
                type="button"
                className={styles.reportBtn}
                style={{ color: 'var(--gold)', borderColor: 'rgba(255,215,0,0.3)', background: 'rgba(255,215,0,0.06)' }}
                onClick={() => setShowPremiumModal(true)}
              >
                ⭐ Premium
              </button>
              <button
                type="button"
                className={styles.reportBtn}
                onClick={() => {
                  onClose();
                  openReport(r.id);
                }}
              >
                🚩 Report
              </button>
            </div>

            <div className={styles.nameRow}>
              <div>
                <h2 className={styles.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {displayName}
                  {isCommandRecommended && (
                    <span
                      className="badge-verified-pulse"
                      style={{
                        background: 'linear-gradient(135deg, var(--gold), #ff9933)',
                        color: '#000',
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        boxShadow: '0 0 10px rgba(255, 215, 0, 0.4)',
                        border: '1px solid var(--gold)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      🎖️ Command Recommended
                    </span>
                  )}
                </h2>
                <div className={styles.loc}>
                  📍 {r.area}, {r.city}
                </div>
              </div>
              <div className={styles.priceCol}>
                <div className={styles.price}>₹{price.toLocaleString('en-IN')}</div>
                <div className={styles.perMonth}>{isMarketItem ? 'one-time' : '/month'}</div>
              </div>
            </div>

            <div className={styles.trustStrip}>
              <div className={styles.trustItem}>
                {r.verified ? (
                  <>
                    <span>✅</span>
                    <div>
                      <div className={`${styles.trustTitle} badge-verified-pulse`} style={{ color: '#22c55e', padding: '2px 6px', borderRadius: 4 }}>
                        Verified
                      </div>
                      <div className={styles.trustSub}>ID-checked</div>
                    </div>
                  </>
                ) : (
                  <>
                    <span>⏳</span>
                    <div>
                      <div className={styles.trustTitle} style={{ color: '#f4c542' }}>
                        Under Review
                      </div>
                      <div className={styles.trustSub}>
                        Pending{' '}
                        {isAdmin && (
                          <button
                            type="button"
                            style={{ background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 4, padding: '2px 8px', cursor: 'pointer', fontSize: 10, marginLeft: 4 }}
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await updateDoc(doc(db, reviewRoot, r.id), { verified: true });
                                showToast('Verified! ✅', 'ok');
                              } catch (err) {
                                showToast(normalizeError(err).userMessage, 'err');
                              }
                            }}
                          >
                            Verify ✅
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className={styles.trustDiv} />
              <div className={styles.trustItem}>
                <div>
                  <div className={styles.trustTitle}>🕒 {postedTxt}</div>
                  <div className={styles.trustSub}>Listed</div>
                </div>
              </div>
              <div className={styles.trustDiv} />
              <div className={styles.trustItem}>
                <div>
                  <div className={styles.trustTitle} style={{ color: r.ownerType === 'defence' ? 'var(--gold)' : 'var(--text)' }}>
                    {r.ownerType === 'defence' ? '🎖️ Fauji Owner' : r.ownerType === 'civilian' ? '👤 Civilian' : '🏢 Broker'}
                  </div>
                  <div className={styles.trustSub}>{r.ownerType === 'broker' ? 'Agent fees' : 'No broker fee'}</div>
                </div>
              </div>
            </div>

            {r.verified && (
              <div
                className="glass-tactical"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(34, 197, 94, 0.25)',
                  background: 'rgba(34, 197, 94, 0.04)',
                  marginBottom: '14px',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                }}
              >
                <span style={{ fontSize: '14px' }}>🛡️</span>
                <div>
                  <span style={{ color: '#22c55e', fontWeight: 'bold' }}>Verified Title &amp; Rent Escrow:</span>{' '}
                  <span style={{ color: 'var(--text)' }}>Land ownership checked &amp; security deposit protected.</span>
                </div>
              </div>
            )}

            {isPriceOutlier && (
              <div
                style={{
                  background: 'rgba(244, 63, 94, 0.06)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  borderRadius: '10px',
                  padding: '12px',
                  marginBottom: '14px',
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '20px' }}>⚠️</span>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--red)' }}>
                    AI Security Alert: Price Outlier
                  </div>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px', lineHeight: '1.4' }}>
                    This listing&apos;s price deviates significantly from the average rent of ₹
                    {Math.round(cityAvg).toLocaleString('en-IN')}/mo in {r.city}. Verify credentials before deposits.
                  </p>
                </div>
              </div>
            )}

            <div className={`${styles.arbCard} bg-mesh`}>
              <div className={styles.arbRow}>
                <div className={styles.arbLabel}>HRA Value Index ({rank})</div>
                <div
                  className={styles.arbScore}
                  style={{ color: arbResult.color, background: `${arbResult.color}15`, border: `1px solid ${arbResult.color}30` }}
                >
                  {arbResult.label}
                </div>
              </div>
              <div style={{ margin: '10px 0 6px', background: 'var(--border)', borderRadius: 999, height: 6, overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    borderRadius: 999,
                    width: `${arbResult.pct.toFixed(0)}%`,
                    background: arbResult.color,
                    transition: 'width 0.8s cubic-bezier(0.34,1.22,0.64,1)',
                    boxShadow: `0 0 8px ${arbResult.color}88`,
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginBottom: 8 }}>
                <span>₹0</span>
                <span style={{ color: arbResult.color, fontWeight: 700 }}>
                  {Math.round(arbResult.pct)}% of ₹{arbResult.userHra.toLocaleString('en-IN')} HRA
                </span>
                <span>100%+</span>
              </div>
              <p className={styles.arbSub}>{arbResult.text}</p>

              <div className="glass-tactical" style={{ marginTop: 14, padding: 12, borderRadius: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="live-dot" />
                  Cantonment Commute Proximity
                </div>
                <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 6, scrollbarWidth: 'none' }}>
                  {[
                    { icon: '🏪', label: 'URC/CSD', dist: nearestCanteen ? nearestCanteen.dist : '—', name: nearestCanteen?.name, raw: nearestCanteen },
                    { icon: '🏥', label: 'MH/Hosp', dist: nearestHosp ? nearestHosp.dist : '—', name: nearestHosp?.name, raw: nearestHosp },
                    { icon: '🏫', label: 'APS/KV', dist: nearestSchool ? nearestSchool.dist : '—', name: nearestSchool?.name, raw: nearestSchool },
                  ].map(({ icon, label, dist, name, raw }) => {
                    const destCoords = toValidLatLng(raw?.lat, raw?.lng);

                    return (
                      <button
                        type="button"
                        key={label}
                        className="hover-scan"
                        onClick={() =>
                          openFacilityRoute({
                            icon,
                            label,
                            name,
                            destCoords,
                            straightDistKm: dist,
                          })
                        }
                        style={{
                          flex: '0 0 auto',
                          textAlign: 'left',
                          background: 'var(--card2)',
                          border: '1px solid var(--border)',
                          borderRadius: 10,
                          padding: '10px 14px',
                          minWidth: 110,
                          cursor: destCoords ? 'pointer' : 'default',
                          display: 'block',
                        }}
                      >
                        <div style={{ fontSize: 22 }}>{icon}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: 'var(--text)' }}>{label}</div>
                        <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 800, marginTop: 2 }}>{dist} km</div>
                        <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 2, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={name}>
                          {name || 'Searching...'}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(255,153,51,0.05)', borderRadius: 8, fontSize: 11, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14 }}>📍</span>
                  <span>
                    Fastest route:{' '}
                    {closestFacility
                      ? `${Math.max(1, Math.round(Number(closestFacility.dist) * 3))} mins by vehicle to ${closestFacility.name}`
                      : '—'}
                    . Tap any card above for directions.
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.aiCard}>
              <div className={styles.aiIcon}>🤖</div>
              <div className={styles.aiText}>
                <strong>AI Neighborhood Insight</strong>
                {aiInsight}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <div style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
                <div style={{ fontSize: 18, marginBottom: 4 }}>🏠</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{r.bhk || '1'} BHK</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Configuration</div>
              </div>
              <div style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
                <div style={{ fontSize: 18, marginBottom: 4 }}>{r.petFriendly ? '🐶' : '🚫'}</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{r.petFriendly ? 'Pet Friendly' : 'No Pets'}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Policy</div>
              </div>
              {r.furnishing && (
                <div style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 18, marginBottom: 4 }}>🛌</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{r.furnishing}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>Furnishing</div>
                </div>
              )}
            </div>

            <div className={styles.specs}>
              {[
                ['Type', r.type?.toUpperCase() || '—'],
                ['Area', r.sqft ? `${r.sqft} ft²` : '~900 ft²'],
                ['Floor', `Floor ${r.floor || 'G'}`],
              ].map(([k, v]) => (
                <div key={k} className={styles.spec}>
                  <strong>{v}</strong>
                  {k}
                </div>
              ))}
            </div>

            <div className={styles.tags}>
              <span className="tag" style={{ fontSize: 12, padding: '5px 12px', borderColor: hraColor, color: hraColor }}>
                {hraText}
              </span>
              {r.available && (
                <span className="tag" style={{ fontSize: 12, padding: '5px 12px', color: '#60a5fa', borderColor: '#60a5fa' }}>
                  📅 From {r.available}
                </span>
              )}
            </div>

            <button
              type="button"
              className={styles.wideBtn}
              style={{ color: 'var(--accent)', borderColor: 'rgba(255,153,51,.3)', background: 'rgba(255,153,51,.08)' }}
              onClick={() => openFood(r.city)}
            >
              🍽️ Nearby Mess &amp; Hotels in {r.city}
            </button>
            {(() => {
              const dest = toValidLatLng(closestFacility?.lat, closestFacility?.lng);
              return (
                <button
                  type="button"
                  className={styles.wideBtn}
                  style={{
                    color: '#14b8a6',
                    borderColor: 'rgba(20,184,166,.3)',
                    background: 'rgba(20,184,166,.07)',
                    display: 'block',
                    width: '100%',
                    textAlign: 'center',
                    cursor: 'pointer',
                  }}
                  onClick={() =>
                    openFacilityRoute({
                      icon: '🧭',
                      label: closestFacility?.type || 'Nearest Facility',
                      name: closestFacility?.name || 'Nearest Defence Facility',
                      destCoords: dest,
                      straightDistKm: closestFacility?.dist,
                    })
                  }
                >
                  📍 Commute Navigator
                </button>
              );
            })()}

            <div style={{ marginTop: 30, borderTop: '1px solid var(--border2)', paddingTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>User Reviews ({reviews.length})</h3>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--gold)' }}>
                  ⭐{' '}
                  {reviews.length > 0
                    ? (reviews.reduce((acc, rv) => acc + (Number(rv.rating) || 0), 0) / reviews.length).toFixed(1)
                    : '—'}
                </div>
              </div>

              {user ? (
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 12, padding: 16, marginBottom: 20 }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRevRating(s)}
                        style={{ fontSize: 20, background: 'none', border: 'none', cursor: 'pointer', opacity: revRating >= s ? 1 : 0.3 }}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="fi"
                    placeholder="Share your experience (e.g., area safety, owner behavior)..."
                    value={revText}
                    onChange={(e) => setRevText(e.target.value)}
                    style={{ height: 80, resize: 'none' }}
                  />
                  <button
                    type="button"
                    className="bp"
                    onClick={submitReview}
                    disabled={submittingRev}
                    style={{ marginTop: 8, width: 'auto', padding: '10px 20px' }}
                  >
                    {submittingRev ? 'Posting...' : 'Post Review'}
                  </button>
                </div>
              ) : (
                <div style={{ background: 'rgba(0,0,0,0.03)', borderRadius: 10, padding: 12, fontSize: 13, color: 'var(--muted)', textAlign: 'center', marginBottom: 20 }}>
                  🔐 Login to share your feedback.
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {reviews.map((rv) => (
                  <div key={rv.id} style={{ borderBottom: '1px solid var(--border2)', paddingBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{rv.userName}</div>
                      <div style={{ fontSize: 12, color: 'var(--gold)' }}>{'★'.repeat(rv.rating)}</div>
                    </div>
                    <div style={{ fontSize: 14, lineHeight: 1.4, color: 'var(--text2)' }}>{rv.text}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                      {new Date(rv.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
                {reviews.length === 0 && (
                  <p style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
                    No reviews yet. Be the first!
                  </p>
                )}
              </div>
            </div>

            {similar.length > 0 && (
              <div className={styles.similarWrap}>
                <p className={styles.similarTitle}>🔁 Similar in {r.city}</p>
                {similar.map((s) => (
                  <div
                    key={s.id}
                    className={styles.similarCard}
                    onClick={() => {
                      openDetail(s.id);
                      document.getElementById('detail-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <img src={s.mediaUrls?.[0] || fallbackGallery[0]} loading="lazy" alt={s.name} />
                    <div>
                      <div className={styles.similarName}>{s.name}</div>
                      <div className={styles.similarLoc}>📍 {s.area}</div>
                      <div className={styles.similarPrice} style={{ color: getHraPriceBracket(s.price).color }}>
                        ₹{parsePrice(s.price).toLocaleString('en-IN')}/mo
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={styles.footer}>
          {!user ? (
            <button
              type="button"
              className="bp"
              onClick={() => {
                onClose();
                openPost();
              }}
            >
              🔐 Login to Reveal Contact
            </button>
          ) : r.phone || r.whatsapp ? (
            <div className={styles.contactGrid}>
              <button
                type="button"
                className={styles.chatPrimary}
                onClick={() => openChat({ listingId: r.id, recipientId: r.uid, name: r.name })}
              >
                💬 Message Owner
              </button>
              <a
                href={`tel:+91${String(r.phone || r.whatsapp).replace(/\D/g, '').slice(-10)}`}
                className={styles.callBtn}
                onClick={() => addContacted(r.id)}
              >
                📞 Call Owner
              </a>
              <a
                href={`https://wa.me/91${String(r.phone || r.whatsapp).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi, I saw your listing on Fauji Niwas — ${r.name}`)}`}
                target="_blank"
                rel="noreferrer"
                className={styles.waBtn}
                onClick={() => addContacted(r.id)}
              >
                💬 WhatsApp
              </a>
            </div>
          ) : (
            <div className={styles.noContact}>📵 Contact not provided yet.</div>
          )}
        </div>

        <button type="button" className={styles.closeBtn} onClick={onClose}>
          ✕
        </button>

        {routeModal && (
          <div
            className="modal-backdrop"
            style={{ zIndex: 100000, background: 'rgba(0,0,0,0.78)' }}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) setRouteModal(null);
            }}
          >
            <div
              className="mc glass-tactical"
              style={{
                maxWidth: 680,
                width: '94%',
                padding: 0,
                borderRadius: 18,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: '90vh',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  padding: '14px 16px',
                  borderBottom: '1px solid var(--border2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {routeModal.icon} Google Maps Route &amp; Distance
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                    {routeModal.fromLabel} → {routeModal.toLabel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRouteModal(null)}
                  aria-label="Close Google Maps popup"
                  style={{
                    background: 'var(--card2)',
                    border: '1px solid var(--border2)',
                    color: 'var(--text)',
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    cursor: 'pointer',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              </div>

              <div
                style={{
                  padding: '10px 16px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 10,
                  background: 'rgba(20,184,166,0.08)',
                  borderBottom: '1px solid var(--border2)',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span style={{ color: '#14b8a6' }}>
                  🛣️ Road Distance:{' '}
                  {routeModal.roadDistKm
                    ? `${routeModal.roadDistKm} km`
                    : routeModal.loadingRoute
                      ? 'Calculating...'
                      : routeModal.straightDistKm
                        ? `~${routeModal.straightDistKm} km (direct)`
                        : '—'}
                </span>
                {routeModal.roadMins != null && (
                  <span style={{ color: 'var(--accent)' }}>
                    ⏱️ Est. Drive: ~{routeModal.roadMins} min{routeModal.roadMins === 1 ? '' : 's'}
                  </span>
                )}
                {routeModal.straightDistKm && routeModal.roadDistKm && (
                  <span style={{ color: 'var(--muted)', fontWeight: 600 }}>
                    (Air distance: {routeModal.straightDistKm} km)
                  </span>
                )}
              </div>

              <div style={{ position: 'relative', width: '100%', height: '380px', maxHeight: '55vh', background: '#0f172a' }}>
                {!routeModal.iframeReady && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#cbd5e1',
                      fontSize: 13,
                      fontWeight: 600,
                      pointerEvents: 'none',
                    }}
                  >
                    Loading Google Maps route...
                  </div>
                )}
                <iframe
                  title={`Route to ${routeModal.toLabel}`}
                  src={routeModal.embedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0, display: 'block' }}
                  loading="eager"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  onLoad={() => setRouteModal((prev) => (prev ? { ...prev, iframeReady: true } : null))}
                />
              </div>

              <div
                style={{
                  padding: '12px 16px',
                  borderTop: '1px solid var(--border2)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  justifyContent: 'space-between',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveRoute({
                      from: routeModal.origin || routeModal.dest,
                      to: routeModal.dest,
                      fromLabel: routeModal.fromLabel,
                      toLabel: routeModal.toLabel,
                      distKm: routeModal.roadDistKm || routeModal.straightDistKm,
                      roadMins: routeModal.roadMins,
                      roadCoords: routeModal.roadCoords,
                    });
                    setRouteModal(null);
                    showToast(`Showing route to ${routeModal.toLabel} on Portal Map 🧭`, 'ok');
                    onClose();
                  }}
                  style={{
                    flex: '1 1 180px',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(245,158,11,0.4)',
                    background: 'rgba(245,158,11,0.12)',
                    color: '#f59e0b',
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  🗺️ Show Path on Portal Map
                </button>
                <a
                  href={routeModal.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: '1 1 180px',
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #059669, #10b981)',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    textAlign: 'center',
                    textDecoration: 'none',
                  }}
                >
                  ↗ Open Full Google Maps
                </a>
              </div>
            </div>
          </div>
        )}

        {showPremiumModal && (
          <div
            className="modal-backdrop"
            style={{ zIndex: 99999, background: 'rgba(0,0,0,0.85)' }}
            onClick={() => setShowPremiumModal(false)}
          >
            <div
              className="mc glass-tactical"
              style={{
                maxWidth: 440,
                width: '90%',
                padding: 24,
                borderRadius: 18,
                border: '1px solid var(--gold)',
                background: 'rgba(10,15,30,0.98)',
                boxShadow: '0 0 25px rgba(255,215,0,0.2)',
                textAlign: 'center',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ fontSize: 32, marginBottom: 12 }}>🎖️</div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                Fauji Premium Suite
              </h3>
              <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 18 }}>
                Exclusively designed for defence personnel &amp; verified civilian hosts.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left', marginBottom: 20 }}>
                {[
                  ['⚡', '24-Hour Early Access', 'View high-demand cantonment accommodations before they go public.'],
                  ['📑', 'Verified Title Deeds', 'Instantly view audited registry proof logs from official land registries.'],
                  ['⚖️', 'Legal Break-Clause Lease Drafts', 'Standard templates pre-loaded with the Indian military sudden-vacate clause.'],
                  ['📞', 'Military Helpline Support', 'Get direct support for outliving allowance verification or disputes.'],
                ].map(([ico, ttl, desc]) => (
                  <div key={ttl} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 14 }}>{ico}</span>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 'bold', color: '#fff' }}>{ttl}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="bp"
                  style={{ width: '100%', background: 'linear-gradient(135deg, var(--gold), #f59e0b)', color: '#000', fontWeight: 'bold', padding: 12 }}
                  onClick={() => {
                    setShowPremiumModal(false);
                    showToast('Premium upgrade processing! 🎖️', 'ok');
                  }}
                >
                  Upgrade for ₹199 / Month
                </button>
                <button
                  type="button"
                  className="fb"
                  style={{ width: '100%', padding: 10, color: 'var(--muted)', fontSize: 11, border: '1px solid var(--border2)' }}
                  onClick={() => {
                    setShowPremiumModal(false);
                    showToast('Verification upload triggered in Profile! 🎖️', 'ok');
                  }}
                >
                  Claim Free (Active Duty / Veterans)
                </button>
              </div>

              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: 11, marginTop: 14, cursor: 'pointer' }}
                onClick={() => setShowPremiumModal(false)}
              >
                Close window
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
