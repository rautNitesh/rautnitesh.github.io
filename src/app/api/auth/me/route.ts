import { currentUser } from "@/lib/server/session"

export async function GET() {
    return Response.json({ user: await currentUser() })
}
