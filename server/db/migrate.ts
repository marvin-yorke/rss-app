import { Database } from "bun:sqlite"
import { readFileSync } from "fs"
import { join, dirname } from "path"

const DB_PATH = process.env.DATABASE_PATH || "./data/rss.db"

const dbDir = dirname(DB_PATH)
await Bun.write(join(dbDir, ".keep"), "")

const db = new Database(DB_PATH, { create: true })
db.exec("PRAGMA foreign_keys = ON")

const schemaPath = join(import.meta.dirname, "schema.sql")
const schema = readFileSync(schemaPath, "utf-8")

db.exec(schema)

// Migration: Add favicon_url column if it doesn't exist
const columns = db.query("PRAGMA table_info(feeds)").all() as { name: string }[]
const hasFaviconUrl = columns.some(col => col.name === "favicon_url")
if (!hasFaviconUrl) {
  db.exec("ALTER TABLE feeds ADD COLUMN favicon_url TEXT")
  console.log("✓ Added favicon_url column to feeds table")
}

console.log(`✓ Database migrated: ${DB_PATH}`)
db.close()
