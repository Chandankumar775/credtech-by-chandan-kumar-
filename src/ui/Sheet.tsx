'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Summary } from '../lib/data'
import { num, signed } from '../lib/text'
import { zone } from '../model/score'
import { ZoneTag } from './bits'
import { drawFlat } from './shape'

const INK = { safe: '#08574b', grey: '#6b5710', distress: '#a3103a' }
function Plate({ c }: { c: Summary }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!, go = () => drawFlat(el, c.shape, INK[zone(c.z)])
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { go(); io.disconnect() } }, { rootMargin: '300px' }), ro = new ResizeObserver(() => { if (el.width !== 300) go() })
    io.observe(el); ro.observe(el); return () => { io.disconnect(); ro.disconnect() }
  }, [c])
  return <canvas ref={ref} aria-hidden="true" />
}
type Sort = 'high' | 'low' | 'move'
export function Sheet({ list }: { list: Summary[] }) {
  const [q, setQ] = useState(''), [sector, setSector] = useState('All'), [sort, setSort] = useState<Sort>('move')
  const sectors = useMemo(() => ['All', ...new Set(list.map(c => c.sector))], [list])
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return list.filter(c => (sector === 'All' || c.sector === sector) && (!s || `${c.name} ${c.ticker}`.toLowerCase().includes(s))).sort((a, b) => (sort === 'high' ? b.z - a.z : sort === 'low' ? a.z - b.z : Math.abs(b.move) - Math.abs(a.move))) }, [list, q, sector, sort])
  return (
    <>
      <div className="filters">
        <label className="field"><span>Find a company</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Name or ticker" /></label>
        <label className="field"><span>Sector</span><select value={sector} onChange={e => setSector(e.target.value)}>{sectors.map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="field"><span>Order</span><select value={sort} onChange={e => setSort(e.target.value as Sort)}><option value="move">Biggest move</option><option value="low">Lowest score</option><option value="high">Highest score</option></select></label>
        <p className="count" role="status">{shown.length} of {list.length} companies</p>
      </div>
      {shown.length ? <ul className="sheet">{shown.map(c => (
        <li key={c.ticker}><Link href={`/company/${c.ticker.toLowerCase()}`}>
          <Plate c={c} />
          <span className="nm">{c.name}</span><b className="z">{num(c.z)}</b>
          <ZoneTag z={c.z} /><span className={`mv ${c.move < 0 ? 'down' : 'up'}`}>{signed(c.move)}<span className="sr"> since the previous quarter</span></span>
        </Link></li>))}</ul>
        : <p className="none">No company matches. <button type="button" className="textual" onClick={() => { setQ(''); setSector('All') }}>Show all companies</button></p>}
    </>
  )
}
