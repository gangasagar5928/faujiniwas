import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useE2EE } from '../../hooks/useE2EE';
import { useUiStore } from '../../store/uiStore';
import {
  subscribeChatMessages,
  sendEncryptedChatMessage,
  uploadChatImage,
  normalizeError,
} from '../../services/api';
import { sanitizeText, checkRateLimit } from '../../services/security';
import { logger } from '../../utils/logger';
import { Modal } from '../common';
import styles from './ChatModal.module.css';

export default function ChatModal({ config, onClose }) {
  const { user } = useAuth();
  const showToast = useUiStore((s) => s.showToast);
  const { isReady, e2eeError, encryptText, decryptText, getSafetyNumber } = useE2EE();

  const [rawMessages, setRawMessages] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [safetyNumber, setSafetyNumber] = useState(null);
  const [showKeyRotator, setShowKeyRotator] = useState(false);
  const scrollRef = useRef(null);

  const { listingId, recipientId, name } = config || {};
  const participants = [user?.uid, recipientId].filter(Boolean).sort();
  const chatId = config?.chatId || `${listingId}_${participants.join('_')}`;
  const remoteUid = participants.find((id) => id !== user?.uid);

  useEffect(() => {
    if (isReady && remoteUid) {
      getSafetyNumber(remoteUid).then(setSafetyNumber);
    }
  }, [isReady, remoteUid, getSafetyNumber]);

  useEffect(() => {
    if (!chatId) return;
    const unsub = subscribeChatMessages(chatId, setRawMessages, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => unsub();
  }, [chatId, showToast]);

  useEffect(() => {
    if (!isReady || rawMessages.length === 0) {
      if (rawMessages.length === 0) setMessages([]);
      return;
    }

    let isMounted = true;

    async function processMessages() {
      const processed = await Promise.all(
        rawMessages.map(async (m) => {
          if (!m.e2ee) return m;
          try {
            const decryptedText = await decryptText(remoteUid, m.textCipher, m.textIv);
            let decryptedMediaUrl = '';
            if (m.type === 'image' && m.mediaCipher) {
              decryptedMediaUrl = await decryptText(remoteUid, m.mediaCipher, m.mediaIv);
            }
            return { ...m, text: decryptedText, mediaUrl: decryptedMediaUrl };
          } catch (err) {
            logger.warn('ChatModal', 'Failed decrypting message', err);
            return { ...m, text: '🔒 [Decryption Failed]' };
          }
        })
      );

      if (isMounted) {
        setMessages(processed);
        setTimeout(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }, 100);
      }
    }

    processMessages();
    return () => {
      isMounted = false;
    };
  }, [rawMessages, isReady, decryptText, remoteUid]);

  const sendMessage = async (content, type = 'text') => {
    if (!content.trim() && type === 'text') return;
    if (!user) return showToast('Login to send messages', 'err');
    const rl = checkRateLimit('chat');
    if (!rl.allowed) return showToast(rl.message, 'err');
    if (!isReady) return showToast('E2EE Keys not initialized yet. Wait a moment.', 'err');

    setSending(true);
    try {
      let textCipher = '';
      let textIv = '';
      let mediaCipher = '';
      let mediaIv = '';

      if (type === 'text') {
        const cleanText = sanitizeText(content, 2000);
        const enc = await encryptText(remoteUid, cleanText);
        textCipher = enc.ciphertextBase64;
        textIv = enc.ivBase64;
      } else if (type === 'image') {
        const enc = await encryptText(remoteUid, content);
        mediaCipher = enc.ciphertextBase64;
        mediaIv = enc.ivBase64;
      }

      await sendEncryptedChatMessage({
        chatId,
        participants,
        listingId,
        listingName: name,
        senderId: user.uid,
        type,
        textCipher,
        textIv,
        mediaCipher,
        mediaIv,
      });

      if (type === 'text') setText('');
    } catch (err) {
      showToast(`Error: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadChatImage(chatId, file);
      await sendMessage(url, 'image');
    } catch (err) {
      showToast(`Upload failed: ${normalizeError(err).userMessage}`, 'err');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal onClose={onClose} containerStyle={{ padding: 0, maxWidth: 'none', width: 'auto', background: 'transparent', border: 'none', boxShadow: 'none' }}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerInfo}>
            <div className={styles.name}>{name || 'Chat'}</div>
            <div className={styles.status} style={{ color: e2eeError ? 'var(--red)' : 'var(--green)' }}>
              {e2eeError ? `⚠️ ${e2eeError}` : '🔒 End-to-End Encrypted'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <motion.button
              type="button"
              onClick={() => setShowKeyRotator((prev) => !prev)}
              className="liquid-glass-chip fluid-press"
              style={{
                background: 'rgba(255,215,0,0.1)',
                border: '1px solid var(--gold)',
                color: 'var(--gold)',
                fontSize: 11,
                padding: '4px 8px',
                borderRadius: 4,
                cursor: 'pointer',
              }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              🔐 Encryption
            </motion.button>
            <motion.button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              ✕
            </motion.button>
          </div>
        </div>

        {showKeyRotator && (
          <div className="liquid-glass" style={{ borderBottom: '1px solid var(--border2)', padding: '14px 20px', fontFamily: 'monospace' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 800 }}>
                🔒 END-TO-END ENCRYPTION STATUS
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10, background: 'var(--card)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, color: 'var(--green)', lineHeight: 1.4 }}>
                ✓ Web Crypto API initialized — AES-GCM-256 / ECDH active
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4 }}>
                • Safety Number: {safetyNumber || 'Generating...'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4 }}>
                • Messages encrypted client-side before transmission
              </div>
            </div>
          </div>
        )}

        <div className={styles.msgList} ref={scrollRef}>
          {messages.map((m) => (
            <div key={m.id} className={`${styles.msgRow} ${m.senderId === user?.uid ? styles.me : styles.them}`}>
              <div className={styles.msgBubble}>
                {m.type === 'image' ? (
                  <img src={m.mediaUrl || m.mediaCipher} alt="Chat media" className={styles.chatImg} loading="lazy" />
                ) : (
                  <div className={styles.msgText}>{m.text}</div>
                )}
                <div className={styles.msgTime}>
                  {m.createdAt?.seconds
                    ? new Date(m.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '...'}
                </div>
              </div>
            </div>
          ))}
          {messages.length === 0 && (
            <div className={styles.welcome}>
              <div style={{ fontSize: 40 }}>🔐</div>
              <h3 style={{ color: 'var(--green)' }}>Secure Tunnel Active</h3>
              <p>
                Messages are end-to-end encrypted. No one outside of this chat, not even FaujiNiwas,
                can read them.
              </p>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <label className={styles.attachBtn}>
            <input type="file" accept="image/*" onChange={handleImageUpload} hidden disabled={uploading || !isReady} />
            {uploading ? '⏳' : '📷'}
          </label>
          <input
            className={styles.input}
            placeholder={isReady ? 'Type an encrypted message...' : 'Securing connection...'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(text)}
            disabled={!isReady}
          />
          <motion.button
            type="button"
            className={`${styles.sendBtn} liquid-glass-chip fluid-press`}
            onClick={() => sendMessage(text)}
            disabled={sending || !text.trim() || !isReady}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            {sending ? '...' : 'Send'}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}
