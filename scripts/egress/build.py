"""Egress view of Polygon Intel: download CER, EIA and Alberta files, build public/data/egress.json, check it.
Usage: python scripts/egress/build.py. Volumes are kb/d, prices US$/bbl.
A failed download or check stops it before anything is written."""
import datetime, email.utils, json, os, subprocess, sys, tempfile, warnings
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
warnings.filterwarnings("ignore")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "data", "egress.json")
RAW = tempfile.mkdtemp()

# 0. Downloads
posted = {}
def get(name, url):
    h = subprocess.run(["curl", "-sSfL", "--retry", "2", "--connect-timeout", "20", "-m", "90", "-D", "-", "-o", f"{RAW}/{name}", url],
                       check=True, capture_output=True, text=True).stdout
    lm = [l.split(":", 1)[1].strip() for l in h.splitlines() if l.lower().startswith("last-modified:")]
    if lm: posted[name] = email.utils.parsedate_to_datetime(lm[-1]).strftime("%Y-%m-%d")
CER, EIA = "https://www.cer-rec.gc.ca/open", "https://www.eia.gov/dnav/pet/hist_xls"
get("ab.json", "https://open.alberta.ca/api/3/action/package_show?id=601d303a-b77b-4cb4-a23e-4f872b9bc96f")
ab_res = json.load(open(f"{RAW}/ab.json"))["result"]["resources"][0]
ab = ab_res["url"]
assert ab.startswith("https://open.alberta.ca/"), ab
jobs = [("ab-indicators.xlsx", ab), ("MCRIMUSCA2.xls", f"{EIA}/MCRIMUSCA2m.xls"),
        ("canadian-crude-oil-exports-rail-monthly.csv", f"{CER}/energy/canadian-crude-oil-exports-rail-monthly.csv"),
        ("crude-oil-exports-by-destination-monthly.csv", f"{CER}/imports-exports/crude-oil-exports-by-destination-monthly.csv")]
jobs += [(f"{n}.csv", f"{CER}/energy/throughput-capacity/{n}.csv") for n in ["apportionment",
         "enbridge-mainline-throughput-and-capacity", "keystone-throughput-and-capacity", "trans-mountain-throughput-and-capacity"]]
jobs += [(f"{s}.xls", f"{EIA}/{s}w.xls") for s in ["W_EPC0_SAX_YCUOK_MBBL", "WCESTP21", "WCESTP31",
         "WCRRIP22", "WCRRIP32", "W_EPC0_IM0_NUS-NCA_MBBLD"]]
with ThreadPoolExecutor(6) as ex: list(ex.map(lambda j: get(*j), jobs))

BBL = 6.2898          # barrels per cubic metre; CER pipeline files are in thousand m3/d
START = "2023-01-01"

def cer(name):
    d = pd.read_csv(f"{RAW}/{name}.csv", encoding="utf-8-sig")
    d.columns = [c.split(" (")[0].strip() for c in d.columns]
    d["Pipeline"] = d["Pipeline"].str.strip()
    return d[d["Date"] >= START]

def month_table(d, thr_rows, cap_rows, pipe):
    t = d[thr_rows].groupby("Date")["Throughput"].sum()
    c = d[cap_rows].groupby("Date")["Available Capacity"].max()
    x = pd.DataFrame({"throughput": t * BBL, "capacity": c * BBL}).dropna()
    x["pipe"] = pipe
    return x.reset_index().rename(columns={"Date": "date"})

# 1. Throughput against available (not nameplate) capacity
ml = cer("enbridge-mainline-throughput-and-capacity")
ks = cer("keystone-throughput-and-capacity")
tm = cer("trans-mountain-throughput-and-capacity")
g = ml["Key Point"] == "ex-Gretna"
s = tm["Key Point"] == "system"
pipes = pd.concat([
    month_table(ml, g, g, "Enbridge Mainline"),          # ex-Gretna, all products
    month_table(tm, ~s, s, "Trans Mountain"),            # Burnaby + Sumas + Westridge
    month_table(ks, ks["Date"] != "", ks["Date"] != "", "Keystone"),
])
pipes["utilization"] = pipes.throughput / pipes.capacity * 100
pipes["unfilled"] = (pipes.capacity - pipes.throughput).clip(lower=0)

