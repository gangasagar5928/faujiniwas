/**
 * Firebase Storage API Service
 *
 * Centralizes image compression, media upload, and encrypted verification
 * document uploads with consistent error handling.
 */
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../config/firebase.js';
import { executeOp } from './apiClient.js';

/**
 * Compresses and uploads an array of image files for a listing.
 *
 * @param {File[]} files
 * @param {string} uid
 * @param {(progress: { index: number, total: number, stage: 'compress' | 'upload' }) => void} [onProgress]
 * @returns {Promise<string[]>}
 */
export async function uploadListingImages(files, uid, onProgress) {
  if (!files || files.length === 0) return [];

  return executeOp('StorageApi', async () => {
    const imageCompression = (await import('browser-image-compression')).default;
    const urls = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      onProgress?.({ index: i + 1, total: files.length, stage: 'compress' });
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.14,
        maxWidthOrHeight: 1024,
        fileType: 'image/webp',
        initialQuality: 0.78,
        useWebWorker: true,
      });

      onProgress?.({ index: i + 1, total: files.length, stage: 'upload' });
      const storageRef = ref(storage, `listings/${uid}_${Date.now()}_${i}.webp`);
      const snapshot = await uploadBytes(storageRef, compressed, {
        contentType: 'image/webp',
        cacheControl: 'public,max-age=31536000,immutable',
      });
      const url = await getDownloadURL(snapshot.ref);
      urls.push(url);
    }

    return urls;
  }, 'Failed to upload listing images.');
}

/**
 * Uploads an encrypted binary verification document and returns its download URL.
 *
 * @param {string} uid
 * @param {Blob | Uint8Array | ArrayBuffer} ciphertext
 * @returns {Promise<string>}
 */
export async function uploadEncryptedVerificationBlob(uid, ciphertext) {
  return executeOp('StorageApi', async () => {
    const storageRef = ref(storage, `verifications/${uid}_${Date.now()}.enc`);
    await uploadBytes(storageRef, ciphertext);
    return await getDownloadURL(storageRef);
  }, 'Failed to upload encrypted verification document.');
}

/**
 * Uploads a chat attachment image and returns its download URL.
 *
 * @param {string} chatId
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function uploadChatImage(chatId, file) {
  return executeOp('StorageApi', async () => {
    const imageCompression = (await import('browser-image-compression')).default;
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.18,
      maxWidthOrHeight: 1024,
      fileType: 'image/webp',
      initialQuality: 0.78,
      useWebWorker: true,
    });
    const storageRef = ref(storage, `chats/${chatId}/${Date.now()}.webp`);
    const snap = await uploadBytes(storageRef, compressed, {
      contentType: 'image/webp',
      cacheControl: 'public,max-age=31536000,immutable',
    });
    return await getDownloadURL(snap.ref);
  }, 'Failed to upload chat image.');
}
