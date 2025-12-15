import { handleGetFeeds, handleCreateFeed, handleDeleteFeed } from "./routes/feeds"
import { handleGetArticles, handleUpdateArticle, handleMarkRead } from "./routes/articles"
import { refreshAllFeeds } from "./lib/feed-fetcher"
import homepage from "../web/index.html"

const PORT = parseInt(process.env.PORT || "13000", 10)
const DEBUG_MODE = process.env.DEBUG_MODE === "true"
const REFRESH_INTERVAL = 15 * 60 * 1000 // 15 minutes

// Background feed refresh
setInterval(async () => {
  console.log("[refresh] Starting scheduled feed refresh...")
  const result = await refreshAllFeeds()
  console.log(`[refresh] Completed: ${result.successful}/${result.total} feeds updated`)
}, REFRESH_INTERVAL)

const server = Bun.serve({
  port: PORT,
  routes: {
    "/": homepage,

    "/api/feeds": {
      GET: handleGetFeeds,
      POST: handleCreateFeed,
    },
    "/api/feeds/:id": {
      DELETE: (req) => handleDeleteFeed(req.params.id),
    },

    "/api/articles": {
      GET: handleGetArticles,
    },
    "/api/articles/mark-read": {
      POST: handleMarkRead,
    },
    "/api/articles/:id": {
      PATCH: (req) => handleUpdateArticle(req, req.params.id),
    },

    "/api/debug/refresh": {
      GET: async () => {
        if (!DEBUG_MODE) {
          return Response.json({ error: "Debug mode not enabled" }, { status: 403 })
        }
        const result = await refreshAllFeeds()
        return Response.json(result)
      },
    },
  },

  fetch(req) {
    const url = new URL(req.url)

    // API 404
    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" }, { status: 404 })
    }

    // SPA fallback - serve index.html for all other routes
    return new Response(Bun.file("web/index.html"))
  },
})

console.log(`🚀 Server running at http://localhost:${server.port}`)
if (DEBUG_MODE) {
  console.log("🐛 Debug mode enabled")
}
