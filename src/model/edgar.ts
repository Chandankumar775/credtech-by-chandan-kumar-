import type { Figures } from './score.ts'

export interface Fact { start?: string; end: string; val: number; accn: string; form: string; filed: string }
type Gaap = Record<string, { units: { USD?: Fact[] } }>
export interface Quarter extends Figures { end: string; filed: string; accn: string; form: string; ebitBasis: 'operating' | 'pretax+interest' | 'pretax' }

const DAY = 864e5
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)
const periodic = (f: Fact) => /^10-[KQ]/.test(f.form)

/** Latest filed value for each balance date. */
function instants(g: Gaap, tags: string[]) {
  const m = new Map<string, Fact>()
  for (const t of [...tags].reverse()) for (const f of g[t]?.units.USD ?? []) if (!f.start && periodic(f)) { const o = m.get(f.end); if (!o || f.filed >= o.filed) m.set(f.end, f) }
  return m
}
/** Trailing twelve months ending on a date: the full year, or last year + this year so far - the same stretch last year. */
export function trailing(facts: Fact[], end: string): number | null {
  const m = new Map<string, Fact>()
  for (const f of facts) if (f.start && periodic(f)) { const k = `${f.start}|${f.end}`, o = m.get(k); if (!o || f.filed >= o.filed) m.set(k, f) }
  const all = [...m.values()], len = (f: Fact) => days(f.start!, f.end)
  const full = all.find(f => f.end === end && len(f) >= 350 && len(f) <= 380)
  if (full) return full.val
  for (const now of all.filter(f => f.end === end && len(f) < 350).sort((a, b) => len(b) - len(a))) {
    const year = all.find(f => len(f) >= 350 && len(f) <= 380 && Math.abs(days(f.end, now.start!)) <= 4)
    const prior = all.find(f => Math.abs(days(f.end, now.end) - 365) <= 8 && Math.abs(len(f) - len(now)) <= 8)
    if (year && prior) return year.val + now.val - prior.val
  }
  // Or four separate quarters in a row.
  let at = end, sum = 0
  for (let i = 0; i < 4; i++) {
    const q = all.find(f => Math.abs(days(f.end, at)) <= 4 && len(f) >= 80 && len(f) <= 100)
    if (!q) return null
    sum += q.val; at = new Date(Date.parse(q.start!) - DAY).toISOString().slice(0, 10)
  }
  return sum
}
const PRETAX = ['IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments']
const INTEREST = ['InterestExpense', 'InterestExpenseNonoperating', 'InterestAndDebtExpense', 'InterestExpenseDebt']

export function quarters(g: Gaap, since = '2015-01-01'): Quarter[] {
  const A = instants(g, ['Assets']), CA = instants(g, ['AssetsCurrent']), CL = instants(g, ['LiabilitiesCurrent']), L = instants(g, ['Liabilities'])
  const RE = instants(g, ['RetainedEarningsAccumulatedDeficit'])
  const EQ = instants(g, ['StockholdersEquity', 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest']), EQ_ALL = instants(g, ['StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest', 'StockholdersEquity'])
  const ttm = (tags: string[], end: string) => { for (const t of tags) { const v = trailing(g[t]?.units.USD ?? [], end); if (v !== null) return v } return null }
  // One basis per company, so history is never a mix of two definitions.
  const ends = [...A.keys()].filter(e => e >= since).sort()
  const have = (tags: string[]) => ends.filter(e => ttm(tags, e) !== null), recent = ends.slice(-6)
  const usable = (tags: string[]) => recent.filter(e => ttm(tags, e) !== null).length >= 4 && have(tags).length >= 8
  const basis: Quarter['ebitBasis'] | null = usable(['OperatingIncomeLoss']) ? 'operating' : usable(PRETAX) ? (usable(INTEREST) ? 'pretax+interest' : 'pretax') : null
  if (!basis) return []
  return ends.flatMap(end => {
    const a = A.get(end), ca = CA.get(end), cl = CL.get(end), re = RE.get(end), eq = EQ.get(end), eqAll = EQ_ALL.get(end)
    if (!a || !ca || !cl || !re || !eq || !eqAll) return []
    const pre = basis === 'operating' ? 0 : ttm(PRETAX, end), int = basis === 'pretax+interest' ? ttm(INTEREST, end) : 0
    const ebit = basis === 'operating' ? ttm(['OperatingIncomeLoss'], end) : pre === null || int === null ? null : pre + int
    if (ebit === null) return []
    const liabilities = L.get(end)?.val ?? a.val - eqAll.val
    if (!(liabilities > 0) || !(a.val > 0)) return []
    return [{ end, filed: a.filed, accn: a.accn, form: a.form, assets: a.val, currentAssets: ca.val, currentLiabilities: cl.val, liabilities, retained: re.val, equity: eq.val, ebit, ebitBasis: basis }]
  })
}
/** 8-K item numbers that say something about credit. Anything else is ignored. */
export const ITEMS = ['1.01', '1.02', '1.03', '2.01', '2.02', '2.03', '2.04', '2.05', '2.06', '3.01', '4.01', '4.02', '5.02'] as const
