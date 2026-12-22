import L from 'leaflet';

/**
 * Shared Leaflet DivIcons for map markers and clusters.
 */

export const createClusterCustomIcon = (cluster) =>
  L.divIcon({
    html: `<div class="mc-cluster">${cluster.getChildCount()}</div>`,
    className: '',
    iconSize: [36, 36],
  });

export const MH_ICON = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#ffffff;border:2px solid #ef4444;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,0.25);cursor:pointer;">🏥</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export const SCHOOL_ICON = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#ffffff;border:2px solid #3b82f6;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,0.25);cursor:pointer;">🏫</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export const CANTEEN_ICON = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#ffffff;border:2px solid #f59e0b;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,0.25);cursor:pointer;">🛒</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export const USER_LOC_ICON = L.divIcon({
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 10px rgba(37,99,235,0.8);"></div>',
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});
