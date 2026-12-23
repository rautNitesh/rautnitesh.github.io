# CLAUDE.md

## Stack
Next.js 16 (App Router, static export), React 18, TypeScript 5, SCSS modules, `three`.

## Two sites in one repo
- `src/app/(home)` is the portfolio (`/`). Everything below applies to it.
- `src/app/(mv)` is `/mv`. It keeps the older dark navy and gold look (`layout.scss`,
  Syne + DM Sans, `components/header`, `footer`, `scroll-reveal`). Do not restyle it
  as part of portfolio work.

## Portfolio design
Concept: each project is a 3D game cartridge.

| Token | Value |
|---|---|
| base | `#D9D8D2` |
| ink | `#161616` |
| paper | `#F4F3EF` |
| shells | `#B93520` `#1F6B4A` `#D9A21B` `#6B2D5C` |

- Type: Anybody (display, variable width), Atkinson Hyperlegible (body), via `next/font`.
- Spacing in 8px steps. UI radius 0; only physical objects (cartridges, keycaps) are rounded.
- Buttons are solid ink and press down like keys.
- Do not add: gradients, glows, pill buttons, icon-card grids, fade-up on scroll,
 
  system or Inter fonts.
- Text on any shell colour must pass WCAG AA (tested in `tests/home.test.mjs`).

## Motion
- Hero: staggered drop-in, idle float, spins, drifting keycaps (`scene.ts`, maths in `src/lib/motion.ts`).
- Page: scroll-linked CSS 3D (`animation-timeline: view()`), flat where unsupported.
- Animate `transform`, never `font-stretch` or layout properties: headings rewrap otherwise.
- Contact email everywhere: `rautesh6@gmail.com`.

## Motion tiers (`src/lib/tier.ts`)
| Tier | When | Behaviour |
|---|---|---|
| full | wide, fine pointer | keycap loader, pointer tilt, contact shadow |
| light | under 992px, coarse pointer, low memory, save-data | no loader or tilt, DPR 1.5 |
| still | reduced motion, no WebGL2 | no canvas, flat cartridge |

All text and links must exist as HTML; 3D is decoration over it.

## Code map
- `src/lib/projects.ts`: the one list of projects.
- `src/components/home/scene.ts`: Three.js, no React.
- `src/components/home/Hero.tsx`: carousel and story state.

## Commands
`npm run dev`, `npm test`, `npm run build`.
