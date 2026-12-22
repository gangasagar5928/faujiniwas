import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useUiStore } from '../../store/uiStore';
import { toValidLatLng } from '../../services/domain/geoService';
import { escapeHtml } from '../../services/security/sanitize';
import { logger } from '../../utils/logger';

export default function DormMarker({ dorm: d }) {
  const map = useMap();
  const openFood = useUiStore((s) => s.openFood);

  const coords = toValidLatLng(d?.lat, d?.lng);
  if (!d || !coords) return null;

  const shortName = escapeHtml(d.name ? d.name.split(' ')[0] : 'Dorm');
  const icon = L.divIcon({
    className: 'custom-price-marker',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:18px;background:#ffffff;border:1.5px solid #e2e8f0;box-shadow:0 3px 10px rgba(0,0,0,0.25);white-space:nowrap;font-family:'Plus Jakarta Sans',sans-serif;cursor:pointer;transition:transform 0.15s ease;">
      <span style="font-size:13px;display:flex;align-items:center;">🏨</span>
      <span style="font-size:11px;font-weight:900;color:#0f172a;letter-spacing:0.2px;">${shortName}</span>
    </div>`,
    iconAnchor: [30, 34],
    popupAnchor: [0, -38],
    iconSize: [60, 34],
  });

  const handleClick = () => {
    try {
      map.flyTo(coords, 15, { duration: 0.6 });
    } catch (err) {
      logger.warn('DormMarker', 'flyTo failed', err);
    }
    openFood(d.city);
  };

  return (
    <Marker position={coords} icon={icon} eventHandlers={{ click: handleClick }}>
      <Popup>
        <div style={{ fontFamily: "'Plus Jakarta Sans','Outfit',sans-serif", minWidth: 200 }}>
          <b style={{ fontSize: 15 }}>{d.name}</b>
          <br />
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>
            {d.area}, {d.city}
          </span>
          <br />
          <b style={{ color: '#0f172a', fontSize: 14 }}>
            ₹{d.price}/night · {d.type}
          </b>
          <br />
          <small style={{ color: 'var(--muted)' }}>
            🎯 {d.ssb} · 🚶 {d.distance} km gate
          </small>
          <br />
          <button
            type="button"
            onClick={() => openFood(d.city)}
            style={{
              marginTop: 10,
              width: '100%',
              background: 'var(--accent)',
              color: '#0f172a',
              border: 'none',
              padding: 9,
              borderRadius: 7,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🍽️ Nearby Food &amp; Mess
          </button>
        </div>
      </Popup>
    </Marker>
  );
}
