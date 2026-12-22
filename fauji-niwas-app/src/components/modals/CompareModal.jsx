import { motion } from 'framer-motion';
import { useFilterStore } from '../../store/filterStore';
import { useUserStore } from '../../store/userStore';
import { useUiStore } from '../../store/uiStore';
import { parsePrice, getFallbackPhoto } from '../../utils/format';
import { Modal } from '../common';
import styles from './ProfileModal.module.css';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

function CompareRow({ label, v1, v2, better = null }) {
  return (
    <motion.div style={{ display: 'flex', borderBottom: '1px solid var(--border2)', padding: '10px 0' }} {...springTap}>
      <div style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: better === 1 ? 700 : 400, color: better === 1 ? 'var(--accent)' : 'inherit' }}>
        {v1}
      </div>
      <div style={{ width: 80, textAlign: 'center', fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: better === 2 ? 700 : 400, color: better === 2 ? 'var(--accent)' : 'inherit' }}>
        {v2}
      </div>
    </motion.div>
  );
}

export default function CompareModal({ onClose }) {
  const listings = useFilterStore((s) => s.listings);
  const comparisonIds = useUserStore((s) => s.comparison) || [];
  const openDetail = useUiStore((s) => s.openDetail);

  const selectedListings = comparisonIds
    .map((id) => listings.find((l) => l.id === id))
    .filter(Boolean);

  if (selectedListings.length < 2) {
    return (
      <Modal
        title="🔁 Comparison"
        onClose={onClose}
        maxWidth={400}
        containerStyle={{ textAlign: 'center' }}
        headerClassName={styles.header}
        closeBtnClassName={styles.closeBtn}
        bodyClassName={styles.body}
      >
        <p style={{ marginBottom: 20 }}>Please select two properties to compare.</p>
        <button type="button" className="bp" onClick={onClose}>
          Continue Browsing
        </button>
      </Modal>
    );
  }

  const [l1, l2] = selectedListings;
  const p1 = parsePrice(l1.price);
  const p2 = parsePrice(l2.price);
  const s1 = Number.parseInt(l1.sqft, 10) || 0;
  const s2 = Number.parseInt(l2.sqft, 10) || 0;
  const d1 = Number.parseFloat(l1.distance) || Infinity;
  const d2 = Number.parseFloat(l2.distance) || Infinity;

  return (
    <Modal
      title="🔁 Compare Properties"
      onClose={onClose}
      maxWidth={600}
      width="95%"
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {[l1, l2].map((l) => (
            <motion.div key={l.id} className="liquid-glass-chip" style={{ flex: 1, padding: 8 }} {...springTap}>
              <img
                src={l.mediaUrls?.[0] || getFallbackPhoto(l)}
                style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 8 }}
                alt={l.name || 'Property preview'}
              />
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {l.name}
              </div>
            </motion.div>
          ))}
        </div>

        <CompareRow
          label="PRICE"
          v1={`₹${p1.toLocaleString('en-IN')}`}
          v2={`₹${p2.toLocaleString('en-IN')}`}
          better={p1 < p2 ? 1 : p2 < p1 ? 2 : null}
        />
        <CompareRow label="BHK" v1={l1.bhk || '1'} v2={l2.bhk || '1'} />
        <CompareRow label="AREA" v1={l1.sqft || '—'} v2={l2.sqft || '—'} better={s1 > s2 ? 1 : s2 > s1 ? 2 : null} />
        <CompareRow label="FURNISH" v1={l1.furnishing || '—'} v2={l2.furnishing || '—'} />
        <CompareRow
          label="DIST"
          v1={`${l1.distance} km`}
          v2={`${l2.distance} km`}
          better={d1 < d2 ? 1 : d2 < d1 ? 2 : null}
        />
        <CompareRow label="PETS" v1={l1.petFriendly ? '✅' : '❌'} v2={l2.petFriendly ? '✅' : '❌'} />
        <CompareRow label="OWNER" v1={l1.ownerType} v2={l2.ownerType} />

        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <motion.button
            type="button"
            className="bp fluid-press"
            style={{ flex: 1 }}
            onClick={() => {
              onClose();
              openDetail(l1.id);
            }}
            {...springTap}
          >
            View Left
          </motion.button>
          <motion.button
            type="button"
            className="bp fluid-press"
            style={{ flex: 1 }}
            onClick={() => {
              onClose();
              openDetail(l2.id);
            }}
            {...springTap}
          >
            View Right
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}
