/** Public market data for server-rendered pages. No cookies, so pages can be cached. */
import { createClient } from "@supabase/supabase-js"
import { latestQuotes } from "@/lib/nepse/seo"

function db() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
}

const daysBefore = (date: string, days: number) =>
    new Date(Date.parse(date) - days * 86_400_000).toISOString().slice(0, 10)

/** Every scrip traded in the last two weeks, with its newest price. */
export async function tradedScrips() {
    const client = db()
    if (!client) return []
    const newest = await client.from("prices").select("date").order("date", { ascending: false }).limit(1)
    if (newest.error) throw new Error(newest.error.message)
    const latest = newest.data[0]?.date
    if (!latest) return []

    // The API returns at most 1000 rows a request.
    const rows: { symbol: string; date: string; close: number }[] = []
    for (let from = 0; ; from += 1000) {
        const page = await client.from("prices").select("symbol, date, close")
            .gte("date", daysBefore(latest, 14)).order("symbol").order("date").range(from, from + 999)
        if (page.error) throw new Error(page.error.message)
        rows.push(...page.data)
        if (page.data.length < 1000) break
    }
    const quotes = latestQuotes(rows)
    const names = await client.from("securities").select("symbol, name").in("symbol", quotes.map((q) => q.symbol))
    if (names.error) throw new Error(names.error.message)
    const bySymbol = new Map(names.data.map((s) => [s.symbol, s.name as string]))
    return quotes.map((q) => ({ ...q, name: bySymbol.get(q.symbol) ?? q.symbol }))
}

export async function scrip(symbol: string) {
    const client = db()
    if (!client) return null
    const [prices, security, actions] = await Promise.all([
        client.from("prices").select("date, close").eq("symbol", symbol).order("date", { ascending: false }).limit(260),
        client.from("securities").select("name, sector").eq("symbol", symbol).maybeSingle(),
        client.from("corporate_actions").select("book_close_date, bonus_pct, cash_pct")
            .eq("symbol", symbol).order("book_close_date", { ascending: false }).limit(5),
    ])
    const error = prices.error ?? security.error ?? actions.error
    if (error) throw new Error(error.message)
    if (!prices.data?.length) return null
    return {
        name: security.data?.name ?? symbol,
        sector: security.data?.sector ?? null,
        points: prices.data.map((p) => ({ date: p.date as string, close: Number(p.close) })).reverse(),
        actions: actions.data ?? [],
    }
}
