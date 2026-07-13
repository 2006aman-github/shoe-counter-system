import React, { createContext, useState, useEffect, useCallback } from 'react';
import { loginRequest, logoutRequest, meRequest } from '../api/auth';
import { setAccessToken } from '../api/axiosClient';
import axiosClient from '../api/axiosClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount, try a silent refresh so a page reload doesn't force a re-login
  // as long as the httpOnly refresh cookie is still valid.
  useEffect(() => {
    (async () => {
      try {
        const { data } = await axiosClient.post('/auth/refresh');
        setAccessToken(data.data.accessToken);
        const me = await meRequest();
        setUser(me.data.data.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await loginRequest(username, password);
    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
