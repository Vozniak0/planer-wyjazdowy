"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getCurrentUser,
  signOut as authSignOut,
  type AppUser,
} from "@/lib/auth/authService";
import { getSupabaseClient } from "@/lib/supabase/client";

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  refreshAuth: () => Promise<AppUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isAuthenticated: false,
  isGuest: false,
  refreshAuth: async () => null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const current = await getCurrentUser();
    setUser(current);
    setLoading(false);
    return current;
  }, []);

  useEffect(() => {
    void refreshAuth();

    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(() => {
      void refreshAuth();
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [refreshAuth]);

  const handleSignOut = useCallback(async () => {
    await authSignOut();
    await refreshAuth();
  }, [refreshAuth]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user && !user.isAnonymous),
      isGuest: Boolean(user && user.isAnonymous),
      refreshAuth,
      signOut: handleSignOut,
    }),
    [user, loading, refreshAuth, handleSignOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
