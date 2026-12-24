import { parseOps } from "@/lib/mv-ops"
import { fail, handle, readJson } from "@/lib/server/http"
import { applyOps, readState } from "@/lib/server/mv-store"
import { currentUser } from "@/lib/server/session"

export const POST = handle(async (req) => {
    const json = await readJson(req)
    if (json instanceof Response) return json
    const user = await currentUser()
    // The cookie is shared by all tabs: refuse a tab that still thinks it is someone else.
    const claimed = (json.body as { userId?: unknown } | null)?.userId
    if (!user || claimed !== user.id) return fail(401, "Not signed in.")
    const ops = parseOps(json.body)
    if (!ops) return fail(400, "Invalid history data.")
    await applyOps(user.id, ops)
    return Response.json(await readState(user.id))
})
