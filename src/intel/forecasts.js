// Price forecasts for crude and natural gas. Capital-market return assumptions give a return for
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
