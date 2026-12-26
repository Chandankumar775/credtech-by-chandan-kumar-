<div align="center">

<img src="docs/screenshots/home.webp" alt="CreditClarity: Costco's score drawn as a 3D banknote engraving" width="100%">

# CreditClarity

**Credit scores that show their working: 39 large US companies, scored from their own SEC filings with a published formula.**

[Live site](https://creditclarity-ai.vercel.app)

</div>

## What it does

- Scores each company with the **Altman Z″-score** for up to 32 quarters.
- Shows **why a score changed**. The change is split into four parts that add up exactly to the total, each tied to figures in the filing.
- Draws the four parts as a **3D engraving**. Each ring is a quarter and each petal is one part. Scrub the timeline to move through it.
- **What if:** change earnings, debt or payouts and see the score respond.
- Lists the company's own 8-K notices from the same period, with links to sec.gov.

<img src="docs/screenshots/dashboard.webp" alt="American Airlines in early 2021, with the timeline moved back" width="100%">

## The formula

```
Z″ = 6.56 × (current assets − current liabilities) / total assets
   + 3.26 × retained earnings / total assets
   + 6.72 × earnings before interest and tax / total assets
   + 1.05 × book equity / total liabilities
```

Above 2.6 is the safe zone and below 1.1 is the distress zone.

## Limits

- It is not a credit rating or investment advice.
- Dividends and buybacks lower book equity, so some healthy companies score low.
- Banks and insurers are left out because the formula does not fit their balance sheets.
- Where a company does not tag operating income, income before tax plus interest is used. Nike and GE do not tag interest consistently, so theirs is income before tax.
- The data is a snapshot. It changes when the build script below is run and the result is deployed.

## Run it

```bash
npm install
npm run dev      # http://localhost:9002
npm test
npm run data     # refresh src/data/companies.json from SEC EDGAR (no key needed)
```

```
src/model    the formula and the reading of SEC figures
scripts      the data build
src/ui       the 3D engraving (three.js), timeline and tables
```
