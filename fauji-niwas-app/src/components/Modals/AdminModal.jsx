import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import {
  subscribePendingUserVerifications,
  subscribePendingReports,
  setUserVerificationStatus,
  deleteListingByAdmin,
  normalizeError,
} from '../../services/api';
import { Modal } from '../common';
import styles from './AdminModal.module.css';

export default function AdminModal({ onClose }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const showToast = useUiStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState('verifications');
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState({});

  useEffect(() => {
    if (!isAdmin) return;
    const unsubUsers = subscribePendingUserVerifications(setPendingUsers, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    const unsubReports = subscribePendingReports(setAllReports, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => {
      unsubUsers();
      unsubReports();
    };
  }, [isAdmin, showToast]);

  const handleVerify = async (userId, approved) => {
    try {
      await setUserVerificationStatus({
        userId,
        approved,
        adminUid: user?.uid,
        reason: rejectionReasons[userId],
      });
      showToast(approved ? 'User verified!' : 'User rejected', 'ok');
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    }
  };

  if (authLoading) return null;

  if (!user || !isAdmin) {
    return (
      <Modal onClose={onClose} maxWidth={450} containerStyle={{ padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>🛡️</div>
        <h2 style={{ color: '#ef4444', fontSize: 18, marginBottom: 8 }}>Restricted Access</h2>
        <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 20 }}>
          403 Forbidden — Administrator clearance required.
        </p>
        <button type="button" onClick={onClose} className="bp" style={{ maxWidth: 200, margin: '0 auto' }}>
          Close
        </button>
      </Modal>
    );
  }

  return (
    <Modal
      title="🛠️ Admin Panel"
      onClose={onClose}
      maxWidth={800}
      width="95%"
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
    >
      <div className={styles.tabs}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          className={`liquid-glass-chip fluid-press ${activeTab === 'verifications' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('verifications')}
        >
          Verifications ({pendingUsers.length})
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          className={`liquid-glass-chip fluid-press ${activeTab === 'reports' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          Reports ({allReports.length})
        </motion.button>
      </div>

      <div className={styles.body}>
        {activeTab === 'verifications' && (
          <div className={styles.list}>
            {pendingUsers.length === 0 ? (
              <div className={styles.empty}>No pending verifications.</div>
            ) : (
              pendingUsers.map((u) => (
                <div key={u.id} className={`${styles.card} liquid-glass`}>
                  <div className={styles.cardInfo}>
                    <strong>{u.phone || u.email || 'Unknown User'}</strong>
                    <div className={styles.meta}>UID: {u.id}</div>
                    {u.verificationIdUrl && (
                      <div className={styles.imgWrap}>
                        <img src={u.verificationIdUrl} alt="Military ID" />
                        <a href={u.verificationIdUrl} target="_blank" rel="noreferrer" className={styles.zoom}>
                          🔍 Open Full Size
                        </a>
                      </div>
                    )}
                  </div>
                  <div className={styles.actions}>
                    {u.verified !== true && (
                      <div className={styles.rejectWrap}>
                        <input
                          className={styles.reasonInput}
                          placeholder="Reason for rejection..."
                          value={rejectionReasons[u.id] || ''}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          className={`${styles.btnApprove} fluid-press`}
                          onClick={() => handleVerify(u.id, true)}
                        >
                          Approve ✅
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          className={`${styles.btnReject} fluid-press`}
                          onClick={() => handleVerify(u.id, false)}
                        >
                          Reject ❌
                        </motion.button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className={styles.list}>
            {allReports.length === 0 ? (
              <div className={styles.empty}>No pending reports.</div>
            ) : (
              allReports.map((r) => (
                <div key={r.id} className={`${styles.card} liquid-glass`}>
                  <div className={styles.cardInfo}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <strong style={{ color: 'var(--red)' }}>🚨 {r.reason}</strong>
                      <span className={styles.meta}>{new Date(r.createdAt).toLocaleString()}</span>
                    </div>
                    <div className={styles.meta}>Listing ID: {r.listingId}</div>
                    <div className={styles.meta}>Reported by: {r.reportedBy}</div>
                  </div>
                  <div className={styles.actions}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      className={`${styles.btnDismiss} fluid-press`}
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, COLLECTIONS.REPORTS, r.id), { status: 'dismissed' });
                          showToast('Report dismissed', 'ok');
                        } catch (err) {
                          showToast(normalizeError(err).userMessage, 'err');
                        }
                      }}
                    >
                      Dismiss 🤝
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      className={`${styles.btnDelete} fluid-press`}
                      onClick={async () => {
                        if (!window.confirm('Delete this listing?')) return;
                        try {
                          await deleteListingByAdmin(r.listingId, user?.uid);
                          await updateDoc(doc(db, COLLECTIONS.REPORTS, r.id), { status: 'resolved' });
                          showToast('Listing deleted', 'ok');
                        } catch (err) {
                          showToast(normalizeError(err).userMessage, 'err');
                        }
                      }}
                    >
                      Delete Listing 🗑️
                    </motion.button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
