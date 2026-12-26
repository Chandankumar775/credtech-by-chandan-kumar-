import Link from 'next/link'
import { Top } from '../ui/bits'
export default function NotFound() { return <><Top /><main id="main"><section className="mast tall"><h1>No such page</h1><p>That company is not among the ones scored here, or the address has a typo.</p><Link className="go" href="/#companies">Browse companies</Link></section></main></> }
