/** Parsers for the two CSV exports from MeroShare. Pure, so they run in the browser and in tests. */

export interface Holding { symbol: string; qty: number; csvPrice: number }
export interface WaccRow { symbol: string; qty: number; wacc: number; totalCost: number }
export interface PortfolioRow extends Holding { wacc: number | null; totalCost: number | null }

export const MAX_ROWS = 500
const SYMBOL = /^[A-Z0-9]{1,15}$/

export function parseCsv(text: string): string[][] {
    const rows: string[][] = []
    let row: string[] = [], cell = "", quoted = false
    const src = text.replace(/^\ufeff/, "")
    for (let i = 0; i < src.length; i++) {
        const c = src[i]
        if (quoted) {
            if (c !== '"') cell += c
            else if (src[i + 1] === '"') { cell += '"'; i++ }
            else quoted = false
        } else if (c === '"') quoted = true
        else if (c === ",") { row.push(cell); cell = "" }
        else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = "" }
        else if (c !== "\r") cell += c
    }
    if (cell || row.length) { row.push(cell); rows.push(row) }
    return rows.filter((r) => r.some((v) => v.trim()))
}

/** Returns a getter per data row, keyed by header name. Total rows have no scrip and are dropped. */
function table(text: string, symbolColumn: string, columns: string[], wrongFile: string) {
    const [header = [], ...body] = parseCsv(text)
    const names = header.map((h) => h.trim())
    if (![symbolColumn, ...columns].every((c) => names.includes(c))) throw new Error(wrongFile)
    if (body.length > MAX_ROWS) throw new Error(`Too many rows: the limit is ${MAX_ROWS}.`)
    const get = (row: string[], name: string) => (row[names.indexOf(name)] ?? "").trim()

    return body
        .filter((row) => get(row, symbolColumn) && !/^total/i.test(row[0]?.trim() ?? ""))
        .map((row) => {
            const symbol = get(row, symbolColumn).toUpperCase()
            if (!SYMBOL.test(symbol)) throw new Error(`Unexpected scrip symbol: ${symbol.slice(0, 20)}`)
            const number = (name: string) => {
                const value = get(row, name).replace(/,/g, "")
                const n = Number(value)
                if (!value || !Number.isFinite(n) || n < 0) throw new Error(`${symbol}: cannot read "${name}".`)
                return n
            }
            return { symbol, number, has: (name: string) => get(row, name) !== "" }
        })
}

export function parseHoldings(text: string): Holding[] {
    const ltp = "Last Transaction Price (LTP)", close = "Last Closing Price"
    return table(text, "Scrip", ["Current Balance", close],
        "This is not the My Shares Values export from MeroShare.",
    ).map(({ symbol, number, has }) => ({
        symbol,
        qty: number("Current Balance"),
        csvPrice: number(has(ltp) ? ltp : close),
    }))
}

/** The Demat column is never read, so it cannot leave the browser. */
export function parseWacc(text: string): WaccRow[] {
    const merged = new Map<string, WaccRow>()
    for (const { symbol, number } of table(text, "Scrip Name",
        ["WACC Calculated Quantity", "WACC Rate", "Total Cost of Capital"],
        "This is not the My WACC Report export from MeroShare.",
    )) {
        const row = {
            symbol,
            qty: number("WACC Calculated Quantity"),
            wacc: number("WACC Rate"),
            totalCost: number("Total Cost of Capital"),
        }
        const seen = merged.get(symbol)
        if (seen) {
            seen.qty += row.qty
            seen.totalCost += row.totalCost
            seen.wacc = seen.qty ? seen.totalCost / seen.qty : 0
        } else merged.set(symbol, row)
    }
    return [...merged.values()]
}

/** Holdings decide what is owned; the WACC report only supplies cost. */
export function mergePortfolio(holdings: Holding[], wacc: WaccRow[]) {
    const costs = new Map(wacc.map((w) => [w.symbol, w]))
    const warnings: string[] = []
    const rows: PortfolioRow[] = holdings.map((h) => {
        const w = costs.get(h.symbol)
        if (w && w.qty === h.qty) return { ...h, wacc: w.wacc, totalCost: w.totalCost }
        warnings.push(w
            ? `${h.symbol}: you hold ${h.qty} but the WACC report covers ${w.qty}, left out of profit and loss.`
            : `${h.symbol}: not in the WACC report, left out of profit and loss.`)
        return { ...h, wacc: null, totalCost: null }
    })
    return { rows, warnings }
}
