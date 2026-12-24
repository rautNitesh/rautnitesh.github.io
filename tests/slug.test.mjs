import test from "node:test"
import assert from "node:assert/strict"
import { titleSlug, parseSlug } from "../src/lib/seo/slug.ts"

test("slug", () => {
    assert.equal(titleSlug({ id: "tt1375666", title: "Inception", year: 2010 }), "inception-2010-tt1375666")
    assert.equal(titleSlug({ id: "tt0000001", title: "Amélie: Part 2!", year: null }), "amelie-part-2-tt0000001")
    assert.equal(titleSlug({ id: "tt0000001", title: "千と千尋", year: null }), "tt0000001")
})
test("parseSlug", () => {
    assert.equal(parseSlug("inception-2010-tt1375666"), "tt1375666")
    assert.equal(parseSlug("tt1375666"), "tt1375666")
    assert.equal(parseSlug("inception"), null)
    assert.equal(parseSlug("xtt1375666"), null)
})
