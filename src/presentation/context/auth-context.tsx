"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import type { UserProfile } from "@/domain/entities/user";
import {
  getFirebaseAuth,
  signOutUser,
} from "@/infrastructure/auth/firebase-client";
import { useI18n } from "@/presentation/i18n/i18n-context";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  syncError: string | null;
  refreshProfile: () => Promise<void>;
  setProfileDirect: (profile: UserProfile) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLocale } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const syncWithBackend = useCallback(
    async (firebaseUser: User) => {
      try {
        setSyncError(null);
        const token = await firebaseUser.getIdToken();
        const res = await fetch("/api/auth/sync", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Não foi possível sincronizar o perfil.");
        }
        const data = (await res.json()) as { profile: UserProfile };
        setProfile(data.profile);
        if (data.profile?.preferredLanguage) {
          setLocale(data.profile.preferredLanguage);
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : "Erro ao sincronizar conta.");
      }
    },
    [setLocale],
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await syncWithBackend(nextUser);
      } else {
        setProfile(null);
        setSyncError(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [syncWithBackend]);

  const refreshProfile = useCallback(async () => {
    const current = getFirebaseAuth().currentUser;
    if (!current) return;
    // Force token refresh and read persisted DB profile directly without overwriting displayName
    const token = await current.getIdToken(true);
    const res = await fetch("/api/auth/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { profile: UserProfile | null };
      if (data.profile) {
        setProfile(data.profile);
        if (data.profile.preferredLanguage) {
          setLocale(data.profile.preferredLanguage);
        }
      }
    }
  }, [setLocale]);

  const setProfileDirect = useCallback(
    (nextProfile: UserProfile) => {
      setProfile(nextProfile);
      if (nextProfile.preferredLanguage) {
        setLocale(nextProfile.preferredLanguage);
      }
    },
    [setLocale],
  );

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        syncError,
        refreshProfile,
        setProfileDirect,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return ctx;
}
