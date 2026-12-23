import { isTitleId, parseProgress, parseWatched } from "./watched.ts"
import type { Progress, ProgressMap, WatchedItem } from "./watched.ts"

export type Op =
    | { type: "watched"; item: WatchedItem }
    | { type: "unwatched"; id: string; at: number }
    | { type: "progress"; id: string; progress: Progress }

export type State = { watched: WatchedItem[]; progress: ProgressMap }

export const MAX_OPS = 500

function parseOp(x: unknown, now: number): Op | null {
    const o = (x ?? {}) as Record<string, any>
    // A device with a fast clock must not be able to win every later conflict.
    if (o.type === "watched") {
        const item = parseWatched(o.item)
        return item && { type: "watched", item: { ...item, at: Math.min(item.at, now) } }
    }
    if (o.type === "unwatched") {
        return isTitleId(o.id) && Number.isSafeInteger(o.at)
            ? { type: "unwatched", id: o.id, at: Math.min(o.at, now) }
            : null
    }
    if (o.type === "progress") {
        const progress = parseProgress(o.progress)
        return isTitleId(o.id) && progress
            ? { type: "progress", id: o.id, progress: { ...progress, at: Math.min(progress.at, now) } }
            : null
    }
    return null
}

/** All ops from a `{ ops }` body, or null if any one of them is invalid. */
export function parseOps(body: unknown, now: number = Date.now()): Op[] | null {
    const ops = (body as { ops?: unknown } | null | undefined)?.ops
    if (!Array.isArray(ops) || ops.length > MAX_OPS) return null
    const parsed = ops.map((o) => parseOp(o, now))
    return parsed.every((o): o is Op => o !== null) ? parsed : null
}
