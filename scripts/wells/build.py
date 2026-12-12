"""Build public/data/wells/montney.json from the inputs scripts/wells/fetch.py downloaded.

Alberta: Montney wells are wells with a production string in a Montney pool (Petrinex pool
codes 0524xxx and 0525xxx). Paths are AER ST37 well geometry (directional surveys where AER
has them). Production is Petrinex monthly volumetrics, well-level PROD rows.
British Columbia: wells with production from formation code 5000 (Montney) in BCER zone
production. Paths come from BCER directional surveys, offset from the surface location.

Benches
  Alberta: each lateral is sampled at 12 points and compared with the AGS Geological
  Framework of Alberta v4 elevation surfaces (tops of the upper Montney, middle Montney A,
  Montney turbidite, middle Montney B and lower Montney, and the base of the lower Montney).
  The bench is the unit holding most of the lateral.
  BC: AGS surfaces stop at the border. The Montney top (code 5000) and the Belloy top
  (6200, the base of the Montney) picked in BCER wells are interpolated to each lateral, and
  the lateral is placed in the upper, middle or lower third of the Montney.

Liquids measured at the plant
  Many Alberta gas wells report to effluent measurement batteries, which meter the wet stream
  as gas and send it to a gas plant, so their condensate is never measured at the well. For
  those wells the yield is estimated: each gas plant's pentanes-plus and condensate output per
  unit of inlet gas over the last 12 months, carried back through the gathering systems to
  the battery by the share of gas each battery sends to each plant.
"""
import datetime as dt, glob, io, json, math, os, re, sys, zipfile
from collections import defaultdict
import numpy as np, pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = os.path.join(ROOT, '.cache', 'wells')
OUT = os.path.join(ROOT, 'public', 'data', 'wells', 'montney.json')
BBL, MCF = 6.2898, 35.3147                 # bbl per m3, Mcf per e3m3
YIELD = BBL / (MCF / 1000)                 # m3 per e3m3 -> bbl per MMcf
HZ_M = 300                                 # a lateral of at least 300 m counts as horizontal


def log(*a):
    print(*a, flush=True)


# ——— operators ———
# Licensee and operator names differ between AER and BCER and carry legal suffixes. Roll each
# up to one display name. Keys are lowercase stems after the suffix is removed.
SUFFIX = re.compile(r'[\s,.]+(ulc|ltd|limited|inc|incorporated|corp|corporation|partnership|lp|co|company|canada|energy group)\b\.?', re.I)
ALIAS = {
    'canadian natural resources': 'Canadian Natural',
    'canadian natural': 'Canadian Natural',
    'cnrl': 'Canadian Natural',
    'ovintiv': 'Ovintiv',
    'arc resources': 'ARC Resources',
    'whitecap resources': 'Whitecap',
    'tourmaline oil': 'Tourmaline',
    'birchcliff energy': 'Birchcliff',
    'advantage energy': 'Advantage',
    'kelt exploration': 'Kelt',
    'peyto exploration & development': 'Peyto',
    'paramount resources': 'Paramount',
    'crescent point energy': 'Whitecap',       # Crescent Point became Veren, which merged into Whitecap in 2025
    'veren': 'Whitecap',
    'petronas energy': 'PETRONAS Canada',
    'progress energy': 'PETRONAS Canada',      # Progress Energy is PETRONAS Canada's Montney operating company
    'conocophillips': 'ConocoPhillips',
    'shell': 'Shell',
    'murphy oil': 'Murphy',
    'pacific canbriam energy': 'Pacific Canbriam',
    'canbriam energy': 'Pacific Canbriam',
    'chevron': 'Chevron',
    'tidewater midstream and infrastructure': 'Tidewater',
    'advantage oil & gas': 'Advantage',        # Advantage Energy's operating company
    'logan bc oil & gas': 'Logan Energy',      # Logan Energy's BC operating company
    'logan energy': 'Logan Energy',
    'vermilion energy': 'Vermilion',
}


def stem(name):
    s = str(name or '').strip()
    for _ in range(3):
        s = SUFFIX.sub('', s).strip(' ,.')
    return s.lower()


def operator(name):
    s = stem(name)
    for k, v in ALIAS.items():
        if s == k or s.startswith(k + ' '):
            return v
    out = re.sub(r'\s+', ' ', SUFFIX.sub('', str(name or '').strip()).strip(' ,.')) or 'Unknown'
    return out.title() if out.isupper() and len(out) > 4 else out


