import { useState } from 'react';
import { motion } from 'framer-motion';
import { INITIAL_BULLETIN_NOTICES } from '../../../data';
import { buildClassifiedNotice } from '../../../services/domain';
import { useUiStore } from '../../../store/uiStore';

export function MoversTab({ packersCost }) {
  const showToast = useUiStore((s) => s.showToast);
  const [selectedMover, setSelectedMover] = useState('Army Welfare Logistics (AWL)');
  const [poolJoined, setPoolJoined] = useState(false);
  const [poolSize, setPoolSize] = useState(8);
  const [insuranceSelected, setInsuranceSelected] = useState(true);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  return (
    <div>
      <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>🚚 Packers &amp; Movers</h3>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>
        Join seasonal transfer pools to cluster shipping requests and get group discounts with vetted movers.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
        <div className="glass-tactical" style={{ padding: 18, borderRadius: 12, border: '1px solid var(--border2)' }}>
          <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--accent)' }}>Book Vetted Movers</h4>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>
              Select Mover Agency
            </label>
            <select
              className="fi"
              style={{ fontSize: 12, background: 'var(--card2)', color: 'var(--text)', border: '1px solid var(--border)' }}
              value={selectedMover}
              onChange={(e) => setSelectedMover(e.target.value)}
            >
              <option value="Army Welfare Logistics (AWL)">Welfare Logistics (AWL) - Vetted (15% base disc.)</option>
              <option value="Agarwal Packers & Movers (Military Division)">Agarwal Packers &amp; Movers (Defence Division)</option>
              <option value="Gati KWE Defence Cargo">Gati KWE Cargo</option>
            </select>
          </div>

          <div style={{ background: 'rgba(255,215,0,0.03)', border: '1px solid rgba(255,215,0,0.2)', padding: 12, borderRadius: 8, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>🎖️ Seasonal Transfer Pool</span>
              <span className="tag" style={{ color: 'var(--green)', borderColor: 'var(--green)', padding: '1px 6px' }}>
                Active
              </span>
            </div>
            <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 10 }}>
              Multiple personnel are moving on this route. Join the pool to save.
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
              <span>
                Current Members: <b>{poolSize}</b> / 10
              </span>
              <span style={{ color: 'var(--green)', fontWeight: 800 }}>
                {poolSize >= 9 ? '🔥 35% Discount Reached!' : poolSize >= 6 ? '✨ 25% Discount Active' : '15% Base'}
              </span>
            </div>
            <div style={{ width: '100%', height: 8, background: 'var(--border2)', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
              <div style={{ width: `${(poolSize / 10) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--gold), var(--green))', borderRadius: 4, transition: 'width 0.3s' }} />
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              className={`fb liquid-glass-chip fluid-press ${poolJoined ? 'active' : ''}`}
              style={{
                width: '100%',
                padding: '6px 12px',
                fontSize: 11,
                background: poolJoined ? 'rgba(34,197,94,0.1)' : 'rgba(255,215,0,0.1)',
                color: poolJoined ? 'var(--green)' : 'var(--gold)',
                borderColor: poolJoined ? 'var(--green)' : 'var(--gold)',
              }}
              onClick={() => {
                if (poolJoined) {
                  setPoolJoined(false);
                  setPoolSize((p) => p - 1);
                  showToast('Opted out of Transfer Pool.', 'ok');
                } else {
                  setPoolJoined(true);
                  setPoolSize((p) => p + 1);
                  showToast('Joined Seasonal Transfer Pool! 35% discount active. 🎉', 'ok');
                }
              }}
            >
              {poolJoined ? '✓ Joined Pool (35% Off Applied)' : '🤝 Join Transfer Pool (Boost Discount)'}
            </motion.button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <input
              type="checkbox"
              id="insurance"
              checked={insuranceSelected}
              onChange={(e) => setInsuranceSelected(e.target.checked)}
              style={{ accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
            <label htmlFor="insurance" style={{ fontSize: 11, cursor: 'pointer', color: 'var(--text)' }}>
              Add transit insurance for household goods (₹1,500)
            </label>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            className="bp fluid-press"
            style={{ width: '100%', padding: 10, fontSize: 13, background: bookingConfirmed ? 'var(--green)' : 'var(--accent)', color: 'var(--text)' }}
            onClick={() => {
              setBookingConfirmed(true);
              showToast(`Movers booking request submitted for ${selectedMover}! 🚚`, 'ok');
            }}
          >
            {bookingConfirmed ? '✓ Booking Request Submitted' : '🚚 Book Packers & Movers'}
          </motion.button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="glass-tactical" style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border2)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
              📋 Pool Shipping Fare Structure
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11, color: 'var(--muted)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                <span>Base Freight Quote:</span>
                <span style={{ color: 'var(--text)' }}>₹{packersCost.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                <span>Pool Group Discount (35%):</span>
                <span style={{ color: 'var(--green)' }}>-₹{Math.round(packersCost * 0.35).toLocaleString('en-IN')}</span>
              </div>
              {insuranceSelected && (
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                  <span>Transit Insurance:</span>
                  <span style={{ color: 'var(--text)' }}>+₹1,500</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, color: 'var(--text)', paddingTop: 4 }}>
                <span>Total Capped Charge:</span>
                <span>
                  ₹{Math.round(packersCost * (poolJoined ? 0.65 : 1) + (insuranceSelected ? 1500 : 0)).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-tactical" style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border2)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 8 }}>
              📦 Transit &amp; Security Vetting
            </h4>
            <ul style={{ paddingLeft: 14, fontSize: 11, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>All movers have verified base entry gatepasses.</li>
              <li>Standard household packaging (waterproof, scratchproof).</li>
              <li>Defence-priority claims assistance (settled in 48 hours).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BulletinBoardTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [canttBoardCity, setCanttBoardCity] = useState('Pune Cantt');
  const [newNoticeText, setNewNoticeText] = useState('');
  const [noticesList, setNoticesList] = useState(INITIAL_BULLETIN_NOTICES);

  const handleAddNotice = () => {
    if (!newNoticeText.trim()) return;
    setNoticesList((prev) => [buildClassifiedNotice(newNoticeText), ...prev]);
    setNewNoticeText('');
    showToast('Bulletin notice published successfully! 📢', 'ok');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>📢 Cantonment Notice Board</h3>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            Local announcements and community updates.
          </p>
        </div>
        <select
          className="fi"
          style={{ marginBottom: 0, fontSize: 12, padding: '4px 10px', background: 'var(--card2)', color: 'var(--text)', border: '1px solid var(--border)' }}
          value={canttBoardCity}
          onChange={(e) => setCanttBoardCity(e.target.value)}
        >
          <option value="Delhi Cantt">Delhi Cantt Station</option>
          <option value="Pune Cantt">Pune Cantt Station</option>
          <option value="Ambala Cantt">Ambala Cantt Station</option>
          <option value="Secunderabad Cantt">Secunderabad Cantt</option>
        </select>
      </div>

      <div className="glass-tactical" style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border2)', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="fi"
            placeholder="Publish urgent notice (e.g. KV Admissions close tomorrow, Lost canteen card...)"
            style={{ flex: 1, marginBottom: 0, fontSize: 12 }}
            value={newNoticeText}
            onChange={(e) => setNewNoticeText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddNotice()}
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            className="bp fluid-press"
            style={{ padding: '6px 16px', fontSize: 12, background: 'var(--accent)', color: 'var(--text)' }}
            onClick={handleAddNotice}
          >
            📢 Post
          </motion.button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 300, overflowY: 'auto', paddingRight: 4 }}>
        {noticesList.map((n) => (
          <div
            key={n.id}
            className="liquid-glass-chip"
            style={{
              background: n.type === 'blood' ? 'rgba(244,63,94,0.04)' : 'var(--card2)',
              border: n.type === 'blood' ? '1px solid rgba(244,63,94,0.2)' : '1px solid var(--border2)',
              borderRadius: 10,
              padding: 12,
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
            }}
          >
            <div style={{ fontSize: 20 }}>
              {n.type === 'school' ? '🏫' : n.type === 'blood' ? '🩸' : n.type === 'lost' ? '🎫' : '🎖️'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: n.type === 'blood' ? 'var(--red)' : 'var(--text)' }}>
                  {n.title}
                </span>
                <span style={{ fontSize: 10, color: 'var(--muted)' }}>{n.date}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.4 }}>{n.body}</p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              className="liquid-glass-chip fluid-press"
              style={{
                background: 'var(--card2)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '4px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                cursor: 'pointer',
                color: 'var(--text)',
              }}
              onClick={() => {
                setNoticesList((prev) =>
                  prev.map((item) => (item.id === n.id ? { ...item, votes: item.votes + 1 } : item))
                );
                showToast('Upvoted notice!', 'ok');
              }}
            >
              <span style={{ fontSize: 10 }}>▲</span>
              <span style={{ fontSize: 10, fontWeight: 800 }}>{n.votes}</span>
            </motion.button>
          </div>
        ))}
      </div>
    </div>
  );
}
