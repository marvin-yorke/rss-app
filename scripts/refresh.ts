import { refreshAllFeeds } from "../server/lib/feed-fetcher"

console.log("Starting manual feed refresh...")

const result = await refreshAllFeeds()

console.log(`✓ Refresh complete: ${result.successful}/${result.total} feeds updated`)
