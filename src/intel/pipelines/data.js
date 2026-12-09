// The pipelines a Western Canada desk watches, and the hubs where they meet.
// Routes are simplified: hub ids and [lon, lat] waypoints in order. Capacities are approximate
// nameplate figures from operator and Canada Energy Regulator material; check the operator
// before relying on one. Lines that touch the same hub "connect" there (see connections()).

// kind: crude | gas | dil (diluent and NGL). status: operating | construction
export const KINDS = {
  crude: { label: 'Crude oil', unit: 'kb/d' },
  gas: { label: 'Natural gas', unit: 'Bcf/d' },
  dil: { label: 'Diluent and NGL', unit: 'kb/d' },
}

// role: what kind of place it is. tier 1 is always labelled; tier 2 once you zoom in.
export const HUBS = [
  // —— Alberta oil ——
  { id: 'ftmac', name: 'Fort McMurray', lon: -111.38, lat: 56.73, role: 'supply', tier: 1, about: 'The Athabasca oil sands: mines and in-situ (SAGD) projects. Bitumen leaves blended with diluent, or upgraded to synthetic crude (SCO).' },
  { id: 'coldlake', name: 'Cold Lake', lon: -110.2, lat: 54.45, role: 'supply', tier: 2, about: 'Cold Lake oil sands: in-situ heavy oil. The source of Cold Lake Blend (CLB), one of the main heavy grades.' },
  { id: 'edm', name: 'Edmonton', lon: -113.37, lat: 53.55, role: 'hub', tier: 1, price: 'Edmonton Mixed Sweet (MSW), SCO, C5+ condensate', about: 'Western Canada\'s light-oil and condensate hub: terminals at Sherwood Park and Strathcona, three refineries, the start of the Enbridge Mainline and Trans Mountain. Condensate arrives here to be blended into bitumen.' },
  { id: 'ftsask', name: 'Fort Saskatchewan', lon: -113.21, lat: 53.71, role: 'hub', tier: 2, price: 'Edmonton propane, butane, ethane', about: 'The NGL and petrochemical hub north-east of Edmonton: fractionators, salt-cavern storage, the Redwater and Heartland complexes.' },
  { id: 'hardisty', name: 'Hardisty', lon: -111.3, lat: 52.67, role: 'hub', tier: 1, price: 'WCS Hardisty', series: 'wcs', about: 'The heavy-oil hub and the pricing point for Western Canadian Select. Tens of millions of barrels of tank storage; Keystone and Express start here and the Mainline passes through.' },
  { id: 'kerrobert', name: 'Kerrobert', lon: -109.13, lat: 51.92, role: 'hub', tier: 2, about: 'Mainline terminal in west-central Saskatchewan; heavy oil from Saskatchewan joins here.' },
  { id: 'regina', name: 'Regina', lon: -104.6, lat: 50.45, role: 'hub', tier: 2, about: 'Mainline terminal; the Co-op refinery. Keystone runs east of here on its way to Manitoba.' },
  { id: 'cromer', name: 'Cromer', lon: -101.24, lat: 49.73, role: 'hub', tier: 2, about: 'Mainline terminal in south-west Manitoba where Bakken and Saskatchewan light oil enters.' },
  // —— border crossings ——
  { id: 'gretna', name: 'Gretna / Neche', lon: -97.56, lat: 49.0, role: 'border', tier: 2, about: 'Where the Enbridge Mainline crosses into North Dakota and becomes the Lakehead system.' },
  { id: 'haskett', name: 'Haskett', lon: -97.95, lat: 49.0, role: 'border', tier: 2, about: 'Keystone\'s border crossing, Manitoba to North Dakota.' },
  { id: 'wildhorse', name: 'Wild Horse', lon: -110.23, lat: 49.0, role: 'border', tier: 2, about: 'Express pipeline\'s crossing, Alberta to Montana.' },
  { id: 'sumas', name: 'Sumas / Huntingdon', lon: -122.26, lat: 49.0, role: 'border', tier: 1, price: 'Sumas gas', about: 'Westcoast\'s T-South ends here and gas crosses into Washington on Northwest Pipeline; Trans Mountain\'s Puget Sound line also branches south here. Sumas is the Pacific Northwest gas price.' },
  { id: 'kingsgate', name: 'Kingsgate', lon: -116.18, lat: 49.0, role: 'border', tier: 2, about: 'Foothills (BC) hands Alberta gas to Gas Transmission Northwest for the US Northwest and California.' },
  { id: 'monchy', name: 'Monchy', lon: -107.81, lat: 49.0, role: 'border', tier: 2, about: 'Foothills (Saskatchewan) hands Alberta gas to Northern Border for the US Midwest.' },
  { id: 'emerson', name: 'Emerson', lon: -97.21, lat: 49.0, role: 'border', tier: 2, about: 'TC Mainline gas exits to Great Lakes Gas Transmission and Viking here, for Minnesota, Wisconsin and Michigan.' },
  { id: 'elmore', name: 'Elmore', lon: -101.6, lat: 49.0, role: 'border', tier: 2, about: 'Alliance crosses from Saskatchewan into North Dakota.' },
  // —— Alberta and BC gas ——
  { id: 'montney', name: 'Montney (NE BC)', lon: -120.6, lat: 56.1, role: 'supply', tier: 1, about: 'The Montney: liquids-rich gas across north-east BC and north-west Alberta, the main source of Canadian gas growth and of the gas for LNG Canada.' },
  { id: 'station2', name: 'Station 2', lon: -121.4, lat: 55.68, role: 'hub', tier: 1, price: 'Station 2 gas', about: 'Westcoast\'s compressor station near Chetwynd and the BC gas price. Often well below AECO when T-South is full or under maintenance.' },
  { id: 'aeco', name: 'AECO / NIT', lon: -111.17, lat: 50.2, role: 'hub', tier: 1, price: 'AECO-C (NGTL Interconnect, NIT)', series: 'ab_gas', about: 'Alberta\'s gas price. NIT is a notional point: gas anywhere on the NGTL system trades there. AECO-C is the storage hub at Suffield it is named after.' },
  { id: 'empress', name: 'Empress', lon: -110.0, lat: 50.95, role: 'border', tier: 1, about: 'Where NGTL hands gas to the TC Canadian Mainline at the Saskatchewan border; straddle plants here strip ethane and NGLs from gas leaving Alberta.' },
  { id: 'crowsnest', name: 'Alberta–BC border', lon: -114.7, lat: 49.62, role: 'border', tier: 2, about: 'NGTL\'s exit to Foothills (BC) toward Kingsgate.' },
  { id: 'kitimat', name: 'Kitimat (LNG Canada)', lon: -128.65, lat: 54.05, role: 'export', tier: 1, about: 'LNG Canada: 14 Mt/a in two trains, Canada\'s first large LNG export plant, shipping since mid-2025 on gas from Coastal GasLink. Cedar LNG is being built nearby.' },
  { id: 'woodfibre', name: 'Woodfibre LNG', lon: -123.25, lat: 49.67, role: 'export', tier: 2, about: 'A 2.1 Mt/a LNG plant under construction near Squamish, fed from the Westcoast system.' },
  { id: 'westridge', name: 'Westridge (Burnaby)', lon: -122.95, lat: 49.29, role: 'export', tier: 1, about: 'Trans Mountain\'s marine terminal. Aframax tankers load Canadian crude for Asia and the US West Coast: the only route for Canadian crude to tidewater on the Pacific.' },
  // —— US Midwest and Gulf ——
  { id: 'clearbrook', name: 'Clearbrook', lon: -95.43, lat: 47.69, role: 'hub', tier: 2, about: 'Lakehead terminal in Minnesota; deliveries to Minnesota refiners.' },
  { id: 'superior', name: 'Superior', lon: -92.1, lat: 46.72, role: 'hub', tier: 1, about: 'Enbridge\'s Superior, Wisconsin terminal: the Mainline splits here, Line 5 east across Michigan and Lines 61 and 14 south to Chicago.' },
  { id: 'chicago', name: 'Chicago / Flanagan', lon: -88.1, lat: 41.4, role: 'market', tier: 1, price: 'Chicago citygate gas', about: 'The Midwest market: Joliet, Whiting and Flanagan for crude; Chicago citygates for gas. Alliance, Northern Border and Vector meet here. Flanagan South starts at Pontiac.' },
  { id: 'griffith', name: 'Griffith', lon: -87.42, lat: 41.53, role: 'hub', tier: 2, about: 'Lakehead terminal in Indiana near BP Whiting; Line 78 leaves for Sarnia.' },
  { id: 'patoka', name: 'Patoka / Wood River', lon: -89.6, lat: 38.8, role: 'market', tier: 1, about: 'Southern Illinois crude hub: Wood River refinery and Patoka storage. Keystone and Platte deliver here.' },
  { id: 'steele', name: 'Steele City', lon: -97.03, lat: 40.0, role: 'hub', tier: 2, about: 'Keystone\'s junction in Nebraska: one leg east to Patoka, one south to Cushing.' },
  { id: 'casper', name: 'Casper', lon: -106.3, lat: 42.85, role: 'hub', tier: 2, about: 'Express hands to Platte in Wyoming for Midwest refiners.' },
  { id: 'cushing', name: 'Cushing', lon: -96.77, lat: 35.98, role: 'market', tier: 1, price: 'WTI', series: 'wti_f1', about: 'The delivery point of the NYMEX WTI contract and the largest US crude storage hub. Canadian heavy reaches it on Keystone and Flanagan South.' },
  { id: 'houston', name: 'Houston', lon: -95.2, lat: 29.73, role: 'market', tier: 1, price: 'WCS Houston, MEH', about: 'Gulf Coast refining and export. WCS Houston is the Gulf price of Canadian heavy; complex coking refineries here are its biggest buyers.' },
  { id: 'nederland', name: 'Nederland / Port Arthur', lon: -93.99, lat: 29.97, role: 'market', tier: 2, about: 'Keystone\'s Gulf terminus and the Port Arthur refining complex, among the largest heavy-crude buyers.' },
  { id: 'freeport', name: 'Freeport / Jones Creek', lon: -95.37, lat: 29.0, role: 'market', tier: 2, about: 'Seaway\'s Gulf Coast terminal.' },
  // —— Great Lakes and the east ——
  { id: 'sarnia', name: 'Sarnia', lon: -82.4, lat: 42.97, role: 'market', tier: 1, about: 'Ontario\'s refining and petrochemical centre. Lines 5 and 78 arrive from the US; Line 9 leaves for Montreal.' },
  { id: 'dawn', name: 'Dawn', lon: -82.32, lat: 42.68, role: 'hub', tier: 1, price: 'Dawn gas', about: 'Enbridge Gas\'s Dawn storage hub in south-west Ontario, one of the largest in North America and the Ontario gas price.' },
  { id: 'parkway', name: 'Parkway', lon: -79.8, lat: 43.43, role: 'hub', tier: 2, about: 'Compressor and interconnect near Toronto where Dawn gas meets the TC Mainline.' },
  { id: 'northbay', name: 'North Bay', lon: -79.46, lat: 46.31, role: 'hub', tier: 2, about: 'TC Mainline junction: one leg south to Toronto, one east to Ottawa and Montreal.' },
  { id: 'montreal', name: 'Montreal', lon: -73.55, lat: 45.6, role: 'market', tier: 1, about: 'Quebec refining (Suncor Montreal, Valero Lévis by tanker). Line 9 brings western crude east; the TC Mainline brings gas.' },
  { id: 'iroquois', name: 'Iroquois', lon: -75.3, lat: 44.85, role: 'border', tier: 2, about: 'TC Mainline gas crosses into New York on the Iroquois system.' },
  { id: 'winnipeg', name: 'Winnipeg', lon: -97.1, lat: 49.9, role: 'hub', tier: 2, about: 'TC Mainline compression; the line turns east toward Thunder Bay.' },
  { id: 'malin', name: 'Malin', lon: -121.4, lat: 42.0, role: 'market', tier: 2, price: 'Malin gas', about: 'Oregon–California border: GTN delivers Canadian gas toward California.' },
]

