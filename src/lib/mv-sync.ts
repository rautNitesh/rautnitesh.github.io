import { MAX_OPS, parseOps } from "./mv-ops.ts"
import type { Op, State } from "./mv-ops.ts"
import { defaultStore, loadAllProgress, loadWatched, replaceState } from "./watched.ts"
import type { StorageLike } from "./watched.ts"

/*
 * localStorage is a cache of the signed-in user's history. `OWNER` says whose it is (absent for
 * guests) and `PENDING` holds changes the server has not acknowledged yet.
 */
export const OWNER_KEY = "mv:owner:v1"
const PENDING = "mv:pending:v1"

const read = (store: StorageLike | null, key: string) => {
    try {
        return store?.getItem(key) ?? ""
    } catch {
        return ""
    }
}

const write = (store: StorageLike | null, key: string, value: string) => {
    try {
        store?.setItem(key, value)
    } catch {
        /* quota / private mode */
    }
}

/** Ops the server would reject are dropped, so one bad entry cannot block the queue for ever. */
const usable = (ops: unknown[]): Op[] => ops.flatMap((o) => parseOps({ ops: [o] }) ?? [])

function pending(store: StorageLike | null): Op[] {
    try {
        const raw = JSON.parse(read(store, PENDING) || "[]")
        return Array.isArray(raw) ? usable(raw) : []
    } catch {
        return []
    }
}

const setPending = (store: StorageLike | null, ops: Op[]) => write(store, PENDING, JSON.stringify(ops))

const opKey = (op: Op) =>
    op.type === "progress" ? `p:${op.id}` : `w:${op.type === "watched" ? op.item.id : op.id}`

export function queueOp(op: Op, store: StorageLike | null = defaultStore()): void {
    if (!read(store, OWNER_KEY)) return
    setPending(store, [...pending(store).filter((o) => opKey(o) !== opKey(op)), op])
}

export function clearLocal(store: StorageLike | null = defaultStore()): void {
    replaceState({ watched: [], progress: {} }, store)
    setPending(store, [])
    write(store, OWNER_KEY, "")
}

function guestOps(store: StorageLike | null): Op[] {
    return usable([
        ...loadWatched(store).map((item) => ({ type: "watched", item })),
        ...Object.entries(loadAllProgress(store)).map(([id, progress]) => ({ type: "progress", id, progress })),
    ])
}

/** This tab's idea of who is signed in is out of date. */
export class SessionChanged extends Error {}

/**
 * Send what the server has not seen, then make the local cache match it. Pass `adopt` only when
 * the user was just confirmed: it lets this call take over guest data or another user's cache.
 */
export async function sync(
    userId: string,
    send: (ops: Op[]) => Promise<State>,
    store: StorageLike | null = defaultStore(),
    adopt = true,
): Promise<State> {
    const owner = read(store, OWNER_KEY)
    if (owner !== userId) {
        if (!adopt) throw new SessionChanged()
        if (owner) clearLocal(store)
        setPending(store, guestOps(store))
        // Set before sending, so changes made while the request is in flight get queued.
        write(store, OWNER_KEY, userId)
    }
    for (;;) {
        const sent = pending(store).slice(0, MAX_OPS)
        const state = await send(sent)
        // Logged out (or switched user) while waiting: leave the cache alone.
        if (store && read(store, OWNER_KEY) !== userId) return state
        const done = new Set(sent.map((o) => JSON.stringify(o)))
        const left = pending(store).filter((o) => !done.has(JSON.stringify(o)))
        setPending(store, left)
        if (!left.length) {
            replaceState(state, store)
            return state
        }
    }
}
