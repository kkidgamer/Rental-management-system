import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { api, setAccessToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshingRef = useRef(false);

  // Attempt to restore session from the httpOnly refresh cookie.
  // If the access token expired but the refresh cookie is valid, refresh it once.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.me();
        if (!cancelled) setUser(data.user);
      } catch (err) {
        // Access token invalid/expired: try refreshing once using the refresh cookie
        if (err.status === 401 && !refreshingRef.current) {
          refreshingRef.current = true;
          try {
            const { data } = await api.refresh();
            setAccessToken(data.accessToken);
            const me = await api.me();
            if (!cancelled) setUser(me.data.user);
          } catch {
            if (!cancelled) setUser(null);
          } finally {
            refreshingRef.current = false;
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const login = async (body) => {
    const { data } = await api.login(body);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  };

  const register = async (body) => {
    const { data } = await api.register(body);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    await api.logout().catch(() => {});
    setAccessToken(null);
    setUser(null);
  };

  const uploadPropertyImages = async (propertyId, files) => {
    return api.uploadPropertyImages(propertyId, files);
  };

  const value = { user, loading, login, register, logout, uploadPropertyImages, isAuthenticated: !!user };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}