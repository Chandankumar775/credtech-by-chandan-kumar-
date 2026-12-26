import { change, PARTS, type Figures, type PartKey, type Zone } from '../model/score'

export const NAMES: Record<PartKey, string> = { liquidity: 'Short-term cushion', retained: 'Profits kept', earnings: 'Operating return', equity: 'Owners against lenders' }
export const HOW: Record<PartKey, string> = {
  liquidity: 'Current assets minus current liabilities, divided by total assets. Can it pay what falls due within a year?',
  retained: 'Retained earnings divided by total assets. How much of the business was built from its own past profit?',
  earnings: 'Earnings before interest and tax over twelve months, divided by total assets. How hard do its assets work?',
  equity: 'Book equity divided by total liabilities. How far could assets fall before debts exceed them?',
}
export const ZONES: Record<Zone, string> = { safe: 'Safe zone', grey: 'Grey zone', distress: 'Distress zone' }
export const num = (n: number, d = 2) => { const s = Math.abs(n).toFixed(d); return n < 0 && +s !== 0 ? `\u2212${s}` : s }
export const signed = (n: number, d = 2) => (+Math.abs(n).toFixed(d) === 0 ? num(0, d) : n > 0 ? `+${num(n, d)}` : num(n, d))
/** Millions of dollars, written the way people say them. */
export const money = (m: number) => { const a = Math.abs(m), s = m < 0 ? '\u2212' : ''; return a >= 1e6 ? `${s}$${(a / 1e6).toFixed(2)}T` : a >= 1e3 ? `${s}$${(a / 1e3).toFixed(1)}B` : `${s}$${Math.round(a)}M` }
export const month = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
export const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const moved = (a: number, b: number) => `${b >= a ? 'rose' : 'fell'} from ${money(a)} to ${money(b)}`
function because(k: PartKey, a: Figures, b: Figures) {
  if (k === 'liquidity') return `working capital ${moved(a.currentAssets - a.currentLiabilities, b.currentAssets - b.currentLiabilities)}`
  if (k === 'retained') return `retained earnings ${moved(a.retained, b.retained)} against assets of ${money(b.assets)}`
  if (k === 'earnings') return `twelve-month operating earnings ${moved(a.ebit, b.ebit)} against assets of ${money(b.assets)}`
  return `equity ${moved(a.equity, b.equity)} while liabilities ${moved(a.liabilities, b.liabilities)}`
}
/** A plain sentence built only from the arithmetic. */
export function explain(a: Figures, b: Figures) {
  const c = change(a, b), sum = PARTS.reduce((n, p) => n + c[p.key], 0)
  if (Math.abs(sum) < 0.05) return 'The score barely moved.'
  const [top, next] = PARTS.map(p => p.key).filter(k => Math.sign(c[k]) === Math.sign(sum)).sort((x, y) => Math.abs(c[y]) - Math.abs(c[x]))
  const first = `The score ${sum > 0 ? 'rose' : 'fell'} by ${num(Math.abs(sum))}. The largest part is ${NAMES[top].toLowerCase()} (${signed(c[top])}): ${because(top, a, b)}.`
  return next && Math.abs(c[next]) > Math.abs(sum) * 0.2 ? `${first} Next is ${NAMES[next].toLowerCase()} (${signed(c[next])}): ${because(next, a, b)}.` : first
}
export const ITEM: Record<string, string> = {
  '1.01': 'Signed a material agreement', '1.02': 'Ended a material agreement', '1.03': 'Bankruptcy or receivership', '2.01': 'Completed an acquisition or sale', '2.02': 'Reported results',
  '2.03': 'Took on a new debt obligation', '2.04': 'Debt repayment brought forward', '2.05': 'Announced exit or restructuring costs', '2.06': 'Recorded an impairment', '3.01': 'Exchange listing notice',
  '4.01': 'Changed auditor', '4.02': 'Past accounts can no longer be relied on', '5.02': 'Change of directors or executives',
}
export const filing = (cik: number, accn: string) => `https://www.sec.gov/Archives/edgar/data/${cik}/${accn.replace(/-/g, '')}/`
