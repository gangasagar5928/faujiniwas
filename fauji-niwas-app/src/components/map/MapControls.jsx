import { useEffect, useState, useRef } from 'react';
import { Marker, Circle, Polyline, useMap, Popup } from 'react-leaflet';
import { DEFAULT_COORDS, STORAGE_KEYS } from '../../config/constants';
import { ARMY_SCHOOLS, MILITARY_HOSPITALS, CANTEENS } from '../../data';
import { detectIpLocation, isWithinIndiaBounds, fetchDrivingRoute } from '../../services/api';
import { toValidLatLng } from '../../services/domain/geoService';
import { writeJsonStorage } from '../../utils/storage';
import { hasConsentFor } from '../../utils/consent';
import { logger } from '../../utils/logger';
import { MH_ICON, SCHOOL_ICON, CANTEEN_ICON } from './mapIcons';
import styles from './MapView.module.css';

/**
 * Synchronizes Leaflet map sizing and handles external zoom/recenter custom events.
 */
export function MapController({ activeCantt }) {
  const map = useMap();

  useEffect(() => {
    const safeInvalidate = () => {
      try {
        map.invalidateSize();
      } catch (err) {
        logger.warn('MapController', 'invalidateSize failed', err);
      }
    };

    const ids = [100, 300, 700, 1500, 3000].map((t) => setTimeout(safeInvalidate, t));

    let resizeTimer = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(safeInvalidate, 200);
    };
    window.addEventListener('resize', onResize);

    const zoomIn = () => {
      try {
        map.zoomIn();
      } catch (err) {
        logger.warn('MapController', 'zoomIn failed', err);
      }
    };
    const zoomOut = () => {
      try {
        map.zoomOut();
      } catch (err) {
        logger.warn('MapController', 'zoomOut failed', err);
      }
    };
    const recenter = (e) => {
      try {
        const customCoords = toValidLatLng(e?.detail?.lat, e?.detail?.lng);
        if (customCoords) {
          map.flyTo(customCoords, 14, { duration: 1.2 });
          return;
        }
        const canttCoords = toValidLatLng(activeCantt?.lat, activeCantt?.lng);
        map.panTo(canttCoords || [DEFAULT_COORDS.INDIA_CENTER.lat, DEFAULT_COORDS.INDIA_CENTER.lng]);
      } catch (err) {
        logger.warn('MapController', 'Recenter error', err);
      }
    };

    const onTabMap = () => {
      [50, 150, 400, 800].forEach((t) => setTimeout(safeInvalidate, t));
    };

    window.addEventListener('map-zoom-in', zoomIn);
    window.addEventListener('map-zoom-out', zoomOut);
    window.addEventListener('map-recenter', recenter);
    window.addEventListener('mobile-tab-map', onTabMap);

    return () => {
      ids.forEach(clearTimeout);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mobile-tab-map', onTabMap);
      window.removeEventListener('map-zoom-in', zoomIn);
      window.removeEventListener('map-zoom-out', zoomOut);
      window.removeEventListener('map-recenter', recenter);
    };
  }, [map, activeCantt]);

  return null;
}

/**
 * Flies the map viewport smoothly when the active search city or draft coordinates change.
 */
export function MapAnimator({ searchCity, activeCantt, draftCoords }) {
  const map = useMap();
  const canttCoords = toValidLatLng(activeCantt?.lat, activeCantt?.lng);
  const draftLatLng = toValidLatLng(draftCoords?.lat, draftCoords?.lng);
  const [canttLat, canttLng] = canttCoords || [null, null];
  const [draftLat, draftLng] = draftLatLng || [null, null];

  useEffect(() => {
    try {
      if (searchCity && canttLat !== null && canttLng !== null) {
        map.flyTo([canttLat, canttLng], 13, { duration: 1.2 });
      } else if (draftLat !== null && draftLng !== null) {
        map.flyTo([draftLat, draftLng], map.getZoom() || 13, { duration: 1.2 });
      }
    } catch (err) {
      logger.warn('MapAnimator', 'flyTo warning', err);
    }
  }, [map, searchCity, canttLat, canttLng, draftLat, draftLng]);

  return null;
}

/**
 * Resolves initial user location via Session Cache -> Browser GPS -> India IP Geo -> Pune default.
 */
