import { motion } from 'framer-motion';
import { Home, Building2, ShoppingBag, Heart, MessageSquare, FileText, Bell } from 'lucide-react';
import { env } from '../../config/env';
import { useFilterStore } from '../../store/filterStore';
import { useUserStore } from '../../store/userStore';
import { useUiStore } from '../../store/uiStore';

const storeBadgeStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  backgroundColor: '#000000',
  color: '#ffffff',
  padding: '6px 14px',
  borderRadius: '10px',
  textDecoration: 'none',
  border: '1px solid #1f2937',
  cursor: 'pointer',
  height: '38px',
};

export default function DesktopSidebar({ activeTab, setActiveTab }) {
  const setActiveView = useFilterStore((s) => s.setActiveView);
  const wishlistCount = useUserStore((s) => s.wishlist?.length || 0);
  const openProfile = useUiStore((s) => s.openProfile);
  const openPost = useUiStore((s) => s.openPost);
  const openTransfers = useUiStore((s) => s.openTransfers);
  const openRelocation = useUiStore((s) => s.openRelocation);
  const showToast = useUiStore((s) => s.showToast);

  const navMenuItems = [
    { id: 'homes', label: 'Homes', icon: Home, action: () => { setActiveView('rentals'); setActiveTab('homes'); } },
    { id: 'dorms', label: 'SSB Dorms', icon: Building2, action: () => { setActiveView('dorms'); setActiveTab('dorms'); } },
    { id: 'market', label: 'Marketplace', icon: ShoppingBag, action: () => { setActiveView('market'); setActiveTab('market'); } },
    { id: 'saved', label: 'Saved', icon: Heart, count: wishlistCount, action: () => { setActiveView('saved'); setActiveTab('saved'); } },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      action: () => {
        openProfile();
        showToast('View your active encrypted threads inside Profile → Messages.', 'ok');
      },
    },
    { id: 'myposts', label: 'My Posts', icon: FileText, action: () => openPost() },
    { id: 'alerts', label: 'Movement Alerts', icon: Bell, action: () => openTransfers() },
  ];

  return (
    <aside className="w-[220px] liquid-glass-deep flex flex-col justify-between p-2.5 flex-shrink-0 z-20 min-h-0 overflow-hidden">
      <div className="flex flex-col gap-1.5 overflow-y-auto custom-scrollbar-panel pr-0.5">
        {navMenuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={item.action}
              whileHover={{ x: 4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className={`relative w-full h-[38px] flex items-center justify-between px-3 rounded-xl text-[12.5px] font-bold transition-all cursor-pointer flex-shrink-0 ${
                isActive ? 'text-[#00875a] dark:text-[#34d399]' : 'text-transparent hover:bg-white/[0.08]'
              }`}
              style={isActive ? undefined : { color: 'var(--text)' }}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-2xl border border-[#86efac]/60 dark:border-[#059669]/60 bg-[#ebfbee] dark:bg-[#064e3b]/40 backdrop-blur-md"
                  transition={{ type: 'spring', stiffness: 480, damping: 36, mass: 0.5 }}
                />
              )}
              <div className="relative z-10 flex items-center gap-2.5">
                <IconComponent
                  className={`w-[16px] h-[16px] transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-[#00875a] dark:text-[#34d399]' : ''
                  }`}
                  style={isActive ? undefined : { color: 'var(--muted)' }}
                />
                <span>{item.label}</span>
              </div>
              {item.count !== undefined && item.count > 0 && (
                <span className="relative z-10 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 backdrop-blur-sm animate-pulse">
                  {item.count}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 pt-3 border-t flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        <span className="text-[11px] font-extrabold uppercase tracking-wider px-0.5" style={{ color: 'var(--text)' }}>
          DOWNLOAD APP
        </span>

        <motion.a
          href="https://github.com/gangasagar5928/Faujiniwas/releases"
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.03, y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          style={storeBadgeStyle}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" style={{ flexShrink: 0 }}>
            <path d="M3.609 1.814L13.792 12 3.61 22.186a1.986 1.986 0 01-.61-1.465V3.279c0-.573.23-1.096.609-1.465z" fill="#00D3FF" />
            <path d="M17.202 8.59L13.792 12l3.41 3.41 3.864-2.195c1.102-.626 1.102-1.799 0-2.425L17.202 8.59z" fill="#FFCE00" />
            <path d="M3.609 1.814L13.792 12l3.41-3.41-11.83-6.721c-.493-.28-1.002-.204-1.372.124z" fill="#00F076" />
            <path d="M13.792 12L3.609 22.186c.37.328.879.404 1.372.124l11.83-6.72-3.02-3.59z" fill="#FF3A44" />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.1 }}>
            <span style={{ fontSize: '7.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: '#ffffff', fontWeight: 700 }}>GET ANDROID APK</span>
            <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#ffffff' }}>GitHub Releases</span>
          </div>
        </motion.a>

        <motion.button
          type="button"
          onClick={openRelocation}
          whileHover={{ scale: 1.03, y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          style={storeBadgeStyle}
        >
          <span style={{ fontSize: 18 }}>🧭</span>
          <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.1 }}>
            <span style={{ fontSize: '7.5px', textTransform: 'uppercase', letterSpacing: '0.8px', color: '#fbbf24', fontWeight: 700 }}>PCS &amp; HRA TOOLS</span>
            <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#ffffff' }}>Relocation OS</span>
          </div>
        </motion.button>

        <div className="text-[11px] font-bold px-0.5 pt-0.5 pb-1 leading-tight" style={{ color: 'var(--muted)' }}>
          <div>© 2026 FaujiNiwas</div>
          <div className="font-semibold text-[10px] mt-0.5 truncate">
            <a href={`mailto:${env.supportEmail}`} className="hover:underline" style={{ color: 'var(--muted)' }}>
              {env.supportEmail}
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
