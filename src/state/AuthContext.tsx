/* eslint-disable react-refresh/only-export-components */
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { authApi } from '../api/services';
import { JwtPayload, Role } from '../types';

interface AuthContextValue {
  token: string | null;
  role: Role | null;
  userId: number | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<Role>;
  register: (payload: { email: string; password: string; fullName: string }) => Promise<Role>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const tokenKey = 'greenkeeper.token';

const parseJwt = (token: string): JwtPayload | null => {
  try {
    return JSON.parse(atob(token.split('.')[1])) as JwtPayload;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(tokenKey));
  const payload = token ? parseJwt(token) : null;

  const saveToken = (nextToken: string) => {
    localStorage.setItem(tokenKey, nextToken);
    setToken(nextToken);
    return parseJwt(nextToken)?.role ?? 'user';
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      role: payload?.role ?? null,
      userId: payload?.userId ?? null,
      isAuthenticated: Boolean(token),
      login: async (email, password) => saveToken((await authApi.login({ email, password })).token),
      register: async (form) => saveToken((await authApi.register(form)).token),
      logout: () => {
        localStorage.removeItem(tokenKey);
        setToken(null);
      },
    }),
    [payload?.role, payload?.userId, token],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
};