# ——— Alberta ———
def ab_wells():
    import pyogrio
    gdb = glob.glob(os.path.join(C, 'st37', '*.gdb'))[0]
    log('AB: production strings')
    ps = pyogrio.read_dataframe(gdb, layer=next(l for l, _ in pyogrio.list_layers(gdb) if 'Production_String' in l), read_geometry=False)
    ps['pc'] = pd.to_numeric(ps.Pool_Code, errors='coerce')
    ps = ps[(ps.pc // 1000).isin([524, 525])].copy()
    ps['lic'] = ps.Well_Licence_Number.str.strip()
    ps['spud'] = pd.to_datetime(ps.Spud_Date, errors='coerce')
    log(f'  {len(ps)} Montney production strings, {ps.lic.nunique()} wells')
    log('AB: well geometry')
    lay = next(l for l, _ in pyogrio.list_layers(gdb) if 'Well_Geometry' in l)
    g = pyogrio.read_dataframe(gdb, layer=lay)
    g['lic'] = g.Well_Licence_Number.str.strip()
    g = g[g.lic.isin(set(ps.lic))].to_crs(4326)
    g['s'] = (g.Well_Geometry_Source == 'Surveyed').astype(int)
    g = g.sort_values('s').drop_duplicates('lic', keep='last')
    import shapely
    info = ps.sort_values('spud').drop_duplicates('lic', keep='last').set_index('lic')
    wells = []
    for _, r in g.iterrows():
        c = shapely.get_coordinates(r.geometry, include_z=True)
        i = info.loc[r.lic]
        wells.append({'id': r.lic, 'prov': 'AB', 'op': operator(i.Licensee), 'lic_name': str(i.Licensee).strip(),
                      'spud': int(i.spud.year) if pd.notna(i.spud) else None, 'src': 'S' if r.s else 'C',
                      'xyz': c})
    pid = {}
    for _, r in ps.iterrows():
        u = r.Prod_String_UWI.strip()
        t, mer, rg, s, l, le, ev = u[0:3], u[3], u[4:6], u[6:8], u[8:10], u[10:12], u[12]
        pid[f'1{le}{l}{s}{t}{rg}W{mer}0{ev}'] = r.lic
    return wells, pid


def read_vol(path):
    z = zipfile.ZipFile(path)
    inner = z.read(z.namelist()[0])
    if inner[:2] == b'PK':
        z2 = zipfile.ZipFile(io.BytesIO(inner))
        f = z2.open(z2.namelist()[0])
    else:
        f = io.BytesIO(inner)
    cols = ['ProductionMonth', 'ReportingFacilityID', 'ReportingFacilityType', 'ReportingFacilitySubTypeDesc', 'ActivityID',
            'ProductID', 'FromToID', 'FromToIDType', 'FromToIDIdentifier', 'Volume', 'Hours']
    d = pd.read_csv(f, dtype=str, usecols=cols)
    d['v'] = pd.to_numeric(d.Volume, errors='coerce').fillna(0)
    return d


def ab_volumes(pid):
    files = sorted(glob.glob(os.path.join(C, 'vol', '*.zip')))
    recent = set(os.path.basename(f)[:7] for f in files[-12:])
    wrows, frows = [], []
    os.makedirs(os.path.join(C, 'parsed'), exist_ok=True)
    for f in files:
        m = os.path.basename(f)[:7]
        # parsing a month's CSV takes ~20 s; keep the rows we use, keyed to the download
        pw, pf = (os.path.join(C, 'parsed', f'{m}.{k}.parquet') for k in ('wells', 'fac'))
        if os.path.exists(pw) and os.path.getmtime(pw) >= os.path.getmtime(f) and os.path.exists(pf):
            allw, fr = pd.read_parquet(pw), pd.read_parquet(pf)
        else:
            d = read_vol(f)
            allw = d[(d.FromToIDType == 'WI') & (d.ActivityID == 'PROD')][['ProductionMonth', 'ReportingFacilityID', 'ReportingFacilitySubTypeDesc', 'ProductID', 'FromToIDIdentifier', 'v', 'Hours']]
            gas = d[(d.ProductID == 'GAS') & d.ActivityID.isin(['DISP', 'REC']) & (d.FromToIDType != 'WI')]
            liq = d[(d.ActivityID == 'PROC') & d.ProductID.isin(['COND', 'C5-SP', 'C5-MX'])]
            fr = pd.concat([gas, liq])[['ReportingFacilityID', 'ReportingFacilityType', 'ActivityID', 'ProductID', 'FromToID', 'v']]
            allw.to_parquet(pw)
            fr.to_parquet(pf)
        w = allw[allw.FromToIDIdentifier.isin(pid.keys())]
        wrows.append(w)
        if m in recent:
            frows.append(fr)
        log(f'  {m}: {len(w)} Montney well rows')
    w = pd.concat(wrows)
    w['lic'] = w.FromToIDIdentifier.map(pid)
    w['hrs'] = pd.to_numeric(w.Hours, errors='coerce')
    return w, pd.concat(frows), sorted(recent)


def plant_yields(fac):
    """m3 of pentanes-plus and condensate per e3m3 of gas leaving each facility, through to the plants."""
    agg = fac.groupby(['ReportingFacilityID', 'ActivityID', 'ProductID', 'FromToID'], dropna=False).v.sum().reset_index()
    inlet = agg[(agg.ActivityID == 'REC') & (agg.ProductID == 'GAS')].groupby('ReportingFacilityID').v.sum()
    liq = agg[agg.ActivityID == 'PROC'].groupby('ReportingFacilityID').v.sum()
    own = (liq / inlet).replace([np.inf], np.nan).dropna()
    own = own[(own > 0) & (own < 2)]                     # drop nonsense (straddle and frac plants with no inlet gas)
    disp = agg[(agg.ActivityID == 'DISP') & (agg.ProductID == 'GAS') & agg.FromToID.notna()]
    out = defaultdict(list)
    for r in disp.itertuples():
        if r.FromToID != r.ReportingFacilityID and r.v > 0:
            out[r.ReportingFacilityID].append((r.FromToID, r.v))
    memo = {}

    def y(f, depth=0, seen=()):
        if f in memo:
            return memo[f]
        if depth > 6 or f in seen:
            return 0.0
        v = float(own.get(f, 0.0))
        o = out.get(f, [])
        tot = sum(x for _, x in o)
        if tot > 0:
            v += sum(x / tot * y(t, depth + 1, seen + (f,)) for t, x in o)
        memo[f] = v
        return v
    return y, own


def ab_metrics(wells, w, fac, recent):
    log('AB: plant yields')
    y, own = plant_yields(fac)
    log(f'  {len(own)} facilities with processed liquids')
    w = w.copy()
    w['prod'] = w.ProductID.replace({'OIL': 'liq', 'COND': 'liq'})
    w = w[w['prod'].isin(['GAS', 'liq'])]
    latest = w.sort_values('ProductionMonth').groupby('lic').last()
    bat = latest.ReportingFacilityID.to_dict()
    eff = latest.ReportingFacilitySubTypeDesc.fillna('').str.contains('EFFLUENT').to_dict()
    m = w.pivot_table(index=['lic', 'ProductionMonth'], columns='prod', values='v', aggfunc='sum', fill_value=0)
    m = m.join(w.groupby(['lic', 'ProductionMonth']).hrs.max()).reset_index()
    for c in ['GAS', 'liq']:
        if c not in m:
            m[c] = 0
    months = sorted(m.ProductionMonth.unique())
    rec = metrics(m, months[0], lambda g: g.hrs.fillna(0) / 24)
    # plant-measured liquids for effluent wells with little or none at the well
    plant_liq = defaultdict(float)
    for x in wells:
        r = rec.get(x['id'], {})
        if eff.get(x['id']) and r.get('cgr', 0) < 10:
            yy = y(bat.get(x['id']))
            if yy > 0:
                r['cgr'] = round(yy * YIELD, 1)
                r['liq_src'] = 'plant'
                if r.get('ip_gas') is not None:
                    r['ip_liq'] = round(r['ip_gas'] * r['cgr'])
                if r.get('now_gas') is not None:
                    r['now_liq'] = round(r['now_gas'] * r['cgr'], 1)
        x.update(r)
    # monthly totals, with plant liquids carried by each effluent well's gas
    m['days'] = pd.to_datetime(m.ProductionMonth + '-01').dt.days_in_month
    m['plant'] = [w_gas * (y(bat.get(l)) if eff.get(l) else 0) for l, w_gas in zip(m.lic, m.GAS)]
    t = m.groupby('ProductionMonth').agg(GAS=('GAS', 'sum'), liq=('liq', 'sum'), plant=('plant', 'sum'), days=('days', 'first'))
    tot = {'month': list(t.index), 'gas_bcfd': (t.GAS * MCF / 1e6 / t.days).round(3).tolist(),
           'liq_kbd': (t.liq * BBL / 1e3 / t.days).round(1).tolist(), 'plant_kbd': (t.plant * BBL / 1e3 / t.days).round(1).tolist()}
    return tot, months, bat


def metrics(m, first_month, days_of):
    """Per well: first month, first-90-day rates, liquids yield, latest-month rates."""
    rec = {}
    last_month = m.ProductionMonth.max()
    m = m[(m.GAS > 0) | (m.liq > 0)]
    for lic, g in m.groupby('lic'):
        g = g.sort_values('ProductionMonth')
        first = g.ProductionMonth.iloc[0]
        r = {'first': first}
        if first > first_month:
            f3 = g[days_of(g) > 0].head(3)
            d = days_of(f3).sum()
            if len(f3) == 3 and d > 30:
                r['ip_gas'] = round(f3.GAS.sum() * MCF / 1e3 / d, 2)
                r['ip_liq'] = round(f3.liq.sum() * BBL / d)
        f6 = g.head(6)
        gas = f6.GAS.sum() * MCF / 1e3
        if gas > 1:
            r['cgr'] = round(f6.liq.sum() * BBL / gas, 1)
        elif f6.liq.sum() > 0:
            r['cgr'] = 999.0
        last = g.iloc[-1]
        if last.ProductionMonth == last_month:
            dd = pd.Period(last.ProductionMonth).days_in_month
            r['now_gas'] = round(last.GAS * MCF / 1e3 / dd, 3)
            r['now_liq'] = round(last.liq * BBL / dd, 1)
        rec[lic] = r
    return rec


# ——— Alberta benches from the AGS surfaces ———
AB_UNITS = [('top_56_uMo', 'uMo'), ('top_57_mMoA', 'mMoA'), ('top_58_tbd', 'tbd'), ('top_59_mMoB', 'mMoB'), ('top_62_lMo', 'lMo')]


def ab_benches(wells):
    import rasterio
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, 3857, always_xy=True)
    rs = {k: rasterio.open(os.path.join(C, 'ags', f'{k}.tif')) for k, _ in AB_UNITS + [('base_62_lMo', '')]}
    for x in wells:
        lat = lateral(x['xyz'])
        if lat is None:
            continue
        pts = densify(lat, 12)
        xs, ys = tr.transform(pts[:, 0], pts[:, 1])
        val = {}
        for k, r in rs.items():
            a = np.array([v[0] for v in r.sample(zip(xs, ys))], dtype=float)
            a[(a > 1e30) | (a < -1e5)] = np.nan
            val[k] = a
        votes = defaultdict(int)
        for i, z in enumerate(pts[:, 2]):
            base = val['base_62_lMo'][i]
            if not np.isnan(base) and z < base:
                votes['below'] += 1
                continue
            u = None
            for k, name in AB_UNITS:
                t = val[k][i]
                if not np.isnan(t) and z <= t:
                    u = name
            votes[u or ('above' if any(not np.isnan(val[k][i]) for k, _ in AB_UNITS) else 'na')] += 1
        b = max(votes, key=votes.get)
        if b != 'na':
            x['bench'] = b


def lateral(xyz):
    a = np.asarray(xyz, dtype=float)
    if len(a) < 2:
        return None
    zmin = a[:, 2].min()
    lat = a[a[:, 2] <= zmin + 150]
    if len(lat) < 2:
        return None
    return lat


def lat_len(lat):
    x = (lat[:, 0] - lat[0, 0]) * 111320 * math.cos(math.radians(lat[0, 1]))
    y = (lat[:, 1] - lat[0, 1]) * 110540
    return float(np.sum(np.hypot(np.diff(x), np.diff(y))))


def densify(lat, n):
    x = (lat[:, 0] - lat[0, 0]) * 111320 * math.cos(math.radians(lat[0, 1]))
    y = (lat[:, 1] - lat[0, 1]) * 110540
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
    if d[-1] <= 0:
        return lat[:1]
    t = np.linspace(0, d[-1], n)
    return np.stack([np.interp(t, d, lat[:, i]) for i in range(3)], axis=1)


# ——— British Columbia ———
def bc_read(zipname, member):
    z = zipfile.ZipFile(os.path.join(C, 'bc', zipname))
    d = pd.read_csv(z.open(member), dtype=str, skiprows=1)
    d.columns = [c.strip() for c in d.columns]
    return d


def dms(s):
    s = str(s or '').strip()
    if not s.isdigit() or len(s) < 7:
        return np.nan
    s = s.rjust(9, '0') if len(s) > 8 else s.rjust(8, '0')
    deg, mn, sec = int(s[:-6]), int(s[-6:-4]), int(s[-4:]) / 100
    return deg + mn / 60 + sec / 3600


def bc_all():
    log('BC: production')
    z = zipfile.ZipFile(os.path.join(C, 'bc', 'prod_csv.zip'))
    parts = []
    for name in z.namelist():
        if not re.match(r'zone_prd_(2016|2025)', name):
            continue
        d = pd.read_csv(z.open(name), dtype=str, skiprows=1)
        d.columns = [c.strip() for c in d.columns]
        parts.append(d[d.Formtn_code == '5000'])
    p = pd.concat(parts)
    p['ProductionMonth'] = p.Prod_period.str[:4] + '-' + p.Prod_period.str[4:6]
    for c, k in [('Gas_prod_vol (e3m3)', 'GAS'), ('Oil_prod_vol (m3)', 'oil'), ('Cond_prod_vol (m3)', 'cond'), ('Prod_days', 'pdays')]:
        p[k] = pd.to_numeric(p[c], errors='coerce').fillna(0)
    p['liq'] = p.oil + p.cond
    p['lic'] = 'BC' + p.Wa_num.str.strip()
    m = p.groupby(['lic', 'ProductionMonth']).agg(GAS=('GAS', 'sum'), liq=('liq', 'sum'), hrs=('pdays', 'max')).reset_index()
    m['hrs'] = m.hrs * 24
    m = m[m.ProductionMonth >= '2016-01']
    rec = metrics(m, '2016-01', lambda g: g.hrs / 24)
    was = set(m.lic.str[2:])
    # BC does not publish plant volumes, and its gas analyses are mostly separator gas, so
    # condensate that is not measured at the well cannot be estimated. Flag those wells.
    for r in rec.values():
        if r.get('cgr', 0) < 10:
            r['liq_src'] = 'unmeasured'
    t = m[m.ProductionMonth >= '2022-01'].groupby('ProductionMonth')[['GAS', 'liq']].sum()
    days = pd.to_datetime(t.index + '-01').days_in_month
    tot = {'month': list(t.index), 'gas_bcfd': (t.GAS * MCF / 1e6 / days).round(3).tolist(), 'liq_kbd': (t.liq * BBL / 1e3 / days).round(1).tolist()}
    log(f'  {len(was)} BC Montney wells with production since 2016')

    log('BC: wells, surveys, tops')
    wl = bc_read('drill_csv.zip', 'wells.csv')
    wl['wa'] = wl['WA Num'].str.strip()
    wl = wl[wl.wa.isin(was)]
    wl = wl.assign(lat0=wl['Surf Nad83 Lat'].map(dms), lon0=-wl['Surf Nad83 Long'].map(dms),
                   gel=pd.to_numeric(wl['Ground Elevtn'], errors='coerce'), oper=wl['Oper Id'].str.strip())
    cl = bc_read('drill_csv.zip', 'clients.csv')
    cname = dict(zip(cl['Client Id'].str.strip(), cl['Client Name'].str.strip()))
    ev = bc_read('drill_csv.zip', 'drill_ev.csv')
    ev['wa'] = ev['WA NUM'].str.strip()
    ev = ev[ev.wa.isin(was)].sort_values('Drilling Event').groupby('wa').last()
    sv = bc_read('dir_survey_csv.zip', 'dir_survey.csv')
    sv['wa'] = sv['WA NUM'].str.strip()
    sv = sv[sv.wa.isin(was)]
    for c, k in [('Measured Depth (m)', 'md'), ('TV Depth (m)', 'tvd'), ('North South (m)', 'ns'), ('East West (m)', 'ew')]:
        sv[k] = pd.to_numeric(sv[c], errors='coerce')
    sv = sv.dropna(subset=['tvd', 'ns', 'ew'])
    last_ev = sv.groupby('wa')['Drilling Event'].max()
    sv = sv[sv['Drilling Event'] == sv.wa.map(last_ev)].sort_values(['wa', 'md'])
    svg = {k: g for k, g in sv.groupby('wa')}

    wells = []
    for r in wl.itertuples():
        lat0, lon0 = r.lat0, r.lon0          # NAD83 surface location (ddmmss.ss, west longitude)
        if np.isnan(lat0) or np.isnan(lon0):
            continue
        e = ev.loc[r.wa] if r.wa in ev.index else None
        kb = pd.to_numeric(e['Kb Elev (m)'], errors='coerce') if e is not None else np.nan
        if np.isnan(kb):
            kb = r.gel                                   # ground elevation
        if np.isnan(kb):
            continue
        s = svg.get(r.wa)
        if s is not None and len(s) >= 2:
            k = np.cos(np.radians(lat0))
            xyz = np.stack([lon0 + s.ew.values / (111320 * k), lat0 + s.ns.values / 110540, kb - s.tvd.values], axis=1)
            src = 'S'
        else:
            td = pd.to_numeric(e['Td Depth (m)'], errors='coerce') if e is not None else np.nan
            if np.isnan(td):
                continue
            xyz = np.array([[lon0, lat0, kb], [lon0, lat0, kb - td]])
            src = 'C'
        spud = str(e['Spud Date']) if e is not None else ''
        wells.append({'id': 'BC' + r.wa, 'prov': 'BC', 'op': operator(cname.get(r.oper, '')),
                      'lic_name': cname.get(r.oper, ''), 'spud': int(spud[:4]) if spud[:4].isdigit() else None,
                      'src': src, 'xyz': xyz, **rec.get('BC' + r.wa, {})})
    log(f'  {len(wells)} BC wells with a location')

    # tops for the BC bench position
    ft = bc_read('drill_csv.zip', 'form_top.csv')
    ft = ft[ft.Formtn_code.isin(['5000', '6200'])].copy()
    ft['wa'] = ft.Wa_num.str.strip()
    ft['md'] = pd.to_numeric(ft.Meas_formtn_top_depth, errors='coerce')
    ft['tvd'] = pd.to_numeric(ft.Tvd_formtn_top_depth, errors='coerce')
    allwl = bc_read('drill_csv.zip', 'wells.csv')
    allwl['wa'] = allwl['WA Num'].str.strip()
    sub = allwl[allwl.wa.isin(set(ft.wa))]
    loc = {wa: (dms(a), -dms(o), pd.to_numeric(g, errors='coerce')) for wa, a, o, g in zip(sub.wa, sub['Surf Nad83 Lat'], sub['Surf Nad83 Long'], sub['Ground Elevtn'])}
    allev = bc_read('drill_csv.zip', 'drill_ev.csv')
    allev['wa'] = allev['WA NUM'].str.strip()
    kbs = allev[allev.wa.isin(set(ft.wa))].groupby('wa')['Kb Elev (m)'].last().map(lambda v: pd.to_numeric(v, errors='coerce')).to_dict()
    pts = {'5000': [], '6200': []}
    for r in ft.itertuples():
        if r.wa not in loc:
            continue
        la, lo, ge = loc[r.wa]
        kb = kbs.get(r.wa, ge)
        tvd = r.tvd
        if np.isnan(tvd):
            s = svg.get(r.wa)
            tvd = float(np.interp(r.md, s.md, s.tvd)) if s is not None and len(s) > 1 else r.md
        if np.isnan(tvd) or kb is None or np.isnan(kb) or np.isnan(la):
            continue
        pts[r.Formtn_code].append((lo, la, kb - tvd))
    return wells, tot, pts


def bc_benches(wells, pts):
    from scipy.spatial import cKDTree

    def surf(arr, k, rmax):
        a = np.array(arr)
        xy = np.stack([a[:, 0] * 63.5, a[:, 1] * 111.0], axis=1)   # km, near 56 N
        t = cKDTree(xy)

        def f(lon, lat):
            d, i = t.query([lon * 63.5, lat * 111.0], k=k)
            ok = d < rmax
            if not ok.any():
                return np.nan
            w = 1 / np.maximum(d[ok], 0.3) ** 2
            return float(np.sum(w * a[i[ok], 2]) / w.sum())
        return f
    top, base = surf(pts['5000'], 8, 12.0), surf(pts['6200'], 8, 30.0)
    for x in wells:
        lat = lateral(x['xyz'])
        if lat is None or lat_len(lat) < HZ_M:
            continue
        p = densify(lat, 5)
        f = []
        for lo, la, z in p:
            t, b = top(lo, la), base(lo, la)
            if np.isnan(t) or np.isnan(b) or t - b < 20:
                continue
            f.append((t - z) / (t - b))
        if f:
            v = float(np.median(f))
            x['bench'] = 'above' if v < -0.05 else 'BC_u' if v < 1 / 3 else 'BC_m' if v < 2 / 3 else 'BC_l' if v <= 1.05 else 'below'


# ——— output ———
def simplify(xyz, tol_m=25):
    a = np.asarray(xyz, dtype=float)
    keep = [0]
    # Douglas-Peucker in a local metric frame, on x, y and z
    k = math.cos(math.radians(a[0, 1]))
    m = np.stack([(a[:, 0] - a[0, 0]) * 111320 * k, (a[:, 1] - a[0, 1]) * 110540, a[:, 2]], axis=1)

    def dp(i, j):
        if j <= i + 1:
            return
        seg = m[j] - m[i]
        L = np.linalg.norm(seg)
        rel = m[i + 1:j] - m[i]
        d = np.linalg.norm(rel - np.outer(rel @ seg / L ** 2, seg), axis=1) if L > 0 else np.linalg.norm(rel, axis=1)
        k2 = int(np.argmax(d))
        if d[k2] > tol_m:
            dp(i, i + 1 + k2)
            keep.append(i + 1 + k2)
            dp(i + 1 + k2, j)
    dp(0, len(a) - 1)
    keep.append(len(a) - 1)
    return a[sorted(set(keep))]


# ——— Gas plants ———
BBOX = (-122.6, 53.0, -115.0, 58.6)          # lon/lat box around the Montney fairway


def in_box(lon, lat):
    return BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]