# 2. Apportionment: nominations the Mainline did not accept, plus the worst line
ap = cer("apportionment")
m = ap[ap.Pipeline.str.contains("Canadian Mainline")]
sysm = m[m["Key Point"] == "system"].set_index("Date")
mon = pd.DataFrame({"nominated": sysm["Original Nominations"] * BBL,
                    "accepted": sysm["Accepted Nominations"] * BBL})
mon["cut"] = mon.nominated - mon.accepted
mon["cut_pct"] = mon.cut / mon.nominated * 100
mon["worst_line_pct"] = m[m["Key Point"] != "system"].groupby("Date")["Apportionment Percentage"].max() * 100
mon["worst_line_pct"] = mon["worst_line_pct"].fillna(0)
mon["keystone_pct"] = ap[ap.Pipeline.str.startswith("Keystone")].groupby("Date")["Apportionment Percentage"].max() * 100

# 3. Crude by rail
r = pd.read_csv(f"{RAW}/canadian-crude-oil-exports-rail-monthly.csv", encoding="latin1")
r.columns = ["year", "month", "m3", "m3d", "bbl", "bbld"]
r["year"] = r["year"].ffill()
r = r.dropna(subset=["month", "bbld"])
r["date"] = pd.to_datetime(r.month.str.strip() + " " + r.year.astype(int).astype(str), format="%B %Y").dt.strftime("%Y-%m-01")
mon["rail"] = r.set_index("date")["bbld"].astype(str).str.replace(",", "").astype(float) / 1000
mon = mon.reset_index().rename(columns={"Date": "date"})

last = pipes.groupby("pipe").date.max().min()            # latest month all three report
pipes = pipes[pipes.date <= last]
prev12 = sorted(pipes.date.unique())[-12:]
now = pipes[pipes.date == last].copy()
y = pipes[pipes.date.isin(prev12)].groupby("pipe")[["throughput", "capacity"]].sum()
now["utilization_12m"] = now["pipe"].map(y.throughput / y.capacity * 100)

# 4. Exports by destination, latest month against a year earlier
d = pd.read_csv(f"{RAW}/crude-oil-exports-by-destination-monthly.csv")
d["date"] = pd.to_datetime(d.Period, format="%m/%d/%Y").dt.strftime("%Y-%m-%d")
d["kbd"] = pd.to_numeric(d["Volume (bbl/d)"], errors="coerce") / 1000   # "Confidential" -> blank
dl = d.date.max(); dy = f"{int(dl[:4]) - 1}{dl[4:]}"
names = {"PADD II": "PADD 2 Midwest", "PADD III": "PADD 3 Gulf Coast", "PADD IV": "PADD 4 Rockies",
         "PADD V": "PADD 5 West Coast", "PADD I": "PADD 1 East Coast", "Other": "Outside the US"}
v = d.pivot_table(index="PADD", columns="date", values="kbd", aggfunc="sum", min_count=1, dropna=False)
dest = pd.DataFrame([{"destination": n, "month": dl, "volume": v.at[k, dl], "year_ago": v.at[k, dy],
                      "change": v.at[k, dl] - v.at[k, dy]} for k, n in names.items()]).sort_values("volume", ascending=False)

# Every destination by month since START, for the long view
dm = v.T[v.columns >= START].rename(columns=names)[list(names.values())].reset_index()

# Mainline by product: is it light or heavy crude that moved?
mp = ml[g].assign(kind=ml[g]["Product"].map(lambda x: "heavy" if "heavy" in x else "light"))
mp = (mp.groupby(["Date", "kind"])["Throughput"].sum().unstack() * BBL).reset_index().rename(columns={"Date": "date"})