export function UserLocationInitializer({ setUserLoc, hasExplicitSearch }) {
  const map = useMap();
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current || hasExplicitSearch) return;
    initRef.current = true;
    let isMounted = true;

    const locate = async () => {
      if (navigator.geolocation) {
        try {
          const pos = await new Promise((res, rej) => {
            navigator.geolocation.getCurrentPosition(res, rej, {
              enableHighAccuracy: false,
              timeout: 2500,
              maximumAge: 180000,
            });
          });
          if (isMounted && pos?.coords) {
            const { latitude: lat, longitude: lng } = pos.coords;
            if (isWithinIndiaBounds(lat, lng)) {
              const loc = { lat, lng, source: 'gps' };
              setUserLoc(loc);
              writeJsonStorage(STORAGE_KEYS.SESSION_LOC, loc, 'session');
              map.flyTo([lat, lng], 13, { duration: 1.0 });
              return;
            }
          }
        } catch (err) {
          logger.info('UserLocation', 'GPS unavailable, falling back to IP lookup', err?.message);
        }
      }

      if (hasConsentFor('locationLookup')) {
        const ipLoc = await detectIpLocation();
        if (isMounted && ipLoc) {
          setUserLoc(ipLoc);
          writeJsonStorage(STORAGE_KEYS.SESSION_LOC, ipLoc, 'session');
          map.flyTo([ipLoc.lat, ipLoc.lng], 13, { duration: 1.0 });
          return;
        }
      }

      if (isMounted) {
        const fallback = { ...DEFAULT_COORDS.PUNE_CANTT, source: 'default' };
        setUserLoc(fallback);
        map.flyTo([fallback.lat, fallback.lng], 13, { duration: 1.0 });
      }
    };

    locate();
    return () => {
      isMounted = false;
    };
  }, [map, setUserLoc, hasExplicitSearch]);

  return null;
}

/**
 * Renders commute zone rings and zoom-gated military facilities (hospitals, schools, CSD).
 */
export function FacilityLayers({ showCommuteZones, showHospitals, showSchools, showCanteens, activeCantt }) {
  const map = useMap();
  const [zoom, setZoom] = useState(13);

  useEffect(() => {
    try {
      setZoom(map.getZoom() || 13);
    } catch {
      /* noop */
    }
    const onZoom = () => {
      try {
        setZoom(map.getZoom());
      } catch {
        /* noop */
      }
    };
    map.on('zoomend', onZoom);
    return () => map.off('zoomend', onZoom);
  }, [map]);

  const showPoi = zoom > 9;
  const canttCoords = toValidLatLng(activeCantt?.lat, activeCantt?.lng);

  return (
    <>
      {canttCoords && showCommuteZones && (
        <Circle
          center={canttCoords}
          radius={5000}
          pathOptions={{
            color: '#ffffff',
            fillColor: '#ffffff',
            fillOpacity: 0.15,
            weight: 1,
          }}
        >
          <Circle
            center={canttCoords}
            radius={80}
            pathOptions={{ color: 'var(--accent)', fillColor: 'var(--accent)', fillOpacity: 0.9 }}
          />
        </Circle>
      )}

      {showPoi && (
        <>
          {showHospitals &&
            (MILITARY_HOSPITALS || [])
              .map((h, i) => ({ item: h, coords: toValidLatLng(h?.lat, h?.lng), key: `mh-${i}` }))
              .filter((x) => x.coords)
              .map(({ item, coords, key }) => (
                <Marker key={key} position={coords} icon={MH_ICON}>
                  <Popup>
                    <div className={styles.popup}>🏥 {item.name}</div>
                  </Popup>
                </Marker>
              ))}

          {showSchools &&
            (ARMY_SCHOOLS || [])
              .map((s, i) => ({ item: s, coords: toValidLatLng(s?.lat, s?.lng), key: `sch-${i}` }))
              .filter((x) => x.coords)
              .map(({ item, coords, key }) => (
                <Marker key={key} position={coords} icon={SCHOOL_ICON}>
                  <Popup>
                    <div className={styles.popup}>🏫 {item.name}</div>
                  </Popup>
                </Marker>
              ))}

          {showCanteens &&
            (CANTEENS || [])
              .map((c, i) => ({ item: c, coords: toValidLatLng(c?.lat, c?.lng), key: `canteen-${i}` }))
              .filter((x) => x.coords)
              .map(({ item, coords, key }) => (
                <Marker key={key} position={coords} icon={CANTEEN_ICON}>
                  <Popup>
                    <div className={styles.popup}>🛒 {item.name}</div>
                  </Popup>
                </Marker>
              ))}
        </>
      )}
    </>
  );
}

/**
 * Emits visible property IDs whenever the map viewport moves or zooms.
 */