def nice(name):
    s = re.sub(r'\s+', ' ', str(name or '').strip())
    return s.title() if s.isupper() else s


def ab_locator():
    """Legal subdivision -> lat/lon, from the surveyed surface locations of Alberta's wells."""
    import pyogrio
    g = glob.glob(os.path.join(C, 'st37', '**', '*.gdb'), recursive=True)[0]
    lay = [l for l, _ in pyogrio.list_layers(g) if 'Surface_Hole' in l][0]
    sh = pyogrio.read_dataframe(g, layer=lay, columns=['Licence_Surface_Location_Label', 'SH_Actual_Latitude', 'SH_Actual_Longitude'], read_geometry=False)
    sh = sh.dropna()
    sh['k'] = sh.Licence_Surface_Location_Label.str.strip().str.upper()
    by = [sh.groupby('k')[['SH_Actual_Latitude', 'SH_Actual_Longitude']].mean()]
    for n in (3, 6):                         # section, then township and range
        sh['k'] = sh.k.str[n:]
        by.append(sh.groupby('k')[['SH_Actual_Latitude', 'SH_Actual_Longitude']].mean())
    by = [b.to_dict('index') for b in by]

    def find(loc):
        loc = str(loc or '').strip().upper()
        for b, k in zip(by, (loc, loc[3:], loc[6:])):
            r = b.get(k)
            if r:
                return round(r['SH_Actual_Longitude'], 4), round(r['SH_Actual_Latitude'], 4)
        return None
    return find


