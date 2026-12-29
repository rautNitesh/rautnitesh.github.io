import test from "node:test"
import assert from "node:assert/strict"
import { adjustForBonus, forecast, trend, beta, backtest, largeGaps, movingAverage, MIN_HISTORY }
    from "../src/lib/nepse/forecast.ts"

const day = (i) => new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10)
const series = (n, f) => Array.from({ length: n }, (_, i) => ({ date: day(i), close: f(i) }))

/** Seeded random walk, so results repeat. */
const walk = (n, sigma = 0.02, seed = 7) => {
    let s = seed, price = 100
    const rand = () => ((s = (s * 48271) % 2147483647) / 2147483647)
    return series(n, (i) => {
        if (i) price *= Math.exp(sigma * Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()))
        return price
    })
}

test("adjustForBonus scales prices before book close only", () => {
    const out = adjustForBonus(series(3, () => 110), [{ bookClose: day(2), bonusPct: 10 }])
    assert.deepEqual(out.map((p) => Math.round(p.close)), [100, 100, 110])
})

test("adjustForBonus ignores book closes that have not happened yet", () => {
    const s = series(3, () => 110)
    assert.deepEqual(adjustForBonus(s, [{ bookClose: day(9), bonusPct: 10 }]), s)
})

test("forecast needs a year of history", () =>
    assert.equal(forecast(walk(MIN_HISTORY - 1), 30), null))

test("forecast band brackets the median and widens with horizon", () => {
    const s = walk(600)
    const a = forecast(s, 30), b = forecast(s, 90)
    const last = s.at(-1).close
    assert.ok(a.low < a.median && a.median < a.high)
    assert.ok(a.low < last && last < a.high)
    assert.ok(b.high / b.low > a.high / a.low)
})

test("forecast shrinks a strong past trend", () => {
    const up = series(600, (i) => 100 * Math.exp(0.004 * i + (i % 2 ? 0.01 : 0)))
    const f = forecast(up, 90)
    assert.ok(f.median / up.at(-1).close < Math.exp(0.004 * 90 * 0.5))
})

test("trend compares 50 and 200 day averages", () => {
    assert.equal(trend(series(250, (i) => 100 + i)), "up")
    assert.equal(trend(series(250, (i) => 400 - i)), "down")
    assert.equal(trend(series(250, () => 100)), "sideways")
    assert.equal(trend(series(100, () => 100)), null)
})

test("movingAverage is null until the window fills", () =>
    assert.deepEqual(movingAverage([1, 2, 3, 4], 3), [null, null, 2, 3]))

test("beta of a stock that moves twice the index is 2", () => {
    const index = walk(300)
    const stock = index.map((p) => ({ date: p.date, close: (p.close / 100) ** 2 }))
    assert.ok(Math.abs(beta(stock, index) - 2) < 1e-9)
    assert.equal(beta(stock.slice(0, 20), index), null)
})

test("backtest coverage is near 80% on a random walk", () => {
    const c = backtest(walk(2500), 30)
    assert.ok(c.windows > 50)
    assert.ok(c.coveragePct > 65 && c.coveragePct < 92, String(c.coveragePct))
})

test("backtest returns null without enough history", () =>
    assert.equal(backtest(walk(MIN_HISTORY + 5), 30), null))

test("largeGaps reports moves beyond the daily limit", () =>
    assert.deepEqual(largeGaps(series(4, (i) => (i < 2 ? 100 : 60))), [day(2)]))