# 5. EIA weekly: latest, week on week, and against the same week in the prior five years
series = [("W_EPC0_SAX_YCUOK_MBBL", "Cushing stocks", "million bbl"), ("WCESTP21", "PADD 2 stocks", "million bbl"),
          ("WCESTP31", "PADD 3 stocks", "million bbl"), ("WCRRIP22", "PADD 2 refinery runs", "million b/d"),
          ("WCRRIP32", "PADD 3 refinery runs", "million b/d"), ("W_EPC0_IM0_NUS-NCA_MBBLD", "US imports from Canada", "million b/d")]
us = []
for f, n, u in series:
    x = pd.read_excel(f"{RAW}/{f}.xls", sheet_name="Data 1", header=None, skiprows=3).dropna()
    x = pd.Series(x[1].astype(float).values / 1000, index=pd.to_datetime(x[0]))
    t = x.index[-1]
    avg = sum(x.iloc[x.index.get_indexer([t - pd.DateOffset(years=k)], method="nearest")[0]] for k in range(1, 6)) / 5
    us.append({"measure": n, "unit": u, "week": t.strftime("%Y-%m-%d"), "latest": x.iloc[-1],
               "week_change": x.iloc[-1] - x.iloc[-2], "avg5": avg, "vs_avg5_pct": (x.iloc[-1] / avg - 1) * 100})
us = pd.DataFrame(us)

# 6. Headline row
L = mon[mon.date == last].iloc[0]
w = mon[mon.date.isin(prev12)]; p = w.loc[w.cut_pct.idxmax()]
ya = mon[mon.date == f"{int(last[:4]) - 1}{last[4:]}"].iloc[0]
latest = pd.DataFrame([{"month": last, "utilization": now.throughput.sum() / now.capacity.sum() * 100,
    "throughput": now.throughput.sum(), "capacity": now.capacity.sum(), "unfilled": now.unfilled.sum(),
    "cut": L["cut"], "cut_pct": L.cut_pct, "peak_month": p.date, "peak_cut": p["cut"], "peak_cut_pct": p.cut_pct,
    "peak_worst_line_pct": p.worst_line_pct, "rail": L.rail, "rail_change": L.rail - ya.rail}])

# 7. Prices: Alberta Treasury Board daily WTI and WCS, trailing 12 months
x = pd.read_excel(f"{RAW}/ab-indicators.xlsx", sheet_name="1) Oil Prices", header=None, skiprows=3).iloc[:, :4]
x.columns = ["d", "discount", "wti", "wcs"]
x = x[pd.to_numeric(x.wti, errors="coerce").notna()].astype({"discount": float, "wti": float, "wcs": float})
x["dt"] = pd.to_datetime(x.d.map(lambda v: v if hasattr(v, "year") else pd.to_datetime(v, format="%d-%b-%y")))
x["date"] = x.dt.dt.strftime("%Y-%m-%d")
daily = x[["date", "discount", "wti", "wcs"]]

# Monthly averages; a partial first month is dropped and a partial last month is labelled
m = x.groupby(x.dt.dt.strftime("%Y-%m-01"))[["wti", "wcs", "discount"]].mean()
if x.dt.min().day > 3: m = m.iloc[1:]
j = mon.set_index("date").round(3)
m["cut_pct"], m["rail"] = j.cut_pct, j.rail

m = m.reset_index(names="date")
end = x.dt.max()
m["month"] = pd.to_datetime(m.date).dt.strftime("%b %Y")
m.loc[m.index[-1], "month"] += f" to {end:%b} {end.day}"

pk, lt = x.loc[x.discount.idxmax()], x.iloc[-1]
egm = m[m.cut_pct.notna()].iloc[-1]                      # last month with pipeline data
price_now = pd.DataFrame([{"date": lt.date, "discount": lt.discount, "wcs": lt.wcs, "wti": lt.wti, "peak": pk.discount,
    "peak_date": pk.date, "egress_month": egm.date, "egress_month_discount": egm.discount, "average": x.discount.mean()}])

