FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
RUN apk add --no-cache gettext \
 && rm -rf /usr/share/nginx/html/* \
 && mkdir -p /runtime-config /var/cache/nginx /var/log/nginx /var/run \
 && chown -R nginx:nginx /runtime-config /var/cache/nginx /var/log/nginx /var/run
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY docker/runtime-config.template.js /usr/share/nginx/html/runtime-config.template.js
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod 0555 /entrypoint.sh \
 && chown -R nginx:nginx /usr/share/nginx/html /var/cache/nginx /var/log/nginx /etc/nginx/conf.d
USER nginx
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
