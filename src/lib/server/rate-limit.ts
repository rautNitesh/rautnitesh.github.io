import { createHash } from "node:crypto"
import { sql } from "./db"
import { clientIp } from "./http"

/** Count this request against the caller's address; false once over `max` in the window. */
export async function withinLimit(req: Request, action: string, max: number, windowSeconds: number) {
    // Hashed, so the table holds no addresses.
    const key = `${action}:${createHash("sha256").update(clientIp(req)).digest("hex")}`
    await sql()`delete from rate_limits where reset_at <= now()`
    const rows = await sql()`insert into rate_limits (key, count, reset_at)
        values (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
        on conflict (key) do update set count = rate_limits.count + 1
        returning count`
    return rows[0].count <= max
}
