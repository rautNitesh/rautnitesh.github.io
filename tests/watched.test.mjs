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

import { loadProgress, markEpisode, unmarkEpisode, isEpisodeWatched, compareEp } from "../src/lib/watched.ts"
const ep = (season, episode) => ({ season, episode })

test("compareEp orders numerically across seasons", () => {
    assert.ok(compareEp(ep("1", "10"), ep("1", "9")) > 0)
    assert.ok(compareEp(ep("2", "1"), ep("1", "20")) > 0)
    assert.equal(compareEp(ep("3", "4"), ep("3", "4")), 0)
})
test("marking an episode marks all earlier ones, across seasons", () => {
    const s = mem()
    const { progress, advanced } = markEpisode("tt", ep("2", "3"), s, 1)
    assert.ok(advanced)
    for (const r of [ep("1", "1"), ep("1", "12"), ep("2", "1"), ep("2", "3")]) assert.ok(isEpisodeWatched(progress, r))
    for (const r of [ep("2", "4"), ep("3", "1")]) assert.ok(!isEpisodeWatched(progress, r))
})
test("unmark is individual and persists", () => {
    const s = mem()
    markEpisode("tt", ep("1", "5"), s, 1)
    unmarkEpisode("tt", ep("1", "2"), s, 2)
    const p = loadProgress("tt", s)
    assert.ok(!isEpisodeWatched(p, ep("1", "2")))
    assert.ok(isEpisodeWatched(p, ep("1", "1")) && isEpisodeWatched(p, ep("1", "3")))
})
test("re-marking an older unmarked episode does not move the watermark", () => {
    const s = mem()
    markEpisode("tt", ep("1", "5"), s, 1)
    unmarkEpisode("tt", ep("1", "2"), s, 2)
    const { progress, advanced } = markEpisode("tt", ep("1", "2"), s, 3)
    assert.ok(!advanced)
    assert.deepEqual(progress.upTo, ep("1", "5"))
    assert.ok(isEpisodeWatched(progress, ep("1", "2")))
})
test("marking a newer episode re-marks previously unmarked older ones", () => {
    const s = mem()
    markEpisode("tt", ep("1", "5"), s, 1)
    unmarkEpisode("tt", ep("1", "2"), s, 2)
    const { progress } = markEpisode("tt", ep("1", "6"), s, 3)
    assert.ok(isEpisodeWatched(progress, ep("1", "2")))
})
test("progress is per title", () => {
    const s = mem()
    markEpisode("a", ep("1", "5"), s, 1)
    assert.ok(!isEpisodeWatched(loadProgress("b", s), ep("1", "1")))
})

import { safeLink, setWatchedLink } from "../src/lib/watched.ts"

test("safeLink allows only http(s)", () => {
    assert.equal(safeLink("https://example.com/show/s2e5"), "https://example.com/show/s2e5")
    assert.equal(safeLink("  http://x.test  "), "http://x.test/")
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "example.com", "", null, 5]) assert.equal(safeLink(bad), null)
})
test("setWatchedLink adds a title with a link, and clears it", () => {
    const s = mem()
    assert.equal(setWatchedLink(item("a"), "https://x.test/a", s, 1)[0].link, "https://x.test/a")
    assert.equal(setWatchedLink(item("a"), null, s, 2)[0].link, undefined)
})
test("setWatchedLink ignores unsafe links", () => {
    const s = mem()
    assert.equal(setWatchedLink(item("a"), "javascript:alert(1)", s, 1)[0].link, undefined)
})
test("setWatchedLink keeps existing episode; markWatched keeps existing link", () => {
    const s = mem()
    markWatched(item("a", { isSeries: true, season: "1", episode: "3" }), s, 1)
    const l = setWatchedLink(item("a", { isSeries: true }), "https://x.test/a", s, 2)
    assert.deepEqual([l[0].season, l[0].episode], ["1", "3"])
    const m = markWatched(item("a", { isSeries: true, season: "1", episode: "4" }), s, 3)
    assert.equal(m[0].link, "https://x.test/a")
})
test("loadWatched strips unsafe stored links", () => {
    const bad = { ...item("a"), at: 1, link: "javascript:alert(1)" }
    assert.equal(loadWatched(mem(JSON.stringify([bad])))[0].link, undefined)
})

import { seasonStatus, nextEpisode } from "../src/lib/watched.ts"

test("seasonStatus exact when episodes known", () => {
    const s = mem()
    markEpisode("tt", ep("2", "3"), s, 1)
    unmarkEpisode("tt", ep("1", "2"), s, 2)
    const p = loadProgress("tt", s)
    assert.deepEqual(seasonStatus(p, "1", ["1", "2", "3"]), { state: "partial", watched: 2, total: 3 })
    assert.deepEqual(seasonStatus(p, "2", ["1", "2", "3"]), { state: "done" })
    assert.deepEqual(seasonStatus(p, "3", ["1", "2"]), { state: "none" })
})
test("seasonStatus inferred when episodes unknown", () => {
    const s = mem()
    markEpisode("tt", ep("3", "4"), s, 1)
    unmarkEpisode("tt", ep("1", "2"), s, 2)
    const p = loadProgress("tt", s)
    assert.deepEqual(seasonStatus(p, "1"), { state: "partial" })
    assert.deepEqual(seasonStatus(p, "2"), { state: "done" })
    assert.deepEqual(seasonStatus(p, "3"), { state: "partial", upTo: "4" })
    assert.deepEqual(seasonStatus(p, "10"), { state: "none" })
    assert.deepEqual(seasonStatus(loadProgress("x", s), "1"), { state: "none" })
})
test("nextEpisode", () => {
    const s = mem()
    assert.deepEqual(nextEpisode(loadProgress("tt", s), [{ id: "1" }]), ep("1", "1"))
    markEpisode("tt", ep("1", "2"), s, 1)
    const p = loadProgress("tt", s)
    assert.deepEqual(nextEpisode(p, [{ id: "1", episodes: ["1", "2", "3"] }, { id: "2" }]), ep("1", "3"))
    markEpisode("tt", ep("1", "3"), s, 2)
    const q = loadProgress("tt", s)
    assert.deepEqual(nextEpisode(q, [{ id: "1", episodes: ["1", "2", "3"] }, { id: "2" }]), ep("2", "1"))
    assert.equal(nextEpisode(q, [{ id: "1", episodes: ["1", "2", "3"] }]), null)
    assert.equal(nextEpisode(q, [{ id: "1" }, { id: "2" }]), null)
})