// path: hub ids and [lon, lat] waypoints in order. cap: size in the line's unit, for line width.
// off: a sideways nudge in map units where two lines share a corridor.
export const PIPES = [
  // —— crude ——
  {
    id: 'mainline', name: 'Enbridge Mainline', short: 'Mainline', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Every grade: light, synthetic, heavy (WCS, Cold Lake), and NGL on Line 1', cap: 3000, capacity: 'about 3.0 million b/d', km: 'about 2,900 km to Superior', since: 1950,
    path: ['edm', [-112.6, 53.0], 'hardisty', 'kerrobert', 'regina', 'cromer', 'gretna', 'clearbrook', 'superior'],
    desk: ['Canada\'s largest crude export system: the biggest single outlet for western barrels.', 'Run as a common carrier: when shippers nominate more than fits, every shipper is cut back pro rata. That is apportionment, and Enbridge publishes the percentage each month. High apportionment means barrels stuck in Alberta and a wider WCS discount.', 'Tolls set under the Mainline tolling settlement; a long-term contracting fight has gone on since 2019.'],
    series: ['wcs_wti'],
  },
  {
    id: 'lakehead-south', name: 'Enbridge Lines 61 and 14 (Superior to Chicago)', short: 'Lines 61/14', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Heavy and light crude', cap: 1300, capacity: 'about 1.3 million b/d combined', km: 'about 750 km',
    path: ['superior', [-89.9, 44.6], [-88.9, 42.8], 'chicago'],
    desk: ['Takes Mainline crude south from Superior to the Chicago refiners and to Flanagan, where Flanagan South starts for Cushing.'],
  },
  {
    id: 'line5', name: 'Enbridge Line 5', short: 'Line 5', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Light crude and NGL (propane, butane)', cap: 540, capacity: 'about 540,000 b/d', km: 'about 1,040 km',
    path: ['superior', [-88.3, 46.3], [-86.0, 46.0], [-84.75, 45.8], [-84.2, 44.5], [-83.4, 43.4], 'sarnia'],
    desk: ['Crosses the Straits of Mackinac. Michigan has tried to close it; Enbridge plans a tunnel under the Straits. A shutdown would cut light crude and propane to Ontario, Quebec and Michigan.'],
  },
  {
    id: 'line78', name: 'Enbridge Line 78', short: 'Line 78', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Light and heavy crude', cap: 570, capacity: 'about 570,000 b/d', km: 'about 470 km',
    path: ['griffith', [-85.9, 42.0], [-84.3, 42.4], 'sarnia'], off: 0,
    desk: ['The southern route from Chicago to Sarnia: Ontario refiners\' main supply besides Line 5.'],
  },
  {
    id: 'line9', name: 'Enbridge Line 9', short: 'Line 9', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Light crude, some heavy', cap: 300, capacity: 'about 300,000 b/d', km: 'about 830 km',
    path: ['sarnia', [-80.1, 43.3], [-79.3, 43.75], [-76.5, 44.25], 'montreal'],
    desk: ['Reversed in 2015 to carry western and US crude east to the Montreal and Lévis refineries, displacing imported crude.'],
  },
  {
    id: 'tmx', name: 'Trans Mountain (with the expansion)', short: 'Trans Mountain', operator: 'Trans Mountain Corp. (federal Crown)', kind: 'crude', status: 'operating',
    carries: 'Heavy crude (dilbit, WCS-type), light crude and refined products', cap: 890, capacity: 'about 890,000 b/d since May 2024 (was 300,000)', km: 'about 1,150 km',
    path: ['edm', [-115.6, 53.55], [-117.58, 53.4], [-118.08, 52.88], [-118.46, 52.89], [-119.26, 52.83], [-119.3, 52.1], [-120.33, 50.67], [-121.0, 49.9], [-121.44, 49.38], [-122.26, 49.05], 'westridge'],
    desk: ['Canada\'s only crude line to the Pacific. The expansion tripled it and gave Canadian heavy a route to Asia and California, narrowing the WCS discount when it opened.', 'Tanker loadings at Westridge are the number to watch: Chinese buyers have taken a large share.', 'Owned by the federal government, which plans to sell it. Tolls for the expansion are contested before the CER.'],
    series: ['wcs_wti'],
  },
  {
    id: 'puget', name: 'Trans Mountain Puget Sound', short: 'Puget Sound line', operator: 'Trans Mountain Corp.', kind: 'crude', status: 'operating',
    carries: 'Crude to Washington refineries', cap: 180, capacity: 'about 180,000 b/d', km: 'about 110 km',
    path: ['sumas', [-122.4, 48.75], [-122.6, 48.5]], to: 'Ferndale / Anacortes refineries',
    desk: ['Branches off Trans Mountain at Sumas for the refineries at Ferndale and Anacortes.'],
  },
  {
    id: 'keystone', name: 'Keystone', short: 'Keystone', operator: 'South Bow (spun off from TC Energy, 2024)', kind: 'crude', status: 'operating',
    carries: 'Heavy and light crude, mostly heavy (WCS)', cap: 620, capacity: 'about 620,000 b/d', km: 'about 4,300 km in all',
    path: ['hardisty', [-108.5, 51.8], [-104.2, 50.5], [-100.5, 49.75], 'haskett', [-97.6, 47.0], [-97.3, 44.5], [-97.1, 42.0], 'steele', [-93.5, 39.5], [-90.8, 38.95], 'patoka'], off: 2.2,
    desk: ['Hardisty to Steele City, then east to Patoka. Contracted long term, so it is not apportioned like the Mainline.', 'Keystone XL, the shortcut through Montana, was cancelled in 2021.', 'Outages here (2017, 2019, 2022 spills) send WCS Hardisty sharply lower within days.'],
    series: ['wcs_wti'],
  },
  {
    id: 'keystone-south', name: 'Keystone, Cushing and Gulf Coast legs', short: 'Keystone south', operator: 'South Bow', kind: 'crude', status: 'operating',
    carries: 'Heavy and light crude', cap: 750, capacity: 'about 750,000 b/d to the Gulf', km: 'about 1,300 km',
    path: ['steele', [-97.0, 38.0], 'cushing', [-96.0, 33.5], [-95.0, 31.5], 'nederland', [-94.6, 29.85], 'houston'],
    desk: ['Takes Keystone barrels and Cushing crude to Port Arthur and Houston, where WCS Houston prices.'],
  },
  {
    id: 'express', name: 'Express and Platte', short: 'Express–Platte', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Light and heavy crude', cap: 310, capacity: 'Express about 310,000 b/d; Platte about 145,000 b/d', km: 'about 2,700 km',
    path: ['hardisty', [-110.6, 51.0], 'wildhorse', [-108.8, 46.5], 'casper', [-104.5, 42.2], [-99.5, 40.6], [-94.5, 39.4], 'patoka'],
    desk: ['Takes Canadian crude to Rocky Mountain refiners (Montana, Wyoming, Utah) and, on Platte, to the Midwest.'],
  },
  {
    id: 'flanagan', name: 'Flanagan South', short: 'Flanagan South', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Mostly heavy Canadian crude', cap: 600, capacity: 'about 600,000 b/d', km: 'about 950 km',
    path: ['chicago', [-89.8, 40.2], [-92.8, 38.5], [-95.0, 37.0], 'cushing'], off: -2,
    desk: ['With Seaway, the Enbridge route for Canadian heavy from Chicago to the Gulf Coast.'],
  },
  {
    id: 'seaway', name: 'Seaway', short: 'Seaway', operator: 'Enbridge and Enterprise', kind: 'crude', status: 'operating',
    carries: 'Light and heavy crude', cap: 950, capacity: 'about 950,000 b/d', km: 'about 800 km',
    path: ['cushing', [-96.5, 33.0], [-95.8, 30.6], 'freeport'], off: -2.2,
    desk: ['Cushing to Freeport and Texas City. Its heavy capacity is how Canadian barrels on Flanagan South reach the Gulf.'],
  },
  {
    id: 'feeders', name: 'Oil sands feeder lines', short: 'Oil sands feeders', operator: 'Enbridge (Athabasca, Waupisoo, Woodland), Inter Pipeline (Corridor, Cold Lake), Pembina', kind: 'crude', status: 'operating',
    carries: 'Diluted bitumen, synthetic crude', cap: 2500, capacity: 'more than 2.5 million b/d in all', km: 'about 400 to 550 km each',
    path: ['ftmac', [-111.8, 55.4], [-112.6, 54.4], 'edm'],
    desk: ['Move blended bitumen and SCO from the oil sands to Edmonton and Hardisty, where the export lines start. Diluent runs north in parallel.'],
  },
  {
    id: 'athabasca', name: 'Athabasca pipeline', short: 'Athabasca', operator: 'Enbridge', kind: 'crude', status: 'operating',
    carries: 'Diluted bitumen', cap: 570, capacity: 'about 570,000 b/d', km: 'about 540 km',
    path: ['ftmac', [-110.9, 55.4], [-110.6, 54.4], [-110.9, 53.4], 'hardisty'],
    desk: ['Oil sands direct to Hardisty, the heavy-oil hub.'],
  },
  {
    id: 'coldlake-line', name: 'Cold Lake pipeline', short: 'Cold Lake', operator: 'Inter Pipeline', kind: 'crude', status: 'operating',
    carries: 'Cold Lake Blend and other heavy blends', cap: 800, capacity: 'about 800,000 b/d', km: 'about 300 km',
    path: ['coldlake', [-111.4, 54.0], 'edm'],
    desk: ['Carries Cold Lake in-situ production to Edmonton and Hardisty.'],
  },
  // —— diluent and NGL ——
  {
    id: 'southernlights', name: 'Southern Lights', short: 'Southern Lights', operator: 'Enbridge', kind: 'dil', status: 'operating',
    carries: 'Diluent (condensate), flowing north', cap: 180, capacity: 'about 180,000 b/d', km: 'about 2,500 km',
    path: ['chicago', [-89.0, 43.2], [-92.3, 46.3], 'clearbrook', 'gretna', 'cromer', 'regina', 'kerrobert', 'hardisty', 'edm'], off: -2.6,
    desk: ['Brings US condensate from Chicago to Edmonton to thin bitumen. Every barrel of bitumen needs roughly a third of a barrel of diluent, so diluent supply sets how much heavy oil can move.'],
  },
  {
    id: 'cochin', name: 'Cochin', short: 'Cochin', operator: 'Kinder Morgan (US), Pembina (Canada)', kind: 'dil', status: 'operating',
    carries: 'Condensate, flowing north', cap: 110, capacity: 'about 110,000 b/d', km: 'about 3,000 km',
    path: ['chicago', [-91.0, 42.6], [-94.8, 44.7], [-99.0, 47.3], [-101.1, 49.0], [-105.5, 51.0], 'kerrobert', 'ftsask'], off: 2.4, from: 'Kankakee, Illinois',
    desk: ['The other US diluent supply line into Alberta, from Kankakee, Illinois to Fort Saskatchewan.'],
  },
  {
    id: 'polaris', name: 'Polaris diluent line', short: 'Polaris', operator: 'Inter Pipeline', kind: 'dil', status: 'operating',
    carries: 'Diluent, flowing north to the oil sands', cap: 800, capacity: 'about 800,000 b/d', km: 'about 500 km',
    path: ['ftsask', [-112.2, 54.6], [-111.6, 55.6], 'ftmac'], off: 2,
    desk: ['Takes condensate from the Edmonton area up to the oil sands, to be blended and sent back south as dilbit.'],
  },
  // —— gas ——
  {
    id: 'ngtl', name: 'NOVA Gas Transmission (NGTL)', short: 'NGTL', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 14, capacity: 'receipts of about 14 Bcf/d across the Alberta grid', km: 'about 25,000 km of pipe in all',
    path: ['montney', [-119.0, 55.6], [-118.8, 55.17], [-116.5, 54.2], 'edm', [-112.4, 52.6], 'aeco', 'empress'],
    desk: ['The Alberta gas grid, with a branch to the BC Montney. All gas on it trades at one notional point, NIT, which is the AECO price.', 'Maintenance on NGTL (posted in its outage notices) cuts how much gas can leave and sinks AECO, often to near zero or below in summer.'],
    series: ['ab_gas', 'hh_ab'],
  },
  {
    id: 'ngtl-south', name: 'NGTL to the Alberta–BC border', short: 'NGTL (south)', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 3, capacity: 'part of the NGTL grid', km: '',
    path: ['edm', [-114.2, 52.0], [-114.3, 50.6], 'crowsnest'],
    desk: ['NGTL\'s exit toward Foothills and the US Northwest.'],
  },
  {
    id: 'tcmainline', name: 'TC Canadian Mainline', short: 'TC Mainline', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 5, capacity: 'about 4 to 5 Bcf/d out of Empress', km: 'about 14,000 km',
    path: ['empress', [-106.5, 50.4], 'regina', [-101.0, 49.9], 'winnipeg', [-94.49, 49.77], [-89.25, 48.38], [-88.26, 49.0], [-83.67, 49.69], [-81.0, 48.9], 'northbay', [-77.5, 45.8], 'montreal'], off: 2.4,
    desk: ['Carries Alberta gas to Ontario and Quebec, and the link that ties AECO to Dawn. Flows fell as eastern markets switched to Marcellus gas; the long-haul tolls are a constant fight.'],
  },
  {
    id: 'tcmainline-south', name: 'TC Mainline: Toronto and the Emerson exit', short: 'TC Mainline (south)', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 3, capacity: 'part of the TC Mainline', km: '',
    path: ['northbay', [-79.6, 44.5], 'parkway', 'dawn'], off: 0,
    desk: ['North Bay to Toronto, Parkway and Dawn.'],
  },
  {
    id: 'tc-east', name: 'TC Mainline: eastern exits', short: 'TC Mainline (east)', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 2, capacity: '', km: '',
    path: ['parkway', [-77.0, 44.2], 'iroquois'],
    desk: ['Toward Ottawa and the Iroquois crossing into New York.'],
  },
  {
    id: 'foothills-nb', name: 'Foothills and Northern Border', short: 'Northern Border', operator: 'TC Energy (Foothills), ONEOK and TC Energy (Northern Border)', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 2.4, capacity: 'about 2.4 Bcf/d', km: 'about 2,300 km',
    path: ['empress', [-108.9, 49.9], 'monchy', [-104.0, 48.0], [-100.2, 46.6], [-96.8, 44.8], [-93.48, 43.13], [-90.5, 42.0], 'chicago'],
    desk: ['Alberta gas to the US Midwest. Northern Border\'s flows are a direct read on Canadian gas into Chicago.'],
  },
  {
    id: 'foothills-gtn', name: 'Foothills (BC) and Gas Transmission Northwest', short: 'GTN', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 2.9, capacity: 'about 2.9 Bcf/d', km: 'about 2,200 km',
    path: ['crowsnest', 'kingsgate', [-117.42, 47.66], [-119.21, 45.78], [-120.6, 43.5], 'malin'],
    desk: ['Alberta gas to Idaho, Oregon and northern California. Competes with Rockies gas for the West Coast.'],
  },
  {
    id: 'alliance', name: 'Alliance', short: 'Alliance', operator: 'Pembina and Enbridge', kind: 'gas', status: 'operating',
    carries: 'Rich gas (gas with its NGLs still in it)', cap: 1.6, capacity: 'about 1.6 Bcf/d', km: 'about 3,000 km',
    path: ['montney', [-117.8, 55.3], [-114.5, 54.0], [-111.0, 52.5], [-106.0, 50.6], 'elmore', [-98.0, 47.0], [-95.0, 44.5], [-91.5, 42.4], 'chicago'], off: -2,
    desk: ['Carries gas from the Montney with its liquids unstripped; the Aux Sable plant near Chicago takes them out. A route that bypasses AECO pricing.'],
  },
  {
    id: 'westcoast', name: 'Westcoast (T-North and T-South)', short: 'Westcoast', operator: 'Enbridge', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 2.0, capacity: 'T-South about 2 Bcf/d to Sumas', km: 'about 2,900 km',
    path: [[-122.7, 58.8], [-121.8, 56.6], 'station2', [-122.75, 53.92], [-122.14, 52.13], [-120.33, 50.67], [-120.9, 49.94], 'sumas'], off: 2, from: 'Fort Nelson',
    desk: ['BC\'s gas spine from Fort Nelson and the Montney to Vancouver and the US border. Station 2 prices on it; outages on T-South (the 2018 rupture) blow out Station 2 and Sumas spreads.'],
  },
  {
    id: 'cgl', name: 'Coastal GasLink', short: 'Coastal GasLink', operator: 'TC Energy and KKR/AIMCo', kind: 'gas', status: 'operating',
    carries: 'Natural gas for LNG export', cap: 2.1, capacity: 'about 2.1 Bcf/d, expandable', km: 'about 670 km',
    path: [[-120.35, 55.78], [-121.6, 55.6], [-124.0, 54.02], [-125.76, 54.23], [-126.65, 54.4], [-127.8, 54.3], 'kitimat'], from: 'Groundbirch (Dawson Creek)',
    desk: ['Feeds LNG Canada at Kitimat: the first big new outlet for Western Canadian gas in decades, and the reason AECO now responds to Asian LNG demand.'],
  },
  {
    id: 'greatlakes', name: 'Great Lakes Gas Transmission', short: 'Great Lakes', operator: 'TC Energy', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 2.4, capacity: 'about 2.4 Bcf/d', km: 'about 3,400 km',
    path: ['emerson', [-95.3, 47.6], [-92.5, 46.8], [-88.0, 46.4], [-84.6, 45.9], [-84.4, 44.0], [-82.5, 42.8]], to: 'St. Clair (Dawn)',
    desk: ['Emerson across Minnesota, Wisconsin and Michigan to St Clair, back into Ontario near Dawn.'],
  },
  {
    id: 'vector', name: 'Vector', short: 'Vector', operator: 'Enbridge and DTE', kind: 'gas', status: 'operating',
    carries: 'Natural gas', cap: 1.7, capacity: 'about 1.7 Bcf/d', km: 'about 560 km',
    path: ['chicago', [-86.0, 42.0], [-83.6, 42.4], 'dawn'], off: 2,
    desk: ['Chicago to Dawn: carries Alliance and Northern Border gas, and US supply, to Ontario.'],
  },
  {
    id: 'woodfibre-line', name: 'Eagle Mountain–Woodfibre', short: 'Eagle Mountain', operator: 'FortisBC', kind: 'gas', status: 'construction',
    carries: 'Natural gas for LNG export', cap: 0.3, capacity: 'about 0.3 Bcf/d', km: 'about 47 km',
    path: [[-122.85, 49.3], [-123.05, 49.5], 'woodfibre'], from: 'Coquitlam',
    desk: ['Under construction to supply Woodfibre LNG.'],
  },
]

