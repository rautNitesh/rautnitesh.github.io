"use client"

import { useQuery } from "@tanstack/react-query"
import type { PortfolioRow } from "./csv.ts"
import { adjustForBonus } from "./forecast.ts"
import type { Point, Quote } from "./portfolio.ts"
import { supabase } from "./supabase.ts"

const YEARS = 5

function since() {
    const d = new Date()
    d.setUTCFullYear(d.getUTCFullYear() - YEARS)
    return d.toISOString().slice(0, 10)
}

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
    if (error) throw new Error(error.message)
    return data
}

export interface Snapshot { date: string; value: number; cost: number }

/** The newest upload is the current portfolio; older ones feed the history chart. */
export const usePortfolio = () =>
    useQuery({
        queryKey: ["nepse", "portfolio"],
        queryFn: async () => {
            // Visitors on public pages have no portfolio to ask for.
            if (!(await supabase().auth.getSession()).data.session)
                return { uploadedAt: null, rows: [] as PortfolioRow[], snapshots: [] as Snapshot[] }
            const uploads = unwrap(await supabase()
                .from("uploads")
                .select("id, created_at, holdings(symbol, qty, wacc, total_cost, csv_price)")
                .order("created_at", { ascending: false })
                .limit(50)) ?? []
            const toRow = (h: (typeof uploads)[number]["holdings"][number]): PortfolioRow => ({
                symbol: h.symbol,
                qty: Number(h.qty),
                csvPrice: Number(h.csv_price),
                wacc: h.wacc === null ? null : Number(h.wacc),
                totalCost: h.total_cost === null ? null : Number(h.total_cost),
            })
            const snapshots: Snapshot[] = uploads.map((u) => {
                // Only rows with a known cost, so the two lines compare like with like.
                const rows = u.holdings.map(toRow).filter((r) => r.totalCost !== null)
                return {
                    date: u.created_at.slice(0, 10),
                    value: rows.reduce((n, r) => n + r.qty * r.csvPrice, 0),
                    cost: rows.reduce((n, r) => n + r.totalCost!, 0),
                }
            }).reverse()
            return {
                uploadedAt: uploads[0]?.created_at ?? null,
                rows: (uploads[0]?.holdings.map(toRow) ?? []).sort((a, b) => a.symbol.localeCompare(b.symbol)),
                snapshots,
            }
        },
    })

export interface Market {
    /** Latest and previous traded close, as quoted. */
    quotes: Record<string, Quote>
    /** Daily closes adjusted for bonus shares. */
    history: Record<string, Point[]>
    names: Record<string, { name: string; sector: string }>
    index: Point[]
    latestDate: string | null
}

export const useMarket = (symbols: string[]) =>
    useQuery({
        queryKey: ["nepse", "market", symbols],
        enabled: symbols.length > 0,
        queryFn: async (): Promise<Market> => {
            const db = supabase(), from = since()
            const [prices, index, securities, actions, run] = await Promise.all([
                db.rpc("price_history", { symbols, since: from }),
                db.rpc("index_history", { name: "NEPSE", since: from }),
                db.from("securities").select("symbol, name, sector").in("symbol", symbols),
                db.from("corporate_actions").select("symbol, book_close_date, bonus_pct").in("symbol", symbols),
                db.from("sync_runs").select("latest_date").eq("ok", true).order("ran_at", { ascending: false }).limit(1),
            ])
            const toPoints = (rows: [string, number][]) => rows.map(([date, close]) => ({ date, close: Number(close) }))
            const quotes: Market["quotes"] = {}, history: Market["history"] = {}
            const bonus = unwrap(actions) ?? []
            for (const [symbol, rows] of Object.entries((unwrap(prices) ?? {}) as Record<string, [string, number][]>)) {
                const points = toPoints(rows)
                quotes[symbol] = { close: points.at(-1)!.close, prevClose: points.at(-2)?.close ?? null }
                history[symbol] = adjustForBonus(points, bonus
                    .filter((a) => a.symbol === symbol)
                    .map((a) => ({ bookClose: a.book_close_date, bonusPct: Number(a.bonus_pct) })))
            }
            return {
                quotes,
                history,
                names: Object.fromEntries((unwrap(securities) ?? []).map((s) =>
                    [s.symbol, {
                    name: s.name,
                    sector: s.sector ?? "Not classified",
                }])),
                index: toPoints((unwrap(index) ?? []) as [string, number][]),
                latestDate: unwrap(run)?.[0]?.latest_date ?? null,
            }
        },
    })
