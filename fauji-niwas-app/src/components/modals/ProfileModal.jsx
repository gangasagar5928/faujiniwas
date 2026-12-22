import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { useUserStore } from '../../store/userStore';
import { useUiStore } from '../../store/uiStore';
import { updateUserName, clearUserNotification, normalizeError } from '../../services/api';
import { sanitizeText } from '../../services/security';
import { getFaujiTier } from '../../utils/format';
import { Modal } from '../common';
import { MultiMethodAuthForm } from '../auth';
import AdminPanel from '../admin/AdminPanel';
import {
  ProfileCollectionsTabs,
  ProfileMessagesTab,
  ProfileRewardsTab,
} from './profile/ProfileOverviewTabs';
import { ProfileVerificationTab } from './profile/ProfileVerificationTab';
import { ProfileSecurityTab } from './profile/ProfileSecurityTab';
import {
  ProfileAccessibilityTab,
  ProfileEchsTab,
  ProfileSchoolAdmissionTab,
  ProfileJobsTab,
} from './profile/ProfileExtrasTabs';
import styles from './ProfileModal.module.css';

const TRANSLATIONS = {
  en: {
    dashboardTitle: '👤 My Profile',
    listings: 'My Listings',
    wishlisted: 'Wishlist',
    messages: 'Messages',
    verification: 'Verification',
    rewards: 'Rewards',
    security: 'Security & Data',
    seen: 'Recently Seen',
    accessibility: 'Accessibility & Language',
    echs: '🏥 ECHS & OPD',
    rankLabel: 'Your Rank (For HRA Assessment)',
    rankDesc: "We use this to show you 'Value for HRA' on property details.",
    pointsLabel: 'Fauji Points',
    elderlyToggle: 'Elderly Veteran UI Mode (High Contrast & Large Text)',
    elderlyDesc: 'Enlarges fonts by 20%, enhances contrast, and increases button hit areas for easy navigation by senior veterans.',
    selectLang: 'Select Language / भाषा चुनें / ਭਾਸ਼ਾ ਚੁਣੋ',
    schoolAdmission: '🏫 School Admissions',
    jobs: '💼 Veteran Careers',
  },
  hi: {
    dashboardTitle: '👤 मेरी प्रोफ़ाइल',
    listings: 'मेरी सूचियाँ',
    wishlisted: 'पसंदीदा सूची',
    messages: 'संदेश',
    verification: 'सत्यापन',
    rewards: 'पुरस्कार',
    security: 'सुरक्षा और डेटा',
    seen: 'हाल ही में देखे गए',
    accessibility: 'अभिगम्यता और भाषा',
    echs: '🏥 ईसीएचएस और ओपीडी',
    rankLabel: 'आपकी रैंक (HRA मूल्यांकन के लिए)',
    rankDesc: "हम इसका उपयोग संपत्ति विवरण पर 'HRA के लिए मूल्य' दिखाने के लिए करते हैं।",
    pointsLabel: 'फ़ौजी अंक',
    elderlyToggle: 'बुजुर्ग सैनिक यूआई मोड (उच्च कंट्रास्ट और बड़ा टेक्स्ट)',
    elderlyDesc: 'वरिष्ठ सैनिकों द्वारा आसान नेविगेशन के लिए फोंट को 20% बढ़ाता है, कंट्रास्ट बढ़ाता है, और बटन टैप क्षेत्र बढ़ाता है।',
    selectLang: 'Select Language / भाषा चुनें / ਭਾਸ਼ਾ ਚੁਣੋ',
    schoolAdmission: '🏫 स्कूल प्रवेश',
    jobs: '💼 सैनिक करियर',
  },
  pa: {
    dashboardTitle: '👤 ਮੇਰੀ ਪ੍ਰੋਫਾਈਲ',
    listings: 'ਮੇਰੀਆਂ ਸੂਚੀਆਂ',
    wishlisted: 'ਪਸੰਦੀਦਾ ਸੂਚੀ',
    messages: 'ਸੁਨੇਹੇ',
    verification: 'ਤਸਦੀਕ',
    rewards: 'ਇਨਾਮ',
    security: 'ਸੁਰੱਖਿਆ ਅਤੇ ਡਾਟਾ',
    seen: 'ਹਾਲ ਹੀ ਵਿੱਚ ਦੇਖੇ ਗਏ',
    accessibility: 'ਪਹੁੰਚਯੋਗਤਾ ਅਤੇ ਭਾਸ਼ਾ',
    echs: '🏥 ਈ.ਸੀ.ਐਚ.ਐਸ. ਅਤੇ ਓ.ਪੀ.ਡੀ.',
    rankLabel: 'ਤੁਹਾਡਾ ਰੈਂਕ (HRA ਮੁਲਾਂਕਣ ਲਈ)',
    rankDesc: "ਅਸੀਂ ਇਸਦੀ ਵਰਤੋਂ ਜਾਇਦਾਦ ਦੇ ਵੇਰਵਿਆਂ 'ਤੇ 'HRA ਲਈ ਮੁੱਲ' ਦਿਖਾਉਣ ਲਈ ਕਰਦੇ ਹਾਂ।",
    pointsLabel: 'ਫੌਜੀ ਅੰਕ',
    elderlyToggle: 'ਬਜ਼ੁਰਗ ਸੈਨਿਕ UI ਮੋਡ (ਉੱਚ ਕੰਟ੍ਰਾਸਟ ਅਤੇ ਵੱਡਾ ਟੈਕਸਟ)',
    elderlyDesc: 'ਸੀਨੀਅਰ ਸੈਨਿਕਾਂ ਦੁਆਰਾ ਆਸਾਨ ਨੇਵੀਗੇਸ਼ਨ ਲਈ ਫੌਂਟਾਂ ਨੂੰ 20% ਵਧਾਉਂਦਾ ਹੈ, ਕੰਟ੍ਰਾਸਟ ਵਧਾਉਂਦਾ ਹੈ, ਅਤੇ ਬਟਨ ਟੈਪ ਖੇਤਰ ਵਧਾਉਂਦਾ ਹੈ।',
    selectLang: 'Select Language / भाषा चुनें / ਭਾਸ਼ਾ ਚੁਣੋ',
    schoolAdmission: '🏫 ਸਕੂਲ ਦਾਖਲੇ',
    jobs: '💼 ਸੈਨਿਕ ਕਰੀਅਰ',
  },
};

