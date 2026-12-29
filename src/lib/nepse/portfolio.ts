import type { PortfolioRow } from "./csv.ts"

export interface Point { date: string; close: number }
export interface Quote { close: number; prevClose: number | null }
export interface ValuedRow extends PortfolioRow {
    price: number
    fromCsv: boolean
    value: number
    pl: number | null
    plPct: number | null
    dayChange: number
}

const round = (n: number) => Math.round(n * 100) / 100
const percent = (part: number, whole: number) => (whole > 0 ? round((part / whole) * 100) : null)

/** Gross figures: selling fees and capital gains tax are not deducted. */
export function valuate(rows: PortfolioRow[], quotes: Record<string, Quote | undefined>) {
    const valued: ValuedRow[] = rows.map((r) => {
        const quote = quotes[r.symbol]
        const price = quote?.close ?? r.csvPrice
        const value = round(r.qty * price)
        const pl = r.totalCost === null ? null : round(value - r.totalCost)
        return {
            ...r,
            price,
            fromCsv: !quote,
            value,
            pl,
            plPct: pl === null ? null : percent(pl, r.totalCost!),
            dayChange: quote?.prevClose ? round(r.qty * (price - quote.prevClose)) : 0,
        }
    })
    const sum = (pick: (r: ValuedRow) => number) => round(valued.reduce((n, r) => n + pick(r), 0))
    const cost = sum((r) => r.totalCost ?? 0)
    const pl = sum((r) => r.pl ?? 0)
    return {
        rows: valued,
        totals: { value: sum((r) => r.value), cost, pl, plPct: percent(pl, cost), dayChange: sum((r) => r.dayChange) },
    }
}

/**
 * Value of today's basket at past prices. Starts once every priced scrip has traded, and
 * carries a price forward over days a scrip did not trade. Series must be sorted by date.
 */
export function basketHistory(rows: PortfolioRow[], prices: Record<string, Point[] | undefined>): Point[] {
    const held = rows.filter((r) => prices[r.symbol]?.length)
    if (!held.length) return []
    const dates = [...new Set(held.flatMap((r) => prices[r.symbol]!.map((p) => p.date)))].sort()
    const next = held.map(() => 0)
    const last: (number | undefined)[] = held.map(() => undefined)
    const out: Point[] = []
    for (const date of dates) {
        held.forEach((r, i) => {
            const series = prices[r.symbol]!
            while (next[i] < series.length && series[next[i]].date <= date) last[i] = series[next[i]++].close
        })
        if (last.every((v) => v !== undefined))
            out.push({ date, close: round(held.reduce((n, r, i) => n + r.qty * last[i]!, 0)) })
    }
    return out
}
