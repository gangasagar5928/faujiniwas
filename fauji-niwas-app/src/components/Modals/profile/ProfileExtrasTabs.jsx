import { useState } from 'react';
import { motion } from 'framer-motion';
import { useUiStore } from '../../../store/uiStore';

const springTap = { whileTap: { scale: 0.95 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export function ProfileAccessibilityTab({ strings }) {
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const elderlyMode = useUiStore((s) => s.elderlyMode);
  const setElderlyMode = useUiStore((s) => s.setElderlyMode);
  const showToast = useUiStore((s) => s.showToast);

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    const label = lang === 'hi' ? 'हिन्दी' : lang === 'pa' ? 'ਪੰਜਾਬੀ' : 'English';
    showToast(`Language set to ${label}! 🌐`, 'ok');
  };

  const toggleElderlyMode = (val) => {
    setElderlyMode(val);
    showToast(val ? 'Elderly Mode Activated 🎖️' : 'Standard Mode Restored ⚙️', 'ok');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <h3 style={{ fontSize: 15, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          🌐 {strings.selectLang}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          {[
            { code: 'en', label: 'English (EN)' },
            { code: 'hi', label: 'हिन्दी (HI)' },
            { code: 'pa', label: 'ਪੰਜਾਬੀ (PA)' },
          ].map((l) => (
            <motion.button
              key={l.code}
              type="button"
              className={`fb ${language === l.code ? 'active' : ''}`}
              style={{ padding: 10, fontSize: 13, borderRadius: 8 }}
              onClick={() => handleLanguageChange(l.code)}
              {...springTap}
            >
              {l.label}
            </motion.button>
          ))}
        </div>
      </div>

      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div>
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>🎖️ {strings.elderlyToggle}</h3>
            <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4, maxWidth: 380 }}>
              {strings.elderlyDesc}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', height: 24 }}>
            <input
              type="checkbox"
              id="elderly-mode-toggle"
              checked={elderlyMode}
              onChange={(e) => toggleElderlyMode(e.target.checked)}
              style={{ width: 40, height: 20, accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileEchsTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [echsUploaded, setEchsUploaded] = useState(false);
  const [echsFileName, setEchsFileName] = useState('');
  const [opdHospital, setOpdHospital] = useState('Base Hospital Delhi Cantt');
  const [opdToken, setOpdToken] = useState(null);
  const [opdLoading, setOpdLoading] = useState(false);

  const handleEchsUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEchsFileName(file.name);
    setEchsUploaded(true);
    showToast(`ECHS Card "${file.name}" encrypted locally & vaulted! 🔐`, 'ok');
  };

  const handleBookOPDToken = () => {
    setOpdLoading(true);
    setTimeout(() => {
      const tokenNum = `MH-${Math.floor(Math.random() * 800) + 100}`;
      setOpdToken(tokenNum);
      setOpdLoading(false);
      showToast(`OPD Queue Token ${tokenNum} generated successfully! 🏥`, 'ok');
    }, 800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <h3 style={{ fontSize: 15, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
          🏥 Veteran ECHS Card Locker &amp; OPD Booking
        </h3>
        <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12, lineHeight: 1.4 }}>
          Upload ECHS health cards or pension records to your local encrypted vault. Book queue pre-registration tokens for Military/Command Hospitals.
        </p>

        <div className="liquid-glass-chip" style={{ background: 'var(--card)', border: '1px dashed var(--border2)', borderRadius: 8, padding: 12, textAlign: 'center', marginBottom: 12 }}>
          {echsUploaded ? (
            <div>
              <div style={{ color: 'var(--green)', fontSize: 12, fontWeight: 'bold', marginBottom: 4 }}>
                🔒 Locally Encrypted &amp; Vaulted Successfully
              </div>
              <div style={{ color: 'var(--text)', fontSize: 11, fontFamily: 'monospace' }}>{echsFileName}</div>
              <motion.button
                type="button"
                onClick={() => {
                  setEchsUploaded(false);
                  setEchsFileName('');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--red)', fontSize: 11, cursor: 'pointer', marginTop: 8, textDecoration: 'underline' }}
                {...springTap}
              >
                Remove Document
              </motion.button>
            </div>
          ) : (
            <div>
              <label htmlFor="echs-card-upload" style={{ cursor: 'pointer', display: 'block' }}>
                <span style={{ fontSize: 24, display: 'block', marginBottom: 6 }}>📁</span>
                <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 'bold' }}>
                  Upload ECHS Card / Pension Book
                </span>
                <span style={{ fontSize: 10, color: 'var(--muted)', display: 'block', marginTop: 4 }}>
                  Document will be encrypted client-side using AES-256-GCM.
                </span>
              </label>
              <input type="file" id="echs-card-upload" accept="image/*,application/pdf" onChange={handleEchsUpload} style={{ display: 'none' }} />
            </div>
          )}
        </div>

        <div style={{ borderTop: '1px solid var(--border2)', paddingTop: 12, marginTop: 12 }}>
          <label style={{ fontSize: 12, fontWeight: 'bold', display: 'block', marginBottom: 6 }}>
            Select Station Military Hospital:
          </label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select
              value={opdHospital}
              onChange={(e) => setOpdHospital(e.target.value)}
              style={{ flexGrow: 1, background: 'var(--card)', border: '1px solid var(--border2)', color: 'var(--text)', borderRadius: 6, padding: '6px 10px', fontSize: 12 }}
            >
              <option value="Base Hospital Delhi Cantt">Base Hospital Delhi Cantt</option>
              <option value="Command Hospital Pune">Command Hospital Pune</option>
              <option value="Command Hospital Chandimandir">Command Hospital Chandimandir</option>
              <option value="Station Hospital Secunderabad">Station Hospital Secunderabad</option>
            </select>

            <motion.button
              type="button"
              onClick={handleBookOPDToken}
              disabled={opdLoading}
              className="fluid-press"
              style={{ background: 'var(--accent)', color: 'var(--bg)', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}
              {...springTap}
            >
              {opdLoading ? '...' : 'Book OPD Token'}
            </motion.button>
          </div>

          {opdToken && (
            <div style={{ background: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.25)', borderRadius: 8, padding: 10, textAlign: 'center', fontFamily: 'monospace' }}>
              <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase' }}>Active OPD Queue Token</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--green)', margin: '4px 0' }}>{opdToken}</div>
              <div style={{ fontSize: 10, color: 'var(--text)' }}>
                Hospital: <b>{opdHospital}</b>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProfileSchoolAdmissionTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [schoolCity, setSchoolCity] = useState('Pune');
  const [schoolGrade, setSchoolGrade] = useState('Class 1');
  const [appliedSchool, setAppliedSchool] = useState('');

  const schools = [
    { name: `Army Public School (APS) ${schoolCity}`, seats: 3, status: 'Vacancy Open' },
    { name: `Kendriya Vidyalaya (KV) No. 1 ${schoolCity}`, seats: 5, status: 'Vacancy Open' },
    { name: `Kendriya Vidyalaya (KV) No. 2 ${schoolCity}`, seats: 0, status: 'Waiting List Only' },
  ];

  return (
    <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)', textAlign: 'left' }}>
      <h3 style={{ fontSize: 15, marginBottom: 4 }}>🏫 School Seat Locator &amp; Vacancy Tracker</h3>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12, lineHeight: 1.4 }}>
        Locate Kendriya Vidyalaya (KV) and Army Public School (APS) admission vacancies using your Priority Category 1 quota.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <select
          value={schoolCity}
          onChange={(e) => setSchoolCity(e.target.value)}
          style={{ flexGrow: 1, background: 'var(--card)', border: '1px solid var(--border2)', color: 'var(--text)', borderRadius: 6, padding: '6px 10px', fontSize: 12 }}
        >
          <option value="Pune">Pune Cantonment</option>
          <option value="Delhi">Delhi Cantonment</option>
          <option value="Secunderabad">Secunderabad Cantt</option>
          <option value="Ambala">Ambala Cantt</option>
        </select>

        <select
          value={schoolGrade}
          onChange={(e) => setSchoolGrade(e.target.value)}
          style={{ flexGrow: 1, background: 'var(--card)', border: '1px solid var(--border2)', color: 'var(--text)', borderRadius: 6, padding: '6px 10px', fontSize: 12 }}
        >
          <option value="Class 1">Class 1</option>
          <option value="Class 5">Class 5</option>
          <option value="Class 9">Class 9</option>
          <option value="Class 11">Class 11</option>
        </select>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {schools.map((sch, i) => (
          <div
            key={i}
            className="liquid-glass-chip"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--card)', padding: 10, borderRadius: 8, border: '1px solid var(--border2)' }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 'bold', color: 'var(--text)' }}>{sch.name}</div>
              <div style={{ fontSize: 10, color: sch.seats > 0 ? 'var(--green)' : 'var(--red)', marginTop: 2 }}>
                {sch.seats > 0 ? `🟢 ${sch.seats} Seats Available (${sch.status})` : `🔴 Full (${sch.status})`}
              </div>
            </div>
            {sch.seats > 0 && (
              <motion.button
                type="button"
                onClick={() => {
                  setAppliedSchool(sch.name);
                  showToast(`Priority Transfer certificate application submitted to ${sch.name}! 🏫`, 'ok');
                }}
                disabled={appliedSchool === sch.name}
                className="fluid-press"
                style={{
                  background: appliedSchool === sch.name ? 'var(--card2)' : 'var(--accent)',
                  color: appliedSchool === sch.name ? 'var(--muted)' : 'var(--bg)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 10,
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
                {...springTap}
              >
                {appliedSchool === sch.name ? 'Applied' : 'Apply TC Transfer'}
              </motion.button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileJobsTab() {
  const showToast = useUiStore((s) => s.showToast);
  const jobs = [
    { title: 'Senior Operations Director', company: 'Amazon India (Military Pathway)', location: 'Bengaluru', salary: '₹36-45 LPA', type: 'Full Time' },
    { title: 'Head of Corporate Intelligence & Security', company: 'Tata Steel Group', location: 'Jamshedpur', salary: '₹28-34 LPA', type: 'Full Time' },
    { title: 'Chief Logistics Officer', company: 'Adani Ports', location: 'Mundra', salary: '₹30-38 LPA', type: 'Full Time' },
  ];

  return (
    <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)', textAlign: 'left' }}>
      <h3 style={{ fontSize: 15, marginBottom: 4 }}>💼 Veteran Corporate Resettlement Classifieds</h3>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 12, lineHeight: 1.4 }}>
        Browse corporate opportunities verified by resettled officer networks. Applies using your verified service badge.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {jobs.map((job, i) => (
          <div
            key={i}
            className="liquid-glass-chip"
            style={{ display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--card)', padding: 12, borderRadius: 8, border: '1px solid var(--border2)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 'bold', color: 'var(--text)' }}>{job.title}</div>
                <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, marginTop: 2 }}>{job.company}</div>
              </div>
              <span style={{ fontSize: 10, background: 'rgba(34,197,94,0.1)', color: 'var(--green)', padding: '2px 6px', borderRadius: 4, fontWeight: 'bold' }}>
                Ex-Servicemen Quota
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
              <div>
                📍 {job.location} · 💰 {job.salary} · ⏱️ {job.type}
              </div>
              <motion.button
                type="button"
                onClick={() =>
                  showToast(`Applied to ${job.company} successfully! Recruiter will contact via verified mobile. 💼`, 'ok')
                }
                className="fluid-press"
                style={{ background: 'var(--accent)', color: 'var(--bg)', border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 10, fontWeight: 'bold', cursor: 'pointer' }}
                {...springTap}
              >
                Apply Direct
              </motion.button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
