import Parser from "rss-parser"
import { getAllFeeds, upsertArticle, updateFeed } from "../db"

const parser = new Parser()

export async function fetchFeed(feedId: number, feedUrl: string): Promise<{ success: boolean; itemCount: number }> {
  try {
    const feed = await parser.parseURL(feedUrl)

    updateFeed(feedId, {
      title: feed.title || null,
      site_url: feed.link || null,
      last_fetched_at: new Date().toISOString(),
      error_count: 0,
    })

    for (const item of feed.items) {
      const guid = item.guid || item.link || item.title || ""
      if (!guid) continue

      upsertArticle({
        feed_id: feedId,
        guid,
        url: item.link || null,
        title: item.title || null,
        author: item.creator || item.author || null,
        content: item["content:encoded"] || item.content || item.summary || null,
        published_at: item.pubDate ? new Date(item.pubDate).toISOString() : null,
      })
    }

    return { success: true, itemCount: feed.items.length }
  } catch (error) {
    console.error(`Error fetching feed ${feedUrl}:`, error)
    
    updateFeed(feedId, {
      error_count: 1, // Will be incremented properly in a future iteration
    })

    return { success: false, itemCount: 0 }
  }
}

export async function refreshAllFeeds(): Promise<{ total: number; successful: number }> {
  const feeds = getAllFeeds()
  let successful = 0

  for (const feed of feeds) {
    const result = await fetchFeed(feed.id, feed.url)
    if (result.success) successful++
  }

  return { total: feeds.length, successful }
}
