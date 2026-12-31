import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../lib/api';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER' | 'MODERATOR';
  avatar?: string;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: 'none' | 'totp' | 'email';
}

export interface TwoFactorChallenge {
  requires2FA: true;
  method: 'totp' | 'email';
  challengeToken: string;
  maskedEmail: string;
}

interface AuthContextType {
  user: AdminUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<TwoFactorChallenge | void>;
  verify2FA: (challengeToken: string, code: string, isRecoveryCode?: boolean) => Promise<void>;
  setupSuperAdmin: (name: string, email: string, password?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const persistAdminSession = (
  token: string,
  admin: AdminUser,
  setToken: (t: string) => void,
  setUser: (u: AdminUser) => void
) => {
  const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'MODERATOR'];
  if (!admin || !allowedRoles.includes(admin.role)) {
    throw new Error('Access Denied: Only authorized staff or administrators can enter this portal.');
  }
  setToken(token);
  setUser(admin);
  localStorage.setItem('prepmaster_admin_token', token);
  localStorage.setItem('prepmaster_admin_user', JSON.stringify(admin));
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('prepmaster_admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('prepmaster_admin_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem('prepmaster_admin_token');
      if (storedToken) {
        try {
          const res = await authApi.getMe();
          if (res.success && res.admin) {
            setUser(res.admin);
            localStorage.setItem('prepmaster_admin_user', JSON.stringify(res.admin));
          }
        } catch {
          logout();
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password?: string): Promise<TwoFactorChallenge | void> => {
    if (!email || !password) {
      throw new Error('Email and password are required.');
    }
    const res = await authApi.login({ email, password });
    if (res.success && res.requires2FA && res.challengeToken) {
      return {
        requires2FA: true,
        method: res.method,
        challengeToken: res.challengeToken,
        maskedEmail: res.maskedEmail,
      };
    }
    if (res.success && res.token) {
      persistAdminSession(res.token, res.admin, setToken, setUser);
    } else {
      throw new Error(res.error || 'Authentication failed');
    }
  };

  const verify2FA = async (challengeToken: string, code: string, isRecoveryCode = false) => {
    const res = await authApi.verify2FA({ challengeToken, code, isRecoveryCode });
    if (res.success && res.token) {
      persistAdminSession(res.token, res.admin, setToken, setUser);
    } else {
      throw new Error(res.error || 'Invalid verification code');
    }
  };

  const setupSuperAdmin = async (name: string, email: string, password?: string) => {
    if (!email || !password) {
      throw new Error('Email and password are required to initialize SuperAdmin.');
    }
    const res = await authApi.setupSuperAdmin({ name, email, password });
    if (res.success && res.token) {
      persistAdminSession(res.token, res.admin, setToken, setUser);
    } else {
      throw new Error(res.error || 'Bootstrap failed');
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('prepmaster_admin_token');
    localStorage.removeItem('prepmaster_admin_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, verify2FA, setupSuperAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
