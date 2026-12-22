/**
 * Authentication & User Profile API Service
 *
 * Encapsulates all Firebase Auth operations (Phone OTP, Email/Password, Google OAuth),
 * reCAPTCHA lifecycle management, and Firestore user document synchronization.
 */
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  deleteUser,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../../config/firebase.js';
import { COLLECTIONS } from '../../config/constants.js';
import { executeOp } from './apiClient.js';
import { logger } from '../../utils/logger.js';

const recaptchaInstances = new Map();

/**
 * Safely clears a cached RecaptchaVerifier and its DOM container.
 *
 * @param {string} containerId
 */
export function cleanupRecaptcha(containerId = 'recaptcha-container') {
  try {
    const verifier = recaptchaInstances.get(containerId);
    if (verifier) {
      verifier.clear();
      recaptchaInstances.delete(containerId);
    }
    if (typeof document !== 'undefined') {
      const container = document.getElementById(containerId);
      if (container) container.replaceChildren();
    }
  } catch (err) {
    logger.warn('AuthApi', 'Failed to cleanup reCAPTCHA verifier', err);
  }
}

/**
 * Sends a Firebase Phone OTP after initializing an invisible RecaptchaVerifier.
 *
 * @param {string} phone10Digits
 * @param {string} containerId
 * @param {() => void} [onExpired]
 * @returns {Promise<import('firebase/auth').ConfirmationResult>}
 */
export async function sendPhoneOtp(phone10Digits, containerId = 'recaptcha-container', onExpired) {
  return executeOp('AuthApi', async () => {
    cleanupRecaptcha(containerId);
    const verifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
      callback: () => {},
      'expired-callback': () => {
        cleanupRecaptcha(containerId);
        onExpired?.();
      },
    });
    recaptchaInstances.set(containerId, verifier);

    const normalizedPhone = `+91${String(phone10Digits).replace(/\s+/g, '').slice(-10)}`;
    return await signInWithPhoneNumber(auth, normalizedPhone, verifier);
  }, 'Could not send OTP. Please try again.');
}

/**
 * Verifies a 6-digit OTP against a Firebase ConfirmationResult.
 *
 * @param {import('firebase/auth').ConfirmationResult} confirmationResult
 * @param {string} otp
 */
export async function verifyPhoneOtp(confirmationResult, otp) {
  if (!confirmationResult) {
    throw new Error('OTP session expired. Please request a new OTP.');
  }
  return executeOp('AuthApi', () => confirmationResult.confirm(otp), 'OTP verification failed.');
}

/**
 * Signs in an existing user using email and password.
 *
 * @param {string} email
 * @param {string} password
 */
export async function signInWithEmail(email, password) {
  return executeOp(
    'AuthApi',
    () => signInWithEmailAndPassword(auth, email.trim(), password),
    'Email sign-in failed.'
  );
}

/**
 * Creates a new user account with email and password.
 *
 * @param {string} email
 * @param {string} password
 */
export async function signUpWithEmail(email, password) {
  return executeOp(
    'AuthApi',
    () => createUserWithEmailAndPassword(auth, email.trim(), password),
    'Account creation failed.'
  );
}

/**
 * Sends a password reset link to the provided email address.
 *
 * @param {string} email
 */
export async function resetPassword(email) {
  return executeOp(
    'AuthApi',
    () => sendPasswordResetEmail(auth, email.trim()),
    'Password reset request failed.'
  );
}

/**
 * Signs in via Google OAuth popup.
 */
export async function signInWithGoogle() {
  return executeOp('AuthApi', async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return await signInWithPopup(auth, provider);
  }, 'Google sign-in failed.');
}

/**
 * Signs out the active user.
 */
export async function logoutUser() {
  return executeOp('AuthApi', () => signOut(auth), 'Failed to sign out.');
}

/**
 * Subscribes to Firebase auth state changes.
 *
 * @param {(user: import('firebase/auth').User | null) => void} callback
 * @returns {() => void}
 */
export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Subscribes to the user's Firestore profile document, initializing it if absent.
 *
 * @param {import('firebase/auth').User} user
 * @param {(data: object) => void} onData
 * @param {(err: Error) => void} [onError]
 * @returns {() => void}
 */
export function subscribeUserProfile(user, onData, onError) {
  const userRef = doc(db, COLLECTIONS.USERS, user.uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data());
      } else {
        const initialProfile = {
          uid: user.uid,
          phone: user.phoneNumber || '',
          role: 'user',
          points: 0,
          createdAt: Date.now(),
        };
        setDoc(userRef, initialProfile, { merge: true }).catch((err) => {
          logger.warn('AuthApi', 'Failed initializing user doc', err);
        });
      }
    },
    (err) => {
      logger.warn('AuthApi', 'User profile subscription error', err);
      onError?.(err);
    }
  );
}

/**
 * Updates the user's display name in Firestore.
 *
 * @param {string} uid
 * @param {string} name
 */
export async function updateUserName(uid, name) {
  return executeOp(
    'AuthApi',
    () => updateDoc(doc(db, COLLECTIONS.USERS, uid), { name }),
    'Failed to update profile name.'
  );
}

/**
 * Clears a pending user notification banner in Firestore.
 *
 * @param {string} uid
 */
export async function clearUserNotification(uid) {
  return executeOp(
    'AuthApi',
    () => updateDoc(doc(db, COLLECTIONS.USERS, uid), { notification: null }),
    'Failed to clear notification.'
  );
}

/**
 * Permanently deletes the current user's listings, chats, Firestore profile, and Auth account.
 *
 * @param {import('firebase/auth').User} user
 * @param {(step: string) => void} [onProgress]
 */
export async function deleteCurrentUserAccount(user, onProgress) {
  return executeOp('AuthApi', async () => {
    onProgress?.('Cleaning up your listings...');
    for (const collName of [COLLECTIONS.RENTALS, COLLECTIONS.MARKETPLACE]) {
      const listingSnap = await getDocs(query(collection(db, collName), where('uid', '==', user.uid)));
      for (const d of listingSnap.docs) {
        await deleteDoc(doc(db, collName, d.id));
      }
    }

    onProgress?.('Clearing message history...');
    const chatsSnap = await getDocs(
      query(collection(db, COLLECTIONS.CHATS), where('participants', 'array-contains', user.uid))
    );
    for (const c of chatsSnap.docs) {
      const msgSnap = await getDocs(collection(db, COLLECTIONS.CHATS, c.id, COLLECTIONS.MESSAGES));
      for (const m of msgSnap.docs) {
        await deleteDoc(doc(db, COLLECTIONS.CHATS, c.id, COLLECTIONS.MESSAGES, m.id));
      }
      await deleteDoc(doc(db, COLLECTIONS.CHATS, c.id));
    }

    onProgress?.('Finalizing...');
    await deleteDoc(doc(db, COLLECTIONS.USERS, user.uid));
    await deleteUser(user);
  }, 'Account deletion failed. Please log out and log in again to confirm this action.');
}
