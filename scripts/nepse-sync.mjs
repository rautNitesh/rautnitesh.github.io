// Copies NEPSE end-of-day data from yonepse into Supabase.
//   node scripts/nepse-sync.mjs              current and previous month
//   node scripts/nepse-sync.mjs --backfill   last five years
// Needs NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SECRET_KEY.
import { createClient } from "@supabase/supabase-js"
import { actionRows, indexRows, monthsSince, priceRows, securityRows } from "../src/lib/nepse/market.ts"

const BASE = "https://raw.githubusercontent.com/Shubhamnpk/yonepse/main/data"
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.")
    process.exit(1)
}
const db = createClient(url, key, { auth: { persistSession: false } })

async function get(path) {
    const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(60_000) })
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
    return res.json()
}

async function upsert(table, rows, onConflict) {
    for (let i = 0; i < rows.length; i += 2000) {
        const { error } = await db.from(table).upsert(rows.slice(i, i + 2000), { onConflict })
        if (error) throw new Error(`${table}: ${error.message}`)
    }
    return rows.length
}

/** Syncs one monthly dataset and returns the newest date it saw. */
async function monthly(folder, table, toRows, onConflict, from) {
    const { availableMonths } = await get(`${folder}/manifest.json`)
    let latest = "", count = 0
    for (const month of monthsSince(availableMonths, from)) {
        const rows = toRows(await get(`${folder}/monthly/${month}.json`))
        count += await upsert(table, rows, onConflict)
        for (const r of rows) if (r.date > latest) latest = r.date
        console.log(`${table} ${month}: ${rows.length}`)
    }
    if (!count) throw new Error(`${table}: source returned no rows.`)
    return latest
}

const monthsBack = process.argv.includes("--backfill") ? 60 : 1
const start = new Date()
start.setUTCDate(1)
start.setUTCMonth(start.getUTCMonth() - monthsBack)
const from = start.toISOString().slice(0, 7)

try {
    await upsert("securities", securityRows(await get("other/securities.json"), await get("other/sector_codes.json")), "symbol")
    await upsert("corporate_actions", actionRows(await get("dividend/history.json")), "symbol,book_close_date")
    const latest = await monthly("ltp", "prices", priceRows, "symbol,date", from)
    await monthly("indices", "index_prices", indexRows, "index_name,date", from)
    const { error } = await db.from("sync_runs").insert({ ok: true, latest_date: latest })
    if (error) throw new Error(`sync_runs: ${error.message}`)
    console.log(`Done. Latest trading day: ${latest}`)
} catch (err) {
    console.error(err)
    await db.from("sync_runs").insert({ ok: false, message: String(err.message ?? err).slice(0, 500) })
    process.exit(1)
}
