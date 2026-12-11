"""Live quotes, daily history and forward curves from Yahoo Finance via yfinance.

yfinance uses curl_cffi with a Chrome fingerprint, which Yahoo accepts from
the GitHub runner (plain HTTP clients get 429). Writes .cache/yf.json, which
scripts/data/fetch.mjs reads.

    pip install yfinance curl_cffi
    python scripts/data/yf_fetch.py
"""
import json
import math
import os
import sys
import time
from datetime import date, datetime, timedelta, timezone

import yfinance as yf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, ".cache", "yf.json")

QUOTES = [
    # id, symbol, decimals (names and units live in yahoo.mjs QUOTES)
    ("wti", "CL=F", 2), ("brent", "BZ=F", 2), ("ng", "NG=F", 3), ("rb", "RB=F", 4), ("ho", "HO=F", 4), ("ttf", "TTF=F", 2),
    ("cad", "CAD=X", 4), ("eur", "EURUSD=X", 4), ("dxy", "DX-Y.NYB", 2),
    ("us10y", "^TNX", 3), ("us5y", "^FVX", 3), ("us30y", "^TYX", 3), ("us3m", "^IRX", 3),
    ("gold", "GC=F", 1), ("spx", "ES=F", 2), ("vix", "^VIX", 2),
]
HISTORY = ["CL=F", "BZ=F", "NG=F", "RB=F", "HO=F", "TTF=F", "DX-Y.NYB", "GC=F", "ES=F", "^VIX", "^VIX3M", "^VVIX"]
# Canadian energy stocks (TSX): one list, shared with the site. They come last, so a
# Yahoo slowdown costs stocks before it costs the futures.
with open(os.path.join(ROOT, "src", "intel", "caEnergy.json")) as _f:
    for _r in json.load(_f):
        QUOTES.append((_r["id"], _r["symbol"], 2))
        HISTORY.append(_r["symbol"])
# product, root, decimals, months of curve. WTI runs as far as Yahoo lists the contracts (about nine
# years) for strips and calendar-month averages; the scan stops at the first run of unlisted months.
CURVES = [("wti", "CL", 2, 132), ("brent", "BZ", 2, 14), ("ng", "NG", 3, 18)]
# Months past this index are read once every few hours (they change once a day, at the settlement);
# between reads the row from the dashboard.json the site serves now is kept.
NEAR = 36
FAR_MAX_AGE = 4 * 3600
SITE = "https://polygond.com/data/dashboard.json"
MCODE = "FGHJKMNQUVXZ"
MNAME = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def num(v):
    try:
        f = float(v)
        return f if math.isfinite(f) else None
    except (TypeError, ValueError):
        return None


def rd(v, d):
    return None if v is None else round(v, d)


def iso(ts):
    return ts.to_pydatetime().astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def daily(h):
    """[[yyyy-mm-dd, close]] in the exchange's own dates."""
    out = {}
    for idx, v in h["Close"].items():
        v = num(v)
        if v is not None:
            out[idx.date().isoformat()] = round(v, 4)
    return sorted(out.items())


# daily open, high, low, close and volume: [date, o, h, l, c, volume]
OHLC, OHLC_CURVES, OHLC_MONTHS = {}, ("wti", "brent", "ng"), 14
OHLC_FRONT = {"CL=F": ("wti", 2), "BZ=F": ("brent", 2), "NG=F": ("ng", 3)}
def bars(h, d):
    out = {}
    for idx, b in h.iterrows():
        c = num(b["Close"])
        if c is None:
            continue
        o, hi, lo = num(b["Open"]), num(b["High"]), num(b["Low"])
        out[idx.date().isoformat()] = [idx.date().isoformat(), rd(o if o else c, d), rd(max(hi or c, c), d), rd(min(lo or c, c), d), rd(c, d), int(num(b["Volume"]) or 0)]
    return [out[k] for k in sorted(out)]


