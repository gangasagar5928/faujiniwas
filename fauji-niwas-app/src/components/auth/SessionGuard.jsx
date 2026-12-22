import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { isSessionExpired } from '../../services/security';
import { logger } from '../../utils/logger';
import DeviceLoginAlert from './DeviceLoginAlert';

/**
 * SessionGuard
 *
 * Enforces 7-day session expiry limits and renders global new-device login alerts.
 */
export default function SessionGuard({ children }) {
  const { user, newDeviceAlert, clearNewDeviceAlert } = useAuth();
  const signOut = useAuthStore((s) => s.signOut);
  const showToast = useUiStore((s) => s.showToast);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!user || typeof user.getIdTokenResult !== 'function') {
      return;
    }

    let isMounted = true;

    user
      .getIdTokenResult()
      .then((idTokenResult) => {
        if (!isMounted) return;
        const authTimeSeconds = idTokenResult?.claims?.auth_time;
        if (authTimeSeconds) {
          const authTime = new Date(authTimeSeconds * 1000);
          if (isSessionExpired(authTime)) {
            setExpired(true);
          }
        }
      })
      .catch((err) => {
        logger.warn('SessionGuard', 'Failed to read ID token claims', err);
      });

    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (expired && user) {
      signOut()
        .then(() => {
          setExpired(false);
          showToast('Session expired for security. Please sign in again.', 'err', 5000);
        })
        .catch((err) => {
          logger.error('SessionGuard', 'Failed signing out expired session', err);
        });
    }
  }, [expired, user, signOut, showToast]);

  return (
    <>
      {children}
      {newDeviceAlert && (
        <DeviceLoginAlert
          device={newDeviceAlert.device}
          browser={newDeviceAlert.browser}
          onDismiss={clearNewDeviceAlert}
        />
      )}
    </>
  );
}
