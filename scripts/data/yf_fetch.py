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
from datetime import datetime, timedelta, timezone

import yfinance as yf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, ".cache", "yf.json")

QUOTES = [
    # id, symbol, decimals (names and units live in yahoo.mjs QUOTES)
    ("wti", "CL=F", 2), ("brent", "BZ=F", 2), ("ng", "NG=F", 3), ("rb", "RB=F", 4), ("ho", "HO=F", 4), ("ttf", "TTF=F", 2),
    ("cad", "CAD=X", 4), ("eur", "EURUSD=X", 4), ("dxy", "DX-Y.NYB", 2),
    ("us10y", "^TNX", 3), ("us5y", "^FVX", 3), ("us30y", "^TYX", 3), ("us3m", "^IRX", 3),
    ("gold", "GC=F", 1), ("spx", "ES=F", 2), ("vix", "^VIX", 2),
    ("xeg", "XEG.TO", 2), ("cnq", "CNQ.TO", 2), ("su", "SU.TO", 2), ("cve", "CVE.TO", 2), ("imo", "IMO.TO", 2), ("enb", "ENB.TO", 2), ("trp", "TRP.TO", 2),
]
HISTORY = ["CL=F", "BZ=F", "NG=F", "RB=F", "HO=F", "TTF=F", "DX-Y.NYB", "GC=F", "ES=F", "^VIX",
           "XEG.TO", "CNQ.TO", "SU.TO", "CVE.TO", "IMO.TO", "ENB.TO", "TRP.TO"]
CURVES = [("wti", "CL", 2), ("brent", "BZ", 2), ("ng", "NG", 3)]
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


def curve(cid, root, d):
    now = datetime.now(timezone.utc)
    cand = []
    # look at 18 delivery months, then keep the first 12 that are really trading
    for k in range(18):
        m = (now.month - 1 + k) % 12
        y = now.year + (now.month - 1 + k) // 12
        sym = f"{root}{MCODE[m]}{str(y)[2:]}.NYM"
        try:
            h = yf.Ticker(sym).history(period="1mo", interval="1d", auto_adjust=False)
        except Exception:
            continue
        if h.empty:
            continue
        closes = daily(h)
        if not closes:
            continue
        cand.append((y * 12 + m, m, y, sym, closes))
        time.sleep(0.15)
    if not cand:
        raise RuntimeError("no contracts")
    # An expired contract keeps its last bar. Keep only contracts whose last bar is
    # within 3 days of the newest bar of any contract, so a dead month is never the front.
    newest = max(c[4][-1][0] for c in cand)
    cutoff_live = (datetime.fromisoformat(newest) - timedelta(days=3)).date().isoformat()
    pts = []
    for ym, m, y, sym, closes in cand:
        if closes[-1][0] < cutoff_live:
            continue
        last = closes[-1][0]
        cutoff = (datetime.fromisoformat(last) - timedelta(days=7)).date().isoformat()
        wk = [v for dd, v in closes if dd <= cutoff]
        pts.append({"contract": f"{MNAME[m]} {y}", "symbol": sym, "ym": ym, "price": rd(closes[-1][1], d),
                    "weekAgo": rd(wk[-1], d) if wk else None, "date": last})
        if len(pts) >= 12:
            break
    if len(pts) < 3:
        raise RuntimeError(f"only {len(pts)} contracts")
    by = {x["ym"]: x["price"] for x in pts}
    f = pts[0]["ym"]
    def spread(n):
        # n months after the front delivery month; None if that month is missing
        return rd(by[f] - by[f + n], d) if (f + n) in by else None
    m1m2 = spread(1)
    return {
        "points": pts,
        "spreads": {"m1m2": m1m2, "m1m6": spread(5), "m1m12": spread(11)},
        # the front spread only: M1 against M6 flips with the season for gas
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
    for sym in HISTORY:
        try:
            out["history"][sym] = daily(yf.Ticker(sym).history(period="3y", interval="1d", auto_adjust=False))
        except Exception as e:
            out["errors"].append(f"history {sym}: {type(e).__name__}: {e}")
        time.sleep(0.15)
    for cid, root, d in CURVES:
        try:
            out["curves"][cid] = curve(cid, root, d)
        except Exception as e:
            out["errors"].append(f"curve {cid}: {type(e).__name__}: {e}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(out, f)
    print(f"yf.json: {len(out['quotes'])} quotes, {len(out['history'])} histories, {len(out['curves'])} curves, {len(out['errors'])} errors")
    for e in out["errors"]:
        print("  " + e)
    for q in out["quotes"].values():
        print(f"  {q['symbol']:10} {q['price']}  prev {q['prev']}  {q['time']}")
    for k, c in out["curves"].items():
        print(f"  curve {k}: " + "  ".join(f"{p['contract']}:{p['price']}" for p in c["points"]))
    return 0 if out["quotes"] else 1


if __name__ == "__main__":
    sys.exit(main())