def ab_plants(fac, recent, bat, wells):
    log('AB: gas plants')
    f = sorted(glob.glob(os.path.join(C, 'vol', '*.zip')))[-1]
    pm = os.path.join(C, 'parsed', 'meta.parquet')
    if os.path.exists(pm) and os.path.getmtime(pm) >= os.path.getmtime(f):
        meta = pd.read_parquet(pm)
    else:
        z = zipfile.ZipFile(f)
        inner = z.read(z.namelist()[0])
        h = zipfile.ZipFile(io.BytesIO(inner)) if inner[:2] == b'PK' else None
        meta = pd.read_csv(h.open(h.namelist()[0]) if h else io.BytesIO(inner), dtype=str,
                           usecols=['OperatorName', 'ReportingFacilityID', 'ReportingFacilityType', 'ReportingFacilityName',
                                    'ReportingFacilitySubTypeDesc', 'ReportingFacilityLocation'])
        meta = meta[meta.ReportingFacilityType == 'GP'].drop_duplicates('ReportingFacilityID')
        meta.to_parquet(pm)
    agg = fac.groupby(['ReportingFacilityID', 'ActivityID', 'ProductID', 'FromToID'], dropna=False).v.sum().reset_index()
    days = sum(pd.Period(m).days_in_month for m in recent)
    inlet = agg[(agg.ActivityID == 'REC') & (agg.ProductID == 'GAS')].groupby('ReportingFacilityID').v.sum() / days
    liq = agg[agg.ActivityID == 'PROC'].groupby('ReportingFacilityID').v.sum() / days
    gp = set(meta.ReportingFacilityID)
    # where each battery's gas ends up: share of its outflow reaching each gas plant
    out = defaultdict(list)
    for r in agg[(agg.ActivityID == 'DISP') & (agg.ProductID == 'GAS') & agg.FromToID.notna()].itertuples():
        if r.FromToID != r.ReportingFacilityID and r.v > 0:
            out[r.ReportingFacilityID].append((r.FromToID, r.v))
    memo = {}

    def reach(f, depth=0, seen=()):
        if f in gp:
            return {f: 1.0}
        if f in memo:
            return memo[f]
        res = defaultdict(float)
        o = out.get(f, [])
        tot = sum(x for _, x in o)
        if depth < 8 and f not in seen and tot > 0:
            for t, x in o:
                for k, v in reach(t, depth + 1, seen + (f,)).items():
                    res[k] += x / tot * v
        memo[f] = dict(res)
        return memo[f]
    supply, count = defaultdict(float), defaultdict(int)
    for x in wells:
        r = reach(bat.get(x['id'])) if bat.get(x['id']) else {}
        if not r:
            continue
        main = max(r, key=r.get)
        if r[main] >= 0.3:
            x['plant'] = main
            count[main] += 1
        for k, v in r.items():
            supply[k] += v * (x.get('now_gas') or 0)
    find = ab_locator()
    res = []
    for m in meta.itertuples():
        i = m.ReportingFacilityID
        ll = find(m.ReportingFacilityLocation)
        g = float(inlet.get(i, 0)) * MCF / 1e3
        if not ll or not in_box(*ll) or g < 2:
            continue
        l = float(liq.get(i, 0)) * BBL
        sub = str(m.ReportingFacilitySubTypeDesc or '').replace('GAS PLANT ', '').lower()
        res.append({'id': i, 'prov': 'AB', 'name': nice(m.ReportingFacilityName), 'op': operator(m.OperatorName),
                    'type': sub, 'loc': m.ReportingFacilityLocation, 'lon': ll[0], 'lat': ll[1],
                    'inlet': round(g, 1), 'liq': round(l), 'cgr': round(l / g, 1) if g > 0 else None,
                    'mty': round(supply.get(i, 0), 1), 'n': count.get(i, 0)})
    log(f'  {len(res)} Alberta gas plants in the fairway, {sum(1 for x in wells if "plant" in x)} wells tied to a plant')
    return res


