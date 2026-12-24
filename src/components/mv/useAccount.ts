import { useCallback, useEffect, useRef, useState } from "react"
import type { Op, State } from "@/lib/mv-ops"
import { OWNER_KEY, SessionChanged, clearLocal, queueOp, sync } from "@/lib/mv-sync"

export type User = { id: string; email: string }
export type Account = ReturnType<typeof useAccount>

class SignedOut extends Error {}

async function post(path: string, body: unknown): Promise<Response> {
    const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    }).catch(() => null)
    if (!res) throw new Error("Couldn't reach the server. Try again.")
    if (res.ok) return res
    const { error } = await res.json().catch(() => ({ error: null }))
    const message = error ?? "Something went wrong. Try again."
    throw res.status === 401 ? new SignedOut(message) : new Error(message)
}

/** Who is signed in, and keeping this browser's history in step with their account. */
export function useAccount(onState: () => void) {
    const [user, setUser] = useState<User | null>(null)
    const [ready, setReady] = useState(false)
    const [syncError, setSyncError] = useState(false)
    const current = useRef<User | null>(null)
    const queue = useRef<Promise<unknown>>(Promise.resolve())

    const become = useCallback((u: User | null) => {
        current.current = u
        setUser(u)
    }, [])

    // One sync at a time; resolves to whether the server now has everything.
    const syncNow = useCallback((adopt = false): Promise<boolean> => {
        const run = queue.current.then(async () => {
            const u = current.current
            if (!u) return false
            try {
                const send = async (ops: Op[]): Promise<State> =>
                    (await post("/api/mv/sync", { userId: u.id, ops })).json()
                await sync(u.id, send, undefined, adopt)
                setSyncError(false)
                onState()
                return true
            } catch (e) {
                // An expired session keeps the local data, to be sent after the next login.
                if (e instanceof SignedOut || e instanceof SessionChanged) {
                    become(null)
                    onState()
                    // Someone else may be signed in now. Not after an adopting sync: that was just checked.
                    if (!adopt) void recheck.current()
                } else setSyncError(true)
                return false
            }
        })
        queue.current = run
        return run
    }, [become, onState])

    /** Ask the server who is signed in, and follow it. */
    const recheck = useRef(async () => {})
    recheck.current = async () => {
        const res = await fetch("/api/auth/me").catch(() => null)
        setReady(true)
        if (!res?.ok) return
        const { user } = await res.json()
        const changed = user?.id !== current.current?.id
        become(user)
        if (!changed) return
        onState()
        if (user) void syncNow(true)
    }

    useEffect(() => {
        void recheck.current()
        const again = () => { if (document.visibilityState === "visible") void syncNow() }
        // Another tab logged in or out: drop what this one is showing and ask again.
        const other = (e: StorageEvent) => {
            if (e.key !== OWNER_KEY) return
            onState()
            void recheck.current()
        }
        document.addEventListener("visibilitychange", again)
        window.addEventListener("online", again)
        window.addEventListener("storage", other)
        return () => {
            document.removeEventListener("visibilitychange", again)
            window.removeEventListener("online", again)
            window.removeEventListener("storage", other)
        }
    }, [onState, syncNow])

    const enter = useCallback(async (path: string, email: string, password: string) => {
        const { user } = await (await post(path, { email, password })).json()
        become(user)
        await syncNow(true)
    }, [become, syncNow])

    const signup = useCallback((email: string, password: string) =>
        enter("/api/auth/signup", email, password), [enter])
    const login = useCallback((email: string, password: string) =>
        enter("/api/auth/login", email, password), [enter])

    const logout = useCallback(async () => {
        const signedIn = !!current.current
        if (!(await syncNow()) && signedIn &&
            !window.confirm("Some changes have not synced and will be lost. Log out anyway?")) return
        try {
            await post("/api/auth/logout", {})
        } catch {
            setSyncError(true)
            return
        }
        become(null)
        setSyncError(false)
        clearLocal()
        onState()
    }, [become, onState, syncNow])

    const push = useCallback((op: Op) => {
        queueOp(op)
        if (current.current) void syncNow()
    }, [syncNow])

    return { user, ready, syncError, signup, login, logout, push, retry: syncNow }
}
