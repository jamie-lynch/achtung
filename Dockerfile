# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# The optional "ca" secret is an extra certificate authority to trust, for
# building behind a proxy that re-signs traffic. It never ends up in the image.
RUN --mount=type=secret,id=ca \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; \
    npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --offline --no-audit --no-fund

FROM node:24-alpine
ENV NODE_ENV=production ACHTUNG_DATA=/data
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY shared ./shared
COPY room ./room
COPY server ./server
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=10s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1:8080/healthz
CMD ["node", "server/index.ts"]
