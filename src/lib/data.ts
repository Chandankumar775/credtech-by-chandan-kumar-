import raw from '../data/companies.json'
import { score, parts, PARTS, type Figures } from '../model/score'

export interface Quarter extends Figures { end: string; filed: string; accn: string; form: string }
export interface Event { date: string; items: string[]; accn: string }
export interface Company { ticker: string; cik: number; name: string; sector: string; basis: string; quarters: Quarter[]; events: Event[] }
type Row = [string, string, string, string, number, number, number, number, number, number, number]

export const built = raw.built
export const companies: Company[] = raw.companies.map(c => ({
  ...c, basis: c.basis as string,
  quarters: (c.quarters as unknown as Row[]).map(([end, filed, accn, form, assets, currentAssets, currentLiabilities, liabilities, retained, equity, ebit]) => ({ end, filed, accn, form, assets, currentAssets, currentLiabilities, liabilities, retained, equity, ebit })),
}))
/** Just enough of each company for the index page. */
export interface Summary { ticker: string; name: string; sector: string; end: string; z: number; move: number; shape: number[][] }
export const summaries: Summary[] = companies.map(c => {
  const q = c.quarters, z = score(q[q.length - 1])
  return { ticker: c.ticker, name: c.name, sector: c.sector, end: q[q.length - 1].end, z, move: z - score(q[q.length - 2]), shape: q.slice(-5).map(shapeOf) }
})
export function shapeOf(f: Figures) { const p = parts(f); return PARTS.map(x => +p[x.key].toFixed(3)) }
