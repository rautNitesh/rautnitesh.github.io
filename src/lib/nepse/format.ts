const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 })
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 })

export const num = (n: number) => money.format(n)
export const rs = (n: number) => `Rs ${whole.format(n)}`
export const short = (n: number) => compact.format(n)
export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${money.format(Math.abs(n))}`
export const pct = (n: number | null) => (n === null ? "–" : `${signed(n)}%`)
