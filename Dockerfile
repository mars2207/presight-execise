# syntax=docker/dockerfile:1

# --- deps + build ------------------------------------------------------
FROM node:24-alpine AS builder
WORKDIR /app

# Install first, isolated from source changes, so `docker build` only
# reinstalls when a package.json/lockfile actually changes.
COPY package.json package-lock.json lerna.json ./
COPY server/package.json ./server/package.json
COPY client/package.json ./client/package.json
RUN npm ci

COPY server ./server
COPY client ./client
RUN npm run build

# --- runtime -------------------------------------------------------------
# One image, one process: Express serves both the API and the built React
# app, so there's a single container and a single port to publish.
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server/package.json ./server/package.json
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

WORKDIR /app/server
EXPOSE 4000

# Seed on first boot only (skipped if a database file already exists, e.g.
# from a mounted volume), then start the server.
CMD ["sh", "-c", "[ -f \"${DB_PATH:-./data/app.db}\" ] || node dist/seed/seed.js; node dist/index.js"]