export function BoundsHandler({ properties, onBoundsChange }) {
  const map = useMap();
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    if (!onBoundsChange) return;

    const updateBounds = () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        try {
          const bounds = map.getBounds();
          if (!bounds || typeof bounds.contains !== 'function') return;
          const visibleIds = (properties || [])
            .filter((p) => {
              const coords = toValidLatLng(p?.lat, p?.lng);
              if (!coords) return false;
              try {
                return bounds.contains(coords);
              } catch {
                return false;
              }
            })
            .map((p) => p.id);
          onBoundsChange(visibleIds);
        } catch (err) {
          logger.warn('BoundsHandler', 'Failed computing map bounds', err);
        }
      }, 180);
    };

    updateBounds();
    map.on('moveend', updateBounds);
    map.on('zoomend', updateBounds);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      map.off('moveend', updateBounds);
      map.off('zoomend', updateBounds);
    };
  }, [map, properties, onBoundsChange]);

  return null;
}

/**
 * Renders an active commute polyline between a listing and a selected military facility,
 * fitting the map viewport to both endpoints.
 */
export function ActiveRouteLayer({ activeRoute }) {
  const map = useMap();
  const [fetchedCoords, setFetchedCoords] = useState(null);

  const to = activeRoute?.to ? toValidLatLng(activeRoute.to[0], activeRoute.to[1]) : null;
  const from = activeRoute?.from ? toValidLatLng(activeRoute.from[0], activeRoute.from[1]) : null;
  const toLat = to?.[0] ?? null;
  const toLng = to?.[1] ?? null;
  const fromLat = from?.[0] ?? null;
  const fromLng = from?.[1] ?? null;
  const hasOrigin = Boolean(from && to && (fromLat !== toLat || fromLng !== toLng));
  const presetCoords = Array.isArray(activeRoute?.roadCoords) && activeRoute.roadCoords.length >= 2
    ? activeRoute.roadCoords
    : null;
  const roadCoords = presetCoords || fetchedCoords;

  useEffect(() => {
    if (!hasOrigin || presetCoords) {
      setFetchedCoords(null);
      return;
    }
    let cancelled = false;
    fetchDrivingRoute([fromLat, fromLng], [toLat, toLng]).then((road) => {
      if (!cancelled && road?.coordinates?.length >= 2) {
        setFetchedCoords(road.coordinates);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasOrigin, presetCoords, fromLat, fromLng, toLat, toLng]);

  useEffect(() => {
    if (toLat == null || toLng == null) return;

    const fitRoute = () => {
      try {
        map.invalidateSize();
        if (roadCoords && roadCoords.length >= 2) {
          map.fitBounds(roadCoords, { padding: [70, 70], maxZoom: 15, animate: true });
        } else if (hasOrigin && fromLat != null && fromLng != null) {
          map.fitBounds([[fromLat, fromLng], [toLat, toLng]], { padding: [70, 70], maxZoom: 15, animate: true });
        } else {
          map.flyTo([toLat, toLng], 15, { duration: 1.0 });
        }
      } catch (err) {
        logger.warn('ActiveRouteLayer', 'Failed fitting route bounds', err);
      }
    };

    fitRoute();
    const timer = setTimeout(fitRoute, 180);
    window.addEventListener('mobile-tab-map', fitRoute);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('mobile-tab-map', fitRoute);
    };
  }, [map, toLat, toLng, fromLat, fromLng, hasOrigin, roadCoords]);

  if (!to) return null;

  const polylinePositions = roadCoords && roadCoords.length >= 2 ? roadCoords : [from, to];

  return (
    <>
      {hasOrigin && (
        <>
          <Polyline
            positions={polylinePositions}
            pathOptions={{ color: '#0f172a', weight: 7, opacity: 0.45 }}
          />
          <Polyline
            positions={polylinePositions}
            pathOptions={
              roadCoords
                ? { color: '#f59e0b', weight: 4.5, opacity: 0.95 }
                : { color: '#f59e0b', weight: 4, dashArray: '8 8', opacity: 0.95 }
            }
          />
        </>
      )}
      {hasOrigin && (
        <Marker position={from}>
          <Popup>
            <div className={styles.popup}>🏠 {activeRoute.fromLabel || 'Property'}</div>
          </Popup>
        </Marker>
      )}
      <Marker position={to} icon={MH_ICON}>
        <Popup>
          <div className={styles.popup}>
            🧭 {activeRoute.toLabel || 'Destination'}
            {activeRoute.distKm ? ` (${activeRoute.distKm} km)` : ''}
          </div>
        </Popup>
      </Marker>
    </>
  );
}
