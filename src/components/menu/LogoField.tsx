"use client"

import { useState } from "react"
import { uploadPhoto } from "@/lib/menu/photos"
import Logo from "./Logo"
import ui from "./ui.module.scss"

interface Props {
    name: string
    logo: string | null
    onUpload: (logo: string) => void
    onRemove: () => void
    onBusy: (busy: boolean) => void
}

export default function LogoField({ name, logo, onUpload, onRemove, onBusy }: Props) {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    const pick = async (file: File) => {
        setError("")
        setBusy(true)
        onBusy(true)
        try {
            onUpload(await uploadPhoto(file))
        } catch (err) {
            setError((err as Error).message)
        }
        setBusy(false)
        onBusy(false)
    }

    return (
        <div className={ui.stack}>
            <label className={ui.drop}>
                <Logo name={name} logo={logo} size={64} />
                <span>
                    <b>{busy ? "Uploading…" : logo ? "Change logo" : "Upload your logo"}</b><br />
                    <span className={ui.muted}>Square works best. Optional.</span>
                </span>
                <input type="file" accept="image/*" disabled={busy}
                    onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ""
                        if (file) void pick(file)
                    }} />
            </label>
            {logo && <button type="button" className={ui.ghost} onClick={onRemove}>Remove logo</button>}
            {error && <p className={ui.error} role="alert">{error}</p>}
        </div>
    )
}
