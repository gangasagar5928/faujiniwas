import { motion } from 'framer-motion';
import { useUiStore } from '../../store/uiStore';

const FONT_SIZE_OPTIONS = [
  { label: 'A-', size: '14px' },
  { label: 'A', size: '16px' },
  { label: 'A+', size: '18px' },
  { label: 'Senior', size: '20px' },
];

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
];

export default function AccessibilityModal({ onClose }) {
  const fontSize = useUiStore((s) => s.fontSize);
  const setFontSize = useUiStore((s) => s.setFontSize);
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const currentLang = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mc" style={{ width: 320, maxWidth: '92vw', padding: '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
            ACCESSIBILITY 🎖️
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="fluid-press"
            style={{ background: 'none', border: 'none', fontSize: 18, fontWeight: 700, color: 'var(--muted)', cursor: 'pointer', padding: '2px 6px', lineHeight: 1 }}
            aria-label="Close modal"
          >
            ✕
          </motion.button>
        </div>

        <div style={{ height: 1, background: 'var(--border)', marginBottom: 12 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
              TEXT SIZE / आकार
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {FONT_SIZE_OPTIONS.map((item) => {
                const isActive = fontSize === item.size;
                return (
                  <motion.button
                    key={item.label}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFontSize(item.size)}
                    className={`fluid-press ${isActive ? 'liquid-glass-chip active' : 'liquid-glass'}`}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                      background: isActive ? 'rgba(255,153,51,0.12)' : 'var(--card)',
                      color: isActive ? 'var(--accent)' : 'var(--text)',
                      textAlign: 'center',
                    }}
                  >
                    {item.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
              APPEARANCE
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {[
                { id: 'light', label: '☀️ Light' },
                { id: 'dark', label: '🌙 Dark' },
              ].map((opt) => {
                const isActive = theme === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setTheme(opt.id)}
                    className={`fluid-press ${isActive ? 'liquid-glass-chip active' : 'liquid-glass'}`}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                      background: isActive ? 'rgba(255,153,51,0.12)' : 'var(--card)',
                      color: isActive ? 'var(--accent)' : 'var(--text)',
                    }}
                  >
                    {opt.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
              LANGUAGE / भाषा 🌐
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {LANGUAGE_OPTIONS.map((lang) => {
                const isActive = currentLang === lang.code;
                return (
                  <motion.button
                    key={lang.code}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setLanguage(lang.code)}
                    className={`fluid-press ${isActive ? 'liquid-glass-chip active' : 'liquid-glass'}`}
                    style={{
                      padding: '7px 8px',
                      borderRadius: 10,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                      background: isActive ? 'rgba(255,153,51,0.12)' : 'var(--card)',
                      color: isActive ? 'var(--accent)' : 'var(--text)',
                      textAlign: 'left',
                    }}
                  >
                    {lang.label}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
