"""Sanity checks on public/data/wells/montney.json before it is published. Exits 1 on failure."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'public', 'data', 'wells', 'montney.json')
d = json.load(open(P))
w = d['wells']
ab = [x for x in w if x['prov'] == 'AB']
bc = [x for x in w if x['prov'] == 'BC']
hz = [x for x in w if x.get('lat_m', 0) >= 300]
fails = []


def need(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok:
        fails.append(msg)


t = d['totals']
need(len(ab) > 5000, f'{len(ab)} Alberta wells')
need(len(bc) > 5000, f'{len(bc)} BC wells')
need(sum(x['src'] == 'S' for x in w) / len(w) > 0.8, f"{sum(x['src'] == 'S' for x in w) / len(w):.0%} of paths surveyed")
need(sum('bench' in x for x in hz) / len(hz) > 0.7, f"{sum('bench' in x for x in hz) / len(hz):.0%} of horizontals bench-tagged")
need(sum('cgr' in x for x in w) / len(w) > 0.6, f"{sum('cgr' in x for x in w) / len(w):.0%} of wells with a liquids yield")
g, l = t['ab']['gas_bcfd'][-1], t['ab']['liq_kbd'][-1] + t['ab']['plant_kbd'][-1]
need(1.5 < g < 8, f'Alberta Montney gas {g} Bcf/d')
need(50 < l < 600, f'Alberta Montney liquids {l} kb/d')
g, l = t['bc']['gas_bcfd'][-1], t['bc']['liq_kbd'][-1]
need(3 < g < 12, f'BC Montney gas {g} Bcf/d')
need(10 < l < 600, f'BC Montney liquids measured at the well {l} kb/d')
need(len(t['ab']['month']) >= 24 and len(t['bc']['month']) >= 24, 'at least 24 months of totals')
# AER ST98 (September 2026): Alberta marketable gas averaged 11.5 Bcf/d in 2025. Raw gas at the
# wells runs above marketable (processing, fuel, liquids extraction), so expect a ratio of 1.0-1.35.
raw = d.get('recon', {}).get('ab_raw_gas_bcfd', {}).get('2025')
if raw:
    need(1.0 < raw / 11.5 < 1.35, f'Alberta raw gas 2025 {raw} Bcf/d vs AER marketable 11.5 (ratio {raw / 11.5:.2f})')
pl = d.get('plants', [])
abp, bcp = [x for x in pl if x['prov'] == 'AB'], [x for x in pl if x['prov'] == 'BC']
need(len(abp) > 60 and len(bcp) > 15, f'{len(abp)} Alberta and {len(bcp)} BC gas plants located')
tied = sum('plant' in x for x in ab)
need(tied / len(ab) > 0.5, f'{tied / len(ab):.0%} of Alberta wells traced to a gas plant')
mty = sum(x.get('mty', 0) for x in abp) / 1000
need(0.6 < mty / max(t['ab']['gas_bcfd'][-1], 0.1) < 1.15, f'Montney gas traced to plants {mty:.2f} Bcf/d vs {t["ab"]["gas_bcfd"][-1]} at the wells')
size = os.path.getsize(P) / 1e6
need(size < 25, f'{size:.1f} MB')
sys.exit(1 if fails else 0)
