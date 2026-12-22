/**
 * Device Fingerprinting & Session Security Service
 */
import { doc, collection, getDoc, getDocs, setDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { readJsonStorage, writeJsonStorage } from '../../utils/storage.js';
import { logger } from '../../utils/logger.js';

export const SESSION_EXPIRY_DAYS = 7;
const SESSION_EXPIRY_MS = SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export function generateDeviceFingerprint() {
  const raw = [
    navigator.userAgent,
    navigator.language,
    `${screen.width}x${screen.height}`,
    screen.colorDepth,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.hardwareConcurrency || 'unknown',
    navigator.platform || 'unknown',
  ].join('|');

  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) & 0xffffffff;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

export function getDeviceLabel() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad/i.test(ua)) return 'iOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Unknown Device';
}

export function getBrowserLabel() {
  const ua = navigator.userAgent;
  if (/Chrome\//.test(ua) && !/Edg/.test(ua)) return 'Chrome';
  if (/Edg\//.test(ua)) return 'Edge';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Safari\//.test(ua) && !/Chrome/.test(ua)) return 'Safari';
  return 'Browser';
}

export async function registerDeviceSession(uid) {
  const fingerprint = generateDeviceFingerprint();
  const device = getDeviceLabel();
  const browser = getBrowserLabel();
  const sessionId = `${uid}_${fingerprint}`;
  const sessionRef = doc(db, COLLECTIONS.SESSIONS, sessionId);

  let isNewDevice = false;

  try {
    const snap = await getDoc(sessionRef);
    if (!snap.exists()) {
      isNewDevice = true;
    }

    await setDoc(
      sessionRef,
      {
        uid,
        fingerprint,
        device,
        browser,
        lastLoginAt: serverTimestamp(),
        createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
        active: true,
      },
      { merge: true }
    );
  } catch (err) {
    logger.warn('SessionSec', 'Failed to register device session', err);
  }

  return { isNewDevice, fingerprint, device, browser };
}

export async function getUserSessions(uid) {
  try {
    const q = query(
      collection(db, COLLECTIONS.SESSIONS),
      where('uid', '==', uid),
      where('active', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      lastLoginAt: d.data().lastLoginAt?.toDate?.() || null,
      createdAt: d.data().createdAt?.toDate?.() || null,
    }));
  } catch (err) {
    logger.warn('SessionSec', 'Failed to get active sessions', err);
    return [];
  }
}

export async function terminateAllOtherSessions(uid) {
  const currentSessionId = `${uid}_${generateDeviceFingerprint()}`;
  try {
    const sessions = await getUserSessions(uid);
    let terminated = 0;
    for (const s of sessions) {
      if (s.id !== currentSessionId) {
        await setDoc(doc(db, COLLECTIONS.SESSIONS, s.id), { active: false }, { merge: true });
        terminated += 1;
      }
    }
    return terminated;
  } catch (err) {
    logger.warn('SessionSec', 'Failed to terminate other sessions', err);
    return 0;
  }
}

export async function terminateSession(sessionId) {
  try {
    await setDoc(doc(db, COLLECTIONS.SESSIONS, sessionId), { active: false }, { merge: true });
    return true;
  } catch (err) {
    logger.warn('SessionSec', 'Failed to terminate session', err);
    return false;
  }
}

export function isSessionExpired(lastLoginTimestamp) {
  if (!lastLoginTimestamp) return false;
  const lastLogin = lastLoginTimestamp instanceof Date ? lastLoginTimestamp.getTime() : lastLoginTimestamp;
  return Date.now() - lastLogin > SESSION_EXPIRY_MS;
}

export function getSessionTimeRemaining(lastLoginTimestamp) {
  if (!lastLoginTimestamp) return 'Unknown';
  const lastLogin = lastLoginTimestamp instanceof Date ? lastLoginTimestamp.getTime() : lastLoginTimestamp;
  const remaining = SESSION_EXPIRY_MS - (Date.now() - lastLogin);

  if (remaining <= 0) return 'Expired';
  const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
  const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h`;
  return '< 1h';
}

export async function checkLoginRate(phoneNumber) {
  const WINDOW_MS = 10 * 60 * 1000;
  const MAX_ATTEMPTS = 5;

  const rateKey = `login_rate_${String(phoneNumber).replace(/\D/g, '')}`;
  const stored = readJsonStorage(rateKey, [], 'local');
  const now = Date.now();
  const attempts = (Array.isArray(stored) ? stored : []).filter((ts) => now - ts < WINDOW_MS);

  if (attempts.length >= MAX_ATTEMPTS) {
    const oldestInWindow = Math.min(...attempts);
    const waitMin = Math.ceil((WINDOW_MS - (now - oldestInWindow)) / 60000);
    return { allowed: false, remaining: 0, waitMinutes: waitMin };
  }

  attempts.push(now);
  writeJsonStorage(rateKey, attempts, 'local');
  return { allowed: true, remaining: MAX_ATTEMPTS - attempts.length };
}
