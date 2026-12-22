/**
 * Centralized UI, Modal, Toast & Accessibility Zustand Store
 *
 * Replaces ad-hoc `ModalContext` state in `App.jsx` and synchronizes
 * browser history (`popstate`) + theme/font preferences consistently.
 */
import { create } from 'zustand';
import { STORAGE_KEYS } from '../config/constants.js';
import { readStorage } from '../utils/storage.js';
import { applyDomTheme, applyDomFontSize, applyElderlyMode, applyDomLanguage } from '../utils/theme.js';

let _toastTimer = null;

function pushModalHistory(modalName) {
  if (typeof window !== 'undefined' && window.history?.pushState) {
    window.history.pushState({ modal: modalName }, '');
  }
}

export const useUiStore = create((set, get) => ({
  // Active modal state
  openModal: null,
  detailId: null,
  reportId: null,
  chatConfig: null,
  foodCity: null,
  activeRoute: null,

  // Global toast notification
  toast: null,

  // Theme & Accessibility preferences
  theme:
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('dark') || readStorage(STORAGE_KEYS.THEME) === 'dark')
      ? 'dark'
      : 'light',
  fontSize: readStorage(STORAGE_KEYS.FONT_SIZE, '16px'),
  elderlyMode:
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('is-elderly-mode')
      : false,
  language: readStorage(STORAGE_KEYS.LANGUAGE, 'en'),

  showToast: (msg, type = 'ok', duration = 3000) => {
    if (_toastTimer) clearTimeout(_toastTimer);
    set({ toast: { msg, type } });
    _toastTimer = setTimeout(() => {
      set({ toast: null });
      _toastTimer = null;
    }, duration);
  },

  clearToast: () => {
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = null;
    set({ toast: null });
  },

  openDetail: (id, { replaceHistory = false } = {}) => {
    if (!id) return;
    if (replaceHistory && typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({ modal: 'detail' }, '');
    } else {
      pushModalHistory('detail');
    }
    set({ detailId: id, openModal: 'detail' });
  },

  openPost: () => {
    pushModalHistory('post');
    set({ openModal: 'post' });
  },

  openProfile: () => {
    pushModalHistory('profile');
    set({ openModal: 'profile' });
  },

  openReport: (id) => {
    pushModalHistory('report');
    set({ reportId: id, openModal: 'report' });
  },

  openTransfers: () => {
    pushModalHistory('transfers');
    set({ openModal: 'transfers' });
  },

  openCompare: () => {
    pushModalHistory('compare');
    set({ openModal: 'compare' });
  },

  openFood: (city) => {
    pushModalHistory('food');
    set({ foodCity: city });
  },

  openLegal: () => {
    pushModalHistory('legal');
    set({ openModal: 'legal' });
  },

  openChat: (config) => {
    pushModalHistory('chat');
    set({ chatConfig: config, openModal: 'chat' });
  },

  openAdmin: () => {
    pushModalHistory('admin');
    set({ openModal: 'admin' });
  },

  openRelocation: () => {
    pushModalHistory('relocation');
    set({ openModal: 'relocation' });
  },

  openAccessibility: () => {
    pushModalHistory('accessibility');
    set({ openModal: 'accessibility' });
  },

  openAiHelper: () => {
    pushModalHistory('ai');
    set({ openModal: 'ai' });
  },

  setActiveRoute: (route) => set({ activeRoute: route }),
  clearActiveRoute: () => set({ activeRoute: null }),

  closeAll: ({ skipHistory = false } = {}) => {
    set({ openModal: null, detailId: null, reportId: null, chatConfig: null });
    if (!skipHistory && typeof window !== 'undefined' && window.history?.state?.modal) {
      window.history.back();
    }
  },

  closeFood: () => {
    set({ foodCity: null });
    if (typeof window !== 'undefined' && window.history?.state?.modal) {
      window.history.back();
    }
  },

  handlePopState: (event) => {
    const state = event?.state;
    if (state?.modal === 'food' || (!state?.modal && get().foodCity)) {
      set({ foodCity: null });
    } else {
      set({ openModal: null, detailId: null, reportId: null, chatConfig: null });
    }
  },

  setTheme: (mode) => {
    const resolved = mode === 'dark' ? 'dark' : 'light';
    applyDomTheme(resolved);
    set({ theme: resolved });
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyDomTheme(next);
    set({ theme: next });
  },

  setFontSize: (size) => {
    applyDomFontSize(size);
    set({ fontSize: size, elderlyMode: size === '20px' });
  },

  setElderlyMode: (enabled) => {
    applyElderlyMode(Boolean(enabled));
    set({ elderlyMode: Boolean(enabled) });
  },

  setLanguage: (code) => {
    applyDomLanguage(code);
    set({ language: code });
  },
}));
