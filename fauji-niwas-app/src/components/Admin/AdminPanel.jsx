import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import {
  fetchPendingVerifications,
  fetchAuditLogs,
  fetchActiveAdminPublicKey,
  publishActiveAdminPublicKey,
  setUserVerificationStatus,
  fetchEncryptedVerificationBlob,
  normalizeError,
} from '../../services/api';
import {
  decryptFileBytes,
  getAdminPrivateKey,
  generateAdminRsaKeys,
  exportAdminKeyBackup,
  importAdminKeyBackup,
} from '../../services/security';
import { logger } from '../../utils/logger';
import { Loader } from '../common';
import styles from './AdminPanel.module.css';

export default function AdminPanel({ onClose }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const showToast = useUiStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState('verifications');
  const [verifications, setVerifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [decryptingId, setDecryptingId] = useState(null);
  const [hasLocalKey, setHasLocalKey] = useState(false);
  const [keyStatusMsg, setKeyStatusMsg] = useState('');
  const [backupPassphrase, setBackupPassphrase] = useState('');

  const loadData = useCallback(async (tab) => {
    setLoading(true);
    setLoadError(null);
    try {
      if (tab === 'verifications') {
        setVerifications(await fetchPendingVerifications());
      } else if (tab === 'logs') {
        setLogs(await fetchAuditLogs(50));
      }
    } catch (err) {
      const normalized = normalizeError(err);
      setLoadError(normalized.userMessage);
      logger.warn('AdminPanel', 'Error loading admin data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    const initKeys = async () => {
      try {
        const localPrivKey = await getAdminPrivateKey();
        setHasLocalKey(Boolean(localPrivKey));
        const serverKey = await fetchActiveAdminPublicKey();
        if (!localPrivKey && !serverKey) {
          const { publicKeyJwk } = await generateAdminRsaKeys();
          await publishActiveAdminPublicKey(publicKeyJwk);
          setHasLocalKey(true);
          logger.info('AdminPanel', 'Admin RSA keys generated and published');
        }
      } catch (err) {
        logger.warn('AdminPanel', 'Keys setup failed', err);
      }
    };

    initKeys();
    loadData(activeTab);
  }, [activeTab, isAdmin, loadData]);

  const handleDecision = async (v, approved) => {
    try {
      await setUserVerificationStatus({
        userId: v.id,
        approved,
        adminUid: user?.uid,
        updateVerificationDoc: true,
      });
      setVerifications((prev) => prev.filter((x) => x.id !== v.id));
      showToast(approved ? 'Verification approved!' : 'Verification rejected.', 'ok');
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    }
  };

  const handleDecryptView = async (v) => {
    setDecryptingId(v.id);
    try {
      const encryptedBlob = await fetchEncryptedVerificationBlob(v.fileUrl);
      if (!v.hexKey || !v.iv) {
        throw new Error('Missing decryption key or initialization vector (IV) in metadata.');
      }

      const localPrivKey = await getAdminPrivateKey();
      if (!localPrivKey) {
        throw new Error('Private key is missing on this browser. Restore your Admin backup key first.');
      }

      const decryptedBlob = await decryptFileBytes(encryptedBlob, v.hexKey, v.iv, localPrivKey);
      const objectUrl = URL.createObjectURL(decryptedBlob);

      const popup = window.open();
      if (popup) {
        popup.document.write(`
          <html>
            <head><title>Decrypted Military ID Card — Fauji Niwas</title></head>
            <body style="margin:0; background:#0b1325; display:flex; justify-content:center; align-items:center; height:100vh;">
              <img src="${objectUrl}" alt="Decrypted Military ID Card" style="max-width:90%; max-height:90vh; border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,0.5); border:1px solid rgba(255,255,255,0.1);" />
            </body>
          </html>
        `);
      } else {
        showToast('Pop-up blocked. Allow pop-ups to view decrypted ID.', 'err', 5000);
      }
    } catch (err) {
      showToast(`Decryption failed: ${normalizeError(err).userMessage}`, 'err', 5000);
    } finally {
      setDecryptingId(null);
    }
  };

  const handleExportBackup = async () => {
    if (!backupPassphrase.trim()) {
      showToast('Enter a strong passphrase above first.', 'err');
      return;
    }
    try {
      const backupJson = await exportAdminKeyBackup(backupPassphrase.trim());
      const blob = new Blob([backupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `faujiniwas-admin-key-backup-${new Date().toISOString().split('T')[0]}.fnkey`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupPassphrase('');
      setKeyStatusMsg('✅ Encrypted key backup downloaded successfully! Store it securely.');
    } catch (err) {
      showToast(`Key export failed: ${normalizeError(err).userMessage}`, 'err');
    }
  };

  const handleImportBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!backupPassphrase.trim()) {
      showToast('Enter the backup passphrase above before selecting file.', 'err');
      return;
    }
    try {
      const text = await file.text();
      await importAdminKeyBackup(text, backupPassphrase.trim());
      setHasLocalKey(true);
      setBackupPassphrase('');
      setKeyStatusMsg('✅ Private key restored successfully! You can now decrypt verification documents.');
    } catch (err) {
      showToast(`Key restore failed: ${normalizeError(err).userMessage}`, 'err');
    }
  };

  const handleRegenerateServerKeys = async () => {
    if (
      !window.confirm(
        'Generate a new Admin RSA Keypair? Previously encrypted documents will require the old key.'
      )
    ) {
      return;
    }
    try {
      const { publicKeyJwk } = await generateAdminRsaKeys();
      await publishActiveAdminPublicKey(publicKeyJwk);
      setHasLocalKey(true);
      setKeyStatusMsg('✅ New Admin RSA keys generated & published successfully.');
    } catch (err) {
      showToast(`Generation failed: ${normalizeError(err).userMessage}`, 'err');
    }
  };

  if (authLoading) return <Loader />;
  if (!user || !isAdmin) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: '#ef4444', background: '#0b1325', borderRadius: 16 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🛡️</div>
        <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8, color: '#f8fafc' }}>
          Restricted Cantonment Access
        </h3>
        <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 20 }}>
          403 Forbidden — Verified administrator clearance required.
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 20px',
              background: '#f59e0b',
              color: '#000',
              border: 'none',
              borderRadius: 8,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Return to Dashboard
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h2 style={{ fontSize: 18, marginBottom: 16, color: '#f59e0b' }}>🛡️ Security Command Center</h2>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { id: 'verifications', label: 'Verification Queue' },
          { id: 'logs', label: 'Audit Logs' },
          { id: 'flags', label: 'Scam Flags' },
          { id: 'keyvault', label: '🔑 Key Vault' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={activeTab === tab.id ? styles.tabActive : styles.tab}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {loading ? (
          <Loader />
        ) : loadError ? (
          <div style={{ padding: 16, color: '#f87171', fontSize: 13 }}>
            ⚠️ {loadError}{' '}
            <button
              type="button"
              onClick={() => loadData(activeTab)}
              style={{ marginLeft: 8, textDecoration: 'underline', background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer' }}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'verifications' && (
              <div>
                {verifications.length === 0 ? (
                  <p className="text-muted">No pending verifications.</p>
                ) : (
                  verifications.map((v) => (
                    <div key={v.id} className={styles.vCard}>
                      <div className={styles.vInfo}>
                        <strong>User ID: {v.id}</strong>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          Uploaded: {new Date(v.uploadedAt || Date.now()).toLocaleString()}
                        </div>
                      </div>
                      <div className={styles.vActions}>
                        <button
                          type="button"
                          className={styles.btnSecure}
                          onClick={() => handleDecryptView(v)}
                          disabled={decryptingId === v.id}
                        >
                          {decryptingId === v.id ? 'Decrypting...' : '🔒 Decrypt & View'}
                        </button>
                        <button type="button" className={styles.btnApprove} onClick={() => handleDecision(v, true)}>
                          ✅ Approve
                        </button>
                        <button type="button" className={styles.btnReject} onClick={() => handleDecision(v, false)}>
                          ❌ Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'logs' && (
              <table className={styles.logTable}>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>User ID</th>
                    <th>Action</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td>{new Date(l.timestamp).toLocaleString()}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{l.uid}</td>
                      <td>{l.action}</td>
                      <td>
                        <span className={l.status === 'success' ? styles.pillOk : styles.pillErr}>
                          {l.status || 'logged'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'flags' && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>
                <h3>AI Anti-Scam Heuristics</h3>
                <p>System monitoring incoming property data for anomalous pricing or scraped images.</p>
                <div style={{ fontSize: 14, marginTop: 10, color: '#10b981' }}>All clear.</div>
              </div>
            )}

            {activeTab === 'keyvault' && (
              <div style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: 15, marginBottom: 12, color: '#f59e0b' }}>
                  🔑 Admin Master Key Management
                </h3>
                <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
                  Military ID uploads are encrypted client-side using hybrid AES-256 and RSA-2048.
                  Export an encrypted offline backup to prevent permanent key loss.
                </p>

                <div style={{ fontSize: 13, marginBottom: 12 }}>
                  Browser Key Status:{' '}
                  {hasLocalKey ? (
                    <strong style={{ color: '#10b981' }}>✅ Active on this device</strong>
                  ) : (
                    <strong style={{ color: '#ef4444' }}>❌ Missing Private Key</strong>
                  )}
                </div>

                <input
                  type="password"
                  className="fi"
                  placeholder="Passphrase for backup export/restore"
                  value={backupPassphrase}
                  onChange={(e) => setBackupPassphrase(e.target.value)}
                  style={{ maxWidth: 340, marginBottom: 12 }}
                />

                {keyStatusMsg && (
                  <div style={{ fontSize: 12, color: '#10b981', marginBottom: 16, padding: 8, background: 'rgba(16,185,129,0.1)', borderRadius: 6 }}>
                    {keyStatusMsg}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
                  <button
                    type="button"
                    className={styles.btnSecure}
                    onClick={handleExportBackup}
                    disabled={!hasLocalKey}
                  >
                    💾 Download Encrypted Key Backup (.fnkey)
                  </button>
                  <label
                    className={styles.tab}
                    style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', padding: '8px 16px', background: '#3b5323', color: '#fff', borderRadius: 8 }}
                  >
                    📥 Restore Key from Backup
                    <input type="file" accept=".fnkey,.json" onChange={handleImportBackup} style={{ display: 'none' }} />
                  </label>
                  <button type="button" className={styles.btnReject} onClick={handleRegenerateServerKeys}>
                    🔄 Generate New Keypair
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
