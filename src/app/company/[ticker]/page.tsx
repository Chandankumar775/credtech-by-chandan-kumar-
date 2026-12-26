import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { built, companies, summaries } from '../../../lib/data'
import { num, ZONES } from '../../../lib/text'
import { zone } from '../../../model/score'
import { Foot, Top } from '../../../ui/bits'
import { Workbench } from '../../../ui/Workbench'

type P = { params: Promise<{ ticker: string }> }
export const dynamicParams = false
export const generateStaticParams = () => companies.map(c => ({ ticker: c.ticker.toLowerCase() }))
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = (await params).ticker, s = summaries.find(x => x.ticker.toLowerCase() === t)
  return s ? { title: `${s.name} ${num(s.z)}`, description: `${s.name} scores ${num(s.z)} (${ZONES[zone(s.z)].toLowerCase()}), calculated from its SEC filings.` } : {}
}
export default async function Page({ params }: P) {
  const t = (await params).ticker, c = companies.find(x => x.ticker.toLowerCase() === t)
  if (!c) notFound()
  const others = summaries.filter(x => x.ticker !== c.ticker).map(x => ({ ticker: x.ticker, name: x.name })).sort((a, b) => a.name.localeCompare(b.name))
  return <><Top /><main id="main"><Workbench key={c.ticker} c={c} others={others} /></main><Foot built={built} /></>
}
