import { useState } from 'react';
import { motion } from 'framer-motion';
import { REPORT_REASONS } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { submitListingReport, normalizeError } from '../../services/api';
import { checkRateLimit } from '../../services/security';
import { Modal } from '../common';
import styles from './ReportModal.module.css';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export default function ReportModal({ id, onClose }) {
  const { user } = useAuth();
  const showToast = useUiStore((s) => s.showToast);
  const [selectedReason, setSelectedReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedReason || !REPORT_REASONS.includes(selectedReason)) {
      showToast('Please select a valid reason', 'err');
      return;
    }

    const rl = checkRateLimit('report');
    if (!rl.allowed) {
      showToast(rl.message, 'err');
      return;
    }

    setSubmitting(true);
    try {
      await submitListingReport({
        listingId: id,
        reason: selectedReason,
        reportedBy: user?.uid || 'anonymous',
      });
      onClose();
      showToast('Report submitted — thank you 🙏', 'ok');
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="🚩 Report Listing"
      onClose={onClose}
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
        Why are you reporting this listing?
      </p>
      {REPORT_REASONS.map((reason) => (
        <motion.label
          key={reason}
          className={`liquid-glass-chip ${styles.opt}`}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: 12,
            borderRadius: 10,
            cursor: 'pointer',
            marginBottom: 8,
          }}
          {...springTap}
        >
          <input
            type="radio"
            name="rr"
            value={reason}
            checked={selectedReason === reason}
            onChange={() => setSelectedReason(reason)}
          />
          <div style={{ fontWeight: 600, fontSize: 14 }}>{reason}</div>
        </motion.label>
      ))}
      <motion.button
        type="button"
        className="bp fluid-press"
        style={{ marginTop: 12 }}
        onClick={handleSubmit}
        disabled={submitting}
        {...springTap}
      >
        {submitting ? 'Submitting…' : 'Submit Report'}
      </motion.button>
    </Modal>
  );
}
