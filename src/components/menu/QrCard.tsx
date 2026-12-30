"use client"

import { useQuery } from "@tanstack/react-query"
import QRCode from "qrcode"
import { useState } from "react"
import { qrSvg, smallFile } from "@/lib/menu/menu"
import { photoUrl } from "@/lib/menu/photos"
import { SITE_URL } from "@/lib/seo/site"
import ui from "./ui.module.scss"

function save(href: string, file: string) {
    const a = document.createElement("a")
    a.href = href
    a.download = file
    a.click()
}

/** An SVG shown as an image cannot fetch, so the logo travels inside it. */
async function inline(url: string) {
    const blob = await (await fetch(url)).blob()
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

export default function QrCard({ slug, name, logo }: { slug: string; name: string; logo: string | null }) {
    const [copied, setCopied] = useState(false)
    const picture = useQuery({ queryKey: ["logo", logo], enabled: Boolean(logo), queryFn: () => inline(photoUrl(smallFile(logo!))) })
    const url = `${SITE_URL}/m/${slug}`
    const svg = qrSvg(QRCode.create(url, { errorCorrectionLevel: "M" }).modules, name, picture.data)
    const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    const waiting = picture.isLoading

    const png = () => {
        const image = new Image()
        image.onload = () => {
            const canvas = document.createElement("canvas")
            // Twice the size, so it prints sharply.
            canvas.width = image.width * 2
            canvas.height = image.height * 2
            canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
            save(canvas.toDataURL("image/png"), `${slug}-qr.png`)
        }
        image.src = source
    }

    return (
        <div className={ui.stack}>
            <div className={ui.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={source} width={600} height={900} alt={`QR code for ${name}`} />
            </div>
            <button type="button" className={ui.btn} onClick={png} disabled={waiting}>Download to print</button>
            <button type="button" className={ui.ghost} onClick={() => save(source, `${slug}-qr.svg`)} disabled={waiting}>
                Download SVG for a print shop
            </button>
            <button type="button" className={ui.ghost}
                onClick={() => { void navigator.clipboard.writeText(url).then(() => setCopied(true)) }}>
                {copied ? "Link copied" : "Copy menu link"}
            </button>
            <p className={ui.muted} style={{ textAlign: "center", overflowWrap: "anywhere" }}>{url}</p>
        </div>
    )
}
