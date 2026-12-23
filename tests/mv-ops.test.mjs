import test from "node:test"
import assert from "node:assert/strict"
import { parseOps } from "../src/lib/mv-ops.ts"
import { safeLink } from "../src/lib/watched.ts"

const item = { id: "tt1375666", title: "T", image: null, isSeries: false, at: 5 }
const watched = (extra) => ({ ops: [{ type: "watched", item: { ...item, ...extra } }] })

test("strips unsafe link", () =>
    assert.equal("link" in parseOps(watched({ link: "javascript:alert(1)" }), 10)[0].item, false))
test("drops unknown keys", () =>
    assert.deepEqual(parseOps(watched({ evil: "x" }), 10)[0].item, item))
test("clamps future timestamps", () =>
    assert.equal(parseOps(watched({ at: 999 }), 10)[0].item.at, 10))
test("accepts progress and removal", () => {
    const ops = [
        { type: "progress", id: "tt0903747", progress: { upTo: { season: "1", episode: "2" }, off: ["1:1"], at: 3 } },
        { type: "unwatched", id: "tt1375666", at: 4 },
    ]
    assert.deepEqual(parseOps({ ops }, 10), ops)
})
test("rejects the whole batch on bad data", () => {
    for (const bad of [null, { type: "nope" },
        { type: "watched", item: { ...item, id: "../x" } },
        { type: "watched", item: { ...item, title: "x".repeat(301) } },
        { type: "watched", item: { ...item, image: "x".repeat(2001) } },
        { type: "progress", id: "tt1375666", progress: { upTo: null, off: Array(2001).fill("1:1"), at: 1 } }])
        assert.equal(parseOps({ ops: [bad] }, 10), null, JSON.stringify(bad)?.slice(0, 80))
    assert.equal(parseOps({ ops: Array(501).fill({ type: "unwatched", id: "tt1375666", at: 1 }) }, 10), null)
    assert.equal(parseOps({}, 10), null)
})
test("a title without a poster is kept", () => {
    const { image, ...noImage } = item
    assert.equal(parseOps({ ops: [{ type: "watched", item: noImage }] }, 10)?.[0].item.image, null)
})
test("an over-long link is dropped, not the whole title", () => {
    for (const link of ["https://x.co/" + "a".repeat(2000), "https://x.co/" + " é".repeat(400)]) {
        const ops = parseOps(watched({ link }), 10)
        assert.equal(ops?.[0].item.id, item.id)
        assert.equal("link" in ops[0].item, false)
    }
})
test("the link form refuses an over-long link", () =>
    assert.equal(safeLink("https://x.co/" + "a".repeat(2000)), null))
test("text the database cannot store is rejected, emoji are not", () => {
    for (const title of ["a\u0000b", "a\ud800b"]) assert.equal(parseOps(watched({ title }), 10), null)
    const progress = { upTo: null, off: ["1:\u0000"], at: 1 }
    assert.equal(parseOps({ ops: [{ type: "progress", id: "tt1375666", progress }] }, 10), null)
    assert.equal(parseOps(watched({ title: "Film 🎬" }), 10)[0].item.title, "Film 🎬")
})
