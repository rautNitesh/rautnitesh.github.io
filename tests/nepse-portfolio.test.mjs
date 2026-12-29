import test from "node:test"
import assert from "node:assert/strict"
import { valuate, basketHistory } from "../src/lib/nepse/portfolio.ts"

const rows = [
    { symbol: "AAA", qty: 10, csvPrice: 101, wacc: 90, totalCost: 900 },
    { symbol: "BBB", qty: 5, csvPrice: 200, wacc: null, totalCost: null },
]

test("valuate uses latest close, day change and WACC cost", () => {
    const v = valuate(rows, { AAA: { close: 120, prevClose: 110 } })
    assert.deepEqual(v.rows[0], {
        ...rows[0], price: 120, fromCsv: false, value: 1200, pl: 300, plPct: 33.33, dayChange: 100,
    })
    assert.equal(v.rows[1].fromCsv, true)
    assert.equal(v.rows[1].value, 1000)
    assert.equal(v.rows[1].pl, null)
})

test("totals: value covers all, profit only rows with a known cost", () => {
    const { totals } = valuate(rows, { AAA: { close: 120, prevClose: 110 } })
    assert.deepEqual(totals, { value: 2200, cost: 900, pl: 300, plPct: 33.33, dayChange: 100 })
})

test("totals with no known cost have no percentage", () =>
    assert.equal(valuate([rows[1]], {}).totals.plPct, null))

test("basketHistory starts when every scrip has a price and carries gaps forward", () => {
    const history = basketHistory(rows, {
        AAA: [{ date: "d1", close: 1 }, { date: "d2", close: 2 }, { date: "d3", close: 3 }],
        BBB: [{ date: "d2", close: 10 }],
    })
    assert.deepEqual(history, [{ date: "d2", close: 70 }, { date: "d3", close: 80 }])
})

test("basketHistory is empty without any price data", () =>
    assert.deepEqual(basketHistory(rows, {}), []))
