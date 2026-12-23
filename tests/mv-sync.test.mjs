import test from "node:test"
import assert from "node:assert/strict"
import { markWatched, markEpisode, removeWatched, loadWatched, loadProgress } from "../src/lib/watched.ts"
import { sync, queueOp, clearLocal, SessionChanged } from "../src/lib/mv-sync.ts"

const mem = () => {
    const m = new Map()
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}
const item = (id) => ({ id, title: "T" + id, image: null, isSeries: false })
const empty = { watched: [], progress: {} }
/** Fake server: records each batch and answers with `state`. */
const server = (state = empty) => {
    const calls = []
    const send = async (ops) => { calls.push(ops); return state }
    return { calls, send }
}
const offline = async () => { throw new Error("offline") }

test("guest history is uploaded on first sync", async () => {
    const s = mem()
    markWatched(item("tt0000001"), s, 1)
    markEpisode("tt0000002", { season: "1", episode: "3" }, s, 2)
    const { calls, send } = server()
    await sync("a", send, s)
    assert.deepEqual(calls[0].map((o) => o.type).sort(), ["progress", "watched"])
})

test("failed send keeps the change for next time", async () => {
    const s = mem()
    await sync("a", server().send, s)
    const op = { type: "unwatched", id: "tt0000001", at: 5 }
    queueOp(op, s)
    await assert.rejects(sync("a", offline, s))
    const { calls, send } = server()
    await sync("a", send, s)
    assert.deepEqual(calls[0], [op])
})

test("another user's data is neither shown nor sent", async () => {
    const s = mem()
    markWatched(item("tt0000001"), s, 1)
    await assert.rejects(sync("a", offline, s))
    const theirs = { watched: [{ ...item("tt0000009"), at: 9 }], progress: {} }
    const { calls, send } = server(theirs)
    await sync("b", send, s)
    assert.deepEqual(calls[0], [])
    assert.deepEqual(loadWatched(s), theirs.watched)
})

test("server removal wins over cache", async () => {
    const s = mem()
    const cached = { watched: [{ ...item("tt0000001"), at: 1 }], progress: {} }
    await sync("a", server(cached).send, s)
    const { calls, send } = server(empty)
    await sync("a", send, s)
    assert.deepEqual(calls[0], [])
    assert.deepEqual(loadWatched(s), [])
})

test("change queued during a send is not lost", async () => {
    const s = mem()
    const calls = []
    const late = { type: "unwatched", id: "tt0000002", at: 7 }
    await sync("a", async (ops) => {
        calls.push(ops)
        if (calls.length === 1) queueOp(late, s)
        return empty
    }, s)
    assert.deepEqual(calls[1], [late])
})

test("only the latest change per title and kind is queued", async () => {
    const s = mem()
    await sync("a", server().send, s)
    queueOp({ type: "watched", item: { ...item("tt0000001"), at: 1 } }, s)
    queueOp({ type: "unwatched", id: "tt0000001", at: 2 }, s)
    const { calls, send } = server()
    await sync("a", send, s)
    assert.deepEqual(calls[0].map((o) => o.type), ["unwatched"])
})

test("guests queue nothing, and clearLocal empties everything", async () => {
    const s = mem()
    queueOp({ type: "unwatched", id: "tt0000001", at: 1 }, s)
    markWatched(item("tt0000002"), s, 1)
    markEpisode("tt0000003", { season: "1", episode: "1" }, s, 1)
    const { calls, send } = server()
    clearLocal(s)
    await sync("a", send, s)
    assert.deepEqual(calls[0], [])
    assert.deepEqual(loadWatched(s), [])
    assert.equal(loadProgress("tt0000003", s).upTo, null)
})

test("a background sync never takes over another account's cache", async () => {
    const s = mem()
    await sync("b", server().send, s)
    queueOp({ type: "unwatched", id: "tt0000001", at: 1 }, s)
    const stale = server()
    await assert.rejects(sync("a", stale.send, s, false), SessionChanged)
    assert.deepEqual(stale.calls, [])
    const b = server()
    await sync("b", b.send, s)
    assert.equal(b.calls[0].length, 1)
})

test("a background sync never claims guest history", async () => {
    const s = mem()
    markWatched(item("tt0000001"), s, 1)
    const stale = server()
    await assert.rejects(sync("a", stale.send, s, false), SessionChanged)
    assert.deepEqual(stale.calls, [])
    const b = server()
    await sync("b", b.send, s)
    assert.equal(b.calls[0].length, 1)
})
