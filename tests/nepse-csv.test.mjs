import test from "node:test"
import assert from "node:assert/strict"
import { parseCsv, parseHoldings, parseWacc, mergePortfolio } from "../src/lib/nepse/csv.ts"

// Synthetic data in the shape of MeroShare exports.
const holdings = `"S.N","Scrip","Current Balance","Last Closing Price","Value as of Last Closing Price","Last Transaction Price (LTP)","Value as of LTP"
"1","AAA","10.0","100.0","1000.00","101.0","1010.00"
"2","BBB","5.0","200.0","1000.00","200.0","1000.00"
"Total :"," "," "," ","2000.00"," ","2010.00"
`
const wacc = `"S.N","Demat","Scrip Name","WACC Calculated Quantity","WACC Rate","Total Cost of Capital","Last Modification Date"
"1","0000000000000000","AAA","10","90.0","900.0","2026-01-01 10:00:00"
"2","0000000000000000","SOLD","3","100.0","300.0","2026-01-01 10:00:00"
`

test("parseCsv handles quoted commas, escaped quotes, BOM and CRLF", () =>
    assert.deepEqual(parseCsv('\ufeff"a,b","c""d"\r\n1,2\r\n\r\n'), [["a,b", 'c"d'], ["1", "2"]]))

test("parseHoldings reads rows and skips the total row", () =>
    assert.deepEqual(parseHoldings(holdings), [
        { symbol: "AAA", qty: 10, csvPrice: 101 },
        { symbol: "BBB", qty: 5, csvPrice: 200 },
    ]))

test("parseWacc drops the Demat number", () => {
    const rows = parseWacc(wacc)
    assert.deepEqual(rows[0], { symbol: "AAA", qty: 10, wacc: 90, totalCost: 900 })
    assert.ok(!JSON.stringify(rows).includes("0000000000000000"))
})

test("parseWacc merges the same scrip from two demat accounts", () => {
    const rows = parseWacc(wacc + '"3","1111111111111111","AAA","10","110.0","1100.0","x"\n')
    assert.deepEqual(rows[0], { symbol: "AAA", qty: 20, wacc: 100, totalCost: 2000 })
})

test("parsers reject the wrong file", () => {
    assert.throws(() => parseHoldings(wacc), /My Shares Values/)
    assert.throws(() => parseWacc(holdings), /WACC Report/)
})

test("parsers reject unreadable numbers and bad symbols", () => {
    assert.throws(() => parseHoldings(holdings.replace('"10.0"', '"ten"')), /AAA/)
    assert.throws(() => parseHoldings(holdings.replace('"BBB"', '"<b>"')), /symbol/i)
})

test("mergePortfolio ignores sold scrips and attaches cost", () => {
    const { rows, warnings } = mergePortfolio(parseHoldings(holdings), parseWacc(wacc))
    assert.equal(rows.length, 2)
    assert.deepEqual(rows[0], { symbol: "AAA", qty: 10, csvPrice: 101, wacc: 90, totalCost: 900 })
    assert.equal(rows[1].totalCost, null)
    assert.deepEqual(warnings, ["BBB: not in the WACC report, left out of profit and loss."])
})

test("mergePortfolio never guesses cost when quantities differ", () => {
    const w = [{ symbol: "AAA", qty: 8, wacc: 90, totalCost: 720 }]
    const { rows, warnings } = mergePortfolio([{ symbol: "AAA", qty: 10, csvPrice: 1 }], w)
    assert.equal(rows[0].totalCost, null)
    assert.match(warnings[0], /AAA: you hold 10 but the WACC report covers 8/)
})
