import { useState, useEffect, type SyntheticEvent } from "react"
import DOMPurify from "dompurify"
import { formatLocalDate, formatLocalDateTime } from "./lib/datetime"

function FeedIcon({ url, className = "" }: { url: string | null; className?: string }) {
  const [error, setError] = useState(false)

  if (!url || error) {
    // Fallback RSS icon
    return (
      <svg
        className={`text-muted-foreground ${className}`}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27V4.44m0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93V10.1Z" />
      </svg>
    )
  }

  return (
    <img
      src={url}
      alt=""
      className={className}
      onError={(e: SyntheticEvent<HTMLImageElement>) => {
        e.currentTarget.style.display = "none"
        setError(true)
      }}
    />
  )
}

interface Feed {
  id: number
  url: string
  title: string | null
  site_url: string | null
  favicon_url: string | null
}

interface Article {
  id: number
  feed_id: number
  guid: string
  url: string | null
  title: string | null
  author: string | null
  content: string | null
  published_at: string | null
  is_read: number
  feed_title: string | null
  feed_favicon_url: string | null
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export function App() {
  const [feeds, setFeeds] = useState<Feed[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null)
  const [newFeedUrl, setNewFeedUrl] = useState("")
  const [loading, setLoading] = useState(false)

  const fetchFeeds = async () => {
    const res = await fetch("/api/feeds")
    const data = await res.json()
    setFeeds(data)
  }

  const fetchArticles = async (page = 1) => {
    const res = await fetch(`/api/articles?page=${page}&limit=20`)
    const data = await res.json()
    setArticles(data.articles)
    setPagination(data.pagination)
  }

  const addFeed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFeedUrl.trim()) return

    setLoading(true)
    try {
      const res = await fetch("/api/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newFeedUrl }),
      })
      if (res.ok) {
        setNewFeedUrl("")
        await fetchFeeds()
        await fetchArticles()
      }
    } finally {
      setLoading(false)
    }
  }

  const deleteFeed = async (id: number) => {
    await fetch(`/api/feeds/${id}`, { method: "DELETE" })
    await fetchFeeds()
    await fetchArticles()
  }

  const toggleRead = async (article: Article) => {
    const newIsRead = article.is_read === 0
    await fetch(`/api/articles/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_read: newIsRead }),
    })
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? { ...a, is_read: newIsRead ? 1 : 0 } : a))
    )
    if (selectedArticle?.id === article.id) {
      setSelectedArticle({ ...article, is_read: newIsRead ? 1 : 0 })
    }
  }

  const markAllRead = async () => {
    await fetch("/api/articles/mark-read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    })
    await fetchArticles(pagination?.page || 1)
  }

  const selectArticle = async (article: Article) => {
    setSelectedArticle(article)
    if (article.is_read === 0) {
      await toggleRead(article)
    }
  }

  useEffect(() => {
    fetchFeeds()
    fetchArticles()
  }, [])

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r border-border p-4 flex flex-col min-h-0">
        <h1 className="text-xl font-bold mb-4 shrink-0">RSS Reader</h1>

        {/* Add feed form */}
        <form onSubmit={addFeed} className="mb-4 shrink-0">
          <input
            type="url"
            placeholder="Feed URL..."
            value={newFeedUrl}
            onChange={(e) => setNewFeedUrl(e.target.value)}
            className="w-full px-3 py-2 bg-input border border-border rounded text-sm"
            disabled={loading}
          />
          <button
            type="submit"
            className="w-full mt-2 px-3 py-2 bg-primary text-primary-foreground rounded text-sm font-medium disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Adding..." : "Add Feed"}
          </button>
        </form>

        {/* Feeds list */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <h2 className="text-sm font-medium text-muted-foreground mb-2">Feeds</h2>
          {feeds.map((feed) => (
            <div
              key={feed.id}
              className="flex items-center justify-between py-2 px-2 rounded hover:bg-secondary group"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FeedIcon url={feed.favicon_url} className="w-4 h-4 shrink-0" />
                <span className="text-sm truncate">{feed.title || feed.url}</span>
              </div>
              <button
                onClick={() => deleteFeed(feed.id)}
                className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 shrink-0 ml-2"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex min-h-0">
        {/* Article list */}
        <div className="w-96 border-r border-border flex flex-col min-h-0">
          <div className="bg-background p-4 border-b border-border flex justify-between items-center shrink-0">
            <span className="text-sm text-muted-foreground">
              {pagination?.total || 0} articles
            </span>
            <button
              onClick={markAllRead}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Mark all read
            </button>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0">
            {articles.map((article) => (
              <div
                key={article.id}
                onClick={() => selectArticle(article)}
                className={`p-4 border-b border-border cursor-pointer hover:bg-secondary ${
                  selectedArticle?.id === article.id ? "bg-secondary" : ""
                } ${article.is_read ? "opacity-60" : ""}`}
              >
                <h3 className="font-medium text-sm line-clamp-2">
                  {article.title || "Untitled"}
                </h3>
                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <FeedIcon url={article.feed_favicon_url} className="w-3 h-3 shrink-0" />
                  <span>{article.feed_title}</span>
                  {article.published_at && (
                    <span> · {formatLocalDate(article.published_at)}</span>
                  )}
                </div>
              </div>
            ))}

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="p-4 flex justify-center gap-2">
                <button
                  onClick={() => fetchArticles(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="px-3 py-1 bg-secondary rounded text-sm disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="px-3 py-1 text-sm">
                  {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  onClick={() => fetchArticles(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-3 py-1 bg-secondary rounded text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Reading pane */}
        <div className="flex-1 overflow-y-auto min-h-0 p-6">
          {selectedArticle ? (
            <article>
              <header className="mb-6">
                <h1 className="text-2xl font-bold mb-2">
                  {selectedArticle.title || "Untitled"}
                </h1>
                <div className="text-sm text-muted-foreground flex gap-4 items-center">
                  {selectedArticle.author && <span>By {selectedArticle.author}</span>}
                  {selectedArticle.feed_title && (
                    <span className="flex items-center gap-1.5">
                      <FeedIcon url={selectedArticle.feed_favicon_url} className="w-4 h-4" />
                      {selectedArticle.feed_title}
                    </span>
                  )}
                  {selectedArticle.published_at && (
                    <span>{formatLocalDateTime(selectedArticle.published_at)}</span>
                  )}
                </div>
                {selectedArticle.url && (
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-400 hover:text-blue-300 mt-2 inline-block"
                  >
                    View original →
                  </a>
                )}
              </header>
              <div
                className="article-content"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(selectedArticle.content || ""),
                }}
              />
            </article>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Select an article to read
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
