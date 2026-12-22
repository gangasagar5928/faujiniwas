import { useState } from 'react';
import {
  CITY_BASELINES,
  calculateLuggageReimbursement,
  evaluateRelocationHra,
} from '../../../services/domain';

export function BudgetEstimatorTab({ rank, setRank, packersCost, setPackersCost }) {
  const [distance, setDistance] = useState(1000);
  const [estimatedLuggageWeight, setEstimatedLuggageWeight] = useState(5000);
  const [estCity, setEstCity] = useState('Pune');
  const [estBhk, setEstBhk] = useState('2BHK');
  const [estFurnishing, setEstFurnishing] = useState('Semi');

  const { govLimit, govReimbursement, budgetVariance } = calculateLuggageReimbursement({
    rank,
    distanceKm: distance,
    luggageWeightKg: estimatedLuggageWeight,
    packersCost,
  });

  const hraCalc = evaluateRelocationHra({
    rank,
    city: estCity,
    bhk: estBhk,
    furnishing: estFurnishing,
  });

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: 'var(--accent)' }}>
            💰 TA/DA Luggage Allowance
          </h3>
          <div className="glass-tactical" style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border2)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Posting Distance: <b>{distance} km</b>
              </label>
              <input
                type="range"
                min="100"
                max="3000"
                step="50"
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Weight payload: <b>{estimatedLuggageWeight} kg</b>
              </label>
              <input
                type="range"
                min="500"
                max="15000"
                step="250"
                value={estimatedLuggageWeight}
                onChange={(e) => setEstimatedLuggageWeight(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <span style={{ fontSize: 9, color: 'var(--muted)', display: 'block', marginTop: 4 }}>
                Rank limits allowed: <b>{govLimit.weight} kg</b>
              </span>
            </div>

            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Vetted Movers Quote: <b>₹{packersCost.toLocaleString('en-IN')}</b>
              </label>
              <input
                type="range"
                min="5000"
                max="100000"
                step="1000"
                value={packersCost}
                onChange={(e) => setPackersCost(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>

            <div style={{ background: 'var(--card2)', padding: 12, borderRadius: 8, marginTop: 4, border: '1px solid var(--border2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--muted)' }}>Govt Refund Cap:</span>
                <span style={{ color: 'var(--text)', fontWeight: 700 }}>₹{govReimbursement.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 4 }}>
                <span style={{ color: 'var(--muted)' }}>Estimated Cost:</span>
                <span style={{ color: 'var(--text)', fontWeight: 700 }}>₹{packersCost.toLocaleString('en-IN')}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  fontWeight: 800,
                  borderTop: '1px solid var(--border)',
                  paddingTop: 6,
                  marginTop: 6,
                  color: budgetVariance >= 0 ? 'var(--green)' : 'var(--red)',
                }}
              >
                <span>{budgetVariance >= 0 ? 'Savings:' : 'Out of Pocket:'}</span>
                <span>₹{Math.abs(budgetVariance).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: 'var(--accent)' }}>
            🤖 AI Smart Rent Estimator
          </h3>
          <div className="glass-tactical" style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border2)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase' }}>Cantonment City</label>
                <select
                  className="fi"
                  style={{ fontSize: 11, padding: 6, background: 'var(--bg)', border: '1px solid var(--border2)', width: '100%' }}
                  value={estCity}
                  onChange={(e) => setEstCity(e.target.value)}
                >
                  {Object.keys(CITY_BASELINES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase' }}>Configuration</label>
                <select
                  className="fi"
                  style={{ fontSize: 11, padding: 6, background: 'var(--bg)', border: '1px solid var(--border2)', width: '100%' }}
                  value={estBhk}
                  onChange={(e) => setEstBhk(e.target.value)}
                >
                  <option value="1BHK">1 BHK</option>
                  <option value="2BHK">2 BHK</option>
                  <option value="3BHK">3 BHK</option>
                  <option value="PG/Room">PG / Single Room</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase' }}>Furnishing</label>
                <select
                  className="fi"
                  style={{ fontSize: 11, padding: 6, background: 'var(--bg)', border: '1px solid var(--border2)', width: '100%' }}
                  value={estFurnishing}
                  onChange={(e) => setEstFurnishing(e.target.value)}
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi">Semi-Furnished</option>
                  <option value="Fully">Fully Furnished</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase' }}>Relocating Rank</label>
                <select
                  className="fi"
                  style={{ fontSize: 11, padding: 6, background: 'var(--bg)', border: '1px solid var(--border2)', width: '100%' }}
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                >
                  <option value="OR">Other Ranks (OR)</option>
                  <option value="JCO">JCOs</option>
                  <option value="Officer">Commissioned Officers</option>
                </select>
              </div>
            </div>

            <div style={{ background: 'rgba(255,215,0,0.03)', border: '1px solid rgba(255,215,0,0.2)', padding: 12, borderRadius: 8, marginTop: 6 }}>
              <div style={{ fontSize: 10, color: 'var(--gold)', fontWeight: 800 }}>ESTIMATED FAIR MARKET RENT RANGE</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', margin: '4px 0' }}>
                ₹{hraCalc.estimate.min.toLocaleString('en-IN')} - ₹{hraCalc.estimate.max.toLocaleString('en-IN')}{' '}
                <span style={{ fontSize: 11, fontWeight: 'normal', color: 'var(--muted)' }}>/ month</span>
              </div>

              <div style={{ borderTop: '1px dashed var(--border2)', paddingTop: 8, marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginBottom: 2 }}>
                  <span>
                    7th Pay Comm HRA ({hraCalc.class}-Class City Rate: {hraCalc.ratePct}%):
                  </span>
                  <span style={{ color: 'var(--text)', fontWeight: 700 }}>₹{hraCalc.calculatedHra.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)' }}>
                  <span>Coverage Status:</span>
                  <span style={{ color: hraCalc.coverage ? 'var(--green)' : 'var(--red)', fontWeight: 800 }}>
                    {hraCalc.coverage
                      ? `✓ Covered (Save ₹${Math.abs(hraCalc.diff).toLocaleString('en-IN')})`
                      : `⚠️ Gap of ₹${Math.abs(hraCalc.diff).toLocaleString('en-IN')}`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ background: 'rgba(255,153,51,0.05)', border: '1px solid rgba(255,153,51,0.2)', borderRadius: 10, padding: 12, fontSize: 11, color: 'var(--muted)' }}>
        ℹ️ Allowance estimates and HRA categories strictly mirror central rules. Smart rent curves are indexed from local cantonment listings.
      </div>
    </div>
  );
}
