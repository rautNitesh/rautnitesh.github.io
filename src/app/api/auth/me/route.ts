import { handle } from "@/lib/server/http"
import { currentUser } from "@/lib/server/session"

// Always per request. Without this the catch in `handle` could swallow Next's "this is dynamic" signal.
export const dynamic = "force-dynamic"

export const GET = handle(async () => Response.json({ user: await currentUser() }))
