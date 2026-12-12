"""Download the public inputs for the Montney well map into .cache/wells.

Sources (all public, no login):
  AER ST37: Alberta well list with surveyed 3D well paths (file geodatabase)
  Petrinex Alberta public data: field and pool codes, monthly conventional volumetrics
  Alberta Geological Survey, Geological Framework of Alberta v4: Montney unit surfaces
  BC Energy Regulator (IRIS): wells, directional surveys, formation tops, codes, production

Run: python scripts/wells/fetch.py   (then scripts/wells/build.py)
Files already downloaded this month are kept, so a rerun only fetches what is missing.
"""
import datetime as dt, io, os, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = os.path.join(ROOT, '.cache', 'wells')
UA = {'User-Agent': 'polygon-intel-wells/1.0'}

AER_ST37 = 'https://static.aer.ca/prd/documents/sts/st37/ST_37_GeoDB.zip'
POOLS = 'https://www.petrinex.gov.ab.ca/bbreports/PRAFieldandPoolCodes.csv'
VOL = 'https://www.petrinex.gov.ab.ca/publicdata/API/Files/AB/Vol/{m}/CSV'
# AGS Geological Framework of Alberta v4, elevation surfaces (GeoTIFF, metres above sea level)
AGS = {
    'top_56_uMo': '975c2f77a36044329042df05ccb95468',    # top upper Montney (a.k.a. lower Doig siltstone)
    'top_57_mMoA': 'f58efa415560481195207ee0dd9a287e',   # top middle Montney A
    'top_58_tbd': 'df26767dbe5049658a988a4af2d85091',    # top Montney turbidite
    'top_59_mMoB': 'b96c79a80c5141d98e81b28a05f96060',   # top middle Montney B
    'top_62_lMo': '440c969aa9ec459cabb8e8f95609d7dc',    # top lower Montney
    'base_62_lMo': 'fffab9b2c23d429a9781fbf32132e709',   # base lower Montney (base of the Montney)
}
AGS_URL = 'https://www.arcgis.com/sharing/rest/content/items/{id}/data'
BC = ['drill_csv.zip', 'dir_survey_csv.zip', 'prod_csv.zip']
BC_URL = 'https://iris.bcogc.ca/download/{f}'


def get(url, path, tries=4):
    if os.path.exists(path) and os.path.getsize(path) > 0 and time.time() - os.path.getmtime(path) < 20 * 86400:
        return path
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=900) as r:
                b = r.read()
            tmp = path + '.part'
            open(tmp, 'wb').write(b)
            os.replace(tmp, path)
            print(f'  {os.path.basename(path)}: {len(b) / 1e6:.1f} MB', flush=True)
            return path
        except Exception as e:
            if getattr(e, 'code', None) == 404:
                raise
            print(f'  retry {url}: {e}', flush=True)
            time.sleep(5 * (i + 1))
    raise RuntimeError(f'failed: {url}')


def months(n=60):
    """The last n production months, newest last (Petrinex keeps the current year plus four)."""
    m = dt.date.today().replace(day=1)
    out = []
    for _ in range(n + 2):
        m = (m - dt.timedelta(days=1)).replace(day=1)
        out.append(m.strftime('%Y-%m'))
    return sorted(out)[-n:]


def vol(m):
    """One month of Alberta volumetrics, stored as the inner CSV zip (about 8 MB)."""
    path = os.path.join(C, 'vol', f'{m}.zip')
    try:
        get(VOL.format(m=m), path)
    except Exception as e:
        print(f'  vol {m}: not available ({e})', flush=True)
        return None
    return path


def main():
    for d in ['', 'vol', 'ags', 'bc']:
        os.makedirs(os.path.join(C, d), exist_ok=True)
    print('AER ST37 geodatabase', flush=True)
    z = get(AER_ST37, os.path.join(C, 'st37_gdb.zip'))
    gdb = os.path.join(C, 'st37')
    if not os.path.isdir(gdb) or os.path.getmtime(gdb) < os.path.getmtime(z):
        zipfile.ZipFile(z).extractall(gdb)
    print('Petrinex pool codes', flush=True)
    get(POOLS, os.path.join(C, 'pools.csv'))
    print('AGS Montney surfaces', flush=True)
    for k, i in AGS.items():
        get(AGS_URL.format(id=i), os.path.join(C, 'ags', f'{k}.tif'))
    print('BC Energy Regulator', flush=True)
    for f in BC:
        get(BC_URL.format(f=f), os.path.join(C, 'bc', f))
    print('Petrinex monthly volumetrics', flush=True)
    with ThreadPoolExecutor(6) as ex:
        got = [p for p in ex.map(vol, months()) if p]
    print(f'{len(got)} months', flush=True)
    if len(got) < 24:
        sys.exit('too few volumetric months')


if __name__ == '__main__':
    main()
