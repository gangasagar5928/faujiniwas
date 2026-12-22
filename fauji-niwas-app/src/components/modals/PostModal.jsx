import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { COLLECTIONS, STORAGE_KEYS } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import { useFilterStore } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';
import { geocodeAddress, uploadListingImages, createListing, normalizeError } from '../../services/api';
import { getCityTypeAverageRent, isBrokerSubmission } from '../../services/domain';
import { sanitizeListingData, checkRateLimit } from '../../services/security';
import { readJsonStorage, writeJsonStorage, removeStorage } from '../../utils/storage';
import { validateListingForm } from '../../utils/validation';
import { Modal } from '../common';
import { PhoneOtpForm } from '../auth';
import styles from './PostModal.module.css';

const DEFAULT_FORM = {
  name: '',
  area: '',
  city: '',
  price: '',
  type: 'Flat',
  phone: '',
  ownerType: 'civilian',
  furnishing: 'Semi',
  available: '',
  bhk: '1',
  petFriendly: false,
  category: 'Furniture',
  condition: 'Good',
  negotiable: true,
};

export default function PostModal({ onClose }) {
  const { user } = useAuth();
  const listings = useFilterStore((s) => s.listings);
  const showToast = useUiStore((s) => s.showToast);

  const [view, setView] = useState('rentals');
  const [step, setStep] = useState(user ? 1 : 0);
  const [form, setForm] = useState(() => readJsonStorage(STORAGE_KEYS.POST_DRAFT, DEFAULT_FORM));
  const [images, setImages] = useState([]);
  const [visionStatus, setVisionStatus] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && step === 0) setStep(1);
  }, [user, step]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.POST_DRAFT, form);
  }, [form]);

  const avgPrice = getCityTypeAverageRent(listings, form.city, form.type);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    setImages(files);
    if (files.length > 0) {
      const totalSizeMb = (files.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024)).toFixed(1);
      setVisionStatus(
        `📸 ${files.length} photo(s) selected (${totalSizeMb} MB total — auto-compressed on upload)`
      );
    } else {
      setVisionStatus('');
    }
  };

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async () => {
    const validation = validateListingForm(form);
    if (!validation.valid) {
      showToast(validation.message, 'err');
      return;
    }

    const rl = checkRateLimit('listing');
    if (!rl.allowed) {
      showToast(rl.message, 'err');
      return;
    }

    setLoading(true);
    try {
      if (isBrokerSubmission(listings, form.phone, form.ownerType)) {
        throw new Error(
          'Zero-Brokerage Policy: Commercial real estate brokers and agents are strictly prohibited on Fauji Niwas.'
        );
      }

      const geo = await geocodeAddress(form.area, form.city);
      if (!geo.precise) {
        showToast('📍 Could not verify location precision. Using city default.', 'err', 4000);
      }

      const mediaUrls = await uploadListingImages(images, user?.uid || 'anon', ({ index, total, stage }) => {
        showToast(
          stage === 'compress'
            ? `Compressing photo ${index}/${total}...`
            : `Uploading photo ${index}/${total}...`,
          'ok',
          3000
        );
      });

      const collectionName = view === 'market' ? COLLECTIONS.MARKETPLACE : COLLECTIONS.RENTALS;
      const sanitized = sanitizeListingData(form);
      const finalOwnerType = form.ownerType === 'defence' ? 'defence' : 'civilian';

      await createListing({
        collectionName,
        uid: user?.uid,
        payload: {
          ...sanitized,
          ownerType: view === 'market' ? 'individual' : finalOwnerType,
          price: Number(form.price),
          lat: geo.lat,
          lng: geo.lng,
          mediaUrls,
          verified: view === 'market',
        },
      });

      removeStorage(STORAGE_KEYS.POST_DRAFT);
      onClose();
      showToast('🎉 Listing submitted! +50 Fauji Points awarded.', 'ok', 5000);
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={step === 0 ? '🔐 Login to Post' : '📝 Post a Listing'}
      onClose={onClose}
      height="88vh"
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      {step === 0 ? (
        <div>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16 }}>
            Verify your phone number to securely post a listing.
          </p>
          <PhoneOtpForm
            containerId="recaptcha-container"
            allowDevFallback
            submitLabel="Verify & Proceed ✅"
            onSuccess={() => setStep(1)}
          />
        </div>
      ) : (
        <div>
          <div className={styles.viewToggle}>
            <motion.button
              type="button"
              className={view === 'rentals' ? styles.activeTab : ''}
              onClick={() => setView('rentals')}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              🏠 Rental
            </motion.button>
            <motion.button
              type="button"
              className={view === 'market' ? styles.activeTab : ''}
              onClick={() => setView('market')}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              🛒 Marketplace
            </motion.button>
          </div>

          <div className={styles.uploadArea}>
            <label className={styles.uploadBox}>
              <input type="file" multiple accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
              <div className={styles.uploadIco}>📸</div>
              <div className={styles.uploadLabel}>
                {images.length > 0 ? `${images.length} Photos Selected` : 'Add Property Photos'}
              </div>
              <div className={styles.uploadSub}>Click to browse (Auto-Compressed)</div>
            </label>
            {images.length > 0 && (
              <motion.button
                type="button"
                className={styles.clearPhotos}
                onClick={() => {
                  setImages([]);
                  setVisionStatus('');
                }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              >
                ✕ Clear All
              </motion.button>
            )}
          </div>

          {visionStatus && (
            <div
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border2)',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '11px',
                color: visionStatus.startsWith('✅') ? 'var(--green)' : 'var(--accent)',
                marginBottom: '12px',
                lineHeight: '1.4',
              }}
            >
              {visionStatus}
            </div>
          )}

          <input
            className="fi"
            placeholder={view === 'market' ? 'Item name *' : 'Listing title *'}
            value={form.name}
            onChange={(e) => setField('name', e.target.value)}
          />
          <div className={styles.row2}>
            <input
              className="fi"
              placeholder="Area / Locality *"
              value={form.area}
              onChange={(e) => setField('area', e.target.value)}
            />
            <input
              className="fi"
              placeholder="City / Cantt *"
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
            />
          </div>
          <div className={styles.row2} style={{ marginBottom: view === 'rentals' && avgPrice ? 0 : 12 }}>
            <input
              className="fi"
              type="number"
              placeholder={view === 'market' ? 'Price ₹ *' : 'Monthly Rent ₹ *'}
              value={form.price}
              onChange={(e) => setField('price', e.target.value)}
              style={{ marginBottom: 0 }}
            />
            {view === 'rentals' ? (
              <select
                className="fi"
                value={form.type}
                onChange={(e) => setField('type', e.target.value)}
                style={{ marginBottom: 0 }}
              >
                {['Flat', 'Room', 'Villa', 'PG', 'House'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            ) : (
              <select
                className="fi"
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
                style={{ marginBottom: 0 }}
              >
                {['Furniture', 'Electronics', 'Vehicles', 'Household', 'Kit/Gear', 'Other'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </div>

          {view === 'rentals' && avgPrice && (
            <div style={{ fontSize: 11, color: 'var(--accent)', marginBottom: 12, marginTop: 4, display: 'flex', gap: 4, alignItems: 'center' }}>
              ✨ AI Suggestion: Market average in {form.city} is ₹{avgPrice.toLocaleString('en-IN')}{' '}
              {form.price && Number(form.price) > avgPrice && (
                <span style={{ color: 'var(--red)' }}>(Yours is higher)</span>
              )}
            </div>
          )}

          {view === 'rentals' && (
            <>
              <div className={styles.row2}>
                <select className="fi" value={form.furnishing} onChange={(e) => setField('furnishing', e.target.value)}>
                  <option>Semi</option>
                  <option>Fully</option>
                  <option>Unfurnished</option>
                </select>
                <select className="fi" value={form.ownerType} onChange={(e) => setField('ownerType', e.target.value)}>
                  <option value="civilian">👤 Civilian Owner</option>
                  <option value="defence">🎖️ Defence Personnel</option>
                </select>
              </div>
              <div className={styles.row2}>
                <select className="fi" value={form.bhk} onChange={(e) => setField('bhk', e.target.value)}>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3+">3+ BHK</option>
                </select>
                <select
                  className="fi"
                  value={form.petFriendly ? 'yes' : 'no'}
                  onChange={(e) => setField('petFriendly', e.target.value === 'yes')}
                >
                  <option value="no">🚫 No Pets</option>
                  <option value="yes">🐶 Pet Friendly</option>
                </select>
              </div>
            </>
          )}

          {view === 'market' && (
            <div className={styles.row2}>
              <select className="fi" value={form.condition} onChange={(e) => setField('condition', e.target.value)}>
                <option>New</option>
                <option>Good</option>
                <option>Used</option>
              </select>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, flex: 1, paddingLeft: 4 }}>
                <input
                  type="checkbox"
                  checked={form.negotiable}
                  onChange={(e) => setField('negotiable', e.target.checked)}
                />
                <label>Negotiable</label>
              </div>
            </div>
          )}

          <input
            className="fi"
            type="tel"
            placeholder="WhatsApp Number *"
            value={form.phone}
            onChange={(e) => setField('phone', e.target.value)}
          />
          {view === 'rentals' && (
            <input
              className="fi"
              type="date"
              placeholder="Available from"
              value={form.available}
              onChange={(e) => setField('available', e.target.value)}
            />
          )}
          <motion.button
            type="button"
            className="bp liquid-glass-chip fluid-press"
            onClick={handleSubmit}
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            {loading ? 'Submitting…' : view === 'market' ? 'Post Item Now 🚀' : 'Submit for Review ✅'}
          </motion.button>
          <p style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>
            {view === 'market' ? 'Classifieds are live instantly.' : 'Listings go live after admin verification.'}
          </p>
        </div>
      )}
    </Modal>
  );
}
