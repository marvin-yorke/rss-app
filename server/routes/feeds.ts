import { getAllFeeds, createFeed, deleteFeed, getFeedById } from "../db"
import { fetchFeed } from "../lib/feed-fetcher"

export async function handleGetFeeds(): Promise<Response> {
  const feeds = getAllFeeds()
  return Response.json(feeds)
}

export async function handleCreateFeed(req: Request): Promise<Response> {
  try {
    const body = await req.json()
    const { url } = body as { url?: string }

    if (!url || typeof url !== "string") {
      return Response.json({ error: "url is required" }, { status: 400 })
    }

    const feed = createFeed(url)
    
    // Fetch immediately to get title and articles
    await fetchFeed(feed.id, feed.url)
    
    const updatedFeed = getFeedById(feed.id)
    return Response.json(updatedFeed, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
      return Response.json({ error: "Feed already exists" }, { status: 409 })
    }
    throw error
  }
}

export async function handleDeleteFeed(id: string): Promise<Response> {
  const feedId = parseInt(id, 10)
  if (isNaN(feedId)) {
    return Response.json({ error: "Invalid feed id" }, { status: 400 })
  }

  const feed = getFeedById(feedId)
  if (!feed) {
    return Response.json({ error: "Feed not found" }, { status: 404 })
  }

  deleteFeed(feedId)
  return new Response(null, { status: 204 })
}
