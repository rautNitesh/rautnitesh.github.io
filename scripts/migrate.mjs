// Usage: node --env-file=.env scripts/migrate.mjs
import { readFileSync } from "node:fs"
import { neon } from "@neondatabase/serverless"

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set")
const sql = neon(process.env.DATABASE_URL)
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
const statements = schema.split(";").map((s) => s.trim()).filter(Boolean)
for (const statement of statements) await sql.query(statement)
console.log(`Applied ${statements.length} statements`)
