FROM node:24.18.0-bookworm-slim@sha256:6f7b03f7c2c8e2e784dcf9295400527b9b1270fd37b7e9a7285cf83b6951452d AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
# Keep installed dependencies isolated from the host, including on a dirty checkout.
COPY frontend/tsconfig.json frontend/react-router.config.ts frontend/tailwind.config.ts frontend/vite.config.ts frontend/postcss.config.cjs ./
COPY frontend/app ./app
COPY frontend/public ./public
COPY frontend/server ./server
COPY packages/api-client/src/ ../packages/api-client/src/
RUN npm run build

FROM node:24.18.0-bookworm-slim@sha256:6f7b03f7c2c8e2e784dcf9295400527b9b1270fd37b7e9a7285cf83b6951452d
WORKDIR /app/frontend
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=build /app/frontend/build ./build
COPY --from=build /app/frontend/server ./server
RUN chmod -R a+rX /app/frontend
USER node
EXPOSE 3001
CMD ["node", "server/index.mjs"]
