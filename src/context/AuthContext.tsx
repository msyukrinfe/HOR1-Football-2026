import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { ADMIN_CONFIG, auth, resolveLoginEmail } from '../lib/firebase/config';
import { toThaiFirebaseError } from '../lib/firebase/errors';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  uidMismatchError: boolean;
  loginWithUsername: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function checkIsAuthorizedAdmin(user: User | null): {
  isAdmin: boolean;
  uidMismatch: boolean;
} {
  if (!user) return { isAdmin: false, uidMismatch: false };

  // Strict single-admin UID verification when configured
  if (ADMIN_CONFIG.adminUid) {
    const matches = user.uid === ADMIN_CONFIG.adminUid;
    return { isAdmin: matches, uidMismatch: !matches };
  }

  // If ADMIN_UID is not yet configured in environment, check configured admin email
  if (ADMIN_CONFIG.adminEmail) {
    const matchesEmail =
      (user.email || '').toLowerCase() === ADMIN_CONFIG.adminEmail.toLowerCase();
    return { isAdmin: matchesEmail, uidMismatch: !matchesEmail };
  }

  // Never grant admin privileges automatically without explicit configuration
  return { isAdmin: false, uidMismatch: true };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(auth));

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const authCheck = checkIsAuthorizedAdmin(user);

  const loginWithUsername = async (username: string, password: string) => {
    if (!auth) {
      throw new Error('ยังไม่ได้ตั้งค่า Firebase Authentication');
    }
    const email = resolveLoginEmail(username);
    if (!email) {
      throw new Error(
        'ยังไม่ได้ตั้งค่าอีเมลผู้ดูแลระบบ (NEXT_PUBLIC_ADMIN_EMAIL) หรือกรุณากรอกอีเมลผู้ดูแลระบบ'
      );
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const check = checkIsAuthorizedAdmin(cred.user);
      if (!check.isAdmin) {
        await signOut(auth);
        throw new Error(
          'บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ (UID ไม่ตรงกับผู้ดูแลที่กำหนดไว้)'
        );
      }
    } catch (error) {
      throw new Error(toThaiFirebaseError(error));
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: authCheck.isAdmin,
        uidMismatchError: authCheck.uidMismatch,
        loginWithUsername,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
