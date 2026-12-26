import { describe, expect, it } from 'vitest'
import { change, PARTS, score, zone, type Figures } from '../src/model/score'
import { trailing, type Fact } from '../src/model/edgar'
const f: Figures = { assets: 1000, currentAssets: 400, currentLiabilities: 200, liabilities: 500, retained: 300, equity: 500, ebit: 100 }
const fact = (start: string, end: string, val: number, filed = end): Fact => ({ start, end, val, filed, accn: '', form: '10-Q' })
describe('score', () => {
  it('matches the formula worked by hand', () => expect(score(f)).toBeCloseTo(6.56 * 0.2 + 3.26 * 0.3 + 6.72 * 0.1 + 1.05 * 1, 10))
  it('splits every change exactly', () => { const g = { ...f, ebit: -50, currentAssets: 250, equity: 380, liabilities: 620 }, c = change(f, g); expect(PARTS.reduce((n, p) => n + c[p.key], 0)).toBeCloseTo(score(g) - score(f), 10) })
  it('uses the published cut-offs', () => { expect(zone(2.61)).toBe('safe'); expect(zone(2.6)).toBe('grey'); expect(zone(1.1)).toBe('grey'); expect(zone(1.09)).toBe('distress') })
})
describe('trailing twelve months', () => {
  it('uses the full year when there is one', () => expect(trailing([fact('2024-01-01', '2024-12-31', 40)], '2024-12-31')).toBe(40))
  it('rolls forward from the last full year', () => expect(trailing([fact('2024-01-01', '2024-12-31', 40), fact('2025-01-01', '2025-06-30', 25), fact('2024-01-01', '2024-06-30', 18)], '2025-06-30')).toBe(47))
  it('prefers the restated figure', () => expect(trailing([fact('2024-01-01', '2024-12-31', 40, '2025-02-01'), fact('2024-01-01', '2024-12-31', 38, '2026-02-01')], '2024-12-31')).toBe(38))
  it('adds four quarters, and gives up when one is missing', () => {
    const q = [fact('2024-01-01', '2024-03-31', 1), fact('2024-04-01', '2024-06-30', 2), fact('2024-07-01', '2024-09-30', 3), fact('2024-10-01', '2024-12-31', 4)]
    expect(trailing(q, '2024-12-31')).toBe(10); expect(trailing(q.slice(1), '2024-12-31')).toBeNull()
  })
})
