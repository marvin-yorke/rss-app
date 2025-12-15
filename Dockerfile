FROM oven/bun:1.3 AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# Build frontend
FROM deps AS build
COPY . .
RUN bun run build

# Production image
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=13000
ENV DATABASE_PATH=/app/data/rss.db

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/web/index.html ./web/index.html
COPY package.json ./

# Create data directory
RUN mkdir -p /app/data

# Run migrations and start server
CMD ["sh", "-c", "bun run db:migrate && bun run start"]

EXPOSE 13000
