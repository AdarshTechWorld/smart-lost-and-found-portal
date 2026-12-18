import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getProfileApi,
  loginApi,
  registerApi,
  updateProfileApi,
} from '../services/api';
import { ROLES, STORAGE_KEYS, getUserRole } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await getProfileApi();
        if (active && data?.user) {
          setUser(data.user);
          localStorage.setItem(
            STORAGE_KEYS.CURRENT_USER,
            JSON.stringify(data.user)
          );
        }
      } catch {
        if (active) {
          localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
          localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
          localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginApi(credentials);
    if (data?.access) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access);
    }
    if (data?.refresh) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh);
    }
    if (data?.user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    return registerApi(payload);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const data = await updateProfileApi(updates);
    if (data?.user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    setUser(null);
  }, []);

  const role = getUserRole(user);

  const value = useMemo(
    () => ({
      user,
      role,
      isAuthenticated: Boolean(user),
      isAdmin: role === ROLES.ADMIN,
      isStudent: role === ROLES.STUDENT,
      loading,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, role, loading, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
