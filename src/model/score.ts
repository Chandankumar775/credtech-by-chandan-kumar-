/** Altman's Z''-score for non-manufacturers and general use (book-value version). */
export const PARTS = [
  { key: 'liquidity', weight: 6.56 },
  { key: 'retained', weight: 3.26 },
  { key: 'earnings', weight: 6.72 },
  { key: 'equity', weight: 1.05 },
] as const
export type PartKey = (typeof PARTS)[number]['key']
export const SAFE = 2.6, DISTRESS = 1.1
export type Zone = 'safe' | 'grey' | 'distress'

export interface Figures {
  assets: number; currentAssets: number; currentLiabilities: number; liabilities: number
  retained: number; equity: number
  /** Earnings before interest and tax over the last twelve months. */
  ebit: number
}
export type Ratios = Record<PartKey, number>
export const ratios = (f: Figures): Ratios => ({
  liquidity: (f.currentAssets - f.currentLiabilities) / f.assets,
  retained: f.retained / f.assets,
  earnings: f.ebit / f.assets,
  equity: f.equity / f.liabilities,
})
export function parts(f: Figures): Ratios {
  const r = ratios(f)
  return Object.fromEntries(PARTS.map(p => [p.key, p.weight * r[p.key]])) as Ratios
}
export const score = (f: Figures) => PARTS.reduce((n, p) => n + parts(f)[p.key], 0)
export const zone = (z: number): Zone => (z > SAFE ? 'safe' : z >= DISTRESS ? 'grey' : 'distress')
/** How much each part moved the score between two dates. The four changes add up exactly to the total. */
export function change(from: Figures, to: Figures): Ratios {
  const a = parts(from), b = parts(to)
  return Object.fromEntries(PARTS.map(p => [p.key, b[p.key] - a[p.key]])) as Ratios
}
