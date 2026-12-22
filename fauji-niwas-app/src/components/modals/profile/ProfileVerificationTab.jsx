import { useState } from 'react';
import { motion } from 'framer-motion';
import { useUiStore } from '../../../store/uiStore';
import {
  fetchActiveAdminPublicKey,
  uploadEncryptedVerificationBlob,
  submitVerificationMetadata,
  normalizeError,
} from '../../../services/api';
import { encryptFileBytes } from '../../../services/security';
import styles from '../ProfileModal.module.css';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export function ProfileVerificationTab({ user, dbUser }) {
  const showToast = useUiStore((s) => s.showToast);
  const [idFile, setIdFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!idFile || !user) return;
    setLoading(true);
    try {
      showToast('Fetching active security keys...', 'ok');
      const adminPublicKeyJwk = await fetchActiveAdminPublicKey();
      if (!adminPublicKeyJwk) {
        throw new Error('Active security keys not initialized on this platform. Please contact the moderator.');
      }

      showToast('Compressing secure ID...', 'ok');
      const imageCompression = (await import('browser-image-compression')).default;
      const compressed = await imageCompression(idFile, { maxSizeMB: 0.1, maxWidthOrHeight: 800 });

      showToast('Applying hybrid encryption...', 'ok');
      const fileBytes = await compressed.arrayBuffer();
      const { ciphertext, ivHex, hexKey } = await encryptFileBytes(fileBytes, adminPublicKeyJwk);

      showToast('Transferring securely...', 'ok');
      const url = await uploadEncryptedVerificationBlob(user.uid, ciphertext);

      await submitVerificationMetadata({ uid: user.uid, fileUrl: url, ivHex, hexKey });
      showToast('Encrypted ID submitted! 🎖️', 'ok', 6000);
      setIdFile(null);
    } catch (err) {
      showToast(`Upload failed: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
      {dbUser?.verified === true ? (
        <div className={styles.empty}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🎖️</div>
          <h3 style={{ color: 'var(--green)', marginBottom: 4 }}>You are a Verified Fauji</h3>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>
            Your military ID has been vetted. This badge appears on all your listings.
          </p>
        </div>
      ) : dbUser?.verified === 'pending' ? (
        <div className={styles.empty}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>
          <h3 style={{ color: 'var(--accent)', marginBottom: 4 }}>Under Review</h3>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>
            Our team is verifying your submitted ID. Please wait 24–48 hours.
          </p>
        </div>
      ) : (
        <div>
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>🎖️ Get Your &quot;Verified Fauji&quot; Badge</h3>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.4 }}>
            Stand out in the community. Verified owners get <strong>3x more calls</strong> and higher trust from military families.
          </p>

          <div style={{ background: 'rgba(255,153,51,0.05)', borderRadius: 10, padding: 12, marginBottom: 16, border: '1px solid rgba(255,153,51,0.2)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--accent)' }}>✅ How to verify?</div>
            <ul style={{ fontSize: 11, color: 'var(--muted)', paddingLeft: 16 }}>
              <li>Upload your Canteen Card (Front)</li>
              <li>Verification is voluntary; please mask sensitive details before upload</li>
              <li>Ensure your name is clearly visible</li>
            </ul>
          </div>

          <div className="liquid-glass-chip" style={{ border: '1px dashed var(--border2)', borderRadius: 10, padding: 16, marginBottom: 16, background: 'var(--card)', textAlign: 'center' }}>
            <input type="file" accept="image/*" id="id-upload" onChange={(e) => setIdFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
            <label htmlFor="id-upload" style={{ cursor: 'pointer', display: 'block' }}>
              {idFile ? (
                <div style={{ color: 'var(--green)', fontWeight: 600 }}>📎 {idFile.name}</div>
              ) : (
                <div style={{ color: 'var(--accent)' }}>📤 Tap to select Military ID / Canteen Card</div>
              )}
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>Max size: 5MB (JPG, PNG, WebP)</div>
            </label>
          </div>

          <motion.button
            type="button"
            className="bp liquid-glass-chip fluid-press"
            disabled={!idFile || loading}
            onClick={handleUpload}
            {...springTap}
          >
            {loading ? 'Processing...' : 'Encrypt & Submit ID 🔒'}
          </motion.button>
        </div>
      )}
    </div>
  );
}
