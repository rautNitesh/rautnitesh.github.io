import * as THREE from "three"
import { offset, ringSpot } from "@/lib/carousel"
import { bob, dropIn, spin } from "@/lib/motion"
import type { Project } from "@/lib/projects"

export type SceneOptions = {
    tier: "full" | "light"
    projects: Project[]
    onLost(): void
    onSlow(): void
}

export type Scene = {
    setActive(i: number): void
    setOpen(open: boolean): void
    pick(clientX: number, clientY: number): number | null
    dispose(): void
}

const W = 2.2, H = 2.5, D = 0.42
const INK = 0x161616

function roundedRect(w: number, h: number, r: number) {
    const s = new THREE.Shape()
    const x = -w / 2, y = -h / 2
    s.moveTo(x + r, y)
    s.lineTo(x + w - r, y)
    s.quadraticCurveTo(x + w, y, x + w, y + r)
    s.lineTo(x + w, y + h - r)
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    s.lineTo(x + r, y + h)
    s.quadraticCurveTo(x, y + h, x, y + h - r)
    s.lineTo(x, y + r)
    s.quadraticCurveTo(x, y, x + r, y)
    return s
}

function loadImage(src?: string) {
    return new Promise<HTMLImageElement | null>((resolve) => {
        if (!src) return resolve(null)
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
    })
}

// Screenshot with a title strip; a plain title card when there is no image.
function keycapTexture(label: string, font: string) {
    const c = document.createElement("canvas")
    c.width = c.height = 128
    const g = c.getContext("2d")!
    g.fillStyle = "#F4F3EF"
    g.fillRect(0, 0, 128, 128)
    g.fillStyle = "#161616"
    g.font = `800 40px ${font}`
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText(label, 64, 66, 108)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
}

async function labelTexture(p: Project, font: string) {
    const c = document.createElement("canvas")
    c.width = 768
    c.height = 640
    const g = c.getContext("2d")!
    g.fillStyle = "#F4F3EF"
    g.fillRect(0, 0, 768, 640)
    const img = await loadImage(p.image)
    if (img) {
        const scale = Math.max(768 / img.width, 500 / img.height)
        g.save()
        g.beginPath()
        g.rect(0, 0, 768, 500)
        g.clip()
        g.drawImage(img, (768 - img.width * scale) / 2, 0, img.width * scale, img.height * scale)
        g.restore()
    } else {
        g.fillStyle = p.color
        g.fillRect(24, 24, 720, 452)
        g.fillStyle = "#F4F3EF"
        g.font = `800 220px ${font}`
        g.textAlign = "center"
        g.textBaseline = "middle"
        g.fillText(p.title, 384, 250, 640)
    }
    g.fillStyle = "#161616"
    g.textAlign = "left"
    g.textBaseline = "middle"
    g.font = `800 66px ${font}`
    g.fillText(p.title.toUpperCase(), 32, 572, 704)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
}

