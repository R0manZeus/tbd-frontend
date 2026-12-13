import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { initializeKeycloak, keycloak, getAccessToken, login, register, loginWithGoogle, logout } from './keycloak';

export interface IdentityProfile {
  user_id: string;
  email: string | null;
  display_name: string | null;
  is_admin: boolean;
  plan: string;
}

export interface Entitlements {
  plan: string;
  is_admin: boolean;
  features: string[];
}

interface AuthContextValue {
  ready: boolean;
  authenticated: boolean;
  email: string;
  subject: string;
  profile: IdentityProfile | null;
  entitlements: Entitlements | null;
  isAdmin: boolean;
  plan: string | null;
  refreshProfile: () => Promise<void>;
  login: typeof login;
  register: typeof register;
  loginWithGoogle: typeof loginWithGoogle;
  logout: typeof logout;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchIdentity<T>(path: string): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new Error('Authentication required');
  const response = await fetch(`${(window.RUNTIME_CONFIG?.apiBaseUrl || '/api/v1').replace(/\/$/, '')}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Identity request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [profile, setProfile] = useState<IdentityProfile | null>(null);
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!keycloak.authenticated) {
      setProfile(null);
      setEntitlements(null);
      return;
    }
    try {
      // /identity/me lazily provisions the profile on first access; call it
      // before entitlements so two concurrent first-login requests cannot race
      // to create the same user row.
      const nextProfile = await fetchIdentity<IdentityProfile>('/identity/me');
      const nextEntitlements = await fetchIdentity<Entitlements>('/identity/entitlements');
      setProfile(nextProfile);
      setEntitlements(nextEntitlements);
    } catch (error) {
      console.error('Unable to load identity and entitlements:', error);
      setProfile(null);
      setEntitlements(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    keycloak.onAuthSuccess = () => { if (active) setAuthenticated(true); };
    keycloak.onAuthLogout = () => {
      if (active) {
        setAuthenticated(false);
        setProfile(null);
        setEntitlements(null);
      }
    };
    keycloak.onTokenExpired = () => { void getAccessToken(); };

    initializeKeycloak()
      .then(async (isAuthenticated) => {
        if (!active) return;
        setAuthenticated(isAuthenticated);
        if (isAuthenticated) await refreshProfile();
      })
      .catch((error) => console.error('Keycloak initialization failed:', error))
      .finally(() => { if (active) setReady(true); });

    return () => { active = false; };
  }, [refreshProfile]);

  const value = useMemo<AuthContextValue>(() => ({
    ready,
    authenticated,
    email: String(keycloak.tokenParsed?.email || ''),
    subject: String(keycloak.subject || ''),
    profile,
    entitlements,
    isAdmin: Boolean(profile?.is_admin),
    plan: entitlements?.plan || profile?.plan || null,
    refreshProfile,
    login,
    register,
    loginWithGoogle,
    logout,
  }), [ready, authenticated, profile, entitlements, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
