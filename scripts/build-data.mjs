// Rebuilds src/data/companies.json from SEC EDGAR. Usage: node scripts/build-data.mjs [cache folder]
import fs from 'node:fs'
import { ITEMS, quarters } from '../src/model/edgar.ts'
import { score } from '../src/model/score.ts'

const cache = process.argv[2]
const LIST = [
  ['AAPL', 320193, 'Apple', 'Technology'], ['MSFT', 789019, 'Microsoft', 'Technology'], ['NVDA', 1045810, 'Nvidia', 'Technology'], ['GOOGL', 1652044, 'Alphabet', 'Technology'], ['META', 1326801, 'Meta', 'Technology'], ['AMD', 2488, 'AMD', 'Technology'], ['INTC', 50863, 'Intel', 'Technology'], ['ORCL', 1341439, 'Oracle', 'Technology'], ['CRM', 1108524, 'Salesforce', 'Technology'], ['IBM', 51143, 'IBM', 'Technology'],
  ['AMZN', 1018724, 'Amazon', 'Retail'], ['WMT', 104169, 'Walmart', 'Retail'], ['COST', 909832, 'Costco', 'Retail'], ['HD', 354950, 'Home Depot', 'Retail'], ['TGT', 27419, 'Target', 'Retail'],
  ['KO', 21344, 'Coca-Cola', 'Consumer'], ['PEP', 77476, 'PepsiCo', 'Consumer'], ['PG', 80424, 'Procter & Gamble', 'Consumer'], ['MCD', 63908, "McDonald's", 'Consumer'], ['SBUX', 829224, 'Starbucks', 'Consumer'], ['NKE', 320187, 'Nike', 'Consumer'],
  ['TSLA', 1318605, 'Tesla', 'Vehicles'], ['F', 37996, 'Ford', 'Vehicles'], ['GM', 1467858, 'General Motors', 'Vehicles'],
  ['BA', 12927, 'Boeing', 'Industry'], ['CAT', 18230, 'Caterpillar', 'Industry'], ['GE', 40545, 'GE Aerospace', 'Industry'], ['CVX', 93410, 'Chevron', 'Industry'],
  ['DAL', 27904, 'Delta', 'Travel'], ['UAL', 100517, 'United Airlines', 'Travel'], ['AAL', 6201, 'American Airlines', 'Travel'], ['CCL', 815097, 'Carnival', 'Travel'],
  ['T', 732717, 'AT&T', 'Media and telecom'], ['VZ', 732712, 'Verizon', 'Media and telecom'], ['CMCSA', 1166691, 'Comcast', 'Media and telecom'], ['DIS', 1744489, 'Disney', 'Media and telecom'], ['NFLX', 1065280, 'Netflix', 'Media and telecom'],
  ['JNJ', 200406, 'Johnson & Johnson', 'Health'], ['PFE', 78003, 'Pfizer', 'Health'],
]
const headers = { 'User-Agent': 'CreditClarity/1.0 (student credit research demo)' }
async function get(url, name) {
  const file = cache && `${cache}/${name}`
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) }).catch(e => ({ ok: false, status: e.name }))
    if (r.ok) { const t = await r.text(); if (file) fs.writeFileSync(file, t); return JSON.parse(t) }
    if (i === 2) throw new Error(`${name}: ${r.status}`)
    await new Promise(s => setTimeout(s, 1500 * (i + 1)))
  }
}
async function company([ticker, cik, name, sector]) {
  const id = String(cik).padStart(10, '0')
  const [facts, subs] = await Promise.all([get(`https://data.sec.gov/api/xbrl/companyfacts/CIK${id}.json`, `${cik}.json`), get(`https://data.sec.gov/submissions/CIK${id}.json`, `sub-${cik}.json`)])
  const q = quarters(facts.facts['us-gaap']).slice(-32), r = subs.filings.recent, M = n => Math.round(n / 1e6)
  const events = r.form.flatMap((f, i) => {
    const items = f === '8-K' ? r.items[i].split(',').filter(x => ITEMS.includes(x)) : []
    return items.length && q.length && r.filingDate[i] >= q[0].end ? [{ date: r.filingDate[i], items, accn: r.accessionNumber[i] }] : []
  }).filter(e => e.items.some(x => x !== '2.02' && x !== '5.02') || e.date > '2025-01-01').slice(0, 60)
  return { ticker, cik, name, sector, basis: q.at(-1)?.ebitBasis, quarters: q.map(x => [x.end, x.filed, x.accn, x.form, M(x.assets), M(x.currentAssets), M(x.currentLiabilities), M(x.liabilities), M(x.retained), M(x.equity), M(x.ebit)]), events, _z: q.map(score) }
}
const out = []
for (let i = 0; i < LIST.length; i += 4) out.push(...await Promise.all([...LIST.slice(i, i + 4).map(company)]), ...(await new Promise(r => setTimeout(() => r([]), cache ? 300 : 1000))))
for (const c of out) {
  if (c.quarters.length < 8) throw new Error(`${c.ticker}: only ${c.quarters.length} quarters`)
  console.log(c.ticker.padEnd(6), String(c.quarters.length).padStart(2), c.quarters.at(-1)[0], c._z.at(-1).toFixed(2).padStart(6), c.basis.padEnd(16), 'events', c.events.length, ' min/max', Math.min(...c._z).toFixed(1), Math.max(...c._z).toFixed(1)); delete c._z
}
fs.writeFileSync('src/data/companies.json', JSON.stringify({ built: new Date().toISOString().slice(0, 10), companies: out }))