export async function createScene(canvas: HTMLCanvasElement, opts: SceneOptions): Promise<Scene> {
    const full = opts.tier === "full"
    const n = opts.projects.length
    await document.fonts.ready
    const font = getComputedStyle(document.body).getPropertyValue("--font-display") || "sans-serif"
    const labels = await Promise.all(opts.projects.map((p) => labelTexture(p, font)))

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, full ? 2 : 1.5))
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 40)
    camera.position.z = 10
    scene.add(new THREE.HemisphereLight(0xffffff, 0x55504a, 2.2))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(-4, 5, 6)
    scene.add(sun)

    const shellShape = new THREE.ExtrudeGeometry(roundedRect(W, H, 0.16), {
        depth: D, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: full ? 4 : 2,
    }).translate(0, 0, -D / 2)
    const ridge = new THREE.BoxGeometry(W * 0.7, 0.055, 0.05)
    const labelPlane = new THREE.PlaneGeometry(W * 0.84, W * 0.84 * (640 / 768))
    const connector = new THREE.BoxGeometry(W * 0.66, 0.26, D * 0.45)
    const inkMaterial = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5 })

    // Flat hard-edged contact shadow, full tier only.
    let shadow: THREE.Mesh | null = null
    if (full) {
        shadow = new THREE.Mesh(
            new THREE.CircleGeometry(1, 48),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24, depthWrite: false }),
        )
        scene.add(shadow)
    }

    const carts = opts.projects.map((p, i) => {
        const group = new THREE.Group()
        // Brightened, not whitened, so the shell stays saturated against a page of the same colour.
        const material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(p.color).multiplyScalar(1.3), roughness: 0.55,
        })
        group.add(new THREE.Mesh(shellShape, material))
        for (let k = 0; k < 4; k++) {
            const line = new THREE.Mesh(ridge, inkMaterial)
            line.position.set(0, H / 2 - 0.16 - k * 0.11, D / 2 + 0.05)
            group.add(line)
        }
        const label = new THREE.Mesh(labelPlane, new THREE.MeshBasicMaterial({ map: labels[i] }))
        label.position.set(0, -0.24, D / 2 + 0.056)
        group.add(label)
        const pins = new THREE.Mesh(connector, inkMaterial)
        pins.position.y = -H / 2 - 0.1
        group.add(pins)
        group.userData.index = i
        scene.add(group)
        return group
    })

    // Tech keycaps drifting in the empty sides of a wide stage. Full tier only.
    const keyBox = new THREE.BoxGeometry(0.8, 0.8, 0.4)
    const keys = (full ? ["React", "TS", "Next", "Redux", "CSS", "Git", "Vite", "API"] : []).map((text, i) => {
        const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(opts.projects[i % n].color).multiplyScalar(1.6), roughness: 0.55 })
        const face = new THREE.MeshBasicMaterial({ map: keycapTexture(text, font) })
        const key = new THREE.Mesh(keyBox, [side, side, side, side, face, side])
        scene.add(key)
        return key
    })

    const slot = new THREE.Mesh(new THREE.BoxGeometry(W * 1.15, 0.34, 0.8), inkMaterial)
    slot.position.y = -9
    scene.add(slot)

    let active = 0, open = false, openedAt = 0
    let visW = 1, visH = 1
    let px = 0, py = 0
    let raf = 0, last = 0, visible = true, snap = true
    let slowTime = 0, slowFrames = 0
    let sized = false
    // The entrance starts on the first drawn frame; -Infinity means no spin yet.
    let startedAt = 0, spunAt = -Infinity

    function targets(now: number) {
        // Matches the CSS breakpoint: below it the story sits under the cartridge.
        const portrait = window.innerWidth < 992
        const fit = Math.min(1, visW / 3.4, visH / 3.6)
        const openScale = fit * (portrait ? 0.8 : 1)
        const openX = portrait ? 0 : -visW * 0.22
        const slotY = portrait ? visH * 0.02 : -visH * 0.34
        // Full tier lines up above the slot first, then drops in.
        const inserted = open && (!full || now - openedAt > 450)

        carts.forEach((c, i) => {
            const o = offset(i, active, n)
            const t = c.userData.target || (c.userData.target = { p: new THREE.Vector3(), ry: 0, rx: 0, s: 1 })
            if (open) {
                if (o === 0) {
                    t.p.set(openX, slotY + (H / 2) * openScale + (inserted ? 0.02 : 0.7), 0)
                    t.ry = -0.18
                    t.s = openScale
                } else {
                    t.p.set(o * 3, -visH - 2, -3)
                    t.ry = o * 0.6
                    t.s = fit * 0.7
                }
            } else {
                const spread = Math.min(3.2, visW * 0.42)
                const spot = ringSpot(o, n, spread)
                t.p.set(spot.x, spot.y, spot.z)
                t.ry = -o * 0.5 + (o === 0 ? -0.12 + px * 0.3 : 0)
                t.s = fit
            }
            t.rx = o === 0 && !open ? py * 0.18 : 0
        })
        return { slotX: openX, slotY: open ? slotY - 0.12 : -visH - 2, openScale }
    }

    function frame(now: number) {
        raf = 0
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60
        const real = last ? (now - last) / 1000 : 0
        last = now
        const s = targets(now)
        const k = snap ? 1 : 1 - Math.exp(-dt * (full ? 7 : 14))
        snap = false
        startedAt ||= now
        // The full tier idles; the light tier stops drawing once things settle.
        let moving = full || now - startedAt < 1200

        const ease = (v: number, to: number) => {
            if (Math.abs(to - v) > 0.002) moving = true
            return v + (to - v) * k
        }
        carts.forEach((c, i) => {
            const t = c.userData.target
            // Ease a resting pose, then add entrance, float and spin on top of it.
            const rest = c.userData.rest || (c.userData.rest = { p: t.p.clone(), ry: t.ry, rx: t.rx, s: t.s })
            rest.p.set(ease(rest.p.x, t.p.x), ease(rest.p.y, t.p.y), ease(rest.p.z, t.p.z))
            rest.ry = ease(rest.ry, t.ry)
            rest.rx = ease(rest.rx, t.rx)
            rest.s = ease(rest.s, t.s)
            const front = i === active
            const float = full && front && !open ? bob(now, i) : { y: 0, ry: 0 }
            const turn = full && front ? spin(now - (open ? openedAt : spunAt), open ? 450 : 800) : 0
            c.position.set(rest.p.x, rest.p.y + float.y + dropIn(now - startedAt, Math.abs(offset(i, active, n))), rest.p.z)
            c.rotation.set(rest.rx, rest.ry + float.ry + turn, 0)
            c.scale.setScalar(rest.s)
        })
        keys.forEach((key, i) => {
            const side = i % 2 ? 1 : -1
            const depth = -2 - (i % 3)
            const b = bob(now * 0.7, i * 1.7)
            // Parallax: nearer keys follow the pointer more.
            key.position.set(
                side * visW * (0.33 + (i % 4) * 0.045) + (px * 1.6) / -depth,
                [0.9, -0.7, 0.1, -1.1][(i >> 1) % 4] + b.y * 5 - (py * 0.9) / -depth,
                depth,
            )
            key.rotation.set(now / 2600 + i, now / 3400 + i * 2, b.ry * 2)
            key.visible = !open
        })
        slot.position.set(ease(slot.position.x, s.slotX), ease(slot.position.y, s.slotY), 0)
        slot.scale.setScalar(s.openScale)

        if (shadow) {
            const front = carts[active]
            shadow.position.set(front.position.x + 0.3, front.position.y - 0.25, -0.9)
            shadow.scale.set(front.scale.x * 1.35, front.scale.x * 1.5, 1)
            shadow.visible = !open
        }
        renderer.render(scene, camera)

        // Two seconds of animation averaging under 40 fps drops to the light tier.
        if (full && real > 0 && real < 0.5) {
            slowTime += real
            slowFrames++
            if (slowTime >= 2) {
                if (slowFrames / slowTime < 40) return opts.onSlow()
                slowTime = slowFrames = 0
            }
        }
        if (moving) wake()
        else last = 0
    }

    function wake() {
        if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame)
    }

    function resize() {
        const { clientWidth: w, clientHeight: h } = canvas
        if (!w || !h) return
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
        visW = visH * camera.aspect
        // Jump into place only on first sizing; later resizes animate. setSize clears the
        // canvas, so redraw now or the browser paints an empty frame.
        if (!sized) snap = true
        else renderer.render(scene, camera)
        sized = true
        wake()
    }

    const onPointer = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect()
        px = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
        py = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
        wake()
    }
    const onVisibility = () => { last = 0; wake() }
    const onContextLost = (e: Event) => { e.preventDefault(); opts.onLost() }

    const sizes = new ResizeObserver(resize)
    sizes.observe(canvas)
    const inView = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        last = 0
        wake()
    })
    inView.observe(canvas)
    if (full) window.addEventListener("pointermove", onPointer)
    document.addEventListener("visibilitychange", onVisibility)
    canvas.addEventListener("webglcontextlost", onContextLost)
    resize()

    const raycaster = new THREE.Raycaster()

    return {
        setActive(i) {
            if (i !== active) spunAt = performance.now()
            active = i
            wake()
        },
        setOpen(value) {
            if (value !== open) openedAt = performance.now()
            open = value
            wake()
        },
        pick(x, y) {
            const r = canvas.getBoundingClientRect()
            raycaster.setFromCamera(
                new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
                camera,
            )
            const hit = raycaster.intersectObjects(carts, true)[0]
            let node: THREE.Object3D | null = hit?.object ?? null
            while (node && node.userData.index === undefined) node = node.parent
            return node ? node.userData.index : null
        },
        dispose() {
            cancelAnimationFrame(raf)
            sizes.disconnect()
            inView.disconnect()
            window.removeEventListener("pointermove", onPointer)
            document.removeEventListener("visibilitychange", onVisibility)
            canvas.removeEventListener("webglcontextlost", onContextLost)
            scene.traverse((o) => {
                if (!(o instanceof THREE.Mesh)) return
                o.geometry.dispose()
                for (const m of [o.material].flat() as THREE.MeshBasicMaterial[]) {
                    m.map?.dispose()
                    m.dispose()
                }
            })
            renderer.dispose()
        },
    }
}
