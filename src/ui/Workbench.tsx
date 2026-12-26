'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Company, Quarter, Summary } from '../lib/data'
import { day, explain, filing, HOW, ITEM, money, month, NAMES, num, signed } from '../lib/text'
import { change, DISTRESS, parts, PARTS, SAFE, score, type Figures } from '../model/score'
import { Rosette } from './Rosette'
import { ZoneTag } from './bits'

const shapeOf = (f: Figures) => { const p = parts(f); return PARTS.map(x => p[x.key]) }
export function Workbench({ c, others }: { c: Company; others: Pick<Summary, 'ticker' | 'name'>[] }) {
  const q = c.quarters, end = q.length - 1
  const [sel, setSel] = useState(end), [span, setSpan] = useState<1 | 4>(1), [what, setWhat] = useState({ ebit: 0, debt: 0, pay: 0 })
  const touched = what.ebit !== 0 || what.debt !== 0 || what.pay !== 0
  const mine = useMemo<Figures>(() => { const l = q[end], d = (what.debt / 100) * l.assets, p = (what.pay / 100) * l.assets; return { assets: l.assets + d - p, currentAssets: l.currentAssets + d - p, currentLiabilities: l.currentLiabilities, liabilities: l.liabilities + d, retained: l.retained - p, equity: l.equity - p, ebit: l.ebit * (1 + what.ebit / 100) } }, [q, end, what])
  const shape = useMemo(() => q.map((x, i) => shapeOf(i === end && touched ? mine : x)), [q, end, mine, touched])
  const now: Figures = sel === end && touched ? mine : q[sel], z = score(now), p = parts(now), from = Math.max(0, sel - span), ch = change(q[from], q[sel])
  const near = c.events.filter(e => e.date <= addDays(q[sel].filed, 1) && e.date > (sel ? q[sel - 1].filed : addDays(q[sel].filed, -92)))
  const set = (k: keyof typeof what) => (v: number) => { setWhat(w => ({ ...w, [k]: v })); setSel(end) }
  const biggest = Math.max(0.2, ...PARTS.map(x => Math.abs(ch[x.key])))
  return (
    <>
      <section className="bench">
        <div className="bench-id">
          <h1>{c.name}</h1>
          <p className="sub">{c.ticker}, {c.sector.toLowerCase()}</p>
          <p className="big"><b>{num(z)}</b><ZoneTag z={z} /></p>
          <p className="asof" role="status">{sel === end && touched ? 'Your what-if, not a filing' : `Balance sheet of ${day(q[sel].end)}`}</p>
          {z <= SAFE && <p className="care">A low score is not a forecast. Dividends and buybacks also pull it down.</p>}
          <label className="jump"><span>Switch company</span><select value="" onChange={e => { if (e.target.value) location.href = `/company/${e.target.value}` }}><option value="">Choose…</option>{others.map(o => <option key={o.ticker} value={o.ticker.toLowerCase()}>{o.name}</option>)}</select></label>
        </div>
        <Rosette shape={shape} sel={sel} label={`${c.name}, ${month(q[sel].end)}: score ${num(z)}. ${PARTS.map(x => `${NAMES[x.key]} ${signed(p[x.key])}`).join(', ')}.`} tags={PARTS.map(x => ({ name: NAMES[x.key], value: signed(p[x.key]) }))} />
        <div className="time"><History q={q} sel={sel} onSel={setSel} /></div>
      </section>
      <div className="paper">
        <section className="why">
          <div>
            <h2>Why it changed</h2>
            <div className="seg" role="group" aria-label="Compare with"><button type="button" aria-pressed={span === 1} onClick={() => setSpan(1)}>Previous quarter</button><button type="button" aria-pressed={span === 4} onClick={() => setSpan(4)}>Four quarters earlier</button></div>
            {sel === 0 ? <p className="say">This is the first quarter on record here, so there is nothing earlier to compare.</p> : <p className="say">{explain(q[from], q[sel])}</p>}
            {near.length > 0 && <><h3>Company notices in this period</h3><ul className="events">{near.slice(0, 6).map(e => <li key={e.accn}><time dateTime={e.date}>{day(e.date)}</time><a href={filing(c.cik, e.accn)} rel="noreferrer">{e.items.map(i => ITEM[i]).join('; ')}</a></li>)}</ul></>}
          </div>
          <table className="moves">
            <caption>{month(q[from].end)} to {month(q[sel].end)}: {num(score(q[from]))} to {num(score(q[sel]))}</caption>
            <thead><tr><th scope="col">Part</th><th scope="col" className="r">Was</th><th scope="col" className="r">Now</th><th scope="col">Change</th></tr></thead>
            <tbody>{PARTS.map(x => { const v = ch[x.key], a = parts(q[from])[x.key], b = parts(q[sel])[x.key]; return (
              <tr key={x.key}><th scope="row">{NAMES[x.key]}</th><td className="r">{num(a)}</td><td className="r">{num(b)}</td>
                <td><span className="bar"><i className={v < 0 ? 'down' : 'up'} style={{ width: `${(Math.abs(v) / biggest) * 50}%` }} /></span><span className="amt">{signed(v)}</span></td></tr>) })}</tbody>
            <tfoot><tr><th scope="row">Score</th><td className="r">{num(score(q[from]))}</td><td className="r">{num(score(q[sel]))}</td><td><span className="bar none" /><span className="amt">{signed(score(q[sel]) - score(q[from]))}</span></td></tr></tfoot>
          </table>
        </section>
        <section className="what">
          <div><h2>What if</h2><p>Change the latest quarter and watch the last loop of the engraving move. New debt is held as cash. A payout uses cash and lowers retained earnings.</p>
            <p className="big small"><b>{num(score(mine))}</b><ZoneTag z={score(mine)} /></p>{touched && <button type="button" className="btn" onClick={() => setWhat({ ebit: 0, debt: 0, pay: 0 })}>Reset to the filing</button>}</div>
          <div className="knobs">
            <Knob name="Operating earnings" v={what.ebit} min={-100} max={100} unit="%" note={money(mine.ebit)} on={set('ebit')} />
            <Knob name="New debt" v={what.debt} min={0} max={50} unit="% of assets" note={money((what.debt / 100) * q[end].assets)} on={set('debt')} />
            <Knob name="Payout to shareholders" v={what.pay} min={0} max={30} unit="% of assets" note={money((what.pay / 100) * q[end].assets)} on={set('pay')} />
          </div>
        </section>
        <section className="src">
          <h2>The figures behind it</h2>
          <div className="scroll" tabIndex={0} role="region" aria-label="Figures table"><table>
            <thead><tr><th scope="col">Line in the filing</th><th scope="col" className="r">{month(q[sel].end)}</th>{sel > 0 && <th scope="col" className="r">{month(q[from].end)}</th>}</tr></thead>
            <tbody>{LINES.map(([k, n]) => <tr key={k}><th scope="row">{k === 'ebit' ? (c.basis === 'operating' ? 'Operating income, 12 months' : c.basis === 'pretax' ? 'Income before tax, 12 months' : 'Income before tax plus interest, 12 months') : n}</th><td className="r">{money(q[sel][k])}</td>{sel > 0 && <td className="r">{money(q[from][k])}</td>}</tr>)}</tbody>
          </table></div>
          <p className="fine">From the {q[sel].form} filed {day(q[sel].filed)}. <a href={filing(c.cik, q[sel].accn)} rel="noreferrer">Open the filing at sec.gov</a>{c.basis === 'pretax' && ' This company does not tag its interest cost consistently, so its earnings here are after interest and the score is slightly low.'}</p>
          <dl>{PARTS.map(x => <div key={x.key}><dt>{NAMES[x.key]} <span>× {x.weight}</span></dt><dd>{HOW[x.key]}</dd></div>)}</dl>
          <p className="fine">Buybacks and large dividends lower book equity, so some very profitable companies score low. <Link href="/method">What the score can and cannot tell you</Link></p>
        </section>
      </div>
    </>
  )
}
const LINES: [keyof Figures, string][] = [['assets', 'Total assets'], ['currentAssets', 'Current assets'], ['currentLiabilities', 'Current liabilities'], ['liabilities', 'Total liabilities'], ['retained', 'Retained earnings'], ['equity', 'Shareholders’ equity'], ['ebit', '']]
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
function Knob({ name, v, min, max, unit, note, on }: { name: string; v: number; min: number; max: number; unit: string; note: string; on: (n: number) => void }) {
  return <label className="knob"><span>{name}</span><output>{min < 0 && v > 0 ? '+' : ''}{num(v, 0)}{unit}<em>{note}</em></output><input type="range" min={min} max={max} step={1} value={v} aria-valuetext={`${v}${unit}, ${note}`} style={{ ['--p' as string]: `${((v - min) / (max - min)) * 100}%` }} onChange={e => on(+e.target.value)} /></label>
}
function History({ q, sel, onSel }: { q: Quarter[]; sel: number; onSel: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(900), H = 150, L = 8, R = 8, T = 16, B = 26
  useEffect(() => { const ro = new ResizeObserver(() => setW(box.current?.clientWidth ?? 900)); ro.observe(box.current!); return () => ro.disconnect() }, [])
  const zs = q.map(score), t = q.map(x => Date.parse(x.end)), lo = Math.min(DISTRESS - 0.6, ...zs), hi = Math.max(SAFE + 0.6, ...zs)
  const x = (i: number) => L + ((t[i] - t[0]) / (t[t.length - 1] - t[0])) * (w - L - R), y = (z: number) => T + ((hi - z) / (hi - lo)) * (H - T - B)
  const pick = (cx: number) => { const r = box.current!.getBoundingClientRect(), px = cx - r.left; let b = 0; q.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(b) - px)) b = i }); onSel(b) }
  const years = [...new Set(q.map(a => a.end.slice(0, 4)))].filter((_, i, a) => w > 620 || (a.length - 1 - i) % 2 === 0)
  const firsts = years.map(yr => ({ yr, at: Math.max(16, x(q.findIndex(a => a.end.startsWith(yr)))) })).filter((f, i, a) => i === a.length - 1 || a[i + 1].at - f.at > 44)
  return (
    <div className="hist" ref={box}>
      <svg width={w} height={H} aria-hidden="true" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pick(e.clientX) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'mouse') { if (e.buttons) pick(e.clientX) } }}>
        <rect x="0" width={w} y={y(SAFE)} height={y(DISTRESS) - y(SAFE)} className="band" />
        <text x="4" y={y(SAFE) - 5}>safe above {SAFE}</text><text x="4" y={y(DISTRESS) + 14}>distress below {DISTRESS}</text>
        {firsts.map(f => <text key={f.yr} x={f.at} y={H - 4} textAnchor="middle">{f.yr}</text>)}
        <polyline points={zs.map((z, i) => `${x(i)},${y(z)}`).join(' ')} />
        <line x1={x(sel)} x2={x(sel)} y1={T - 8} y2={H - B + 4} className="cur" /><circle cx={x(sel)} cy={y(zs[sel])} r="6" />
      </svg>
      <input type="range" min={0} max={q.length - 1} value={sel} aria-label="Quarter" aria-valuetext={`${month(q[sel].end)}, score ${num(zs[sel])}`} style={{ ['--p' as string]: `${(sel / (q.length - 1)) * 100}%` }} onChange={e => onSel(+e.target.value)} />
    </div>
  )
}
