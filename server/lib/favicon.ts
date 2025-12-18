/**
 * Fetches the favicon URL for a given site URL.
 * Tries to parse the HTML for <link rel="icon"> tags, falls back to /favicon.ico
 */
export async function fetchFaviconUrl(siteUrl: string): Promise<string | null> {
  try {
    const url = new URL(siteUrl)
    const baseUrl = `${url.protocol}//${url.host}`

    // Try to fetch the HTML and parse for favicon link tags
    const faviconFromHtml = await parseFaviconFromHtml(baseUrl)
    if (faviconFromHtml) {
      return faviconFromHtml
    }

    // Fall back to /favicon.ico
    const faviconIcoUrl = `${baseUrl}/favicon.ico`
    const icoResponse = await fetch(faviconIcoUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(5000),
    })

    if (icoResponse.ok) {
      return faviconIcoUrl
    }

    return null
  } catch (error) {
    console.error(`Error fetching favicon for ${siteUrl}:`, error)
    return null
  }
}

async function parseFaviconFromHtml(baseUrl: string): Promise<string | null> {
  try {
    const response = await fetch(baseUrl, {
      signal: AbortSignal.timeout(10000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RSSReader/1.0)",
      },
    })

    if (!response.ok) {
      return null
    }

    const html = await response.text()

    // Match <link> tags with rel containing "icon"
    // Handles: rel="icon", rel="shortcut icon", rel="apple-touch-icon", etc.
    const linkRegex = /<link[^>]*rel=["'](?:[^"']*\s)?(?:shortcut\s+)?icon(?:\s[^"']*)?["'][^>]*>/gi
    const matches = html.match(linkRegex)

    if (!matches || matches.length === 0) {
      return null
    }

    // Find the best favicon (prefer standard icon over apple-touch-icon)
    let bestMatch: string | null = null
    let bestPriority = -1

    for (const match of matches) {
      // Extract href attribute
      const hrefMatch = match.match(/href=["']([^"']+)["']/)
      if (!hrefMatch) continue

      const href = hrefMatch[1]

      // Determine priority (higher is better)
      let priority = 0
      if (match.includes('rel="icon"') || match.includes("rel='icon'")) {
        priority = 3
      } else if (match.includes("shortcut icon")) {
        priority = 2
      } else if (match.includes("apple-touch-icon")) {
        priority = 1
      }

      if (priority > bestPriority) {
        bestPriority = priority
        bestMatch = href
      }
    }

    if (!bestMatch) {
      return null
    }

    // Resolve relative URLs
    return resolveUrl(bestMatch, baseUrl)
  } catch {
    return null
  }
}

function resolveUrl(href: string, baseUrl: string): string {
  // Already absolute
  if (href.startsWith("http://") || href.startsWith("https://")) {
    return href
  }

  // Protocol-relative
  if (href.startsWith("//")) {
    const base = new URL(baseUrl)
    return `${base.protocol}${href}`
  }

  // Absolute path
  if (href.startsWith("/")) {
    const base = new URL(baseUrl)
    return `${base.protocol}//${base.host}${href}`
  }

  // Relative path
  return `${baseUrl.replace(/\/$/, "")}/${href}`
}

