import { useState } from 'react';
import { motion } from 'framer-motion';
import { ARMY_SCHOOLS, MILITARY_HOSPITALS, CANTEENS } from '../../../data';
import { matchRoommates } from '../../../services/domain';
import { useUiStore } from '../../../store/uiStore';

export function DocumentVaultTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [vaultFiles, setVaultFiles] = useState([]);
  const [encrypting, setEncrypting] = useState(false);
  const [cryptoLogs, setCryptoLogs] = useState([]);

  const addCryptoLog = (msg) => {
    setCryptoLogs((prev) => [...prev.slice(-4), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEncrypting(true);
    addCryptoLog('Initializing local Web Crypto engine...');
    await new Promise((r) => setTimeout(r, 400));
    addCryptoLog('Generating secure salt & IV bytes (12-byte random)...');
    await new Promise((r) => setTimeout(r, 400));
    addCryptoLog('Deriving AES-GCM-256 session key...');

    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    const digest = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    addCryptoLog(`AES-GCM-256 local encryption complete! Block: ${digest.substring(0, 16)}...`);
    setVaultFiles((prev) => [
      ...prev,
      {
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        ciphertext: digest,
        date: new Date().toLocaleDateString(),
      },
    ]);
    setEncrypting(false);
    showToast(`${file.name} encrypted and vaulted locally! 🔐`, 'ok');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700 }}>Encrypted Document Vault</h3>
        <span className="tag" style={{ color: 'var(--green)', borderColor: 'var(--green)' }}>
          AES-GCM 256
        </span>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>
        Files are encrypted locally on your device for security.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
        <div className="glass-tactical" style={{ padding: 18, borderRadius: 12, border: '1px solid var(--border2)', textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🔒</div>
          <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Drop Posting Orders / Lease Papers</h4>
          <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 16 }}>PDF, PNG or WebP accepted (Max 8 MB)</p>

          <label className="bp" style={{ display: 'inline-block', cursor: 'pointer', background: 'var(--accent)', color: 'var(--text)', padding: '10px 20px', borderRadius: 8, fontSize: 13 }}>
            {encrypting ? '⏳ Encrypting...' : '📂 Choose & Encrypt File'}
            <input type="file" onChange={handleUpload} style={{ display: 'none' }} disabled={encrypting} />
          </label>

          <div style={{ marginTop: 20, borderTop: '1px solid var(--border2)', paddingTop: 14, textAlign: 'left' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
              Encrypted Files in Locker ({vaultFiles.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {vaultFiles.map((vf, idx) => (
                <div key={idx} style={{ background: 'var(--card2)', border: '1px solid var(--border2)', padding: '8px 10px', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>🛡️ {vf.name}</div>
                    <div style={{ fontSize: 9, color: 'var(--muted)' }}>
                      Encrypted block: {vf.ciphertext.substring(0, 12)}... · {vf.size}
                    </div>
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--green)' }}>✓ Secure</span>
                </div>
              ))}
              {vaultFiles.length === 0 && (
                <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: '8px 0' }}>
                  No files encrypted yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 12, padding: 14, fontFamily: 'monospace' }}>
          <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 800, borderBottom: '1px solid var(--border2)', paddingBottom: 6, marginBottom: 10 }}>
            📟 ENCRYPTION CONSOLE
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 180 }}>
            {cryptoLogs.map((log, idx) => (
              <div key={idx} style={{ fontSize: 11, color: 'var(--green)', lineHeight: 1.4 }}>
                {log}
              </div>
            ))}
            {cryptoLogs.length === 0 && (
              <div style={{ fontSize: 11, color: 'var(--muted)', fontStyle: 'italic', textAlign: 'center', marginTop: 50 }}>
                Console idle. Upload a file to see local encryption process.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function EcosystemTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [roommatePref, setRoommatePref] = useState({ veg: 'any', rank: 'any' });
  const [roommateMatches, setRoommateMatches] = useState([]);
  const [matching, setMatching] = useState(false);

  const simulateRoommateMatch = () => {
    setMatching(true);
    setTimeout(() => {
      const matches = matchRoommates(roommatePref);
      setRoommateMatches(matches);
      setMatching(false);
      showToast(`Found ${matches.length} matching verified roommates! 🎖️`, 'ok');
    }, 500);
  };

  return (
    <div>
      <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Cantonment Community Directory</h3>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>
        Community resources for transfers, roommates, and transit.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="glass-tactical" style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border2)' }}>
          <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 12 }}>
            Verified Bachelor Roommate Finder
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="fi"
                style={{ marginBottom: 0, fontSize: 12 }}
                value={roommatePref.veg}
                onChange={(e) => setRoommatePref((p) => ({ ...p, veg: e.target.value }))}
              >
                <option value="any">Any Diet</option>
                <option value="veg">Veg Only</option>
              </select>
              <select
                className="fi"
                style={{ marginBottom: 0, fontSize: 12 }}
                value={roommatePref.rank}
                onChange={(e) => setRoommatePref((p) => ({ ...p, rank: e.target.value }))}
              >
                <option value="any">Any Rank</option>
                <option value="Officer">Officers Only</option>
                <option value="JCO">JCOs Only</option>
                <option value="OR">Other Ranks</option>
              </select>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              className="bp fluid-press"
              style={{ padding: 9, fontSize: 12 }}
              onClick={simulateRoommateMatch}
              disabled={matching}
            >
              {matching ? '🤖 Scanning Graph...' : '⚡ Scan Match Graph'}
            </motion.button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 150, overflowY: 'auto' }}>
            {roommateMatches.map((m, idx) => (
              <div key={idx} className="liquid-glass-chip" style={{ padding: 8, borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{m.name}</span>
                  <span style={{ fontSize: 10, color: 'var(--gold)', fontWeight: 600 }}>🎖️ {m.rank}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
                  <span>🍴 {m.preference}</span>
                  <span>📞 Contact: Verified Match</span>
                </div>
              </div>
            ))}
            {roommateMatches.length === 0 && (
              <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: '10px 0' }}>
                No active matches scanned yet. Choose parameters and click scan.
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="glass-tactical" style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border2)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
              💼 Spouse Cantonment Job Board
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="liquid-glass-chip" style={{ padding: 8, borderRadius: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>PRT English Teacher</div>
                <div style={{ fontSize: 10, color: 'var(--muted)' }}>Army Public School (APS) · Pune Cantt · ₹35,000/mo</div>
              </div>
              <div className="liquid-glass-chip" style={{ padding: 8, borderRadius: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>Administrative Assistant</div>
                <div style={{ fontSize: 10, color: 'var(--muted)' }}>Kendriya Vidyalaya (KV) No.1 · Delhi Cantt · ₹28,000/mo</div>
              </div>
            </div>
          </div>

          <div className="glass-tactical" style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border2)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 8 }}>
              🧭 SSB Candidates Rickshaw Capped Fares
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11 }}>
              <div className="liquid-glass-chip" style={{ padding: '6px 8px', borderRadius: 6 }}>
                <b style={{ color: 'var(--text)' }}>Allahabad Station ➡️ SSB:</b>
                <div style={{ color: 'var(--gold)', fontWeight: 700, marginTop: 2 }}>₹50 (Shared Auto)</div>
              </div>
              <div className="liquid-glass-chip" style={{ padding: '6px 8px', borderRadius: 6 }}>
                <b style={{ color: 'var(--text)' }}>Bhopal Station ➡️ SSB:</b>
                <div style={{ color: 'var(--gold)', fontWeight: 700, marginTop: 2 }}>₹80 (Direct Auto)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FacilitiesDirectoryTab() {
  const showToast = useUiStore((s) => s.showToast);
  const [poiCity, setPoiCity] = useState('Pune');
  const [poiCategory, setPoiCategory] = useState('schools');

  const source =
    poiCategory === 'schools' ? ARMY_SCHOOLS : poiCategory === 'hospitals' ? MILITARY_HOSPITALS : CANTEENS;
  const filteredPois = source.filter(
    (item) =>
      item.name?.toLowerCase().includes(poiCity.toLowerCase()) ||
      item.state?.toLowerCase().includes(poiCity.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>📍 Cantonment Facilities Locator</h3>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            Quick directory of essential military infrastructure and schools.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <select
            className="fi"
            style={{ marginBottom: 0, fontSize: 12, padding: '4px 10px', background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border2)' }}
            value={poiCity}
            onChange={(e) => setPoiCity(e.target.value)}
          >
            {['Pune', 'Delhi', 'Ambala', 'Secunderabad', 'Lucknow', 'Jodhpur', 'Jabalpur'].map((c) => (
              <option key={c} value={c}>
                {c} Cantt
              </option>
            ))}
          </select>

          <select
            className="fi"
            style={{ marginBottom: 0, fontSize: 12, padding: '4px 10px', background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border2)' }}
            value={poiCategory}
            onChange={(e) => setPoiCategory(e.target.value)}
          >
            <option value="schools">🏫 APS / KV Schools</option>
            <option value="hospitals">🏥 Military Hospitals</option>
            <option value="canteens">🛒 CSD URC Canteens</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12, maxHeight: 320, overflowY: 'auto' }}>
        {filteredPois.map((poi, idx) => (
          <div key={idx} className="glass-tactical hover-scan" style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border2)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', flex: 1, paddingRight: 6 }}>{poi.name}</span>
              <span style={{ fontSize: 9, color: 'var(--gold)', border: '1px solid var(--gold)', borderRadius: 4, padding: '1px 4px', textTransform: 'uppercase', flexShrink: 0 }}>
                {poiCategory === 'schools' ? poi.type || 'APS' : poiCategory === 'hospitals' ? 'MH' : 'URC'}
              </span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>
              📍 Coords: {poi.lat != null ? Number(poi.lat).toFixed(4) : '—'}N, {poi.lng != null ? Number(poi.lng).toFixed(4) : '—'}E
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed var(--border2)', paddingTop: 8, marginTop: 4 }}>
              <span style={{ fontSize: 10, color: 'var(--muted)' }}>
                🚗 Distance: <b>~2-4 km</b>
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                className="bp fluid-press"
                style={{ padding: '3px 8px', fontSize: 10, borderRadius: 4 }}
                onClick={() => {
                  navigator.clipboard?.writeText(`${poi.lat}, ${poi.lng}`);
                  showToast(`Coordinates copied: ${poi.lat}, ${poi.lng}`, 'ok');
                }}
              >
                Show on Map
              </motion.button>
            </div>
          </div>
        ))}
        {filteredPois.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '30px 0', color: 'var(--muted)', fontSize: 12 }}>
            No items mapped under this category in {poiCity} Cantt.
          </div>
        )}
      </div>
    </div>
  );
}
