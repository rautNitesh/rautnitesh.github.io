"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { ChangeEvent, useState } from "react"
import { Holding, mergePortfolio, parseHoldings, parseWacc, WaccRow } from "@/lib/nepse/csv"
import { num } from "@/lib/nepse/format"
import { supabase } from "@/lib/nepse/supabase"
import styles from "./nepse.module.scss"

const MAX_BYTES = 200_000

export default function UploadForm() {
    const router = useRouter()
    const client = useQueryClient()
    const [holdings, setHoldings] = useState<Holding[] | null>(null)
    const [wacc, setWacc] = useState<WaccRow[] | null>(null)
    const [errors, setErrors] = useState({ holdings: "", wacc: "", save: "" })
    const [busy, setBusy] = useState(false)

    function read<T>(kind: "holdings" | "wacc", parse: (text: string) => T[], set: (rows: T[] | null) => void) {
        return async (e: ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            set(null)
            setErrors((v) => ({ ...v, [kind]: "", save: "" }))
            if (!file) return
            try {
                if (file.size > MAX_BYTES) throw new Error("That file is too large to be a MeroShare export.")
                const rows = parse(await file.text())
                if (!rows.length) throw new Error("No scrips found in this file.")
                set(rows)
            } catch (err) {
                setErrors((v) => ({ ...v, [kind]: (err as Error).message }))
            }
        }
    }

    const merged = holdings && wacc ? mergePortfolio(holdings, wacc) : null

    const save = async () => {
        setBusy(true)
        const { error } = await supabase().rpc("save_upload", {
            rows: merged!.rows.map((r) => ({
                symbol: r.symbol, qty: r.qty, wacc: r.wacc, total_cost: r.totalCost, csv_price: r.csvPrice,
            })),
        })
        if (error) {
            setErrors((v) => ({ ...v, save: `Could not save: ${error.message}` }))
            return setBusy(false)
        }
        await client.invalidateQueries({ queryKey: ["nepse"] })
        router.push("/nepse")
    }

    return (
        <div className={styles.narrow}>
            <h1>Upload your portfolio</h1>
            <p className={styles.lede}>
                In MeroShare, download the CSV from My Shares and from My WACC Report. Files are read in your
                browser; your Demat number stays on your device.
            </p>
            <div className={styles.form}>
                <label htmlFor="holdings">My Shares Values (.csv)</label>
                <input id="holdings" type="file" accept=".csv,text/csv" onChange={read("holdings", parseHoldings, setHoldings)} />
                {errors.holdings && <p className={styles.error} role="alert">{errors.holdings}</p>}
                <label htmlFor="wacc">My WACC Report (.csv)</label>
                <input id="wacc" type="file" accept=".csv,text/csv" onChange={read("wacc", parseWacc, setWacc)} />
                {errors.wacc && <p className={styles.error} role="alert">{errors.wacc}</p>}
            </div>

            {merged && (
                <>
                    <h2>{merged.rows.length} scrips ready</h2>
                    {merged.warnings.length > 0 && (
                        <ul className={styles.warnings}>{merged.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
                    )}
                    <div className={styles.table_wrap}>
                        <table>
                            <thead><tr><th>Scrip</th><th>Quantity</th><th>WACC</th><th>Total cost</th></tr></thead>
                            <tbody>
                                {merged.rows.map((r) => (
                                    <tr key={r.symbol}>
                                        <th scope="row">{r.symbol}</th>
                                        <td>{num(r.qty)}</td>
                                        <td>{r.wacc === null ? "–" : num(r.wacc)}</td>
                                        <td>{r.totalCost === null ? "–" : num(r.totalCost)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {errors.save && <p className={styles.error} role="alert">{errors.save}</p>}
                    <button type="button" className={styles.primary} disabled={busy} onClick={() => { void save() }}>
                        Save portfolio
                    </button>
                </>
            )}
        </div>
    )
}
