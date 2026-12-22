/**
 * Authentication Selector Hook
 *
 * Subscribes to the shared `useAuthStore` singleton instead of creating
 * per-component Firebase auth listeners.
 */
import { useEffect } from 'react';
import { useAuthStore, selectIsAdmin } from '../store/authStore';

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const dbUser = useAuthStore((s) => s.dbUser);
  const session = useAuthStore((s) => s.session);
  const newDeviceAlert = useAuthStore((s) => s.newDeviceAlert);
  const authError = useAuthStore((s) => s.authError);
  const clearNewDeviceAlert = useAuthStore((s) => s.clearNewDeviceAlert);
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const isAdmin = selectIsAdmin({ user, dbUser });

  return {
    user,
    dbUser,
    session,
    newDeviceAlert,
    clearNewDeviceAlert,
    authError,
    loading: user === undefined,
    isAdmin,
  };
}
