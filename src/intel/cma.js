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
