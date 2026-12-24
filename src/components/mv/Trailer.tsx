"use client"

import { useState } from "react"
import styles from "./mv.module.scss"

/** A thumbnail until clicked, so YouTube is not loaded for everyone. */
export default function Trailer({ videoKey, title }: { videoKey: string; title: string }) {
    const [playing, setPlaying] = useState(false)
    return (
        <div className={styles.trailer}>
            {playing ? (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1`}
                    title={`${title} trailer`}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title} trailer`}>
                    <img src={`https://i.ytimg.com/vi/${videoKey}/hqdefault.jpg`} alt="" loading="lazy" />
                    <span aria-hidden="true">▶</span>
                </button>
            )}
        </div>
    )
}
