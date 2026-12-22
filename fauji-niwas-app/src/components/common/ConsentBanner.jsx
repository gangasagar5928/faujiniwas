import { useState, useEffect } from 'react';
import { getPrivacyConsent, savePrivacyConsent } from '../../utils/consent';

/**
 * Compact 2027 Privacy & Google Consent Mode Preferences Banner
 *
 * Prompts undecided users on first visit and allows reopening anytime via
 * `'open-privacy-consent'` custom event or `onManageOpen`.
 */
export default function ConsentBanner({ onAcceptToast }) {
  const [consent, setConsent] = useState(() => getPrivacyConsent());
  const [visible, setVisible] = useState(() => !getPrivacyConsent().decided);
  const [showCustomize, setShowCustomize] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setConsent(getPrivacyConsent());
      setShowCustomize(true);
      setVisible(true);
    };
    window.addEventListener('open-privacy-consent', onOpen);
    return () => window.removeEventListener('open-privacy-consent', onOpen);
  }, []);

  if (!visible) return null;

  const commit = (patch, label) => {
    const next = savePrivacyConsent(patch);
    setConsent(next);
    setVisible(false);
    setShowCustomize(false);
    if (next.translationWidget && typeof window.loadGoogleTranslateScript === 'function') {
      window.loadGoogleTranslateScript();
    }
    onAcceptToast?.(label);
  };

  return (
    <aside
      role="dialog"
      aria-label="Privacy & Consent Preferences"
      style={{
        position: 'fixed',
        bottom: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(540px, calc(100vw - 24px))',
        zIndex: 10050,
        background: 'rgba(16, 19, 28, 0.96)',
        color: '#f8fafc',
        border: '1px solid rgba(251, 191, 36, 0.35)',
        borderRadius: 18,
        padding: '14px 16px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(16px)',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#fbbf24', marginBottom: 4 }}>
            🛡️ Your Privacy &amp; 2027 Consent Controls
          </div>
          <p style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>
            We keep advertising personalization &amp; cross-app profiling permanently <strong>OFF</strong>. Choose whether optional map location lookup and Google Translate may run.{' '}
            <a href="/privacy.html" style={{ color: '#fbbf24', textDecoration: 'underline' }}>
              Privacy Policy
            </a>{' '}
            ·{' '}
            <a href="/delete-account.html" style={{ color: '#fbbf24', textDecoration: 'underline' }}>
              Delete Data
            </a>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss privacy banner"
          style={{
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            fontSize: 15,
            lineHeight: 1,
            padding: 4,
          }}
        >
          ✕
        </button>
      </div>

      {showCustomize && (
        <div
          style={{
            marginTop: 12,
            padding: 10,
            borderRadius: 12,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: 11.5,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>🔒 Essential Auth, E2EE &amp; Security</span>
            <span style={{ color: '#4ade80', fontWeight: 700 }}>Always On</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>🚫 Personalized Ads &amp; AI Profiling</span>
            <span style={{ color: '#f87171', fontWeight: 700 }}>Always Off</span>
          </div>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
            <span>📍 Coarse Station IP Lookup (No background tracking)</span>
            <input
              type="checkbox"
              checked={consent.locationLookup}
              onChange={(e) => setConsent((c) => ({ ...c, locationLookup: e.target.checked }))}
            />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
            <span>🌐 Optional Google Translate Widget</span>
            <input
              type="checkbox"
              checked={consent.translationWidget}
              onChange={(e) => setConsent((c) => ({ ...c, translationWidget: e.target.checked }))}
            />
          </label>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => setShowCustomize((v) => !v)}
          style={{
            padding: '7px 12px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'transparent',
            color: '#e2e8f0',
            fontSize: 11.5,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {showCustomize ? 'Hide Options' : 'Customize'}
        </button>
        <button
          type="button"
          onClick={() =>
            commit({ locationLookup: false, translationWidget: false, analytics: false }, 'Saved: Essential privacy mode enabled.')
          }
          style={{
            padding: '7px 12px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.25)',
            background: 'rgba(255,255,255,0.08)',
            color: '#f8fafc',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Essential Only
        </button>
        {showCustomize ? (
          <button
            type="button"
            onClick={() => commit(consent, 'Privacy preferences saved.')}
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: 'none',
              background: '#fbbf24',
              color: '#0f172a',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Save Preferences
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              commit({ locationLookup: true, translationWidget: true, analytics: false }, 'Privacy preferences saved.')
            }
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: 'none',
              background: '#fbbf24',
              color: '#0f172a',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Accept Functional
          </button>
        )}
      </div>
    </aside>
  );
}
