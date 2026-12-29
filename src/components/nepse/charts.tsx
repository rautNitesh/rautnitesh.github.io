"use client"

import {
    Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart,
    ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts"
import { num, short } from "@/lib/nepse/format"
import styles from "./nepse.module.scss"

// Validated for colour blindness and contrast on the card surface (#131c2e).
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef"]
const OTHER = "#6b7a90"
const GAIN = "#0aac23"
const LOSS = "#dc3c3d"

// Compact only from a lakh up: "1.7K" twice on one axis says nothing.
const tick = (v: number) => (Math.abs(v) >= 100_000 ? short(v) : num(v))

const axis = { stroke: "#6b7a90", tick: { fill: "#9aa7bb", fontSize: 11 }, tickLine: false }
const grid = <CartesianGrid stroke="rgba(154,167,187,0.14)" vertical={false} />
const tooltip = (
    <Tooltip
        contentStyle={{ background: "#0a0f1a", border: "1px solid rgba(232,160,32,0.3)", borderRadius: 8 }}
        itemStyle={{ color: "#f0ede8" }}
        labelStyle={{ color: "#9aa7bb" }}
        cursor={{ fill: "rgba(154,167,187,0.08)", stroke: "#6b7a90" }}
        formatter={(v) => (Array.isArray(v) ? v.map((x) => num(Number(x))).join(" to ") : num(Number(v)))}
    />
)
const legend = <Legend formatter={(v) => <span className={styles.legend}>{v}</span>} />

export function Figure({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <figure className={styles.figure}>
            <figcaption>
                <h2>{title}</h2>
                {note && <p>{note}</p>}
            </figcaption>
            {children}
        </figure>
    )
}

export interface LineSpec { key: string; name: string; color: string; dashed?: boolean }

export function TimeChart({ data, lines, band, reference, height = 300 }: {
    data: object[]
    lines: LineSpec[]
    band?: { key: string; name: string }
    reference?: { y: number; label: string }
    height?: number
}) {
    return (
        <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                {grid}
                <XAxis dataKey="date" {...axis} minTickGap={48} />
                <YAxis {...axis} axisLine={false} width={52} tickFormatter={tick} domain={["auto", "auto"]} />
                {tooltip}
                {(lines.length > 1 || band) && legend}
                {band && <Area dataKey={band.key} name={band.name} stroke="none" fill="#e8a020" fillOpacity={0.22}
                    isAnimationActive={false} />}
                {lines.map((l) => (
                    <Line key={l.key} dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2} dot={false}
                        strokeDasharray={l.dashed ? "5 4" : undefined} isAnimationActive={false} />
                ))}
                {reference && (
                    <ReferenceLine y={reference.y} stroke="#f0ede8" strokeDasharray="2 3" ifOverflow="extendDomain"
                        label={{ value: reference.label, fill: "#f0ede8", fontSize: 11, position: "insideTopLeft" }} />
                )}
            </ComposedChart>
        </ResponsiveContainer>
    )
}

const barHeight = (rows: number, perRow: number) => Math.max(160, rows * perRow + 48)

export function ProfitBars({ data }: { data: { symbol: string; pl: number }[] }) {
    return (
        <ResponsiveContainer width="100%" height={barHeight(data.length, 24)}>
            <BarChart data={data} layout="vertical" margin={{ right: 12 }}>
                <XAxis type="number" {...axis} tickFormatter={tick} />
                <YAxis type="category" dataKey="symbol" {...axis} width={72} interval={0} />
                {tooltip}
                <ReferenceLine x={0} stroke="#6b7a90" />
                <Bar dataKey="pl" name="Profit or loss" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                    {data.map((d) => <Cell key={d.symbol} fill={d.pl >= 0 ? GAIN : LOSS} />)}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    )
}

export function CostValueBars({ data }: { data: { symbol: string; cost: number; value: number }[] }) {
    return (
        <ResponsiveContainer width="100%" height={barHeight(data.length, 34)}>
            <BarChart data={data} layout="vertical" margin={{ right: 12 }} barGap={2}>
                <XAxis type="number" {...axis} tickFormatter={tick} />
                <YAxis type="category" dataKey="symbol" {...axis} width={72} interval={0} />
                {tooltip}
                {legend}
                <Bar dataKey="cost" name="Cost" fill={SERIES[0]} barSize={10} radius={[0, 4, 4, 0]} isAnimationActive={false} />
                <Bar dataKey="value" name="Value" fill={SERIES[3]} barSize={10} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
        </ResponsiveContainer>
    )
}

/** Largest six sectors, the rest folded into "Other". */
export function SectorDonut({ data }: { data: { name: string; value: number }[] }) {
    const sorted = [...data].sort((a, b) => b.value - a.value)
    const rest = sorted.slice(6).reduce((n, d) => n + d.value, 0)
    const slices = rest > 0 ? [...sorted.slice(0, 6), { name: "All other", value: rest }] : sorted
    const total = slices.reduce((n, d) => n + d.value, 0) || 1
    const color = (i: number) => (rest > 0 && i === slices.length - 1 ? OTHER : SERIES[i])
    return (
        <div className={styles.donut}>
            <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                    <Pie data={slices} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100}
                        stroke="#131c2e" strokeWidth={2} isAnimationActive={false}>
                        {slices.map((s, i) => <Cell key={s.name} fill={color(i)} />)}
                    </Pie>
                    {tooltip}
                </PieChart>
            </ResponsiveContainer>
            <ul>
                {slices.map((s, i) => (
                    <li key={s.name}>
                        <i style={{ background: color(i) }} />
                        {s.name}
                        <b>{s.value / total < 0.005 ? "<1" : Math.round((s.value / total) * 100)}%</b>
                    </li>
                ))}
            </ul>
        </div>
    )
}
