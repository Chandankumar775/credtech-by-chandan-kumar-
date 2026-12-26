import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/mona-sans/wdth.css'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://creditclarity-ai.vercel.app'),
  title: { default: 'CreditClarity: credit scores that show their working', template: '%s | CreditClarity' },
  description: 'Credit health of 39 large US companies, calculated from their own SEC filings with a published formula. See which part of the balance sheet moved the score.',
  openGraph: { images: ['/og.jpg'], type: 'website' }, twitter: { card: 'summary_large_image' },
}
export const viewport: Viewport = { themeColor: '#04332c' }
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body><a className="skip" href="#main">Skip to content</a>{children}</body></html> }
