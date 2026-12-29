"use client"

import { useMemo, useState } from "react"
import { backtest, forecast, largeGaps, movingAverage, trend } from "@/lib/nepse/forecast"
import { num, pct } from "@/lib/nepse/format"
import { useMarket, usePortfolio } from "@/lib/nepse/queries"
import { Figure, SERIES, TimeChart } from "./charts"
import { Range, RangeTabs, sliceRange, Status, tone } from "./parts"
import styles from "./nepse.module.scss"

export default function StockView({ symbol }: { symbol: string }) {
    const symbols = useMemo(() => [symbol], [symbol])
    const market = useMarket(symbols)
    const portfolio = usePortfolio()
    const [range, setRange] = useState<Range>("1Y")

    const view = useMemo(() => {
        const series = market.data?.history[symbol]
        if (!series) return null
        const closes = series.map((p) => p.close)
        const short = movingAverage(closes, 50), long = movingAverage(closes, 200)
        const past = series.map((p, i) => ({ ...p, ma50: short[i], ma200: long[i] }))
        const last = series.at(-1)!
        const fan = forecast(series, 0)
            ? [
                ...series.slice(-120, -1).map((p) => ({ date: p.date, close: p.close })),
                // The last close also starts the range, so the two join up.
                { date: last.date, close: last.close, median: last.close, band: [last.close, last.close] },
                ...Array.from({ length: 18 }, (_, i) => {
                    const days = (i + 1) * 5, f = forecast(series, days)!
                    return { date: `+${days}d`, median: f.median, band: [f.low, f.high] }
                }),
            ]
            : null
        return {
            past,
            fan,
            trend: trend(series),
            tests: [30, 90].map((h) => ({ horizon: h, result: backtest(series, h) })),
            gaps: largeGaps(series).filter((d) => d > (series.at(-230)?.date ?? "")),
        }
    }, [market.data, symbol])

    if (market.isError) return <Status error={market.error.message} retry={() => { void market.refetch() }} />
    if (market.isPending) return <Status />
    const quote = market.data.quotes[symbol]
    if (!view || !quote) return <p className={styles.note}>No chart for this scrip.</p>

    const held = portfolio.data?.rows.find((r) => r.symbol === symbol)
    const reference = held?.wacc ? { y: held.wacc, label: `Your WACC ${num(held.wacc)}` } : undefined

    return (
        <>
            <p className={styles.lede}>
                {view.trend ? `Trend: ${view.trend}.` : ""}
                {held?.wacc != null && (
                    <> You hold {num(held.qty)} at WACC {num(held.wacc)}:{" "}
                        <span className={tone(quote.close - held.wacc)}>
                            {pct(held.wacc ? Math.round((quote.close / held.wacc - 1) * 10000) / 100 : null)}
                        </span>
                    </>
                )}
            </p>

            {view.fan ? (
                <Figure title="Next 90 trading days"
                    note="The shaded area is where the price is likely to be 8 times in 10, judged only from past prices.">
                    <TimeChart height={360} data={view.fan} band={{ key: "band", name: "Likely range" }}
                        reference={reference} lines={[
                            { key: "close", name: "Price", color: "#e8a020" },
                            { key: "median", name: "Middle estimate", color: "#f0c060", dashed: true },
                        ]} />
                    <ul className={styles.plain}>
                        {view.tests.map(({ horizon, result }) => (
                            <li key={horizon}>
                                {result
                                    ? `${horizon} days: in ${result.windows} past tests the price landed inside the range ${result.coveragePct}% of the time (aim: 80%).`
                                    : `${horizon} days: not enough history to test the range.`}
                            </li>
                        ))}
                        {view.gaps.length > 0 && (
                            <li>Jumps beyond the daily limit on {view.gaps.join(", ")} (possibly rights shares) may widen or skew the range.</li>
                        )}
                    </ul>
                </Figure>
            ) : (
                <p className={styles.note}>Under a year of prices, so no forecast yet.</p>
            )}

            <Figure title="Price history" note="Adjusted for bonus shares, with 50 and 200 day averages.">
                <RangeTabs value={range} onChange={setRange} />
                <TimeChart height={340} data={sliceRange(view.past, range)} reference={reference} lines={[
                    { key: "close", name: "Price", color: "#e8a020" },
                    { key: "ma50", name: "50 day", color: SERIES[0] },
                    { key: "ma200", name: "200 day", color: SERIES[6] },
                ]} />
            </Figure>
        </>
    )
}
