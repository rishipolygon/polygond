# TEMPORARY: CME WCS / AECO contracts on Yahoo? Removed before merge.
import yfinance as yf
for s in ['WCC=F', 'WCS=F', 'AEC=F', 'AECO=F', 'NGAECO=F', 'WJ=F', 'CNP=F']:
    try:
        h = yf.Ticker(s).history(period='5d')
        print('yf', s, len(h), h['Close'].tail(2).tolist() if len(h) else '')
    except Exception as e:
        print('yf', s, 'err', e)
