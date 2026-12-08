// Long-term capital market assumptions (CMAs): what large asset managers
// project each asset class to return a year over the next 10-15 years.
// Edit this file when a new edition comes out; every figure carries its source.
//
// J.P. Morgan Asset Management, 2027 Long-Term Capital Market Assumptions,
// released October 19, 2026. Annualised, USD, 10-15 year horizon. Only figures
// stated in J.P. Morgan's release and its press coverage are listed here; check
// the full report for the rest.

export const CMA = {
  provider: 'J.P. Morgan Asset Management',
  edition: '2027 Long-Term Capital Market Assumptions',
  released: '2026-10-19',
  horizon: '10–15 years, annualised, USD',
  url: 'https://am.jpmorgan.com/us/en/asset-management/institutional/about-us/media/press-releases/jp-morgan-releases-2027-long-term-capital-market-assumptions/',
  report: 'https://am.jpmorgan.com/content/dam/jpm-am-aem/global/en/insights/portfolio-insights/ltcma/noindex/ltcma-2027-report.pdf',
  rows: [
    { group: 'Equities', name: 'U.S. large cap', ret: 7.5, prior: 6.7 },
    { group: 'Equities', name: 'Global equities', ret: 7.5, prior: 7.0 },
    { group: 'Equities', name: 'Emerging markets', ret: 7.1, prior: null, note: 'Lower than last year' },
    { group: 'Bonds', name: 'Global aggregate bonds', ret: 5.3, prior: null, note: 'Highest in two decades' },
    { group: 'Real assets', name: 'Commodities', ret: 4.8, prior: 4.1 },
    { group: 'Real assets', name: 'Gold', ret: 5.5, prior: 5.5 },
    { group: 'Portfolios', name: '60/40 stocks and bonds', ret: 7.0, prior: 6.4 },
    { group: 'Portfolios', name: '60/40 with 30% in alternatives', ret: 7.5, prior: null },
  ],
}

// Price forecasts for crude and natural gas. CMAs give a return for
// "commodities" as a group, not a price path for WTI, so these come from the
// agencies that publish one. Annual averages. Edit when a new edition comes out.
//
// EIA, Short-Term Energy Outlook, November 2026 (released November 10, 2026).
//   Brent 2026 $97.44 and 2027 $85.78 (raised from $83.74); 2027 quarters
//   $94.90 / $89.00 / $83.03 / $76.94. WTI 2027 $80.54. Henry Hub 2026 $3.37,
//   2027 $2.88. As reported from the release and its coverage; check STEO Table 1.
// World Bank, Commodity Markets Outlook, October 2026 (released October 28, 2026).
//   Brent 2026 $91, 2027 $79; adverse case 2027 $105.
export const FORECASTS = {
  years: [2026, 2027],
  sources: {
    eia: { name: 'EIA', full: 'EIA Short-Term Energy Outlook', edition: 'November 2026', released: '2026-11-10', url: 'https://www.eia.gov/outlooks/steo/' },
    wb: { name: 'World Bank', full: 'World Bank Commodity Markets Outlook', edition: 'October 2026', released: '2026-10-28', url: 'https://www.worldbank.org/en/news/press-release/2026/10/28/commodity-markets-outlook-october-2026' },
  },
  rows: [
    { id: 'wti', fut: 'wti', name: 'WTI Cushing', unit: 'US$/bbl', eia: { 2027: 80.54 } },
    { id: 'brent', name: 'Brent', unit: 'US$/bbl', eia: { 2026: 97.44, 2027: 85.78 }, prior: { eia2027: 83.74 }, wb: { 2026: 91, 2027: 79 }, adverse: { wb2027: 105 } },
    { id: 'henry_hub', fut: 'ng', name: 'Henry Hub', unit: 'US$/MMBtu', eia: { 2026: 3.37, 2027: 2.88 } },
  ],
  path: { name: 'Brent, EIA quarterly path for 2027', unit: 'US$/bbl', q: [['1Q27', 94.9], ['2Q27', 89.0], ['3Q27', 83.03], ['4Q27', 76.94]] },
}
