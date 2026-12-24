"use client"

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react"
import { Progress, WatchedItem, loadWatched, markWatched, removeWatched, setWatchedLink } from "@/lib/watched"
import { Account, useAccount } from "./useAccount"

type Mv = {
    account: Account
    watched: WatchedItem[]
    syncVersion: number
    mark: (item: Omit<WatchedItem, "at">) => void
    remove: (id: string) => void
    saveLink: (item: Omit<WatchedItem, "at" | "link">, link: string | null) => void
    saveProgress: (id: string, progress: Progress) => void
}

const MvContext = createContext<Mv | null>(null)

export function useMv(): Mv {
    const value = useContext(MvContext)
    if (!value) throw new Error("useMv needs MvProvider")
    return value
}

/** Account and watch history, shared by every /mv page. */
export function MvProvider({ children }: { children: ReactNode }) {
    const [watched, setWatched] = useState<WatchedItem[]>([])
    const [syncVersion, setSyncVersion] = useState(0)
    // The local cache changed underneath us (sync or logout): read it again.
    const refresh = useCallback(() => {
        setWatched(loadWatched())
        setSyncVersion((v) => v + 1)
    }, [])
    const account = useAccount(refresh)
    const { push } = account

    useEffect(() => setWatched(loadWatched()), [])

    const mark = useCallback((item: Omit<WatchedItem, "at">) => {
        const list = markWatched(item)
        setWatched(list)
        push({ type: "watched", item: list[0] })
    }, [push])
    const remove = useCallback((id: string) => {
        setWatched(removeWatched(id))
        push({ type: "unwatched", id, at: Date.now() })
    }, [push])
    const saveLink = useCallback((item: Omit<WatchedItem, "at" | "link">, link: string | null) => {
        const list = setWatchedLink(item, link)
        setWatched(list)
        push({ type: "watched", item: list[0] })
    }, [push])
    const saveProgress = useCallback((id: string, progress: Progress) =>
        push({ type: "progress", id, progress }), [push])

    return (
        <MvContext.Provider value={{ account, watched, syncVersion, mark, remove, saveLink, saveProgress }}>
            {children}
        </MvContext.Provider>
    )
}
