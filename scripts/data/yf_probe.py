# Probe: can yfinance (curl_cffi, Chrome fingerprint) reach Yahoo from this runner?
import yfinance as yf
syms = ["CL=F", "BZ=F", "NG=F", "RB=F", "HO=F", "CAD=X", "^TNX", "DX-Y.NYB", "CLF27.NYM", "CLG27.NYM"]
for s in syms:
    try:
        t = yf.Ticker(s)
        fi = t.fast_info
        h = t.history(period="5d", interval="1d")
        print(f"{s:10} last={fi.get('lastPrice')} prev={fi.get('previousClose')} rows={len(h)} lastbar={h.index[-1] if len(h) else None}")
    except Exception as e:
        print(f"{s:10} ERROR {type(e).__name__}: {e}")
print("yfinance", yf.__version__)
