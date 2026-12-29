"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { beta, forecast, MIN_HISTORY, trend } from "@/lib/nepse/forecast"
import { num, pct, rs, signed } from "@/lib/nepse/format"
import { basketHistory, valuate } from "@/lib/nepse/portfolio"
import { useMarket, usePortfolio } from "@/lib/nepse/queries"
import { CostValueBars, Figure, ProfitBars, SectorDonut, SERIES, TimeChart } from "./charts"
import { RangeTabs, sliceRange, Range, Status, StaleNotice, tone } from "./parts"
import styles from "./nepse.module.scss"

export default function Dashboard() {
    const portfolio = usePortfolio()
    const symbols = useMemo(() => portfolio.data?.rows.map((r) => r.symbol) ?? [], [portfolio.data])
    const market = useMarket(symbols)
    const [range, setRange] = useState<Range>("1Y")

    const view = useMemo(() => {
        if (!portfolio.data || !market.data) return null
        const { quotes, history, names, index } = market.data
        const { rows, totals } = valuate(portfolio.data.rows, quotes)
        // Scrips listed under a year would cut everyone else's history short, so they sit out.
        const seasoned = portfolio.data.rows.filter((r) => (history[r.symbol]?.length ?? 0) >= MIN_HISTORY)
        const basket = basketHistory(seasoned, history)
        const sectors = new Map<string, number>()
        for (const r of rows) {
            const sector = names[r.symbol]?.sector ?? "Not classified"
            sectors.set(sector, (sectors.get(sector) ?? 0) + r.value)
        }
        return {
            rows: [...rows].sort((a, b) => b.value - a.value),
            totals,
            basket,
            sitOut: portfolio.data.rows.filter((r) => !seasoned.includes(r)).map((r) => r.symbol),
            ranges: [30, 90].map((h) => forecast(basket, h)),
            sectors: [...sectors].map(([name, value]) => ({ name, value })),
            outlook: rows.map((r) => {
                const series = history[r.symbol] ?? []
                return {
                    symbol: r.symbol,
                    trend: trend(series),
                    month: forecast(series, 30),
                    quarter: forecast(series, 90),
                    beta: beta(series, index),
                }
            }),
            market: trend(index),
        }
    }, [portfolio.data, market.data])

    if (portfolio.isError || market.isError)
        return <Status error={(portfolio.error ?? market.error)!.message}
            retry={() => { void portfolio.refetch(); void market.refetch() }} />
    if (portfolio.isPending) return <Status />
    if (!portfolio.data.rows.length)
        return (
            <div className={styles.narrow}>
                <h1>No portfolio yet</h1>
                <p className={styles.lede}>Upload your two MeroShare exports to see where you stand.</p>
                <Link className={styles.primary} href="/nepse/upload">Upload files</Link>
            </div>
        )
    if (!view) return <Status />

    const { rows, totals, basket } = view
    const { snapshots, uploadedAt } = portfolio.data
    const withCost = rows.filter((r) => r.pl !== null)
    const fromCsv = rows.filter((r) => r.fromCsv).map((r) => r.symbol)
    const left = rows.filter((r) => r.totalCost === null).map((r) => r.symbol)
    const points = market.data!.index

    return (
        <>
            <StaleNotice latest={market.data!.latestDate} />
            <header className={styles.summary}>
                <div>
                    <h1>{rs(totals.value)}</h1>
                    <p>
                        <span className={tone(totals.pl)}>{signed(totals.pl)} ({pct(totals.plPct)})</span> on a cost
                        of {rs(totals.cost)}
                    </p>
                </div>
                <dl>
                    <div><dt>Last trading day</dt><dd className={tone(totals.dayChange)}>{signed(totals.dayChange)}</dd></div>
                    <div><dt>Scrips</dt><dd>{rows.length}</dd></div>
                    <div><dt>Prices as of</dt><dd>{market.data!.latestDate ?? "not synced"}</dd></div>
                    <div><dt>Uploaded</dt><dd>{uploadedAt?.slice(0, 10)}</dd></div>
                </dl>
            </header>
            {left.length > 0 && (
                <p className={styles.note}>No matching cost, so left out of profit and loss: {left.join(", ")}.</p>
            )}
            {fromCsv.length > 0 && (
                <p className={styles.note}>No market price, showing the price from your file: {fromCsv.join(", ")}.</p>
            )}

            {basket.length > 1 && (
                <Figure title="Today's shares at past prices"
                    note={"What your current holdings would have been worth, adjusted for bonus shares. Not your actual past balance."
                        + (view.sitOut.length ? ` Without ${view.sitOut.join(", ")} (under a year of prices).` : "")}>
                    <RangeTabs value={range} onChange={setRange} />
                    <TimeChart data={sliceRange(basket, range)} lines={[{ key: "close", name: "Value", color: "#e8a020" }]} />
                    {view.ranges[0] && (
                        <p className={styles.ranges}>
                            8 in 10 likely: {view.ranges.map((f, i) => f && (
                                <span key={i}>in {f.horizon} trading days <b>{rs(f.low)} to {rs(f.high)}</b></span>
                            ))}
                        </p>
                    )}
                </Figure>
            )}

            <div className={styles.pair}>
                {withCost.length > 0 && (
                    <Figure title="Profit and loss by scrip">
                        <ProfitBars data={[...withCost].sort((a, b) => b.pl! - a.pl!)
                            .map((r) => ({ symbol: r.symbol, pl: r.pl! }))} />
                    </Figure>
                )}
                {withCost.length > 0 && (
                    <Figure title="Cost against value">
                        <CostValueBars data={withCost.map((r) => ({ symbol: r.symbol, cost: r.totalCost!, value: r.value }))} />
                    </Figure>
                )}
            </div>

            <div className={styles.pair}>
                <Figure title="Where your money sits">
                    <SectorDonut data={view.sectors} />
                </Figure>
                {points.length > 1 && (
                    <Figure title="NEPSE index"
                        note={view.market ? `Market trend by 50 and 200 day averages: ${view.market}.` : undefined}>
                        <TimeChart height={240} data={sliceRange(points, "1Y")}
                            lines={[{ key: "close", name: "NEPSE", color: SERIES[0] }]} />
                    </Figure>
                )}
            </div>

            {snapshots.length > 1 && (
                <Figure title="Your uploads over time" note="Value and cost on the day of each upload.">
                    <TimeChart data={snapshots} lines={[
                        { key: "value", name: "Value", color: SERIES[3] },
                        { key: "cost", name: "Cost", color: SERIES[0] },
                    ]} />
                </Figure>
            )}

            <section className={styles.figure}>
                <h2>Holdings</h2>
                <div className={`${styles.table_wrap} ${styles.holdings}`}>
                    <table>
                        <thead>
                            <tr><th>Scrip</th><th>Qty</th><th>WACC</th><th>Price</th><th>Value</th><th>Profit/loss</th><th>%</th></tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.symbol}>
                                    <th scope="row"><Link href={`/nepse/stock/${r.symbol}`}>{r.symbol}</Link></th>
                                    <td>{num(r.qty)}</td>
                                    <td>{r.wacc === null ? "–" : num(r.wacc)}</td>
                                    <td>{num(r.price)}</td>
                                    <td>{num(r.value)}</td>
                                    <td className={tone(r.pl ?? 0)}>{r.pl === null ? "–" : signed(r.pl)}</td>
                                    <td className={tone(r.pl ?? 0)}>{pct(r.plPct)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className={styles.note}>Before broker fees and capital gains tax.</p>
            </section>

            <section className={styles.figure}>
                <h2>Likely price ranges</h2>
                <p className={styles.note}>
                    Where each price is likely to be, 8 times in 10, if it keeps behaving as it has. Open a scrip to see
                    how often this held in the past.
                </p>
                <div className={styles.table_wrap}>
                    <table>
                        <thead><tr><th>Scrip</th><th>Trend</th><th>30 trading days</th><th>90 trading days</th><th>Beta</th></tr></thead>
                        <tbody>
                            {view.outlook.map((o) => (
                                <tr key={o.symbol}>
                                    <th scope="row"><Link href={`/nepse/stock/${o.symbol}`}>{o.symbol}</Link></th>
                                    <td>{o.trend ?? "–"}</td>
                                    <td>{o.month ? `${num(Math.round(o.month.low))} – ${num(Math.round(o.month.high))}` : "not enough data"}</td>
                                    <td>{o.quarter ? `${num(Math.round(o.quarter.low))} – ${num(Math.round(o.quarter.high))}` : "not enough data"}</td>
                                    <td>{o.beta === null ? "–" : o.beta.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    )
}
