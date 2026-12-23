export type Project = {
    slug: string
    title: string
    href: string
    tag: string
    color: string
    image?: string
}

export const INK = "#161616"
export const PAPER = "#F4F3EF"

export const PROJECTS: Project[] = [
    { slug: "suggestic", title: "Suggestic", href: "https://suggestic.com", tag: "Web Development", color: "#B93520", image: "/images/suggestic.webp" },
    { slug: "siphox", title: "SiPhoX Health", href: "https://siphoxhealth.com", tag: "Web Development", color: "#1F6B4A", image: "/images/siphox-banner.webp" },
    { slug: "aveva", title: "Aveva Insights", href: "https://insights.aveva-life.com", tag: "Web Development", color: "#D9A21B", image: "/images/aveainsights-banner.webp" },
    { slug: "cor", title: "COR", href: "https://corhealth.com", tag: "Web App", color: "#6B2D5C", image: "/images/cor-banner.webp" },
]

function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
}

export const inkOn = (hex: string) => (contrast(hex, INK) >= contrast(hex, PAPER) ? INK : PAPER)
