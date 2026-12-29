/** Turns yonepse JSON files into database rows. Used by the sync script. */

interface MonthFile { dates: string[]; columns: string[]; series: Record<string, number[][]> }
interface DividendFile { symbols: string[]; columns: string[]; records: (string | number | null)[][] }
interface Security { symbol: string; companyName: string; status: string; sectorName: string; instrumentType: string }

const column = (columns: string[], name: string) => {
    const i = columns.indexOf(name)
    if (i < 0) throw new Error(`Source format changed: no "${name}" column.`)
    return i
}

export function priceRows(file: MonthFile) {
    const date = column(file.columns, "dateIndex"), close = column(file.columns, "ltp")
    const volume = column(file.columns, "volume")
    return Object.entries(file.series).flatMap(([symbol, days]) =>
        days.filter((d) => d[close] > 0).map((d) => ({
            symbol, date: file.dates[d[date]], close: d[close], volume: Math.round(d[volume] || 0),
        })))
}

export function indexRows(file: MonthFile) {
    const [date, open, high, low, close] =
        ["dateIndex", "open", "high", "low", "close"].map((c) => column(file.columns, c))
    return Object.entries(file.series).flatMap(([index_name, days]) =>
        days.filter((d) => d[close] > 0).map((d) => ({
            index_name, date: file.dates[d[date]], open: d[open], high: d[high], low: d[low], close: d[close],
        })))
}

export function actionRows(file: DividendFile) {
    const [symbol, bonus, cash, bookclose] =
        ["symbol", "bonus", "cash", "bookclose"].map((c) => column(file.columns, c))
    const rows = new Map<string, { symbol: string; book_close_date: string; bonus_pct: number; cash_pct: number }>()
    for (const record of file.records) {
        const name = file.symbols[record[symbol] as number], date = record[bookclose] as string | null
        if (!name || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
        const row = rows.get(`${name} ${date}`) ?? { symbol: name, book_close_date: date, bonus_pct: 0, cash_pct: 0 }
        row.bonus_pct += Number(record[bonus]) || 0
        row.cash_pct += Number(record[cash]) || 0
        rows.set(`${name} ${date}`, row)
    }
    return [...rows.values()]
}

/** The company list misses some funds and promoter shares; the sector list has them. */
export function securityRows(list: Security[], sectors: Record<string, { symbol: string; name: string }[]> = {}) {
    const bySymbol = new Map<string, Security>()
    for (const s of list)
        if (s.symbol && (s.status === "A" || !bySymbol.has(s.symbol))) bySymbol.set(s.symbol, s)
    const rows = [...bySymbol.values()].map((s) => ({
        symbol: s.symbol,
        name: s.companyName,
        // Mutual funds are filed under their sponsor's sector.
        sector: s.instrumentType === "Mutual Funds" ? "Mutual funds" : s.sectorName,
        type: s.instrumentType as string | null,
    }))
    for (const [sector, entries] of Object.entries(sectors))
        for (const { symbol, name } of entries) {
            if (!symbol || bySymbol.has(symbol)) continue
            const fund = sector === "Mutual Fund"
            rows.push({
                symbol, name,
                sector: fund ? "Mutual funds" : sector === "Promotor Share" ? "Promoter shares" : sector,
                type: fund ? "Mutual Funds" : null,
            })
            bySymbol.set(symbol, {} as Security)
        }
    return rows
}

export const monthsSince = (months: string[], from: string) => months.filter((m) => m >= from)