def bc_plants():
    log('BC: gas plants')
    fa = bc_read('drill_csv.zip', 'facilities.csv')
    fa = fa[(fa['Fac Class Code'].str.strip().isin(['PL', 'NGL'])) & fa['Ops Term Date'].isna()]
    fa['fid'] = fa['Fac Id Code'].str.strip()
    fa = fa.rename(columns={'Fac Name': 'fname', 'Fac Class Code': 'fclass'})
    r = bc_read('drill_csv.zip', 'f_receipt.csv')
    r['fid'] = r['Fac Id Code'].str.strip()
    r = r[r.fid.isin(fa.fid)]
    per = sorted(r['Prod Period'].dropna().unique())[-12:]
    r = r[r['Prod Period'].isin(per)]
    days = sum(pd.Period(f'{p[:4]}-{p[4:6]}').days_in_month for p in per)
    rec = r.assign(v=pd.to_numeric(r['Tot Gas Recpts Vol'], errors='coerce')).groupby('fid').v.sum() / days * MCF / 1e3
    fo = bc_read('drill_csv.zip', 'f_operator.csv')
    fo = fo[fo['Fac Oper Term Period'].isna()]
    fop = dict(zip(fo['Fac Id Code'].str.strip(), fo['Oper Id'].str.strip()))
    cl = bc_read('drill_csv.zip', 'clients.csv')
    cname = dict(zip(cl['Client Id'].str.strip(), cl['Client Name'].str.strip()))
    # locations from the surveyed surface points of BC wells, by legal subdivision or NTS unit
    wl = bc_read('drill_csv.zip', 'wells.csv')
    wl = wl.assign(lat=wl['Surf Nad83 Lat'].map(dms), lon=-wl['Surf Nad83 Long'].map(dms)).dropna(subset=['lat', 'lon'])
    st = lambda d, cols: d[cols].fillna('').apply(lambda c: c.str.strip().str.lstrip('0')).agg('|'.join, axis=1)
    keys = [['Surf Lsd', 'Surf Sect', 'Surf Twp', 'Surf Range'], ['Surf Sect', 'Surf Twp', 'Surf Range'],
            ['Surf Qtr Unit', 'Surf Unit', 'Surf Block', 'Surf Map'], ['Surf Unit', 'Surf Block', 'Surf Map'], ['Surf Block', 'Surf Map']]
    look = [wl.assign(k=st(wl, k)).groupby('k')[['lat', 'lon']].mean().to_dict('index') for k in keys]
    fk = [st(fa, k) for k in keys]
    res = []
    for j, m in enumerate(fa.itertuples()):
        ll = None
        for lk, f in zip(look, fk):
            k = f.iloc[j]
            if all(k.split('|')) and k in lk:
                ll = (round(lk[k]['lon'], 4), round(lk[k]['lat'], 4))
                break
        g = float(rec.get(m.fid, 0) or 0)
        if not ll or not in_box(*ll) or g < 2:
            continue
        res.append({'id': 'BC' + m.fid, 'prov': 'BC', 'name': nice(m.fname), 'op': operator(cname.get(fop.get(m.fid), '')),
                    'type': 'gas plant' if m.fclass.strip() == 'PL' else 'NGL plant', 'lon': ll[0], 'lat': ll[1], 'inlet': round(g, 1)})
    log(f'  {len(res)} BC gas plants in the fairway, window {per[0]}-{per[-1]}')
    return res, [f'{per[0][:4]}-{per[0][4:]}', f'{per[-1][:4]}-{per[-1][4:]}']


