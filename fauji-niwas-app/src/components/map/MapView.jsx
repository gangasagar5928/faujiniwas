import { useState, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';

if (typeof window !== 'undefined' && !window.L) {
  window.L = L;
}
import { DEFAULT_COORDS, STORAGE_KEYS } from '../../config/constants';
import { useFilterStore, getFilteredListings } from '../../store/filterStore';
import { useUiStore } from '../../store/uiStore';
import { SSB_DORMS, ARMY_SCHOOLS, CITY_ALIASES } from '../../data';
import { isWithinIndiaBounds } from '../../services/api';
import { toValidLatLng } from '../../services/domain/geoService';
import { readJsonStorage, readStorage, writeStorage } from '../../utils/storage';
import { ErrorBoundary } from '../common';
import RentalMarker from './RentalMarker';
import DormMarker from './DormMarker';
import { createClusterCustomIcon, USER_LOC_ICON } from './mapIcons';
import {
  MapController,
  MapAnimator,
  UserLocationInitializer,
  FacilityLayers,
  BoundsHandler,
  ActiveRouteLayer,
} from './MapControls';
import styles from './MapView.module.css';

const GOOGLE_TILE_URLS = {
  satellite: 'https://{s}.google.com/vt/lyrs=y&hl=en&x={x}&y={y}&z={z}',
  terrain: 'https://{s}.google.com/vt/lyrs=p&hl=en&x={x}&y={y}&z={z}',
  roadmap: 'https://{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}',
};

function resolveActiveCantonment(searchCity, displayListings) {
  const citiesInView = [
    ...new Set((displayListings || []).slice(0, 5).map((l) => l?.city).filter(Boolean)),
  ];
  const candidates = searchCity ? [searchCity, ...citiesInView] : citiesInView;

  for (const city of candidates) {
    if (!city) continue;
    const lowerCity = city.toLowerCase();
    const resolved = CITY_ALIASES[lowerCity] || lowerCity;
    const formattedCity = resolved.charAt(0).toUpperCase() + resolved.slice(1).toLowerCase();

    const schoolMatch = (ARMY_SCHOOLS || []).find(
      (s) =>
        s &&
        (s.name?.toLowerCase().includes(lowerCity) || s.city?.toLowerCase() === lowerCity) &&
        toValidLatLng(s.lat, s.lng)
    );
    if (schoolMatch) {
      return { lat: Number(schoolMatch.lat), lng: Number(schoolMatch.lng), city: formattedCity };
    }

    const dormMatch = (SSB_DORMS || []).find(
      (d) =>
        d &&
        (d.city?.toLowerCase() === lowerCity || d.city?.toLowerCase() === formattedCity.toLowerCase()) &&
        toValidLatLng(d.lat, d.lng)
    );
    if (dormMatch) {
      return { lat: Number(dormMatch.lat), lng: Number(dormMatch.lng), city: dormMatch.city };
    }

    const listingMatch = (displayListings || []).find(
      (l) => l && l.city?.toLowerCase() === lowerCity && toValidLatLng(l.lat, l.lng)
    );
    if (listingMatch) {
      return { lat: Number(listingMatch.lat), lng: Number(listingMatch.lng), city: listingMatch.city };
    }
  }

  return null;
}

export default function MapView({ properties = null, onBoundsChange = null }) {
  const [userLoc, setUserLoc] = useState(() => {
    const cached = readJsonStorage(STORAGE_KEYS.SESSION_LOC, null, 'session');
    return cached && isWithinIndiaBounds(cached.lat, cached.lng) ? cached : null;
  });

  const [mapType, setMapType] = useState(() => readStorage('fn_map_type', 'roadmap'));

  const handleMapTypeChange = (type) => {
    setMapType(type);
    writeStorage('fn_map_type', type);
  };

  const allState = useFilterStore((s) => s);
  const { activeView, showCommuteZones, showHospitals, showSchools, showCanteens, isPending } =
    allState;
  const activeRoute = useUiStore((s) => s.activeRoute);
  const clearActiveRoute = useUiStore((s) => s.clearActiveRoute);

  const displayListings = useMemo(() => {
    return properties && properties.length > 0 ? properties : getFilteredListings(allState);
  }, [properties, allState]);

  const searchCity = allState.smartSearchQ;
  const activeCantt = useMemo(
    () => resolveActiveCantonment(searchCity, displayListings),
    [searchCity, displayListings]
  );

  const validDorms = useMemo(
    () => (SSB_DORMS || []).filter((d) => d && toValidLatLng(d.lat, d.lng)),
    []
  );

  const validListings = useMemo(
    () => (displayListings || []).filter((r) => r && toValidLatLng(r.lat, r.lng)),
    [displayListings]
  );

  const initialCenter = userLoc
    ? [userLoc.lat, userLoc.lng]
    : [DEFAULT_COORDS.PUNE_CANTT.lat, DEFAULT_COORDS.PUNE_CANTT.lng];

  return (
    <ErrorBoundary
      compact
      soft
      title="Tactical Map re-stabilizing…"
      subtitle="A rendering hiccup occurred in the map viewport."
      actionLabel="Reload Tactical Map"
    >
      <div className={`${styles.mapContainer} google-natural-map ${isPending ? styles.isPending : ''}`}>
        <MapContainer
          center={initialCenter}
          zoom={13}
          zoomControl={false}
          maxBounds={[
            [6.5, 68.0],
            [35.5, 97.5],
          ]}
          maxBoundsViscosity={1.0}
          preferCanvas={true}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            key={mapType}
            url={GOOGLE_TILE_URLS[mapType] || GOOGLE_TILE_URLS.roadmap}
            subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
            maxZoom={20}
            minZoom={3}
            noWrap={true}
            attribution="&copy; Google Maps"
          />
          <UserLocationInitializer
            setUserLoc={setUserLoc}
            hasExplicitSearch={Boolean(searchCity)}
          />
          <MapController activeCantt={activeCantt} />
          <MapAnimator
            searchCity={searchCity}
            activeCantt={activeCantt}
            draftCoords={allState.draftCoords}
          />
          <BoundsHandler properties={displayListings} onBoundsChange={onBoundsChange} />

          {userLoc && (
            <Marker position={[userLoc.lat, userLoc.lng]} icon={USER_LOC_ICON}>
              <Popup>
                <div style={{ fontWeight: 800, fontSize: '12px', color: '#1e293b', padding: '2px 4px' }}>
                  📍 Your Location {userLoc.city ? `(${userLoc.city})` : ''}
                </div>
              </Popup>
            </Marker>
          )}

          <MarkerClusterGroup
            key={activeView}
            chunkedLoading
            showCoverageOnHover={false}
            disableClusteringAtZoom={11}
            maxClusterRadius={40}
            iconCreateFunction={createClusterCustomIcon}
          >
            {activeView === 'dorms'
              ? validDorms.map((d) => <DormMarker key={d.id} dorm={d} />)
              : validListings.map((r) => <RentalMarker key={r.id} listing={r} />)}
          </MarkerClusterGroup>

          <FacilityLayers
            showCommuteZones={showCommuteZones}
            showHospitals={showHospitals}
            showSchools={showSchools}
            showCanteens={showCanteens}
            activeCantt={activeCantt}
          />
          <ActiveRouteLayer activeRoute={activeRoute} />
        </MapContainer>

        {activeRoute?.to && (
          <div
            className="liquid-glass-float"
            style={{
              position: 'absolute',
              top: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1001,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '6px 12px',
              borderRadius: 999,
              maxWidth: 'calc(100% - 24px)',
              fontSize: 11.5,
              fontWeight: 700,
              color: 'var(--text)',
            }}
          >
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              🧭 {activeRoute.fromLabel || 'Home'} → {activeRoute.toLabel}
              {activeRoute.distKm ? ` (${activeRoute.distKm} km)` : ''}
            </span>
            <a
              href={`https://www.google.com/maps/dir/?api=1&origin=${activeRoute.from?.[0] ?? activeRoute.to[0]},${activeRoute.from?.[1] ?? activeRoute.to[1]}&destination=${activeRoute.to[0]},${activeRoute.to[1]}&travelmode=driving`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#059669', fontWeight: 800, whiteSpace: 'nowrap', textDecoration: 'underline' }}
            >
              Directions ↗
            </a>
            <button
              type="button"
              onClick={clearActiveRoute}
              aria-label="Clear route"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--muted)',
                cursor: 'pointer',
                fontWeight: 800,
                padding: '0 2px',
              }}
            >
              ✕
            </button>
          </div>
        )}

        <div
          className="liquid-glass-float"
          style={{
            position: 'absolute',
            bottom: 20,
            left: 12,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            borderRadius: 8,
            padding: 2.5,
          }}
        >
          {[
            { id: 'roadmap', label: 'Map' },
            { id: 'satellite', label: 'Satellite' },
            { id: 'terrain', label: 'Terrain' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleMapTypeChange(opt.id)}
              style={{
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                background: mapType === opt.id ? '#00875a' : 'transparent',
                color: mapType === opt.id ? '#ffffff' : 'var(--text)',
                boxShadow: mapType === opt.id ? '0 1px 3px rgba(0,0,0,0.2)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <a
          href="https://maps.google.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            position: 'absolute',
            bottom: 4,
            left: 12,
            zIndex: 999,
            display: 'block',
            lineHeight: 0,
          }}
          title="Open in Google Maps"
        >
          <img
            src="https://maps.gstatic.com/mapfiles/api-3/images/google4.png"
            alt="Google"
            style={{ height: 16, width: 'auto', display: 'block' }}
          />
        </a>
      </div>
    </ErrorBoundary>
  );
}
