import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cbp_user') || 'null'); } catch { return null; }
  });
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('cbp_token')));

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('cbp_token');
    if (!token) { setChecking(false); return; }
    api.get('/auth/me').then(({ data }) => {
      if (active) { setUser(data.user); localStorage.setItem('cbp_user', JSON.stringify(data.user)); }
    }).catch(() => {
      localStorage.removeItem('cbp_token'); localStorage.removeItem('cbp_user');
      if (active) setUser(null);
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const logout = () => { setUser(null); setChecking(false); };
    window.addEventListener('cbp:unauthorized', logout);
    return () => window.removeEventListener('cbp:unauthorized', logout);
  }, []);

  const value = useMemo(() => ({
    user, checking,
    async login(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      localStorage.setItem('cbp_token', data.token); localStorage.setItem('cbp_user', JSON.stringify(data.user)); setUser(data.user); return data.user;
    },
    async register(details) {
      const { data } = await api.post('/auth/register', details);
      localStorage.setItem('cbp_token', data.token); localStorage.setItem('cbp_user', JSON.stringify(data.user)); setUser(data.user); return data.user;
    },
    logout() { localStorage.removeItem('cbp_token'); localStorage.removeItem('cbp_user'); setUser(null); }
  }), [user, checking]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
