import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useFilterStore } from '../../../store/filterStore';
import { useUserStore } from '../../../store/userStore';
import { useUiStore } from '../../../store/uiStore';
import { subscribeUserChats, normalizeError } from '../../../services/api';
import { EmptyState } from '../../common';
import styles from '../ProfileModal.module.css';

const springTap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 400, damping: 24 } };

export function ProfileListingsTab({ user, onClose }) {
  const listings = useFilterStore((s) => s.listings);
  const openPost = useUiStore((s) => s.openPost);
  const myListings = listings.filter((l) => l.uid === user.uid);

  if (myListings.length === 0) {
    return (
      <EmptyState
        icon="📭"
        description="No listings posted yet."
        action={
          <motion.button
            type="button"
            className="bp liquid-glass-chip fluid-press"
            style={{ width: 'auto', padding: '10px 24px' }}
            onClick={() => {
              onClose();
              openPost();
            }}
            {...springTap}
          >
            Post Your First Listing
          </motion.button>
        }
      />
    );
  }

  return myListings.map((l) => (
    <div key={l.id} className={styles.listingItem}>
      <div>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{l.name}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
          📍 {l.area}, {l.city} · ₹{l.price?.toLocaleString('en-IN')}/mo
        </div>
      </div>
      <span className={l.verified ? styles.live : styles.pend}>{l.verified ? 'Live' : 'Pending'}</span>
    </div>
  ));
}

export function ProfileSavedIdsTab({ ids, emptyMessage, badgeText, isWishlist = false, onClose }) {
  const listings = useFilterStore((s) => s.listings);
  const openDetail = useUiStore((s) => s.openDetail);

  if (!ids || ids.length === 0) {
    return <EmptyState icon="🚧" description={emptyMessage} />;
  }

  return ids.map((id) => {
    const l = listings.find((x) => x.id === id);
    if (!l) return null;
    return (
      <div
        key={l.id}
        className={styles.listingItem}
        onClick={() => {
          onClose();
          openDetail(l.id);
        }}
        style={{ cursor: 'pointer' }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{l.name}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            📍 {l.area}, {l.city} · ₹{l.price?.toLocaleString('en-IN')}/mo
          </div>
        </div>
        <span
          className={isWishlist ? styles.live : styles.pend}
          style={isWishlist ? { background: 'rgba(212,175,55,0.1)', color: 'var(--gold)' } : { fontSize: 10 }}
        >
          {badgeText}
        </span>
      </div>
    );
  });
}

export function ProfileMessagesTab({ user, onClose }) {
  const showToast = useUiStore((s) => s.showToast);
  const openChat = useUiStore((s) => s.openChat);
  const [activeChats, setActiveChats] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeUserChats(user.uid, setActiveChats, (err) => {
      showToast(normalizeError(err).userMessage, 'err');
    });
    return () => unsub();
  }, [user?.uid, showToast]);

  if (activeChats.length === 0) {
    return (
      <EmptyState
        icon="💬"
        title="No active conversations yet."
        description="Reach out to owners via the map to start an encrypted conversation."
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {activeChats.map((c) => (
        <div
          key={c.id}
          className={styles.chatListItem}
          style={{ cursor: 'pointer' }}
          onClick={() => {
            onClose();
            const otherId = c.participants.find((id) => id !== user.uid);
            openChat({ chatId: c.id, recipientId: otherId, listingId: c.listingId, name: c.listingName });
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{c.listingName}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>
              {c.updatedAt?.seconds ? new Date(c.updatedAt.seconds * 1000).toLocaleDateString() : '...'}
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 4, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {c.lastMsg || 'No messages yet.'}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileRewardsTab({ identity, points }) {
  const board = [
    { n: 'Sub Maj A. Kumar', p: 1250 },
    { n: 'Capt S. Singh', p: 840 },
    { n: 'Havildar R. Sharma', p: 420 },
    { n: identity, p: points, isMe: true },
  ].sort((a, b) => b.p - a.p);

  return (
    <div>
      <h3 style={{ fontSize: 16, marginBottom: 12 }}>Fauji Points Hub</h3>
      <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, marginBottom: 20 }}>
        Earn points by reviewing properties (+10) and posting verified listings (+50). Higher points unlock the{' '}
        <strong>Legend</strong> badge.
      </p>

      <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 16, border: '1px solid var(--border2)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 12, letterSpacing: 1.5 }}>
          Top Contributors
        </div>
        {board.map((u, i) => (
          <div
            key={i}
            className={styles.lbItem}
            style={u.isMe ? { borderBottom: 'none', background: 'rgba(255,153,51,0.05)', margin: '0 -16px', padding: '10px 16px' } : {}}
          >
            <div className={styles.lbPos}>{i + 1}</div>
            <div className={styles.lbName}>
              {u.n} {u.isMe && '(You)'}
            </div>
            <div className={styles.lbPoints}>{u.p} pts</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileCollectionsTabs({ activeTab, user, onClose }) {
  const wishlist = useUserStore((s) => s.wishlist) || [];
  const seen = useUserStore((s) => s.seen) || [];
  const contacted = useUserStore((s) => s.contacted) || [];

  if (activeTab === 'listings') return <ProfileListingsTab user={user} onClose={onClose} />;
  if (activeTab === 'wishlisted') {
    return (
      <ProfileSavedIdsTab
        ids={wishlist}
        emptyMessage="No wishlisted properties yet. Start browsing the map and tap ⭐ Save."
        badgeText="★ Saved"
        isWishlist
        onClose={onClose}
      />
    );
  }
  if (activeTab === 'seen') {
    return (
      <ProfileSavedIdsTab
        ids={seen}
        emptyMessage="No seen properties yet."
        badgeText="View Details"
        onClose={onClose}
      />
    );
  }
  if (activeTab === 'contacted') {
    return (
      <ProfileSavedIdsTab
        ids={contacted}
        emptyMessage="No contacted properties yet."
        badgeText="View Details"
        onClose={onClose}
      />
    );
  }
  return null;
}
