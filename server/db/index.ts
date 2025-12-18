import { Database } from "bun:sqlite"

const DB_PATH = process.env.DATABASE_PATH || "./data/rss.db"

export const db = new Database(DB_PATH, { create: true })
db.exec("PRAGMA foreign_keys = ON")

export interface Feed {
  id: number
  url: string
  title: string | null
  site_url: string | null
  favicon_url: string | null
  created_at: string
  last_fetched_at: string | null
  error_count: number
}

export interface Article {
  id: number
  feed_id: number
  guid: string
  url: string | null
  title: string | null
  author: string | null
  content: string | null
  published_at: string | null
  is_read: number
  created_at: string
}

export interface ArticleWithFeed extends Article {
  feed_title: string | null
  feed_favicon_url: string | null
}

export function getAllFeeds(): Feed[] {
  return db.query("SELECT * FROM feeds ORDER BY title ASC").all() as Feed[]
}

export function getFeedById(id: number): Feed | null {
  return db.query("SELECT * FROM feeds WHERE id = ?").get(id) as Feed | null
}

export function createFeed(url: string, title?: string, siteUrl?: string): Feed {
  const stmt = db.query(
    "INSERT INTO feeds (url, title, site_url) VALUES (?, ?, ?) RETURNING *"
  )
  return stmt.get(url, title || null, siteUrl || null) as Feed
}

type SQLValue = string | number | null

export function updateFeed(id: number, updates: Partial<Pick<Feed, "title" | "site_url" | "favicon_url" | "last_fetched_at" | "error_count">>): void {
  const fields: string[] = []
  const values: SQLValue[] = []

  if (updates.title !== undefined) {
    fields.push("title = ?")
    values.push(updates.title)
  }
  if (updates.site_url !== undefined) {
    fields.push("site_url = ?")
    values.push(updates.site_url)
  }
  if (updates.favicon_url !== undefined) {
    fields.push("favicon_url = ?")
    values.push(updates.favicon_url)
  }
  if (updates.last_fetched_at !== undefined) {
    fields.push("last_fetched_at = ?")
    values.push(updates.last_fetched_at)
  }
  if (updates.error_count !== undefined) {
    fields.push("error_count = ?")
    values.push(updates.error_count)
  }

  if (fields.length === 0) return

  values.push(id)
  const stmt = db.prepare(`UPDATE feeds SET ${fields.join(", ")} WHERE id = ?`)
  stmt.run(...values)
}

export function deleteFeed(id: number): void {
  db.query("DELETE FROM feeds WHERE id = ?").run(id)
}

export function getArticles(page: number = 1, limit: number = 20): { articles: ArticleWithFeed[]; total: number } {
  const offset = (page - 1) * limit
  
  const articles = db.query(`
    SELECT a.*, f.title as feed_title, f.favicon_url as feed_favicon_url
    FROM articles a
    JOIN feeds f ON a.feed_id = f.id
    ORDER BY a.published_at DESC, a.created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset) as ArticleWithFeed[]

  const { total } = db.query("SELECT COUNT(*) as total FROM articles").get() as { total: number }

  return { articles, total }
}

export function getArticleById(id: number): Article | null {
  return db.query("SELECT * FROM articles WHERE id = ?").get(id) as Article | null
}

export function upsertArticle(article: Omit<Article, "id" | "is_read" | "created_at">): void {
  db.query(`
    INSERT INTO articles (feed_id, guid, url, title, author, content, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(feed_id, guid) DO UPDATE SET
      url = excluded.url,
      title = excluded.title,
      author = excluded.author,
      content = excluded.content,
      published_at = excluded.published_at
  `).run(
    article.feed_id,
    article.guid,
    article.url,
    article.title,
    article.author,
    article.content,
    article.published_at
  )
}

export function updateArticle(id: number, isRead: boolean): void {
  db.query("UPDATE articles SET is_read = ? WHERE id = ?").run(isRead ? 1 : 0, id)
}

export function markAllRead(): void {
  db.query("UPDATE articles SET is_read = 1").run()
}

export function markReadBefore(timestamp: string): void {
  db.query("UPDATE articles SET is_read = 1 WHERE published_at <= ?").run(timestamp)
}
