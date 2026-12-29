import test from "node:test"
import assert from "node:assert/strict"
import { priceRows, indexRows, actionRows, securityRows, monthsSince } from "../src/lib/nepse/market.ts"

test("priceRows flattens a month file and drops empty prices", () => {
    const file = {
        dates: ["2026-01-01", "2026-01-02"],
        columns: ["dateIndex", "ltp", "volume", "turnover", "trades"],
        series: { AAA: [[0, 100, 5, 500, 1], [1, 0, 0, 0, 0]] },
    }
    assert.deepEqual(priceRows(file), [{ symbol: "AAA", date: "2026-01-01", close: 100, volume: 5 }])
})

test("indexRows reads columns by name", () => {
    const file = {
        dates: ["2026-01-01"],
        columns: ["dateIndex", "close", "open", "high", "low"],
        series: { NEPSE: [[0, 4, 1, 5, 0.5]] },
    }
    assert.deepEqual(indexRows(file),
        [{ index_name: "NEPSE", date: "2026-01-01", open: 1, high: 5, low: 0.5, close: 4 }])
})

test("actionRows keeps records with a book close date and merges duplicates", () => {
    const file = {
        symbols: ["AAA"],
        columns: ["symbol", "bonus", "cash", "total", "announce", "bookclose", "fiscalYear"],
        records: [
            [0, "10.00", "1.00", "11", "2025-01-01", "2025-02-01", "x"],
            [0, "5.00", null, "5", "2025-01-01", "2025-02-01", "x"],
            [0, "5.00", null, "5", "2026-01-01", null, "y"],
        ],
    }
    assert.deepEqual(actionRows(file), [{ symbol: "AAA", book_close_date: "2025-02-01", bonus_pct: 15, cash_pct: 1 }])
})

test("securityRows keeps one row per symbol, preferring the active listing", () => {
    const s = (status, companyName) =>
        ({ symbol: "AAA", companyName, status, sectorName: "Banks", instrumentType: "Equity" })
    assert.deepEqual(securityRows([s("D", "Old"), s("A", "New"), s("D", "Older")]),
        [{ symbol: "AAA", name: "New", sector: "Banks", type: "Equity" }])
})

test("monthsSince filters the manifest", () =>
    assert.deepEqual(monthsSince(["2025-12", "2026-01", "2026-02"], "2026-01"), ["2026-01", "2026-02"]))

test("securityRows fills gaps from the sector list and names mutual funds", () => {
    const listed = [{ symbol: "NBF2", companyName: "Fund 2", status: "A", sectorName: "Commercial Banks", instrumentType: "Mutual Funds" }]
    const sectors = {
        "Mutual Fund": [{ symbol: "SSIS", name: "Scheme" }],
        "Promotor Share": [{ symbol: "PPP", name: "Promoter" }],
        "Commercial Banks": [{ symbol: "NBF2", name: "ignored, already listed" }],
    }
    assert.deepEqual(securityRows(listed, sectors), [
        { symbol: "NBF2", name: "Fund 2", sector: "Mutual funds", type: "Mutual Funds" },
        { symbol: "SSIS", name: "Scheme", sector: "Mutual funds", type: "Mutual Funds" },
        { symbol: "PPP", name: "Promoter", sector: "Promoter shares", type: null },
    ])
})
