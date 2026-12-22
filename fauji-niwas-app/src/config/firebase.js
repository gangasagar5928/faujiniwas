/**
 * Firebase SDK Initialization
 *
 * Initializes Firebase App, Firestore, Auth, and Storage using validated
 * runtime environment configuration from `./env.js`.
 */
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { env, validateEnv } from './env.js';

validateEnv();

export const app = getApps().length > 0 ? getApp() : initializeApp(env.firebase);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
