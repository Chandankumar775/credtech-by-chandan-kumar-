import Link from 'next/link'
import { built, companies, shapeOf, summaries } from '../lib/data'
import { explain, month, num, signed } from '../lib/text'
import { Foot, Top, ZoneTag } from '../ui/bits'
import { Rosette } from '../ui/Rosette'
import { Sheet } from '../ui/Sheet'

export default function Home() {
  const s = [...summaries].sort((a, b) => Math.abs(b.move) - Math.abs(a.move))[0], c = companies.find(x => x.ticker === s.ticker)!, q = c.quarters, n = q.length - 1
  return (
    <>
      <Top />
      <main id="main">
        <section className="hero">
          <div className="hero-copy">
            <h1>Credit scores that show their working</h1>
            <p className="lede">{companies.length} large US companies, scored from their own filings with a published formula. Every change traces back to a line in the accounts.</p>
            <div className="acts"><a className="go" href="#companies">Browse companies</a><Link className="quiet" href="/method">Read the method</Link></div>
          </div>
          <Rosette shape={q.map(shapeOf)} sel={n} label={`${c.name}: score ${num(s.z)}, ${signed(s.move)} in one quarter`} />
          <div className="mover">
            <h2>Biggest move in the latest filings: <Link href={`/company/${c.ticker.toLowerCase()}`}>{c.name}</Link></h2>
            <p className="big small"><b>{num(s.z)}</b><span className="delta">{signed(s.move)}</span><ZoneTag z={s.z} /></p>
            <p>{explain(q[n - 1], q[n])}</p>
            <p className="dim">{month(q[n - 1].end)} to {month(q[n].end)}. Each ring is a quarter, each petal one part of the score.</p>
          </div>
        </section>
        <section className="paper index" id="companies"><h2>The whole sheet</h2><Sheet list={summaries} /></section>
      </main>
      <Foot built={built} />
    </>
  )
}
