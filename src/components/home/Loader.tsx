"use client"

import { useEffect, useRef, useState } from "react"
import { PROJECTS } from "@/lib/projects"
import s from "./home.module.scss"

const KEYS = ["React", "TS", "Next", "Redux", "CSS", "HTML", "Sass", "Vite", "Git", "JS", "API", "Figma", ";"]
const LIMIT = 2500

type Cap = { x: number; y: number; vx: number; vy: number; r: number; a: number; va: number; label: string; color: string }

// Keycaps drop over the hero while the label images load. Never blocks reading.
export default function Loader({ images }: { images: string[] }) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const percent = useRef<HTMLSpanElement>(null)
    const [done, setDone] = useState(false)

    useEffect(() => {
        if (!done) return
        try { sessionStorage.setItem("nr:loaded", "1") } catch {}
    }, [done])

    useEffect(() => {
        try {
            if (sessionStorage.getItem("nr:loaded")) return setDone(true)
        } catch {}

        const el = canvas.current!
        const ctx = el.getContext("2d")
        if (!ctx) return setDone(true)
        const w = window.innerWidth
        const h = window.innerHeight
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        el.width = w * dpr
        el.height = h * dpr
        ctx.scale(dpr, dpr)

        let settled = 0
        images.forEach((src) => {
            const img = new Image()
            img.onload = img.onerror = () => settled++
            img.src = src
        })

        const size = Math.max(64, Math.min(w, h) * 0.13)
        const caps: Cap[] = []
        const start = performance.now()
        let last = start
        let shown = 0
        let finishedAt = 0
        let raf = 0

        const finish = () => { finishedAt ||= performance.now() }

        const frame = (now: number) => {
            const dt = Math.min((now - last) / 1000, 1 / 30)
            last = now
            if (caps.length < KEYS.length && now - start > caps.length * 90) {
                const i = caps.length
                caps.push({
                    x: ((i * 0.37 + 0.12) % 0.9) * w + size * 0.3, y: -size, vx: (i % 2 ? 1 : -1) * 40, vy: 200,
                    r: size / 2, a: (i % 3 - 1) * 0.4, va: i % 2 ? 2 : -2,
                    label: KEYS[i], color: PROJECTS[i % PROJECTS.length].color,
                })
            }
            for (const c of caps) {
                c.vy += 2600 * dt
                c.x += c.vx * dt
                c.y += c.vy * dt
                c.a += c.va * dt
                // After finishing, the floor opens and the pile falls through.
                if (!finishedAt && c.y > h - c.r) { c.y = h - c.r; c.vy *= -0.25; c.vx *= 0.8; c.va *= 0.6 }
                if (c.x < c.r || c.x > w - c.r) { c.x = Math.max(c.r, Math.min(w - c.r, c.x)); c.vx *= -0.5 }
            }
            for (let i = 0; i < caps.length; i++) {
                for (let j = i + 1; j < caps.length; j++) {
                    const a = caps[i], b = caps[j]
                    const dx = b.x - a.x, dy = b.y - a.y
                    const d = Math.hypot(dx, dy) || 1
                    const overlap = a.r + b.r - d
                    if (overlap <= 0) continue
                    const nx = dx / d, ny = dy / d
                    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2
                    b.x += nx * overlap / 2; b.y += ny * overlap / 2
                    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
                    if (rel >= 0) continue
                    a.vx += nx * rel * 0.6; a.vy += ny * rel * 0.6
                    b.vx -= nx * rel * 0.6; b.vy -= ny * rel * 0.6
                }
            }

            ctx.clearRect(0, 0, w, h)
            ctx.font = `700 ${size * 0.24}px sans-serif`
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"
            for (const c of caps) {
                const side = c.r * 1.8
                ctx.save()
                ctx.translate(c.x, c.y)
                ctx.rotate(c.a)
                ctx.fillStyle = "#161616"
                ctx.fillRect(-side / 2, -side / 2, side, side)
                ctx.fillStyle = c.color
                ctx.fillRect(-side / 2 + 3, -side / 2 + 3, side - 6, side - 6)
                ctx.fillStyle = "#F4F3EF"
                ctx.fillRect(-side * 0.36, -side * 0.42, side * 0.72, side * 0.7)
                ctx.fillStyle = "#161616"
                ctx.fillText(c.label, 0, -side * 0.07)
                ctx.restore()
            }

            const loaded = images.length ? settled / images.length : 1
            shown = Math.min(loaded, (now - start) / 1500, 1)
            if (percent.current) percent.current.textContent = `${Math.round(shown * 100)}%`
            if (shown >= 1 || now - start > LIMIT - 600) finish()
            if (finishedAt && now - finishedAt > 600) return setDone(true)
            raf = requestAnimationFrame(frame)
        }
        raf = requestAnimationFrame(frame)

        const skip = () => setDone(true)
        window.addEventListener("pointerdown", skip)
        window.addEventListener("keydown", skip)
        window.addEventListener("wheel", skip)
        const hard = window.setTimeout(skip, LIMIT)
        return () => {
            cancelAnimationFrame(raf)
            clearTimeout(hard)
            window.removeEventListener("pointerdown", skip)
            window.removeEventListener("keydown", skip)
            window.removeEventListener("wheel", skip)
        }
    }, [images])

    if (done) return null
    return (
        <div className={s.loader} aria-hidden="true">
            <canvas ref={canvas} />
            <span ref={percent}>0%</span>
        </div>
    )
}
