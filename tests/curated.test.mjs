import test from "node:test"
import assert from "node:assert/strict"
import { curatedTitles, titleForPage } from "../src/lib/server/curated.ts"
import { searchUrl } from "../src/lib/mv-url.ts"

const oneFails = (t) => {
    process.env.TMDB_READ_TOKEN = "test-token"
    t.mock.method(globalThis, "fetch", async (url) => {
        const u = String(url)
        if (u.includes("tt1375666")) return Response.json({}, { status: 429 })
        return Response.json(u.includes("/find/") ? { movie_results: [{ id: 1 }] } : { title: "X" })
    })
}

test("a failed lookup at runtime throws, so the last good page is kept", async (t) => {
    delete process.env.NEXT_PHASE
    oneFails(t)
    await assert.rejects(curatedTitles(), /429/)
})
test("a failed lookup during the build keeps the rest and names the missing", async (t) => {
    process.env.NEXT_PHASE = "phase-production-build"
    t.after(() => delete process.env.NEXT_PHASE)
    oneFails(t)
    const { titles, missing } = await curatedTitles()
    assert.deepEqual(missing, ["tt1375666"])
    assert.equal(titles.length, 7)
})
test("search state keeps campaign parameters", () => {
    assert.equal(searchUrl("?utm_source=a&gclid=b", "", "all"), "?utm_source=a&gclid=b")
    assert.equal(searchUrl("?utm_source=a&q=old&type=movie", "new", "all"), "?utm_source=a&q=new")
    assert.equal(searchUrl("?q=old", "", "all"), "")
    assert.equal(searchUrl("", "x y", "series"), "?q=x+y&type=series")
})
test("an unlisted title falls back instead of failing the page", async (t) => {
    process.env.TMDB_READ_TOKEN = "test-token"
    t.mock.method(globalThis, "fetch", async () => Response.json({}, { status: 429 }))
    t.mock.method(console, "error", () => {})
    assert.equal(await titleForPage("tt0000500"), null)
    await assert.rejects(titleForPage("tt1375666"), /429/)
})
