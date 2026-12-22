import { useEffect } from 'react';
import { motion } from 'framer-motion';

/**
 * Reusable Modal Shell
 *
 * Provides backdrop click-to-close, Escape key dismissal, accessible dialog role,
 * and standard glassmorphic container styling.
 */
export default function Modal({
  title,
  onClose,
  children,
  maxWidth,
  height,
  width,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  closeBtnClassName = '',
  containerStyle = {},
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className={`mc ${className}`.trim()}
        style={{ maxWidth, width, height, ...containerStyle }}
      >
        {title !== undefined && (
          <div
            className={headerClassName}
            style={
              headerClassName
                ? undefined
                : {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border2)',
                  }
            }
          >
            <h2 className="mh2">{title}</h2>
            <motion.button
              type="button"
              className={closeBtnClassName || 'fluid-press'}
              onClick={onClose}
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              aria-label="Close modal"
              style={
                closeBtnClassName
                  ? undefined
                  : {
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      fontSize: 18,
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '4px 8px',
                    }
              }
            >
              ✕
            </motion.button>
          </div>
        )}
        <div className={bodyClassName}>{children}</div>
      </div>
    </div>
  );
}
