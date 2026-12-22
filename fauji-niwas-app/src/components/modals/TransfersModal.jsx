import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { subscribeTransfers, createTransferAlert, normalizeError } from '../../services/api';
import { sanitizeText } from '../../services/security';
import { Modal } from '../common';
import styles from './ProfileModal.module.css';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export default function TransfersModal({ onClose }) {
  const { user } = useAuth();
  const showToast = useUiStore((s) => s.showToast);

  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    const unsub = subscribeTransfers(setTransfers, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => unsub();
  }, [showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return showToast('Login to post alerts', 'err');
    if (!from.trim() || !to.trim()) return showToast('Enter From/To cities', 'err');

    setLoading(true);
    try {
      await createTransferAlert({
        uid: user.uid,
        userName: user.displayName || user.phoneNumber || 'Fauji Member',
        from: sanitizeText(from, 80),
        to: sanitizeText(to, 80),
        message: sanitizeText(msg, 400),
      });
      setMsg('');
      setFrom('');
      setTo('');
      showToast('Movement Alert Posted! 🎖️', 'ok');
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="🎖️ Movement Board"
      onClose={onClose}
      maxWidth={500}
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, textAlign: 'center' }}>
        Post your upcoming transfer to help others plan or find shared cabs.
      </p>

      <form onSubmit={handleSubmit} className="liquid-glass-chip" style={{ padding: 16, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <input
            className="fi"
            style={{ marginBottom: 0 }}
            placeholder="From (City/Cantt)"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            required
          />
          <input
            className="fi"
            style={{ marginBottom: 0 }}
            placeholder="To (City/Cantt)"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />
        </div>
        <textarea
          className="fi"
          placeholder="Message (e.g., Looking for flat-mate or shared cab...)"
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          style={{ height: 60, resize: 'none' }}
        />
        <motion.button className="bp fluid-press" type="submit" disabled={loading} {...springTap}>
          {loading ? 'Posting...' : 'Post Alert 🔔'}
        </motion.button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {transfers.map((t) => (
          <motion.div key={t.id} className="liquid-glass-chip" style={{ borderRadius: 12, padding: 12 }} {...springTap}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{t.from}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>➡️</div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{t.to}</div>
            </div>
            {t.message && <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 8 }}>{t.message}</p>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>🎖️ {t.userName}</div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                {new Date(t.createdAt).toLocaleDateString()}
              </div>
            </div>
          </motion.div>
        ))}
        {transfers.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
            No active movement alerts.
          </p>
        )}
      </div>
    </Modal>
  );
}
