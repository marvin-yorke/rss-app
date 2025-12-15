# RSS Aggregator - Agent Instructions

## Project Overview

Personal RSS aggregator with Bun backend and React frontend. Single-user, auth handled externally via Caddy + Authentik.

## Tech Stack

- **Runtime**: Bun 1.3+
  The 1.3+ version is important! If you don't know why, search web for the capabilities added in this release.
- **Database**: SQLite (bun:sqlite)
- **Backend**: Bun.serve() with built-in routing
- **Frontend**: React 19 + Tailwind CSS v4 + shadcn/ui
- **Build**: Bun bundler (no Vite)
- **CSS**: Tailwind v4 via `bun-plugin-tailwind` (configured in bunfig.toml)

## Project Structure

```
├── server/
│   ├── index.ts          # Entry point, Bun.serve() setup
│   ├── routes/           # API route handlers
│   ├── db/
│   │   ├── schema.sql    # SQLite schema
│   │   ├── index.ts      # Database connection + queries
│   │   └── migrate.ts    # Migration runner
│   └── lib/
│       └── feed-fetcher.ts  # RSS fetching + parsing
├── web/
│   ├── index.html        # Entry HTML
│   ├── src/
│   │   ├── main.tsx      # React entry
│   │   ├── App.tsx       # Root component
│   │   ├── components/   # UI components
│   │   └── lib/          # Utilities
│   └── styles/
│       └── globals.css   # Tailwind + shadcn styles
├── scripts/
│   └── refresh.ts        # Manual feed refresh CLI
├── package.json
├── tsconfig.json
├── bunfig.toml           # Bun config with Tailwind plugin
├── components.json       # shadcn config
└── Dockerfile
```

## Commands

### Development

```bash
# Install dependencies
bun install

# Run database migrations
bun run db:migrate

# Start dev server (backend + frontend with HMR)
bun run dev

# Manual feed refresh (for testing)
bun run refresh
```

### Production

```bash
# Build frontend assets
bun run build

# Start production server
bun run start
```

### Testing

```bash
# Run tests
bun test

# Run tests in watch mode
bun test --watch
```

### Type Checking

```bash
# Type check the project
bun run typecheck
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/feeds | List all feeds |
| POST | /api/feeds | Add a feed (body: `{url: string}`) |
| DELETE | /api/feeds/:id | Delete feed and its articles |
| GET | /api/articles | List articles (query: `?page=1&limit=20`) |
| PATCH | /api/articles/:id | Update article (body: `{is_read: boolean}`) |
| POST | /api/articles/mark-read | Bulk mark read (body: `{all: true}` or `{before: timestamp}`) |
| GET | /api/debug/refresh | Trigger manual feed refresh (dev only) |

## Database

SQLite database stored at `./data/rss.db`. Tables:

- `feeds`: id, url, title, site_url, created_at, last_fetched_at, error_count
- `articles`: id, feed_id, guid, url, title, author, content, published_at, is_read, created_at

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 13000 | Server port |
| DATABASE_PATH | ./data/rss.db | SQLite database path |
| DEBUG_MODE | false | Enable debug endpoints |

## Coding Conventions

- Use TypeScript strict mode
- Prefer named exports
- Use `bun:sqlite` for database operations (native, not better-sqlite3)
- Sanitize all RSS content with DOMPurify before rendering
- Use shadcn/ui components from `@/components/ui/`
- API handlers return JSON with consistent error format: `{error: string}`

## Bun.serve() Notes

**Important**: When using `Bun.serve()` with HTML imports for frontend bundling:

1. Import HTML files and use them in `routes`: `import homepage from "../web/index.html"`
2. Set `development: true` to enable bundler mode with HMR
3. **Do NOT use a custom `fetch` handler** that catches all routes - it will intercept Bun's internal `/_bun/*` bundler routes and break asset transformation
4. Use `"/*": homepage` in routes for SPA fallback instead of a fetch handler
5. CSS must be imported in TypeScript (`import "../styles/globals.css"`) - Bun's bundler will process it

## Tailwind v4 Notes

- Uses `@import "tailwindcss"` instead of `@tailwind base/components/utilities`
- Custom theme colors go in `@theme { }` block (not `tailwind.config.ts`)
- No `tailwind.config.ts` or `postcss.config.js` needed
- Plugin configured in `bunfig.toml` under `[serve.static]`
- Use `@source` directive in CSS if automatic class detection misses files

## Version Control

This project uses **Jujutsu VCS (jj)** backed by a Git repo for version control.

```bash
# View status
jj status

# Commit current changes
jj commit -m "description"

# View log
jj log
```

Do NOT use `git` commands. Use `jj` or `jj git` equivalents instead.

