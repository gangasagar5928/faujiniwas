import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { STORAGE_KEYS } from '../../config/constants';
import { readJsonStorage, writeJsonStorage } from '../../utils/storage';
import { TimelineTab } from './relocation/TimelineTab';
import { BudgetEstimatorTab } from './relocation/BudgetEstimatorTab';
import {
  DocumentVaultTab,
  EcosystemTab,
  FacilitiesDirectoryTab,
} from './relocation/VaultAndEcosystemTabs';
import { MoversTab, BulletinBoardTab } from './relocation/MoversAndBulletinTabs';
import styles from './ProfileModal.module.css';

const TABS = [
  { id: 'timeline', label: '📅 Relocation Timeline', title: 'Task Schedule' },
  { id: 'budget', label: '💰 Cost & Price Estimator', title: 'TA/DA Allowance & Smart Price Estimator' },
  { id: 'vault', label: '🔐 Document Vault', title: 'Local Encryption Locker' },
  { id: 'ecosystem', label: '🎖️ Ecosystem & Guides', title: 'Community Guides' },
  { id: 'poi', label: '📍 Cantonment Facilities', title: 'CSD, Hospitals, Schools Directory' },
  { id: 'movers', label: '🚚 Packers & Movers', title: 'Discount Pools' },
  { id: 'bulletin', label: '📢 Cantonment Notice Board', title: 'Notices' },
];

export default function RelocationModal({ onClose }) {
  const [activeTab, setActiveTab] = useState('timeline');
  const [rank, setRank] = useState('JCO');
  const [packersCost, setPackersCost] = useState(28000);
  const [checkedTasks, setCheckedTasks] = useState(() =>
    readJsonStorage(STORAGE_KEYS.RELOCATION_TASKS, {})
  );

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.RELOCATION_TASKS, checkedTasks);
  }, [checkedTasks]);

  const toggleTask = (taskId) => {
    setCheckedTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="mc glass-tactical"
        style={{
          maxWidth: 840,
          width: '95%',
          height: '88vh',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className={styles.header} style={{ borderBottom: '1px solid var(--border2)', paddingBottom: 16 }}>
          <div>
            <h2 className="mh2" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 20 }}>
              🪖 PCS Assistant &amp; Relocation Suite
            </h2>
            <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              Serving All-India Cantonments — Dynamic Command Center
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            className={`${styles.closeBtn} fluid-press`}
            onClick={onClose}
            style={{ top: 16 }}
          >
            ✕
          </motion.button>
        </div>

        <div style={{ display: 'flex', gap: 6, padding: '12px 20px 4px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
          {TABS.map((t) => (
            <motion.button
              key={t.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              className={`fb liquid-glass-chip fluid-press ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
              style={{ padding: '8px 14px', fontSize: 12, borderRadius: 8 }}
              title={t.title}
            >
              {t.label}
            </motion.button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column' }}>
          {activeTab === 'timeline' && (
            <TimelineTab rank={rank} setRank={setRank} checkedTasks={checkedTasks} toggleTask={toggleTask} />
          )}
          {activeTab === 'budget' && (
            <BudgetEstimatorTab rank={rank} setRank={setRank} packersCost={packersCost} setPackersCost={setPackersCost} />
          )}
          {activeTab === 'vault' && <DocumentVaultTab />}
          {activeTab === 'ecosystem' && <EcosystemTab />}
          {activeTab === 'poi' && <FacilitiesDirectoryTab />}
          {activeTab === 'movers' && <MoversTab packersCost={packersCost} />}
          {activeTab === 'bulletin' && <BulletinBoardTab />}
        </div>

        <div
          className={styles.footer}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border2)',
            paddingTop: 14,
            paddingBottom: 16,
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="live-dot" /> Relocation Dashboard Active
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            className="fb active fluid-press"
            onClick={onClose}
            style={{ padding: '6px 16px', fontSize: 12 }}
          >
            Acknowledge &amp; Close
          </motion.button>
        </div>
      </div>
    </div>
  );
}
