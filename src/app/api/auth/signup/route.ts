import { sql } from "@/lib/server/db"
import { fail, handle, readJson } from "@/lib/server/http"
import { hashPassword, parseCredentials } from "@/lib/server/password"
import { withinLimit } from "@/lib/server/rate-limit"
import { createSession, User } from "@/lib/server/session"

export const POST = handle(async (req) => {
    const json = await readJson(req)
    if (json instanceof Response) return json
    const creds = parseCredentials(json.body)
    if (!creds) return fail(400, "Enter a valid email and a password of 8 to 200 characters.")

    if (!(await withinLimit(req, "signup", 10, 60 * 60)))
        return fail(429, "Too many attempts. Try again later.")

    const rows = await sql()`insert into users (email, password_hash)
                             values (${creds.email}, ${await hashPassword(creds.password)})
                             on conflict (email) do nothing
                             returning id, email`
    const user = rows[0] as User | undefined
    if (!user) return fail(409, "An account with this email already exists.")
    await createSession(user.id)
    return Response.json({ user }, { status: 201 })
})
