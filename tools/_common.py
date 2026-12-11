"""Hàm dùng chung cho các script tải dữ liệu của Planora."""
import io, json, os, datetime as dt
import requests
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'planora-data-script/1.0'}


def fred(series, start, end):
    """Tải một chuỗi FRED dạng CSV công khai (fredgraph.csv, không cần key).
    Nếu đặt biến môi trường FRED_API_KEY thì dùng API chính thức."""
    key = os.environ.get('FRED_API_KEY')
    if key:
        r = requests.get('https://api.stlouisfed.org/fred/series/observations', params={
            'series_id': series, 'api_key': key, 'file_type': 'json', 'observation_start': start, 'observation_end': end}, headers=UA, timeout=60)
        r.raise_for_status()
        obs = r.json()['observations']
        s = pd.Series({pd.Timestamp(o['date']): (float(o['value']) if o['value'] not in ('.', '') else None) for o in obs}, dtype='float64')
    else:
        r = requests.get('https://fred.stlouisfed.org/graph/fredgraph.csv', params={'id': series, 'cosd': start, 'coed': end}, timeout=60)  # FRED treo kết nối nếu User-Agent lạ, dùng UA mặc định của requests
        r.raise_for_status()
        df = pd.read_csv(io.StringIO(r.text))
        df.columns = ['date', 'v']
        df['v'] = pd.to_numeric(df['v'], errors='coerce')
        s = pd.Series(df['v'].values, index=pd.to_datetime(df['date']))
    return s.dropna().sort_index()


def yahoo(ticker, start, end):
    """Giá đóng cửa (đã điều chỉnh chia/gộp cổ phiếu, chưa điều chỉnh cổ tức) và khối lượng từ Yahoo Finance qua yfinance."""
    import yfinance as yf
    df = yf.download(ticker, start=start, end=end, auto_adjust=False, progress=False, actions=False)
    if df is None or df.empty:
        raise RuntimeError(f'Yahoo Finance không trả dữ liệu cho {ticker}')
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df.index = pd.to_datetime(df.index).tz_localize(None)
    return df[['Close', 'Volume']].dropna(subset=['Close'])


def on_or_before(s, date):
    """Giá trị của phiên gần nhất tại hoặc trước ngày cho trước."""
    s = s[s.index <= pd.Timestamp(date)]
    if s.empty:
        return None
    return float(s.iloc[-1])


def r(v, n=4):
    return None if v is None else round(float(v), n)


def write(name, obj, js_global):
    """Ghi data/<name>.json và js/data/<name>.js (bản bọc để game đọc được cả khi mở file trực tiếp)."""
    obj.setdefault('meta', {})['generated'] = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    txt = json.dumps(obj, ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, 'data', name + '.json'), 'w', encoding='utf-8') as f:
        f.write(txt)
    with open(os.path.join(ROOT, 'js', 'data', name + '.js'), 'w', encoding='utf-8') as f:
        f.write('/* Tự sinh bởi tools/ — đừng sửa tay. Nguồn: xem meta.sources. */\n'
                f'(window.PLANORA = window.PLANORA || {{}}).REAL = Object.assign(window.PLANORA.REAL || {{}}, {{ {js_global}: {txt} }});\n')
    print('Đã ghi', os.path.join('data', name + '.json'), 'và', os.path.join('js', 'data', name + '.js'))
