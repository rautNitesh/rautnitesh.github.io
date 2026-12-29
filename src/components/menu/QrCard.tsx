"use client"

import QRCode from "qrcode"
import { qrSvg } from "@/lib/menu/menu"
import { SITE_URL } from "@/lib/seo/site"
import shared from "@/components/nepse/nepse.module.scss"
import styles from "./menu.module.scss"

function save(href: string, file: string) {
    const a = document.createElement("a")
    a.href = href
    a.download = file
    a.click()
}

export default function QrCard({ slug, name }: { slug: string; name: string }) {
    const url = `${SITE_URL}/m/${slug}`
    const svg = qrSvg(QRCode.create(url, { errorCorrectionLevel: "M" }).modules, name)
    const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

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
        <aside className={styles.qr}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={source} width={240} height={304} alt={`QR code for ${name}`} />
            <button type="button" className={shared.primary} onClick={png}>Download PNG</button>
            <button type="button" className={shared.link} onClick={() => save(source, `${slug}-qr.svg`)}>
                Download SVG for printers
            </button>
            <a href={`/m/${slug}`} target="_blank" rel="noreferrer">Open my menu</a>
            <p className={shared.note}>{url}</p>
        </aside>
    )
}