# Independent cross-check: CER exports to the US against what the EIA counts arriving, same 12 months.
# CER withholds some East Coast months, so it should run slightly below the EIA.
q = pd.read_excel(f"{RAW}/MCRIMUSCA2.xls", sheet_name="Data 1", header=None, skiprows=3).dropna()
q = pd.Series(q[1].astype(float).values, index=pd.to_datetime(q[0]).dt.strftime("%Y-%m-01"))
cu = dm.set_index("date").drop(columns=["Outside the US"]).sum(axis=1)
both = sorted(set(q.index) & set(cu.index))[-12:]
xc = {"from": both[0], "to": both[-1], "cer": round(cu[both].mean()), "eia": round(q[both].mean())}
xc["diff_pct"] = round((xc["cer"] / xc["eia"] - 1) * 100, 1)

# 8. Checks: stop before anything is written if a source changed shape or went backwards
today = datetime.date.today()
age = lambda s: (today - datetime.date.fromisoformat(s)).days
def need(ok, msg):
    if not ok: sys.exit("CHECK FAILED: " + msg)
need(len(now) == 3, "a pipeline is missing in the latest month")
need(abs(xc["diff_pct"]) < 8, f"CER exports and EIA imports differ by {xc['diff_pct']}%")
need(last >= "2026-09-01" and age(last) < 300, f"pipeline data ends {last}")
need(now.utilization.between(40, 105).all(), "pipeline utilization out of range")
need(L.cut_pct >= -0.1 and L.cut_pct < 60, "Mainline cut out of range")
need(mon.rail.between(10, 600).all(), "rail volume out of range")
need(dest.volume.notna().sum() >= 3, "too many export destinations blank")
need(us.vs_avg5_pct.abs().max() < 60 and us.week.map(age).max() < 40, "EIA weekly series stale or out of range")
need(lt.date >= "2026-12-10" and len(daily) > 200, f"price data ends {lt.date}")
need(((x.wti - x.wcs - x.discount).abs() < 0.05).all(), "WTI less WCS does not match the discount")
need(x.discount.between(0, 70).all(), "WCS discount out of range")

out = {"generated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
for name, t in dict(latest=latest, pipes=pipes, pipes_now=now, monthly=mon, destinations=dest, us=us,
                    prices_daily=daily, prices_monthly=m, prices_now=price_now,
                    destinations_monthly=dm, mainline_products=mp).items():
    out[name] = json.loads(t.round(3).to_json(orient="records"))
for name in ("latest", "prices_now"): out[name] = out[name][0]
out["crosscheck"] = xc
out["sources"] = [
    {"what": "Pipelines and Mainline cuts", "who": "Canada Energy Regulator", "through": last, "monthly": True, "posted": posted.get("apportionment.csv"), "cadence": "Monthly, about two months behind"},
    {"what": "Rail and export destinations", "who": "Canada Energy Regulator", "through": dl, "monthly": True, "posted": posted.get("canadian-crude-oil-exports-rail-monthly.csv"), "cadence": "Monthly, about two months behind"},
    {"what": "WCS and WTI by day", "who": "Alberta Treasury Board and Finance", "through": lt.date, "monthly": False, "posted": (ab_res.get("last_modified") or "")[:10] or None, "cadence": "Weekly, daily values"},
    {"what": "US stocks, runs and imports", "who": "EIA", "through": us.week.min(), "monthly": False, "posted": posted.get("WCESTP21.xls"), "cadence": "Weekly, on Wednesdays"},
]
with open(OUT, "w") as fh: json.dump(out, fh, separators=(",", ":"), allow_nan=False)
print("CHECKS PASSED")
print(f"pipelines through {last}: {latest.utilization[0]:.1f}% used, {latest.unfilled[0]:.0f} kb/d unfilled, Mainline cut {latest.cut_pct[0]:.1f}%, rail {latest.rail[0]:.0f} kb/d")
print(f"exports through {dl}; EIA week ending {us.week.min()}; WCS through {lt.date}: ${lt.discount:.2f} under WTI")
