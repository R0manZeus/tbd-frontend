#!/bin/sh
set -eu
: "${API_BASE_URL:=/api/v1}"
: "${KEYCLOAK_URL:=http://localhost:8080}"
: "${KEYCLOAK_REALM:=tradedbydesign}"
: "${KEYCLOAK_CLIENT_ID:=tradedbydesign-frontend}"
: "${GOOGLE_IDENTITY_PROVIDER:=google}"
export API_BASE_URL KEYCLOAK_URL KEYCLOAK_REALM KEYCLOAK_CLIENT_ID GOOGLE_IDENTITY_PROVIDER
envsubst '${API_BASE_URL} ${KEYCLOAK_URL} ${KEYCLOAK_REALM} ${KEYCLOAK_CLIENT_ID} ${GOOGLE_IDENTITY_PROVIDER}' \
  < /usr/share/nginx/html/runtime-config.template.js \
  > /runtime-config/runtime-config.js
exec "$@"
