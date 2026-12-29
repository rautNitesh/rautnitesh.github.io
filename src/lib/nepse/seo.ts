/** Titles, structured data and summary figures for the public, indexable pages. */
import { SITE_URL } from "../seo/site.ts"
import type { Point } from "./portfolio.ts"

export const SYMBOL = /^[A-Z0-9]{1,15}$/

// A page with its own openGraph does not inherit the folder's image.
export const OG_IMAGE = `${SITE_URL}/nepse/opengraph-image`

export const stockUrl = (symbol: string) => `${SITE_URL}/nepse/stock/${symbol}`

export function stockMeta(symbol: string, name: string, last: Point) {
    return {
        title: `${symbol} Share Price, Chart and Forecast | ${name}`,
        description: `${name} (${symbol}) share price was Rs ${last.close} on ${last.date}. `
            + "See the 52-week range, price chart, bonus and dividend history and a likely price range.",
        url: stockUrl(symbol),
    }
}

export interface LatestQuote { symbol: string; date: string; close: number; prevClose: number | null }

export function latestQuotes(rows: { symbol: string; date: string; close: number | string }[]): LatestQuote[] {
    const bySymbol = new Map<string, LatestQuote>()
    for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
        const before = bySymbol.get(r.symbol)
        bySymbol.set(r.symbol, { symbol: r.symbol, date: r.date, close: Number(r.close), prevClose: before?.close ?? null })
    }
    return [...bySymbol.values()].sort((a, b) => a.symbol.localeCompare(b.symbol))
}

/** `points` are oldest first. */
export function stockFacts(points: Point[]) {
    const last = points.at(-1)
    if (!last) return null
    const yearAgo = `${Number(last.date.slice(0, 4)) - 1}${last.date.slice(4)}`
    const year = points.filter((p) => p.date > yearAgo).map((p) => p.close)
    const previous = points.at(-2)?.close ?? last.close
    const change = Math.round((last.close - previous) * 100) / 100
    return {
        date: last.date,
        close: last.close,
        change,
        changePct: previous ? Math.round((change / previous) * 10000) / 100 : 0,
        high: Math.max(...year),
        low: Math.min(...year),
    }
}

export const sitemapPaths = (symbols: string[]) => [
    "/nepse", "/nepse/stocks", "/nepse/privacy",
    ...symbols.filter((s) => SYMBOL.test(s)).map((s) => `/nepse/stock/${s}`),
]

/** Escapes "<" so names from the data source cannot break out of the script tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c")
