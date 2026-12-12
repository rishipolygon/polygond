# Deal log

`research/deals.jsonl` is the desk's comp sheet: one JSON line per energy
transaction, written by `routines/daily-research.md` step 1c. It exists so a
note can put a deal next to every other deal in its play on the same metrics,
which a single headline never does. Internal only: nothing here is published
except through a research note that cites the primary sources.

## What goes in

- Upstream asset or corporate deals in Western Canada (any size) and in the
  big US plays (Permian, Haynesville, Marcellus/Utica, Eagle Ford, Bakken,
  Anadarko, DJ) at US$250 million or more.
- Midstream deals: pipe, processing, storage, export capacity.
- Power plant and generation portfolio deals (they feed the buy-versus-build
  gas comparison in `watchlist.md`).
- Record a deal once, on announcement. When it closes, is amended or is
  terminated, append a new line with the same `id` and the new `status`; the
  latest line for an `id` wins. Never edit or delete an earlier line.

## Fields

```
{
  "id": "2026-12-08-capital-power-sale",      // announced date + short slug, stable
  "announced": "2026-12-08",
  "status": "announced",                     // announced | closed | amended | terminated
  "segment": "upstream",                     // upstream | midstream | power
  "buyer": "...", "seller": "...",
  "asset": "what changed hands, in a few words",
  "play": "Montney",                         // play, basin or ISO; one consistent name per play
  "country": "CA",                           // CA | US
  "currency": "CAD",                         // CAD | USD, as stated in the release
  "price_mm": 1250,                          // cash + shares, millions
  "debt_assumed_mm": 150,                    // net debt assumed, millions; 0 if none, null if not stated
  "ev_mm": 1400,                             // price_mm + debt_assumed_mm
  "boed": 25000,                             // production acquired, boe/d at 6:1; null for midstream/power
  "liquids_pct": 35,                         // oil + condensate + NGLs as % of boed
  "reserves_2p_mmboe": 180,                  // proved plus probable, null if not stated
  "per_flowing_boe": 56000,                  // ev_mm * 1e6 / boed, in deal currency
  "per_boe_2p": 7.78,                        // ev_mm / reserves_2p_mmboe
  "stated_metrics": "buyer quotes $54,000 per flowing boe/d",  // the company's own figures, verbatim, if any
  "capacity": "400 miles; 425 MMcf/d",       // midstream/power only: MW, MMcf/d, bbl/d, miles
  "per_unit": "US$1,225/kW",                 // midstream/power only: EV per unit of capacity
  "strip": { "wti": 68.4, "wcs_wti": -12.1, "aeco_cad_gj": 2.35, "henry_hub": 3.9, "basis": "source and date of each" },
  "source_url": "https://... (the press release or filing, opened in this run)",
  "other_urls": ["https://boereport.com/..."],
  "via": "BOE Report",                       // where we first saw it
  "logged": "2026-12-12"
}
```

(The `//` comments are for this page only. Lines in the `.jsonl` file are plain JSON.)

## Rules

- **Figures come from the primary source.** BOE Report is how we find deals,
  not what we cite: open the buyer's or seller's press release, investor deck
  or SEDAR+ / EDGAR filing and take the numbers from there. If a figure is not
  in a source you opened, write `null`. Never back-solve production or
  reserves from a quoted metric.
- **Convert gas at 6 Mcf to 1 boe** and NGLs at 1 bbl to 1 boe, and say so
  if the release used another ratio.
- **Compute the metrics yourself** (`ev_mm`, `per_flowing_boe`, `per_boe_2p`)
  and keep the company's own numbers in `stated_metrics`. When ours and theirs
  differ by more than 5%, say why in `stated_metrics` (usually a different
  ratio, an excluded land value or a different net debt).
- **Strip at announcement:** prompt-month WTI, WCS minus WTI at Hardisty and
  AECO (C$/GJ) for Canadian deals; WTI, Henry Hub and the local basis for US
  deals. Use a source opened in this run or the series in `public/data/`
  (`wti.csv`, `wcs_wti.csv`, `ab_gas.csv`, `henry_hub.csv`) for the nearest
  date, and name which in `strip.basis`. Leave a field out rather than guess.
- No em dashes, as everywhere else. `npm run check` validates this file.
