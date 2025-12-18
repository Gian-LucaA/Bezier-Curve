ARG NODE_VERSION=20-alpine
ARG NGINX_VERSION=alpine3.22

FROM node:${NODE_VERSION} AS builder

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

WORKDIR /app

COPY --chown=appuser:appgroup package.json package-lock.json ./
RUN npm ci

COPY --chown=appuser:appgroup . .
RUN npm run build -- --configuration production

FROM nginxinc/nginx-unprivileged:${NGINX_VERSION}

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/*/browser /usr/share/nginx/html

CMD ["nginx", "-g", "daemon off;"]