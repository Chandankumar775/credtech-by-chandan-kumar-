import Link from 'next/link'
import { zone } from '../model/score'
import { ZONES } from '../lib/text'

export function ZoneTag({ z }: { z: number }) { const k = zone(z); return <span className={`zone ${k}`}><i aria-hidden="true" />{ZONES[k]}</span> }
export function Top() {
  return (
    <header className="top">
      <Link href="/" className="brand"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.5">{[0, 30, 60, 90, 120, 150].map(r => <ellipse key={r} cx="16" cy="16" rx="14" ry="6" transform={`rotate(${r} 16 16)`} />)}</g></svg>CreditClarity</Link>
      <nav aria-label="Main"><Link href="/#companies">Companies</Link><Link href="/method">Method</Link></nav>
    </header>
  )
}
export function Foot({ built }: { built: string }) {
  return <footer className="foot"><p>Figures from SEC EDGAR, collected {built}. Student project. Not a credit rating or investment advice.</p><a href="https://github.com/chandan-kumar-git/creditclarity">Source code</a></footer>
}
