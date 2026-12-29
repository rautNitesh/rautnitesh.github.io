/**
 * Price range from past daily closes: a log-normal band around a heavily shrunk drift.
 * An estimate of spread, not a prediction. `backtest` measures how honest the band is.
 */
import type { Point } from "./portfolio.ts"

export const TRADING_DAYS = 230
export const MIN_HISTORY = TRADING_DAYS
const LAMBDA = 0.94
const DRIFT_SHRINK = 0.25
const Z80 = 1.2816

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const variance = (xs: number[]) => {
    const m = mean(xs)
    return xs.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(xs.length - 1, 1)
}
const logReturns = (series: Point[]) => series.slice(1).map((p, i) => Math.log(p.close / series[i].close))

/** Bonus shares lower the price at book close; scale earlier closes so that is not read as a crash. */
export function adjustForBonus(series: Point[], actions: { bookClose: string; bonusPct: number }[]): Point[] {
    const latest = series.at(-1)?.date ?? ""
    const due = actions.filter((a) => a.bonusPct > 0 && a.bookClose <= latest)
    return series.map((p) => ({
        date: p.date,
        close: due.reduce((close, a) => (p.date < a.bookClose ? close / (1 + a.bonusPct / 100) : close), p.close),
    }))
}

export function forecast(series: Point[], horizon: number) {
    if (series.length < MIN_HISTORY) return null
    const returns = logReturns(series.slice(-TRADING_DAYS - 1))
    let recent = variance(returns)
    for (const r of returns) recent = LAMBDA * recent + (1 - LAMBDA) * r * r
    // Recent volatility carries more weight, the yearly figure keeps a calm month from narrowing the band too far.
    const sigma = Math.sqrt(0.6 * recent + 0.4 * variance(returns))
    const median = series.at(-1)!.close * Math.exp(mean(returns) * DRIFT_SHRINK * horizon)
    const spread = Math.exp(Z80 * sigma * Math.sqrt(horizon))
    return { horizon, median, low: median / spread, high: median * spread }
}

/** How often the real price ended inside the 80% band, over non-overlapping past windows. */
export function backtest(series: Point[], horizon: number) {
    let windows = 0, inside = 0
    for (let end = MIN_HISTORY; end + horizon <= series.length; end += horizon) {
        const f = forecast(series.slice(0, end), horizon)!
        const actual = series[end + horizon - 1].close
        windows++
        if (actual >= f.low && actual <= f.high) inside++
    }
    return windows < 5 ? null : { windows, coveragePct: Math.round((inside / windows) * 100) }
}

export function movingAverage(values: number[], window: number): (number | null)[] {
    let sum = 0
    return values.map((v, i) => {
        sum += v - (i >= window ? values[i - window] : 0)
        return i >= window - 1 ? sum / window : null
    })
}

export function trend(series: Point[]): "up" | "sideways" | "down" | null {
    if (series.length < 200) return null
    const closes = series.map((p) => p.close)
    const ratio = mean(closes.slice(-50)) / mean(closes.slice(-200))
    return ratio > 1.02 ? "up" : ratio < 0.98 ? "down" : "sideways"
}

/** Sensitivity to the index over the last year of days both traded. */
export function beta(stock: Point[], index: Point[]) {
    const byDate = new Map(index.map((p) => [p.date, p.close]))
    const both = stock.filter((p) => byDate.has(p.date)).slice(-TRADING_DAYS - 1)
    if (both.length < 60) return null
    const s = logReturns(both)
    const m = logReturns(both.map((p) => ({ date: p.date, close: byDate.get(p.date)! })))
    const sm = mean(s), mm = mean(m)
    const covariance = s.reduce((a, x, i) => a + (x - sm) * (m[i] - mm), 0) / (s.length - 1)
    const market = variance(m)
    return market > 0 ? covariance / market : null
}

/** Days that moved more than the exchange's daily limit: usually a rights issue or other adjustment. */
export const largeGaps = (series: Point[], limit = 0.105) =>
    series.slice(1).filter((p, i) => Math.abs(p.close / series[i].close - 1) > limit).map((p) => p.date)
