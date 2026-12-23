FROM oven/bun:1.4.5 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
ENV DOCKER_BUILD=1 NEXT_TELEMETRY_DISABLED=1
RUN bun run build && bun build scripts/atur-sandi.ts --target=node --format=cjs --outfile=.next/standalone/atur-sandi.cjs

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --start-period=20s --start-interval=2s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/sehat').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