def quote(qid, sym, d):
    t = yf.Ticker(sym)
    intra = t.history(period="2d", interval="5m", prepost=False)
    day = t.history(period="10d", interval="1d", auto_adjust=False)
    if intra.empty or day.empty:
        raise RuntimeError("no data")
    last_ts = intra.index[-1]
    price = num(intra["Close"].iloc[-1])
    fi = t.fast_info
    try:
        lp = num(fi["lastPrice"])
    except Exception:
        lp = None
    if lp is not None:
        price = lp
    # previous settlement: Yahoo's own "previous close" for the session, else the
    # last daily close before the current session's date
    prev = None
    for key in ("regularMarketPreviousClose", "previousClose"):
        try:
            prev = num(fi[key])
        except Exception:
            prev = None
        if prev is not None:
            break
    if prev is None:
        cur_day = day.index[-1].date()
        prev_rows = day[day.index.date < cur_day]
        prev = num(prev_rows["Close"].iloc[-1]) if len(prev_rows) else None
    today = intra[intra.index.date == intra.index[-1].date()]
    path = [[iso(i), rd(num(v), d)] for i, v in today["Close"].items() if num(v) is not None]
    return {
        "id": qid, "symbol": sym, "price": rd(price, d), "prev": rd(prev, d),
        "chg": rd(price - prev, d) if prev is not None else None,
        "chgPct": round((price - prev) / abs(prev) * 100, 2) if prev else None,
        "high": rd(num(today["High"].max()), d), "low": rd(num(today["Low"].min()), d),
        "time": iso(last_ts), "path": path,
    }


# —— US exchange holidays (no NYMEX settlement) and contract expiry ——
def _easter(y):
    a = y % 19; b = y // 100; c = y % 100; d = b // 4; e = b % 4; f = (b + 8) // 25; g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30; i = c // 4; k = c % 4; l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451; mo = (h + l - 7 * m + 114) // 31; da = ((h + l - 7 * m + 114) % 31) + 1
    return date(y, mo, da)


def _nth(y, m, wd, n):  # n-th weekday (0=Mon) of a month; n=-1 for the last
    if n > 0:
        d = date(y, m, 1)
        d += timedelta(days=(wd - d.weekday()) % 7)
        return d + timedelta(weeks=n - 1)
    d = date(y, m + 1, 1) - timedelta(days=1) if m < 12 else date(y, 12, 31)
    return d - timedelta(days=(d.weekday() - wd) % 7)


def _obs(d):  # Saturday -> Friday, Sunday -> Monday
    return d - timedelta(days=1) if d.weekday() == 5 else d + timedelta(days=1) if d.weekday() == 6 else d


_HOL = {}
def holidays(y):
    if y not in _HOL:
        ny = date(y, 1, 1)
        hs = {ny + timedelta(days=1) if ny.weekday() == 6 else ny,  # a Saturday New Year is not moved
              _nth(y, 1, 0, 3), _nth(y, 2, 0, 3), _easter(y) - timedelta(days=2), _nth(y, 5, 0, -1),
              _obs(date(y, 6, 19)), _obs(date(y, 7, 4)), _nth(y, 9, 0, 1), _nth(y, 11, 3, 4), _obs(date(y, 12, 25))}
        _HOL[y] = hs
    return _HOL[y]


def trading(d):
    return d.weekday() < 5 and d not in holidays(d.year)


def bd_back(d, n):  # n trading days before d
    while n > 0:
        d -= timedelta(days=1)
        if trading(d):
            n -= 1
    return d


def expiry(root, y, m):  # last trading day of the contract for delivery month m (1-12) of year y
    py, pm = (y, m - 1) if m > 1 else (y - 1, 12)
    if root == "CL":  # 3 trading days before the 25th of the prior month (or before the trading day before it)
        base = date(py, pm, 25)
        while not trading(base):
            base -= timedelta(days=1)
        return bd_back(base, 3)
    if root == "NG":  # 3 trading days before the first day of the delivery month
        return bd_back(date(y, m, 1), 3)
    if root == "BZ":  # last trading day of the second month before delivery
        qy, qm = (py, pm - 1) if pm > 1 else (py - 1, 12)
        d = (date(qy, qm + 1, 1) if qm < 12 else date(qy + 1, 1, 1)) - timedelta(days=1)
        while not trading(d):
            d -= timedelta(days=1)
        return d
    return None


