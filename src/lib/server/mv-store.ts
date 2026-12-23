import type { Op, State } from "../mv-ops"
import { MAX_PROGRESS, MAX_WATCHED } from "../watched"
import { sql } from "./db"

/** Apply a batch in one transaction. For each title the newest `at` wins. */
export async function applyOps(userId: string, ops: Op[]): Promise<void> {
    if (!ops.length) return
    const q = sql()
    const queries = ops.map((op) => {
        if (op.type === "watched")
            return q`insert into mv_watched (user_id, title_id, data, at)
                     values (${userId}, ${op.item.id}, ${JSON.stringify(op.item)}::jsonb, ${op.item.at})
                     on conflict (user_id, title_id) do update set data = excluded.data, at = excluded.at
                     where excluded.at >= mv_watched.at`
        if (op.type === "unwatched")
            return q`delete from mv_watched
                     where user_id = ${userId} and title_id = ${op.id} and at <= ${op.at}`
        return q`insert into mv_progress (user_id, title_id, data, at)
                 values (${userId}, ${op.id}, ${JSON.stringify(op.progress)}::jsonb, ${op.progress.at})
                 on conflict (user_id, title_id) do update set data = excluded.data, at = excluded.at
                 where excluded.at >= mv_progress.at`
    })
    await q.transaction([
        ...queries,
        q`delete from mv_watched where user_id = ${userId} and title_id not in (
              select title_id from mv_watched where user_id = ${userId}
              order by at desc, title_id limit ${MAX_WATCHED})`,
        q`delete from mv_progress where user_id = ${userId} and title_id not in (
              select title_id from mv_progress where user_id = ${userId}
              order by at desc, title_id limit ${MAX_PROGRESS})`,
    ])
}

export async function readState(userId: string): Promise<State> {
    const q = sql()
    const [watched, progress] = await q.transaction([
        q`select data from mv_watched where user_id = ${userId} order by at desc limit ${MAX_WATCHED}`,
        q`select title_id, data from mv_progress where user_id = ${userId} order by at desc limit ${MAX_PROGRESS}`,
    ])
    return {
        watched: watched.map((r) => r.data),
        progress: Object.fromEntries(progress.map((r) => [r.title_id, r.data])),
    }
}
