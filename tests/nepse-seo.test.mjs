import { test } from "node:test"
import assert from "node:assert/strict"
import { jsonLd, latestQuotes, sitemapPaths, stockFacts, stockMeta } from "../src/lib/nepse/seo.ts"

test("stock metadata names the scrip and company, with a canonical address", () => {
    const meta = stockMeta("NABIL", "Nabil Bank Limited", { date: "2026-03-02", close: 512.5 })
    assert.equal(meta.title, "NABIL Share Price, Chart and Forecast | Nabil Bank Limited")
    assert.match(meta.description, /Rs 512\.5 on 2026-03-02/)
    assert.equal(meta.url, "https://niteshraut.com.np/nepse/stock/NABIL")
})

test("latest and previous price come from each scrip's two newest days, in any order", () => {
    const quotes = latestQuotes([
        { symbol: "BBB", date: "2026-03-01", close: "20" },
        { symbol: "AAA", date: "2026-03-02", close: "11" },
        { symbol: "AAA", date: "2026-02-27", close: "9" },
        { symbol: "AAA", date: "2026-03-01", close: "10" },
    ])
    assert.deepEqual(quotes, [
        { symbol: "AAA", date: "2026-03-02", close: 11, prevClose: 10 },
        { symbol: "BBB", date: "2026-03-01", close: 20, prevClose: null },
    ])
})

test("stock facts use only the last year for the high and low", () => {
    const points = [
        { date: "2024-01-01", close: 999 },
        { date: "2025-06-01", close: 80 },
        { date: "2026-01-01", close: 120 },
        { date: "2026-03-02", close: 100 },
    ]
    assert.deepEqual(stockFacts(points), {
        date: "2026-03-02", close: 100, change: -20, changePct: -16.67, high: 120, low: 80,
    })
    assert.equal(stockFacts([]), null)
})

test("sitemap lists public pages and only well-formed symbols", () => {
    assert.deepEqual(sitemapPaths(["NABIL", "BAD/ONE", "nica"]),
        ["/nepse", "/nepse/stocks", "/nepse/privacy", "/nepse/stock/NABIL"])
})

test("structured data cannot close its script tag", () => {
    assert.doesNotMatch(jsonLd({ name: "</script><b>" }), /</)
    assert.equal(JSON.parse(jsonLd({ name: "</script>" })).name, "</script>")
})
