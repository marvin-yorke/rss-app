import { getArticles, getArticleById, updateArticle, markAllRead, markReadBefore } from "../db"

export async function handleGetArticles(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const page = parseInt(url.searchParams.get("page") || "1", 10)
  const limit = parseInt(url.searchParams.get("limit") || "20", 10)

  const { articles, total } = getArticles(page, Math.min(limit, 100))

  return Response.json({
    articles,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}

export async function handleUpdateArticle(req: Request, id: string): Promise<Response> {
  const articleId = parseInt(id, 10)
  if (isNaN(articleId)) {
    return Response.json({ error: "Invalid article id" }, { status: 400 })
  }

  const article = getArticleById(articleId)
  if (!article) {
    return Response.json({ error: "Article not found" }, { status: 404 })
  }

  const body = await req.json()
  const { is_read } = body as { is_read?: boolean }

  if (typeof is_read !== "boolean") {
    return Response.json({ error: "is_read must be a boolean" }, { status: 400 })
  }

  updateArticle(articleId, is_read)
  return Response.json({ ...article, is_read: is_read ? 1 : 0 })
}

export async function handleMarkRead(req: Request): Promise<Response> {
  const body = await req.json()
  const { all, before } = body as { all?: boolean; before?: string }

  if (all === true) {
    markAllRead()
    return Response.json({ message: "All articles marked as read" })
  }

  if (before && typeof before === "string") {
    markReadBefore(before)
    return Response.json({ message: `Articles before ${before} marked as read` })
  }

  return Response.json({ error: "Provide 'all: true' or 'before: timestamp'" }, { status: 400 })
}
