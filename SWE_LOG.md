# SWE Log - RSS Aggregator

## Session: 2025-12-14 - Initial Scaffolding

### Key Discoveries

#### 1. Bun 1.3 Route Syntax

The route syntax in `Bun.serve()` is **not** `"GET /path": handler`. Instead, use path as key with an HTTP method object:

```ts
// ❌ Wrong - causes "Path must start with '/'" error
routes: {
  "GET /api/feeds": handleGetFeeds,
}

// ✅ Correct
routes: {
  "/api/feeds": {
    GET: handleGetFeeds,
    POST: handleCreateFeed,
  },
}
```

#### 2. Bun HTML Imports for Full-Stack Dev

To get HMR and proper asset bundling, use Bun's HTML import feature:

```ts
import homepage from "../web/index.html"

Bun.serve({
  routes: {
    "/": homepage,  // Bun handles CSS/JS bundling automatically
  },
})
```

Assets referenced in HTML (`<link href="./styles/globals.css">`) are automatically bundled to `/_bun/asset/` paths.

#### 3. Tailwind v4 + Bun Bundler: Not Ready Yet

**Problem:** Tailwind v4's `@theme` directive and `@import "tailwindcss"` syntax doesn't properly generate utility classes when processed through Bun's bundler. CSS variables were created, but no `.bg-card`, `.flex`, etc. classes were generated.

**Solution:** Fall back to Tailwind v3 with PostCSS:

```json
{
  "devDependencies": {
    "tailwindcss": "^3.4.17",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.5.4"
  }
}
```

Requires `tailwind.config.ts` and `postcss.config.js` files.

#### 4. bun:sqlite TypeScript Quirks

Dynamic query building with spread operator causes type errors:

```ts
// ❌ Error: 'unknown[]' not assignable to SQLQueryBindings
const values: unknown[] = []
db.query("...").run(...values)

// ✅ Works: explicit type
type SQLValue = string | number | null
const values: SQLValue[] = []
db.prepare("...").run(...values)
```

#### 5. SPA Fallback in fetch Handler

The `fetch` handler catches requests not matched by routes. For SPAs, return index.html for non-API routes:

```ts
fetch(req) {
  const url = new URL(req.url)
  
  if (url.pathname.startsWith("/api/")) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }
  
  // SPA fallback - but note: this bypasses Bun's asset bundling
  // Use for client-side routing only, not for static assets
  return new Response(Bun.file("web/index.html"))
}
```

### What Would Have Saved Time

1. **Check Bun docs for route syntax first** - the blog post example was misleading
2. **Start with Tailwind v3** - v4 is too new for reliable bundler integration
3. **Use HTML imports from the start** - trying to serve raw files doesn't work with modern frontend tooling
4. **Test with curl early** - reveals bundling/serving issues faster than browser debugging

### Open Questions

- [ ] Does `bun build --compile` work correctly with this setup for single-binary deployment?
- [ ] Will shadcn/ui components work after `bunx shadcn@latest add` with this config?
- [ ] HMR seems to work for JS but unclear if CSS changes hot-reload properly
