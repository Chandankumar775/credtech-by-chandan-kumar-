import type { Metadata } from 'next'
import { built, companies } from '../../lib/data'
import { HOW, NAMES } from '../../lib/text'
import { DISTRESS, PARTS, SAFE } from '../../model/score'
import { Foot, Top } from '../../ui/bits'

export const metadata: Metadata = { title: 'Method' }
export default function Method() {
  return (
    <>
      <Top />
      <main id="main">
        <section className="mast"><h1>One formula, four parts</h1><p>CreditClarity uses the Z″-score, a version of Edward Altman’s bankruptcy model that works on book values and is not limited to manufacturers.</p></section>
        <div className="paper method">
          <section><h2>The sum</h2><ul className="formula">{PARTS.map(p => <li key={p.key}><b>{p.weight}</b><div><h3>{NAMES[p.key]}</h3><p>{HOW[p.key]}</p></div></li>)}</ul>
            <p>Each ratio is multiplied by its weight, and the four results are added. Above {SAFE} is the safe zone, below {DISTRESS} is the distress zone, and between them is the grey zone. The weights and limits are Altman’s, not ours.</p></section>
          <section><h2>Where the numbers come from</h2><p>Quarterly and annual reports that {companies.length} companies filed with the US Securities and Exchange Commission, read from its public data service on {built}. When a company later restates a figure, the restated one is used. Earnings cover the twelve months up to each balance sheet.</p><p>Notices come from 8-K filings. They are shown for context and do not change the score.</p></section>
          <section><h2>What it cannot tell you</h2><ul className="plain">
            <li>It is not a credit rating. Rating agencies also weigh cash flow, market position, debt terms and management.</li>
            <li>Buybacks and dividends reduce book equity. Healthy companies that return a lot of cash can land in the grey or distress zone.</li>
            <li>Airlines, retailers and carmakers’ finance arms run on thin working capital, so compare companies within a sector.</li>
            <li>Banks and insurers are left out, because their balance sheets do not fit the formula.</li>
            <li>Filings look backwards. News since the last report is not in the score.</li></ul></section>
        </div>
      </main>
      <Foot built={built} />
    </>
  )
}
