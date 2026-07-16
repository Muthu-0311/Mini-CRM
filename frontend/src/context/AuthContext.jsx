import { createContext, useCallback, useEffect, useState } from 'react';
import {
  loginApi,
  signupApi,
  logoutApi,
  refreshTokenApi,
  getMeApi,
} from '../api/authApi';
import { setAccessToken } from '../api/axiosClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we try silent refresh on load

  // On mount, try to silently refresh the session using the httpOnly cookie.
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const { data } = await refreshTokenApi();
        setAccessToken(data.accessToken);
        const meRes = await getMeApi();
        if (isMounted) setUser(meRes.data.user);
      } catch (err) {
        setAccessToken(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await loginApi({ email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const { data } = await signupApi({ name, email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = { user, loading, login, signup, logout, isAuthenticated: !!user };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
