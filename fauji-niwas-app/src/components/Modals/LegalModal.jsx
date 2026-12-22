import { Modal } from '../common';
import styles from './LegalModal.module.css';

export default function LegalModal({ onClose }) {
  const openConsentSettings = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('open-privacy-consent'));
  };

  return (
    <Modal
      title="⚖️ Legal & Privacy (2027 Policy)"
      onClose={onClose}
      maxWidth={650}
      width="95%"
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      <section className={styles.section}>
        <h3>1. Privacy Policy &amp; Google 2027 Compliance</h3>
        <p>
          Fauji Niwas collects only minimal operational data (phone number/email for OTP or Auth, rank tier, and
          station listings) to match Indian Armed Forces families at zero brokerage.
        </p>
        <ul>
          <li><strong>Infrastructure &amp; Google Services:</strong> Data is stored in Google Cloud / Firebase (Asia-South1, Mumbai). Interactive maps use Google Maps tiles/directions links and OpenStreetMap/Nominatim; language switching uses Google Translate only with your consent.</li>
          <li><strong>Zero Ad Personalization &amp; AI Boundary:</strong> Advertising signals (<code>ad_storage</code>, <code>ad_user_data</code>, <code>ad_personalization</code>) remain strictly denied. Neighborhood insights run locally on-device without sending private messages or IDs to third-party AI training pipelines.</li>
          <li><strong>Minimal Permissions &amp; OPSEC:</strong> Location lookup is user-triggered only (never background tracking), EXIF GPS tags are stripped before photo upload, and contacts/call logs are never harvested.</li>
          <li><strong>Account &amp; Data Deletion:</strong> Permanently erase your account anytime via <em>Profile → Security → Danger Zone</em> or via <a href="/delete-account.html" style={{ color: 'var(--accent)', fontWeight: 700 }}>Web Deletion Request</a>.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>2. Terms of Use &amp; Operator Identity</h3>
        <p>By using Fauji Niwas, you agree to the following 2027 terms:</p>
        <ul>
          <li><strong>Eligibility:</strong> Users must be 18+ years old; defence personnel, veterans, and verified civilian hosts may post zero-brokerage listings.</li>
          <li><strong>Verified Badge:</strong> The &quot;Verified Fauji&quot; badge follows encrypted ID review. Misuse or broker impersonation leads to permanent bans.</li>
          <li><strong>Intermediary Status:</strong> Fauji Niwas is an independent, non-commercial community platform operated from India (<a href="mailto:faujiniwashq@gmail.com" style={{ color: 'var(--accent)' }}>faujiniwashq@gmail.com</a>, <a href="tel:+919460075023" style={{ color: 'var(--accent)' }}>+91 94600 75023</a>) and does not broker transactions or verify property title deeds.</li>
          <li><strong>AI &amp; Entitlement Estimates:</strong> HRA calculators and neighborhood notes are indicative utilities; verify official entitlements with unit administration.</li>
        </ul>
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 16 }}>
        <button
          type="button"
          className="bp"
          style={{ width: 'auto', padding: '8px 16px', fontSize: 12 }}
          onClick={openConsentSettings}
        >
          🛡️ Manage Consent Choices
        </button>
        <a
          href="/privacy.html"
          style={{ padding: '8px 14px', fontSize: 12, borderRadius: 8, border: '1px solid var(--border2)', color: 'var(--text)', textDecoration: 'none', fontWeight: 600 }}
        >
          Full Privacy Policy ↗
        </a>
        <a
          href="/terms.html"
          style={{ padding: '8px 14px', fontSize: 12, borderRadius: 8, border: '1px solid var(--border2)', color: 'var(--text)', textDecoration: 'none', fontWeight: 600 }}
        >
          Full Terms ↗
        </a>
      </div>

      <p style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 16 }}>
        Effective January 1, 2027 (Updated December 22, 2026) · Fauji Niwas Digital Core
      </p>
    </Modal>
  );
}
