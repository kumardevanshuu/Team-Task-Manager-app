import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
const Ctx = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('tf_user')); } catch { return null; } });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('tf_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(r => { setUser(r.data.user); localStorage.setItem('tf_user', JSON.stringify(r.data.user)); })
      .catch(() => { localStorage.clear(); setUser(null); }).finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('tf_token', data.token); localStorage.setItem('tf_user', JSON.stringify(data.user));
    setUser(data.user); return data.user;
  };
  const signup = async (name, email, password) => {
    const { data } = await api.post('/auth/signup', { name, email, password });
    localStorage.setItem('tf_token', data.token); localStorage.setItem('tf_user', JSON.stringify(data.user));
    setUser(data.user); return data.user;
  };
  const logout = () => { localStorage.clear(); setUser(null); };

  return <Ctx.Provider value={{ user, loading, login, signup, logout, setUser }}>{children}</Ctx.Provider>;
};
export const useAuth = () => useContext(Ctx);
