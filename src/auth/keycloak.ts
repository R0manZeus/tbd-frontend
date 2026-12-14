
import Keycloak, { KeycloakLoginOptions } from 'keycloak-js';

declare global {
  interface Window {
    RUNTIME_CONFIG?: {
      apiBaseUrl?: string;
      keycloakUrl?: string;
      keycloakRealm?: string;
      keycloakClientId?: string;
      googleIdentityProvider?: string;
    };
  }
}

const runtime = window.RUNTIME_CONFIG || {};

export const API_BASE = (runtime.apiBaseUrl || '/api/v1').replace(/\/$/, '');

export const keycloak = new Keycloak({
  url: runtime.keycloakUrl || 'http://localhost:8080',
  realm: runtime.keycloakRealm || 'tradedbydesign',
  clientId: runtime.keycloakClientId || 'tradedbydesign-frontend',
});

let initialization: Promise<boolean> | null = null;
let tokenRefresh: Promise<boolean> | null = null;

export function initializeKeycloak(): Promise<boolean> {
  if (initialization) return initialization;

  initialization = keycloak.init({
    onLoad: 'check-sso',
    pkceMethod: 'S256',
    checkLoginIframe: false,
    silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
  });

  return initialization;
}

export async function getAccessToken(): Promise<string | null> {
  if (!keycloak.authenticated) return null;

  try {
    if (!tokenRefresh) {
      const refreshPromise = keycloak.updateToken(30).finally(() => {
        tokenRefresh = null;
      });

      tokenRefresh = refreshPromise;
      await refreshPromise;
    } else {
      await tokenRefresh;
    }
  } catch {
    await keycloak.login({ redirectUri: window.location.href });
    return null;
  }

  return keycloak.token || null;
}

export async function getAuthHeader(): Promise<{ Authorization: string }> {
  const token = await getAccessToken();

  if (!token) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  return { Authorization: `Bearer ${token}` };
}

export function login(options: KeycloakLoginOptions = {}) {
  return keycloak.login({
    redirectUri: `${window.location.origin}/app`,
    ...options,
  });
}


export async function register(): Promise<void> {
  const loginUrl = await keycloak.createLoginUrl({
    redirectUri: `${window.location.origin}/app`,
  });

  const registrationUrl = new URL(loginUrl);
  registrationUrl.searchParams.set('prompt', 'create');

  window.location.assign(registrationUrl.toString());
}


export function loginWithGoogle() {
  const idpHint = runtime.googleIdentityProvider || 'google';
  return login({ idpHint });
}

export function logout() {
  return keycloak.logout({
    redirectUri: `${window.location.origin}/`,
  });
}