def ab_recon():
    """Raw gas at all Alberta wells, by full calendar year, to reconcile with AER's published totals."""
    out = {}
    for y in sorted({os.path.basename(f)[:4] for f in glob.glob(os.path.join(C, 'parsed', '*.wells.parquet'))}):
        fs = sorted(glob.glob(os.path.join(C, 'parsed', f'{y}-*.wells.parquet')))
        if len(fs) < 12:
            continue
        gas = sum(pd.read_parquet(f, columns=['ProductID', 'v']).query("ProductID == 'GAS'").v.sum() for f in fs)
        out[y] = round(gas * MCF / 1e6 / (366 if int(y) % 4 == 0 else 365), 2)
    return {'ab_raw_gas_bcfd': out}


def main():
    ab, pid = ab_wells()
    w, fac, recent = ab_volumes(pid)
    ab_tot, months, bat = ab_metrics(ab, w, fac, recent)
    plants = ab_plants(fac, recent, bat, ab)
    log('AB: benches')
    ab_benches(ab)
    bc, bc_tot, pts = bc_all()
    bcp, bc_win = bc_plants()
    plants += bcp
    log('BC: benches')
    bc_benches(bc, pts)
    out = []
    bad = 0
    for x in ab + bc:
        a = simplify(x.pop('xyz'))
        # drop broken paths: a jump of more than 8 km between survey points
        k = math.cos(math.radians(a[0, 1]))
        if len(a) > 1 and np.max(np.hypot(np.diff(a[:, 0]) * 111.32 * k, np.diff(a[:, 1]) * 110.54)) > 8:
            bad += 1
            continue
        lat = lateral(a)
        x['lat_m'] = round(lat_len(lat)) if lat is not None else 0
        x['tvd'] = round(float(a[0, 2] - a[:, 2].min()))
        x['path'] = [[round(p[0], 4), round(p[1], 4), round(p[2])] for p in a]
        x.pop('lic_name', None)
        out.append({k: v for k, v in x.items() if v is not None})
    log(f'dropped {bad} broken paths')
    res = {
        'built': dt.date.today().isoformat(),
        'recon': ab_recon(),
        'asof': {'ab': months[-1], 'bc': bc_tot['month'][-1], 'plant_window': [recent[0], recent[-1]], 'bc_plant_window': bc_win},
        'plants': plants,
        'totals': {'ab': ab_tot, 'bc': bc_tot},
        'benches': {'uMo': 'Upper Montney (AGS)', 'mMoA': 'Middle Montney A (AGS)', 'tbd': 'Montney turbidite (AGS)',
                    'mMoB': 'Middle Montney B (AGS)', 'lMo': 'Lower Montney (AGS)', 'BC_u': 'Upper third (BC tops)',
                    'BC_m': 'Middle third (BC tops)', 'BC_l': 'Lower third (BC tops)', 'above': 'Above the Montney', 'below': 'Below the Montney'},
        'sources': [
            {'name': 'Alberta Energy Regulator, ST37 list of wells and well geometry', 'url': 'https://www.aer.ca/data-and-performance-reports/statistical-reports/st37'},
            {'name': 'Petrinex, Alberta public data (volumetrics, field and pool codes)', 'url': 'https://www.petrinex.ca/public-data/apd/'},
            {'name': 'Alberta Geological Survey, Geological Framework of Alberta v4', 'url': 'https://ags.aer.ca/publications/all-publications/iam-017'},
            {'name': 'BC Energy Regulator, IRIS well, survey, formation top and production data', 'url': 'https://www.bc-er.ca/data-reports/data-centre/'},
        ],
        'wells': out,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(res, open(OUT, 'w'), separators=(',', ':'))
    log(f'wrote {OUT}: {len(out)} wells, {os.path.getsize(OUT) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
