import { readJson } from "@/lib/server/http"
import { destroySession } from "@/lib/server/session"

export async function POST(req: Request) {
    const json = await readJson(req)
    if (json instanceof Response) return json
    await destroySession()
    return new Response(null, { status: 204 })
}
