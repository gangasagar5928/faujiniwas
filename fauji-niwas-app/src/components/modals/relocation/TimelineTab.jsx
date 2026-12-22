import { motion } from 'framer-motion';
import { RELOCATION_TIMELINE_DATA } from '../../../data';

export function TimelineTab({ rank, setRank, checkedTasks, toggleTask }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>Relocation Timeline</h3>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            Rank-specific task scheduler (persists locally).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['OR', 'JCO', 'Officer'].map((r) => (
            <motion.button
              key={r}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setRank(r)}
              className={`fb liquid-glass-chip fluid-press ${rank === r ? 'active' : ''}`}
              style={{ padding: '6px 12px', fontSize: 11 }}
            >
              {r} List
            </motion.button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {(RELOCATION_TIMELINE_DATA[rank] || []).map((t) => {
          const isChecked = Boolean(checkedTasks[t.id]);
          return (
            <motion.div
              key={t.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleTask(t.id)}
              className="hover-scan fluid-press"
              style={{
                display: 'flex',
                gap: 14,
                alignItems: 'center',
                background: isChecked ? 'rgba(34, 197, 94, 0.04)' : 'var(--card2)',
                border: isChecked ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid var(--border2)',
                borderRadius: 10,
                padding: '12px 16px',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => {}}
                style={{ accentColor: 'var(--green)', width: 16, height: 16, cursor: 'pointer' }}
              />
              <div style={{ flex: 1 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: isChecked ? 'var(--green)' : 'var(--accent)',
                    display: 'inline-block',
                    background: isChecked ? 'rgba(34,197,94,0.1)' : 'rgba(255,153,51,0.08)',
                    padding: '2px 6px',
                    borderRadius: 4,
                    marginBottom: 4,
                    textTransform: 'uppercase',
                  }}
                >
                  {t.label}
                </span>
                <div
                  style={{
                    fontSize: 13,
                    textDecoration: isChecked ? 'line-through' : 'none',
                    color: isChecked ? 'var(--muted)' : 'var(--text)',
                  }}
                >
                  {t.task}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
