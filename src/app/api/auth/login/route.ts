import { sql } from "@/lib/server/db"
import { fail, handle, readJson } from "@/lib/server/http"
import { hashPassword, parseCredentials, verifyPassword } from "@/lib/server/password"
import { withinLimit } from "@/lib/server/rate-limit"
import { createSession } from "@/lib/server/session"

const MAX_ATTEMPTS = 10
const WRONG = "Wrong email or password."

// Verified against unknown emails so they take as long as a wrong password.
let dummy: Promise<string> | undefined

export const POST = handle(async (req) => {
    const json = await readJson(req)
    if (json instanceof Response) return json
    const creds = parseCredentials(json.body)
    if (!creds) return fail(401, WRONG)

    if (!(await withinLimit(req, "login", 30, 15 * 60)))
        return fail(429, "Too many attempts. Try again later.")

    // Count the attempt before checking it, so parallel guesses cannot outrun the lock.
    const rows = await sql()`update users set
            failed_logins = case when failed_logins + 1 >= ${MAX_ATTEMPTS} then 0 else failed_logins + 1 end,
            locked_until = case when failed_logins + 1 >= ${MAX_ATTEMPTS}
                                then now() + interval '15 minutes' else null end
        where email = ${creds.email} and (locked_until is null or locked_until <= now())
        returning id, email, password_hash`
    const row = rows[0]

    if (!row) {
        const locked = await sql()`select 1 from users where email = ${creds.email}`
        if (locked.length) return fail(429, "Too many attempts. Try again in 15 minutes.")
        dummy ??= hashPassword("not-a-real-password")
        await verifyPassword(creds.password, await dummy)
        return fail(401, WRONG)
    }
    if (!(await verifyPassword(creds.password, row.password_hash))) return fail(401, WRONG)

    await sql()`update users set failed_logins = 0, locked_until = null where id = ${row.id}`
    await createSession(row.id)
    return Response.json({ user: { id: row.id, email: row.email } })
})
