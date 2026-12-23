import { sql } from "@/lib/server/db"
import { fail, readJson } from "@/lib/server/http"
import { hashPassword, parseCredentials } from "@/lib/server/password"
import { createSession, User } from "@/lib/server/session"

export async function POST(req: Request) {
    const json = await readJson(req)
    if (json instanceof Response) return json
    const creds = parseCredentials(json.body)
    if (!creds) return fail(400, "Enter a valid email and a password of 8 to 200 characters.")

    const rows = await sql()`insert into users (email, password_hash)
                             values (${creds.email}, ${await hashPassword(creds.password)})
                             on conflict (email) do nothing
                             returning id, email`
    const user = rows[0] as User | undefined
    if (!user) return fail(409, "An account with this email already exists.")
    await createSession(user.id)
    return Response.json({ user }, { status: 201 })
}