def previous_curves():
    """Curves in the dashboard.json the site serves now, for the far months. {} if it cannot be read."""
    try:
        import urllib.request
        req = urllib.request.Request(SITE, headers={"User-Agent": "PolygonDigitalData/1.0 (+https://polygond.com/dashboard)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r).get("futures") or {}
    except Exception as e:
        print(f"previous curves: not read ({type(e).__name__})")
        return {}


def beta(closes, front):
    """How far this contract moves for a US$1 move in the front contract: the slope of its daily
    settle changes on the front contract's, over the days both have (about three months)."""
    a, b = dict(closes), dict(front)
    days = sorted(set(a) & set(b))
    xs = [b[days[i]] - b[days[i - 1]] for i in range(1, len(days))]
    ys = [a[days[i]] - a[days[i - 1]] for i in range(1, len(days))]
    if len(xs) < 15:
        return None
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    var = sum((x - mx) ** 2 for x in xs)
    if var <= 0:
        return None
    return round(max(0.0, min(1.5, sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / var)), 3)


def curve(cid, root, d, n_months, prev=None):
    now = datetime.now(timezone.utc)
    today = now.astimezone(timezone(timedelta(hours=-5))).date()
    pts, expired = [], []
    front, misses = None, 0
    # Past the first NEAR months Yahoo carries only some contracts (for WTI: every month for about
    # four years, then a few a year out to about nine). Those change once a day, at the settlement,
    # and most of the scan is months that are not there. So the far end is scanned once every few
    # hours; between scans the rows the site serves now are kept.
    far_scan = (prev or {}).get("farScan")
    try:
        far_age = (now - datetime.fromisoformat(far_scan.replace("Z", "+00:00"))).total_seconds() if far_scan else None
    except Exception:
        far_age = None
    far_fresh = far_age is not None and 0 <= far_age < FAR_MAX_AGE
    for k in range(n_months + 3):
        if len(pts) >= n_months or misses >= 13:
            break
        m = (now.month - 1 + k) % 12
        y = now.year + (now.month - 1 + k) // 12
        sym = f"{root}{MCODE[m]}{str(y)[2:]}.NYM"
        exp = expiry(root, y, m + 1)
        if len(pts) >= NEAR and far_fresh:
            last = pts[-1]["ym"]
            pts.extend(x for x in prev.get("points") or [] if x.get("ym", 0) > last)
            break
        h = None
        # the nearest WTI months keep two years of daily bars for the History tab
        deep = cid in OHLC_CURVES and k <= OHLC_MONTHS
        # a listed month that comes back empty is Yahoo throttling: wait and ask once more
        # (only where every month is listed; further out, empty usually means not listed)
        for attempt in range(2 if pts and len(pts) < 24 else 1):
            try:
                t = yf.Ticker(sym)
                h = t.history(period="2y" if deep else "3mo", interval="1d", auto_adjust=False)
            except Exception:
                h = None
            if h is not None and not h.empty:
                break
            if attempt == 0 and pts and len(pts) < 24:
                time.sleep(3)
        if h is None or h.empty:
            misses += 1
            continue
        try:
            closes = daily(h)
        except Exception:  # an unlisted month can come back as a frame with no dates
            closes = None
        if not closes:
            misses += 1
            continue
        misses = 0
        bar = h.iloc[-1]
        row = {"contract": f"{MNAME[m]} {y}", "symbol": sym, "ym": y * 12 + m, "expiry": exp.isoformat() if exp else None,
               "price": rd(closes[-1][1], d), "date": closes[-1][0],
               "prevClose": rd(closes[-2][1], d) if len(closes) > 1 else None,
               "open": rd(num(bar["Open"]), d), "high": rd(num(bar["High"]), d), "low": rd(num(bar["Low"]), d),
               "volume": int(num(bar["Volume"]) or 0)}
        cutoff = (datetime.fromisoformat(closes[-1][0]) - timedelta(days=7)).date().isoformat()
        wk = [v for dd, v in closes if dd <= cutoff]
        row["weekAgo"] = rd(wk[-1], d) if wk else None
        # daily settles: about three months for the delivery months that are, or were last month, the
        # prompt (calendar-month averages); the last twelve days for every other month (settlement table)
        row["hist"] = [[dd, rd(v, d)] for dd, v in closes[-70 if k <= 3 else -12:]]
        row["fetched"] = now.isoformat().replace("+00:00", "Z")
        if deep:
            try:
                OHLC.setdefault(cid, []).append({"ym": row["ym"], "contract": row["contract"], "expiry": row["expiry"], "rows": bars(h, d)})
            except Exception:
                pass
        if exp and exp < today:
            expired.append(row)
            time.sleep(0.15)
            continue
        # live (about 10 minutes delayed) and the prior settlement
        try:
            fi = t.fast_info
            row["live"] = rd(num(fi["lastPrice"]), d)
            row["settle"] = rd(num(fi["regularMarketPreviousClose"]) or num(fi["previousClose"]), d)
        except Exception:
            row["live"], row["settle"] = None, None
        if front is None:
            front = closes
            row["beta"] = 1.0
        else:
            row["beta"] = beta(closes, front)
        pts.append(row)
        time.sleep(0.15)
    # a far scan that came back short (Yahoo throttling) keeps the far months read before, up to three days old
    if not far_fresh and prev and len(pts) >= NEAR:
        have, edge = {x["ym"] for x in pts}, pts[NEAR - 1]["ym"]
        for x in prev.get("points") or []:
            try:
                age = (now - datetime.fromisoformat(x["fetched"].replace("Z", "+00:00"))).total_seconds()
            except Exception:
                continue
            if x.get("ym", 0) > edge and x["ym"] not in have and age < 3 * 86400:
                pts.append(x)
        pts.sort(key=lambda x: x["ym"])
    # an expired or dead month must never be the front: also drop any contract whose last bar is
    # more than 3 days older than the newest bar on the curve
    if pts:
        newest = max(x["date"] for x in pts)
        cut = (datetime.fromisoformat(newest) - timedelta(days=3)).date().isoformat()
        pts = [x for x in pts if x["date"] >= cut]
    if len(pts) < 3:
        raise RuntimeError(f"only {len(pts)} contracts")
    by = {x["ym"]: x["price"] for x in pts}
    f = pts[0]["ym"]
    def spread(n):
        return rd(by[f] - by[f + n], d) if (f + n) in by else None
    m1m2 = spread(1)
    return {
        "points": pts, "expired": expired,
        "farScan": far_scan if far_fresh else now.isoformat().replace("+00:00", "Z"),
        "spreads": {"m1m2": m1m2, "m1m6": spread(5), "m1m12": spread(11)},
        "structure": None if m1m2 is None else ("backwardation" if m1m2 > 0 else "upward" if m1m2 < 0 else "flat"),
    }


def main():
    out = {"generated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"), "yfinance": yf.__version__,
           "quotes": {}, "history": {}, "curves": {}, "errors": []}
    for qid, sym, d in QUOTES:
        try:
            out["quotes"][qid] = quote(qid, sym, d)
        except Exception as e:
            out["errors"].append(f"quote {sym}: {type(e).__name__}: {e}")
        time.sleep(0.15)
    front_bars = {}
    for sym in HISTORY:
        try:
            hh = yf.Ticker(sym).history(period="3y", interval="1d", auto_adjust=False)
            out["history"][sym] = daily(hh)
            if sym in OHLC_FRONT:
                front_bars[OHLC_FRONT[sym][0]] = bars(hh, OHLC_FRONT[sym][1])
        except Exception as e:
            out["errors"].append(f"history {sym}: {type(e).__name__}: {e}")
        time.sleep(0.15)
    prev = previous_curves()
    for cid, root, d, n in CURVES:
        try:
            out["curves"][cid] = curve(cid, root, d, n, prev.get(cid))
        except Exception as e:
            out["errors"].append(f"curve {cid}: {type(e).__name__}: {e}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(out, f)
    with open(os.path.join(os.path.dirname(OUT), "yf_history.json"), "w") as f:
        json.dump({"generated": out["generated"], "products": {k: {"front": front_bars.get(k, []), "contracts": OHLC.get(k, [])} for k in OHLC_CURVES}}, f)
    for k in OHLC_CURVES:
        print(f"{k} history: {len(front_bars.get(k, []))} front-month bars, {len(OHLC.get(k, []))} contracts, {sum(len(c['rows']) for c in OHLC.get(k, []))} contract bars")
    print(f"yf.json: {len(out['quotes'])} quotes, {len(out['history'])} histories, {len(out['curves'])} curves, {len(out['errors'])} errors")
    for e in out["errors"]:
        print("  " + e)
    for q in out["quotes"].values():
        print(f"  {q['symbol']:10} {q['price']}  prev {q['prev']}  {q['time']}")
    for k, c in out["curves"].items():
        print(f"  curve {k} ({len(c['points'])} months): " + "  ".join(f"{p['contract']}:{p['price']}" for p in c["points"]))
    return 0 if out["quotes"] else 1


if __name__ == "__main__":
    sys.exit(main())
