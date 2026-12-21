import test from "node:test"
import assert from "node:assert/strict"
import { loadWatched, markWatched, removeWatched, watchedHref, MAX_WATCHED } from "../src/lib/watched.ts"

const mem = (init) => {
    const m = new Map(init ? [["mv:watched:v1", init]] : [])
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}
const item = (id, extra = {}) => ({ id, title: "T" + id, image: null, isSeries: false, ...extra })

test("loadWatched returns [] for invalid JSON", () => assert.deepEqual(loadWatched(mem("{nope")), []))
test("loadWatched returns [] for non-array", () => assert.deepEqual(loadWatched(mem('{"a":1}')), []))
test("loadWatched drops malformed items", () => {
    const good = { ...item("a"), at: 1 }
    assert.deepEqual(loadWatched(mem(JSON.stringify([good, { id: 5 }, null]))), [good])
})
test("markWatched adds newest first", () => {
    const s = mem()
    markWatched(item("a"), s, 1)
    assert.deepEqual(markWatched(item("b"), s, 2).map((i) => i.id), ["b", "a"])
})
test("markWatched same id updates episode and moves to front", () => {
    const s = mem()
    markWatched(item("a", { isSeries: true, season: "1", episode: "1" }), s, 1)
    markWatched(item("b"), s, 2)
    const l = markWatched(item("a", { isSeries: true, season: "2", episode: "5" }), s, 3)
    assert.equal(l.length, 2)
    assert.deepEqual([l[0].id, l[0].season, l[0].episode], ["a", "2", "5"])
})
test("11th distinct id evicts oldest", () => {
    const s = mem()
    for (let i = 0; i < 11; i++) markWatched(item("t" + i), s, i)
    const l = loadWatched(s)
    assert.equal(l.length, MAX_WATCHED)
    assert.ok(!l.some((i) => i.id === "t0"))
})
test("re-marking at cap keeps 10", () => {
    const s = mem()
    for (let i = 0; i < 10; i++) markWatched(item("t" + i), s, i)
    assert.equal(markWatched(item("t0"), s, 99).length, 10)
})
test("setItem throwing does not throw", () => {
    const s = { getItem: () => null, setItem: () => { throw new Error("quota") } }
    assert.equal(markWatched(item("a"), s, 1).length, 1)
})
test("removeWatched removes by id", () => {
    const s = mem()
    markWatched(item("a"), s, 1); markWatched(item("b"), s, 2)
    assert.deepEqual(removeWatched("a", s).map((i) => i.id), ["b"])
})
test("watchedHref", () => {
    assert.equal(watchedHref({ ...item("tt1", { isSeries: true, season: "2", episode: "5" }), at: 1 }), "/mv?t=tt1&s=2&e=5")
    assert.equal(watchedHref({ ...item("tt1"), at: 1 }), "/mv?t=tt1")
})
