# tradedbydesign-frontend

React/TypeScript web application for TradedByDesign. This repository is independently built and deployed; it contains no Kustomize manifests. Kubernetes deployment configuration belongs to `tbd-platform-infrastructure`.

## Authentication migration

The direct `@supabase/supabase-js` client and all browser-side Supabase Auth/database calls have been removed. The frontend now uses the Keycloak OIDC Authorization Code flow with PKCE through `keycloak-js`.

- Login and registration redirect to Keycloak-hosted pages.
- Google login uses the configured Keycloak identity-provider alias (default `google`). Configure that provider and its client secret in Keycloak; no Google secret belongs in the browser.
- Password reset and email verification are handled by Keycloak's hosted account/login flows.
- API requests obtain/refresh the Keycloak access token and send it as a bearer token.
- Profile and entitlement information is read from `/api/v1/identity/me` and `/api/v1/identity/entitlements`.
- Admin UI visibility is derived from the Identity profile, but backend authorization remains authoritative.

`keycloak-js` stores tokens in memory and uses the OIDC adapter's refresh flow. The browser client is public: do not configure a client secret in this repository.

## Runtime configuration

The container generates `runtime-config.js` at startup. Set these environment variables on the Deployment:

| Variable | Meaning | Default |
|---|---|---|
| `API_BASE_URL` | Same-origin API prefix routed by Istio | `/api/v1` |
| `KEYCLOAK_URL` | Public Keycloak base URL | `https://auth.tradedbydesign.test` |
| `KEYCLOAK_REALM` | Keycloak realm | `tradedbydesign` |
| `KEYCLOAK_CLIENT_ID` | Public SPA client | `tradedbydesign-frontend` |
| `GOOGLE_IDENTITY_PROVIDER` | Keycloak IdP alias | `google` |

These values are public browser configuration, not secrets. Never put API keys, client secrets or database credentials in frontend build arguments or runtime config.

For local development, create `public/runtime-config.js` from the example values and run:

```bash
npm ci
npm start
```

The CRA development server proxies `/api/*` to `http://app.localhost`, while OIDC redirects to `http://auth.localhost`. The Keycloak realm must allow the local frontend origin and callback paths. See the platform repository's Keycloak setup notes.

## API contract compatibility

The client is mapped to the routes currently present in the extracted services. Macro comparison is composed from Macro, Central Bank, Scoring and Events read APIs. Historical score response fields are adapted to the existing chart component shape.

Two old monolith features do not yet exist in the extracted backend API: the dedicated risk-sentiment endpoint and a latest-releases endpoint. Risk sentiment therefore renders as unavailable rather than being inferred or fabricated. The Admin Panel no longer calls the removed monolithic `/admin/full-update` endpoint; score recomputation is event-driven.

The old macro-comparison response has been replaced by client-side composition of the current domain APIs. It does not invent data when one service has no record. The Account notification toggles are still local UI state until an Identity preferences endpoint is added. The Billing screen remains informational: the extracted Identity service does not yet provide a checkout, payment-provider webhook or automated subscription lifecycle integration.

## Build and container

```bash
npm ci
npm test -- --watchAll=false
npm run build
docker build -t tradedbydesign-frontend:local .
```

The runtime image serves the static application through Nginx on port `8080`. `/health/live` is the container liveness endpoint. Kubernetes readiness is provided by the same endpoint; API readiness is checked by each backend service separately.

## Important rollout conditions

1. Configure the Keycloak public client, redirect URIs, web origins, audience mapper and Google IdP.
2. Configure Keycloak password-reset and SMTP settings if password recovery is to be offered.
3. Configure Identity-owned plan and admin role claims consistently with the Keycloak tokens consumed by backend services. The current Identity service persists plan/admin state but does not yet synchronize those values into Keycloak token claims.
4. Verify every API route through Istio and run browser-level login, refresh, logout, admin and plan-entitlement tests before production.

