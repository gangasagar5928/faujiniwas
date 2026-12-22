import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useUiStore } from '../../../store/uiStore';
import { deleteCurrentUserAccount, normalizeError } from '../../../services/api';
import {
  getUserSessions,
  terminateAllOtherSessions,
  terminateSession,
  generateDeviceFingerprint,
} from '../../../services/security';

const springTap = { whileTap: { scale: 0.95 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export function ProfileSecurityTab({ user, onClose }) {
  const showToast = useUiStore((s) => s.showToast);
  const openLegal = useUiStore((s) => s.openLegal);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.uid) {
      getUserSessions(user.uid).then(setSessions);
    }
  }, [user?.uid]);

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'ARE YOU SURE? This will permanently delete your account, all your listings, and all your messages.'
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      await deleteCurrentUserAccount(user, (msg) => showToast(msg, 'ok'));
      onClose();
      showToast('Account deleted permanently.', 'ok');
    } catch (err) {
      showToast(`Deletion failed: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <h3 style={{ fontSize: 15, marginBottom: 8 }}>🔒 Security &amp; Privacy</h3>
        <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.4 }}>
          Your account is secured by your phone number. You can delete your data permanently here.
        </p>
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <motion.button
            type="button"
            onClick={() => (window.location.href = '/about.html')}
            style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--accent)', fontSize: 11, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}
            {...springTap}
          >
            ℹ️ About Us
          </motion.button>
          <motion.button
            type="button"
            onClick={openLegal}
            style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--accent)', fontSize: 11, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}
            {...springTap}
          >
            ⚖️ Privacy Policy (2027)
          </motion.button>
          <motion.button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-privacy-consent'))}
            style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--accent)', fontSize: 11, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}
            {...springTap}
          >
            🛡️ Consent Preferences
          </motion.button>
          <motion.button
            type="button"
            onClick={openLegal}
            style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--accent)', fontSize: 11, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' }}
            {...springTap}
          >
            📜 Terms of Use
          </motion.button>
          <a
            href="/delete-account.html"
            style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--accent)', fontSize: 11, padding: '6px 12px', borderRadius: 8, textDecoration: 'none' }}
          >
            🗑️ Web Data Deletion
          </a>
        </div>
      </div>

      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ fontSize: 15 }}>📱 Active Sessions</h3>
          {sessions.length > 1 && (
            <motion.button
              type="button"
              style={{ fontSize: 11, color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer' }}
              onClick={async () => {
                if (!window.confirm('Log out all other devices?')) return;
                const count = await terminateAllOtherSessions(user.uid);
                showToast(`Logged out of ${count} device(s)`, 'ok');
                getUserSessions(user.uid).then(setSessions);
              }}
              {...springTap}
            >
              Log out all other devices
            </motion.button>
          )}
        </div>
        {sessions.length === 0 ? (
          <p style={{ fontSize: 12, color: 'var(--muted)' }}>No active session records found.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sessions.map((s) => {
              const isCurrent = s.id === `${user.uid}_${generateDeviceFingerprint()}`;
              return (
                <div
                  key={s.id}
                  className="liquid-glass-chip"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 8, background: 'var(--card)', border: '1px solid var(--border)' }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {s.device} · {s.browser}{' '}
                      {isCurrent && <span style={{ fontSize: 10, color: 'var(--green)', marginLeft: 4 }}>Current</span>}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      Last active: {s.lastLoginAt?.toLocaleDateString() || 'Recently'}
                    </div>
                  </div>
                  {!isCurrent && (
                    <motion.button
                      type="button"
                      style={{ fontSize: 12, color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer' }}
                      onClick={async () => {
                        await terminateSession(s.id);
                        getUserSessions(user.uid).then(setSessions);
                        showToast('Session terminated', 'ok');
                      }}
                      {...springTap}
                    >
                      Revoke
                    </motion.button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ background: 'rgba(244,63,94,0.05)', borderRadius: 12, padding: 16, border: '1px solid rgba(244,63,94,0.2)' }}>
        <h3 style={{ fontSize: 15, color: 'var(--red)', marginBottom: 8 }}>Danger Zone</h3>
        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16 }}>
          Deleting your account will remove your profile, wishlist, and <strong>all listings and messages</strong> permanently.
        </p>
        <motion.button
          type="button"
          className="bp fluid-press"
          style={{ background: 'var(--red)', color: 'white' }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          onClick={handleDeleteAccount}
          disabled={loading}
        >
          {loading ? 'Deleting Everything...' : 'Delete My Account Permanently'}
        </motion.button>
      </div>
    </div>
  );
}
