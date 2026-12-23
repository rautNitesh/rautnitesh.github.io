"use client"

import { useEffect, useRef, useState } from "react"
import { swipeDir, wrap } from "@/lib/carousel"
import { inkOn, PROJECTS } from "@/lib/projects"
import Loader from "./Loader"
import type { Scene } from "./scene"
import { useTier } from "./useTier"
import s from "./home.module.scss"

const images = PROJECTS.flatMap((p) => (p.image ? [p.image] : []))

export default function Hero() {
    const detected = useTier()
    // A lost context or a slow device can only lower the tier.
    const [cap, setCap] = useState<"light" | "still" | null>(null)
    const tier = cap === "still" || detected === "still" ? "still" : cap ?? detected

    const [active, setActive] = useState(0)
    const [open, setOpen] = useState(false)
    const [ready, setReady] = useState(false)
    const canvas = useRef<HTMLCanvasElement>(null)
    const scene = useRef<Scene | null>(null)
    const openButton = useRef<HTMLButtonElement>(null)
    const backButton = useRef<HTMLButtonElement>(null)
    const press = useRef<{ x: number; y: number } | null>(null)
    const state = useRef({ active, open })
    state.current = { active, open }

    const hasOpened = useRef(false)
    if (open) hasOpened.current = true

    const project = PROJECTS[active]
    const step = (dir: number) => setActive((a) => wrap(a + dir, PROJECTS.length))

    useEffect(() => {
        if (tier === "still") return
        let disposed = false
        import("./scene")
            .then(({ createScene }) => disposed ? null : createScene(canvas.current!, {
                tier,
                projects: PROJECTS,
                onLost: () => setCap("still"),
                onSlow: () => setCap("light"),
            }))
            .then((made) => {
                if (!made) return
                if (disposed) return made.dispose()
                made.setActive(state.current.active)
                made.setOpen(state.current.open)
                scene.current = made
                setReady(true)
            })
            .catch(() => { if (!disposed) setCap("still") })
        return () => {
            disposed = true
            scene.current?.dispose()
            scene.current = null
            setReady(false)
        }
    }, [tier])

    useEffect(() => scene.current?.setActive(active), [active])
    useEffect(() => scene.current?.setOpen(open), [open])

    // Move focus with the view, but not on first render.
    const wasOpen = useRef(false)
    useEffect(() => {
        if (open) backButton.current?.focus({ preventScroll: true })
        else if (wasOpen.current) openButton.current?.focus({ preventScroll: true })
        wasOpen.current = open
    }, [open])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            // Alt/Cmd + arrow is browser Back and Forward.
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return
            if (e.key === "Escape") return setOpen(false)
            // Arrows belong to the page once the hero is mostly scrolled away.
            if (state.current.open || window.scrollY > window.innerHeight / 2) return
            if (e.key === "ArrowRight") step(1)
            if (e.key === "ArrowLeft") step(-1)
        }
        // The first wheel-down at the top opens the front cartridge, once.
        let lockedUntil = 0
        const onWheel = (e: WheelEvent) => {
            if (performance.now() < lockedUntil) return e.preventDefault()
            if (hasOpened.current || state.current.open || window.scrollY > 0 || e.deltaY < 20 || e.ctrlKey) return
            lockedUntil = performance.now() + 900
            e.preventDefault()
            setOpen(true)
        }
        window.addEventListener("keydown", onKey)
        window.addEventListener("wheel", onWheel, { passive: false })
        return () => {
            window.removeEventListener("keydown", onKey)
            window.removeEventListener("wheel", onWheel)
        }
    }, [])

    const onPointerUp = (e: React.PointerEvent) => {
        if (e.button !== 0 || !e.isPrimary) return
        const from = press.current
        press.current = null
        if (!from || open) return
        const dx = e.clientX - from.x
        const dy = e.clientY - from.y
        const dir = swipeDir(dx, dy)
        if (dir) return step(dir)
        if (Math.hypot(dx, dy) > 8) return
        const hit = scene.current ? scene.current.pick(e.clientX, e.clientY) : active
        if (hit === null) return
        if (hit === active) setOpen(true)
        else setActive(hit)
    }

    const theme = { "--shell": project.color, "--on": inkOn(project.color) } as React.CSSProperties

    return (
        <section id="top" className={`${s.hero} ${open ? s.isOpen : ""}`} style={theme}>
            <div className={s.intro}>
                <h1>Nitesh Raut</h1>
                <p>Senior Frontend Developer, Chitwan, Nepal. Building pixel-perfect, performant web experiences.</p>
                <a className={s.button} href="/images/Resume.pdf" target="_blank" rel="noopener noreferrer">Download CV</a>
            </div>

            <div
                className={s.stage}
                onPointerDown={(e) => {
                    if (e.button !== 0 || !e.isPrimary) return
                    // Capture, so a release outside the stage still ends this press.
                    e.currentTarget.setPointerCapture(e.pointerId)
                    press.current = { x: e.clientX, y: e.clientY }
                }}
                onPointerUp={onPointerUp}
                onPointerCancel={() => (press.current = null)}
            >
                {tier !== "still" && <canvas key={tier} ref={canvas} aria-hidden="true" />}
                {!ready && (
                    <div className={s.flat} aria-hidden="true">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {project.image ? <img src={project.image} alt="" draggable={false} /> : null}
                        <span>{project.title}</span>
                    </div>
                )}
            </div>

            {open ? (
                <div className={s.story} key={project.slug}>
                    <h2>{project.title}</h2>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {project.image && <img src={project.image} alt={`${project.title} website`} />}
                    <p>{project.tag}</p>
                    <div className={s.actions}>
                        <a className={s.button} href={project.href} target="_blank" rel="noopener noreferrer">Visit site ↗</a>
                        <button ref={backButton} className={s.button} onClick={() => setOpen(false)}>Back</button>
                    </div>
                </div>
            ) : (
                <div className={s.controls}>
                    <button className={s.button} onClick={() => step(-1)} aria-label="Previous project">←</button>
                    <p aria-live="polite"><strong>{project.title}</strong> {active + 1}/{PROJECTS.length}</p>
                    <button className={s.button} onClick={() => step(1)} aria-label="Next project">→</button>
                    <button ref={openButton} className={s.button} onClick={() => setOpen(true)}>Open</button>
                </div>
            )}

            {tier === "full" && <Loader images={images} />}
        </section>
    )
}
