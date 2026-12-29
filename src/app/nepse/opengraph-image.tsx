import { ImageResponse } from "next/og"

export const alt = "NEPSE Portfolio Tracker"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
    return new ImageResponse(
        <div style={{
            width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
            padding: 90, background: "#0d0d0d", color: "#f2f2f2",
        }}>
            <div style={{ fontSize: 76 }}>NEPSE Portfolio Tracker</div>
            <div style={{ fontSize: 36, marginTop: 24, color: "#e8a020" }}>Profit, loss and price ranges from your MeroShare files</div>
        </div>,
        size,
    )
}