// —— helpers ——
export const hubById = Object.fromEntries(HUBS.map((h) => [h.id, h]))
export const pipeById = Object.fromEntries(PIPES.map((p) => [p.id, p]))

// [lon, lat] of each point on a path
export const coords = (p) => p.path.map((x) => (typeof x === 'string' ? [hubById[x].lon, hubById[x].lat] : x))
// the named hubs a pipeline passes through, in order
export const hubsOf = (p) => p.path.filter((x) => typeof x === 'string').map((id) => hubById[id])
export const fromHub = (p) => hubsOf(p)[0] || null
export const toHub = (p) => hubsOf(p).at(-1) || null

// Other lines that meet this one: they share a hub. Returns [{ pipe, at: [hubs] }].
// Liquids lines (crude, diluent) connect with liquids, gas with gas: a shared city is not a hand-off.
const fam = (k) => (k === 'gas' ? 'gas' : 'liquid')
export function connections(p) {
  const mine = new Set(hubsOf(p).map((h) => h.id))
  return PIPES.filter((q) => q !== p && fam(q.kind) === fam(p.kind)).map((q) => ({ pipe: q, at: hubsOf(q).filter((h) => mine.has(h.id)) })).filter((x) => x.at.length)
}
// the lines through a hub
export const pipesAt = (hubId) => PIPES.filter((p) => p.path.includes(hubId))

// Crude takeaway out of Western Canada: the lines that carry barrels out of the basin
export const EGRESS = ['mainline', 'tmx', 'keystone', 'express']