const TABS = [
  'listings',
  'wishlisted',
  'messages',
  'verification',
  'rewards',
  'security',
  'seen',
  'echs',
  'schoolAdmission',
  'jobs',
  'accessibility',
];

export default function ProfileModal({ onClose }) {
  const { user, dbUser, isAdmin } = useAuth();
  const signOut = useAuthStore((s) => s.signOut);
  const rank = useUserStore((s) => s.rank);
  const setRank = useUserStore((s) => s.setRank);
  const showToast = useUiStore((s) => s.showToast);
  const language = useUiStore((s) => s.language);

  const [activeTab, setActiveTab] = useState('listings');
  const [userName, setUserName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const strings = TRANSLATIONS[language] || TRANSLATIONS.en;

  useEffect(() => {
    if (dbUser?.name) setUserName(dbUser.name);
  }, [dbUser?.name]);

  useEffect(() => {
    if (dbUser?.notification && user?.uid) {
      showToast(dbUser.notification, 'ok', 6000);
      clearUserNotification(user.uid).catch(() => {});
    }
  }, [dbUser?.notification, user?.uid, showToast]);

  const handleSaveName = async () => {
    const cleanName = sanitizeText(userName, 60);
    if (!cleanName || !user) return;
    setSavingName(true);
    try {
      await updateUserName(user.uid, cleanName);
      setUserName(cleanName);
      showToast('Profile name updated! 👤', 'ok');
    } catch (err) {
      showToast(normalizeError(err).userMessage, 'err');
    } finally {
      setSavingName(false);
    }
  };

  if (!user) {
    return (
      <Modal
        title="👤 My Dashboard"
        onClose={onClose}
        headerClassName={styles.header}
        closeBtnClassName={styles.closeBtn}
        bodyClassName={styles.body}
      >
        <MultiMethodAuthForm onSuccess={onClose} />
      </Modal>
    );
  }

  const identity = user.phoneNumber || user.email || 'User';
  const points = dbUser?.points || 0;
  const tier = getFaujiTier(points);

  return (
    <Modal
      title={strings.dashboardTitle}
      onClose={onClose}
      height="88vh"
      headerClassName={styles.header}
      closeBtnClassName={styles.closeBtn}
      bodyClassName={styles.body}
    >
      <div className={styles.userCard}>
        <div className={styles.avatar}>{user.phoneNumber ? '📱' : '✉️'}</div>
        <div style={{ flexGrow: 1 }}>
          <div className={styles.userId} style={{ fontWeight: 800, fontSize: 15 }}>
            {identity}
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, marginBottom: 6 }}>
            <input
              type="text"
              placeholder="Enter Name (e.g. Major Sharma)"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="fi"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border2)',
                color: 'var(--text)',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: '11px',
                width: '180px',
                fontWeight: 600,
                margin: 0,
              }}
            />
            <motion.button
              type="button"
              onClick={handleSaveName}
              disabled={savingName}
              className="bp fluid-press"
              style={{
                background: 'var(--accent)',
                color: 'var(--bg)',
                border: 'none',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: '10px',
                fontWeight: 800,
                cursor: 'pointer',
                width: 'auto',
                margin: 0,
              }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              Save
            </motion.button>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
            <div style={{ background: tier.colorVar, color: 'white', fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase' }}>
              {tier.label}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)' }}>
              ⭐ {points} {strings.pointsLabel}
            </div>
          </div>
          <div className={styles.progWrap}>
            <div className={styles.progFill} style={{ width: `${tier.progressPct}%` }} />
          </div>
          {dbUser?.verified === true ? (
            <div style={{ fontSize: 10, color: 'var(--green)', marginTop: 2 }}>✅ Verified defence member</div>
          ) : dbUser?.verified === 'pending' ? (
            <div style={{ fontSize: 10, color: 'var(--accent)', marginTop: 2 }}>⏳ Verification under review</div>
          ) : (
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
              ❌ Not verified. Go to Verification tab.
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
          <motion.button
            type="button"
            className={styles.logout}
            onClick={async () => {
              await signOut();
              onClose();
              showToast('Logged out', 'ok');
            }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            Log Out
          </motion.button>
        </div>
      </div>

      <div className={styles.rankBox}>
        <div className={styles.rankHeader}>
          <div className={styles.rankTitle}>{strings.rankLabel}</div>
          <select className={styles.rankSel} value={rank} onChange={(e) => setRank(e.target.value)}>
            <option value="OR">Serving - OR</option>
            <option value="JCO">Serving - JCO</option>
            <option value="Officer">Serving - Officer</option>
          </select>
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{strings.rankDesc}</div>
      </div>

      {isAdmin && <AdminPanel onClose={onClose} />}

      <div style={{ display: 'flex', gap: 16, borderBottom: '1px solid var(--border2)', marginBottom: 16, paddingBottom: 0, overflowX: 'auto', marginTop: 16 }}>
        {TABS.map((t) => (
          <motion.button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeTab === t ? '2px solid var(--accent)' : '2px solid transparent',
              color: activeTab === t ? 'var(--accent)' : 'var(--muted)',
              fontSize: 13,
              fontWeight: 600,
              paddingBottom: 8,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              textTransform: 'capitalize',
            }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            {strings[t] || t}
          </motion.button>
        ))}
      </div>

      {(activeTab === 'listings' || activeTab === 'wishlisted' || activeTab === 'seen' || activeTab === 'contacted') && (
        <ProfileCollectionsTabs activeTab={activeTab} user={user} onClose={onClose} />
      )}
      {activeTab === 'messages' && <ProfileMessagesTab user={user} onClose={onClose} />}
      {activeTab === 'rewards' && <ProfileRewardsTab identity={identity} points={points} />}
      {activeTab === 'verification' && <ProfileVerificationTab user={user} dbUser={dbUser} />}
      {activeTab === 'security' && <ProfileSecurityTab user={user} onClose={onClose} />}
      {activeTab === 'accessibility' && <ProfileAccessibilityTab strings={strings} />}
      {activeTab === 'echs' && <ProfileEchsTab />}
      {activeTab === 'schoolAdmission' && <ProfileSchoolAdmissionTab />}
      {activeTab === 'jobs' && <ProfileJobsTab />}
    </Modal>
  );
}
