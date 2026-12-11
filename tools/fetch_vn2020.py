"""Tải dữ liệu thật cho chương Du hành 07 · Đại dịch (Việt Nam 2019–2021).
Chạy:  python tools/fetch_vn2020.py
Ra:    data/real-vn2020.json và js/data/real-vn2020.js

Nguồn:
- vnstock (dữ liệu từ VCI/TCBS): giá đóng cửa ngày của VN-Index và các mã đại diện từng nhóm ngành, 2019–2021.
- Yahoo Finance (yfinance): vàng thế giới GC=F và tỷ giá USD/VND (VND=X) để quy đổi giá vàng sang VND.
- World Bank API: tăng trưởng GDP, lạm phát của Việt Nam và thế giới 2019–2021.
- NHNN và Tổng cục Thống kê (nay là Cục Thống kê): các mốc lãi suất điều hành và GDP theo quý nhập tay từ thông cáo chính thức (ghi link).
"""
import sys, time
import pandas as pd
import requests
from _common import yahoo, r, write, UA

START, END = '2019-01-01', '2021-12-31'
# mỗi rổ ngành là bình quân đều của các mã đại diện (game ẩn tên mã khi đang chơi)
BASKETS = {
    'travel': ['HVN', 'VJC'],
    'steel': ['HPG', 'HSG', 'NKG'],
    'tech': ['FPT', 'CMG'],
    'health': ['DHG', 'IMP', 'DMC'],
    'retail': ['MWG', 'PNJ', 'FRT'],
}
INDEX = 'VNINDEX'
# mốc lượt chơi chương 07: đóng cửa 31/12/2019 (mở lượt 1) và cuối các tháng 1–6/2020
TURNS = ['2019-12-31', '2020-01-31', '2020-02-28', '2020-03-31', '2020-04-29', '2020-05-29', '2020-06-30']

# NHNN: lãi suất tái cấp vốn (%/năm)
SBV_REFI = [
    {'from': '2019-09-16', 'rate': 6.0, 'src': 'Quyết định 1870/QĐ-NHNN'},
    {'from': '2020-03-17', 'rate': 5.0, 'src': 'https://vnbusiness.vn/ngan-hang-nha-nuoc-giam-hang-loat-lai-suat-dieu-hanh-tu-173.html'},
    {'from': '2020-05-13', 'rate': 4.5, 'src': 'https://vnbusiness.vn/ngan-hang/ngan-hang-nha-nuoc-tiep-tuc-giam-lai-suat-dieu-hanh-tu-13-5-1068341.html'},
    {'from': '2020-10-01', 'rate': 4.0, 'src': 'Quyết định 1606/QĐ-NHNN'},
]
# GSO: tăng trưởng GDP theo quý so với cùng kỳ (%), theo báo cáo quý IV/2020 và quý IV/2021
GSO_GDP_Q = {
    '2020Q1': 3.68, '2020Q2': 0.39, '2020Q3': 2.69, '2020Q4': 4.48, '2020': 2.91,
    '2021Q1': 4.72, '2021Q2': 6.73, '2021Q3': -6.02, '2021Q4': 5.22, '2021': 2.58,
}
GSO_SRC = ['https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2020/12/baocao-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2020/',
           'https://www.gso.gov.vn/du-lieu-va-so-lieu-thong-ke/2021/12/bao-cao-tinh-hinh-kinh-te-xa-hoi-quy-iv-va-nam-2021/']


# VN-Index nhập tay (dùng khi không có vnstock): giá đóng cửa HOSE theo báo chí, cho đúng 7 mốc TURNS
VNINDEX_MANUAL = dict(zip(TURNS, [960.99, 936.62, 880.16, 662.53, 768.98, 864.48, 824.94]))
VNINDEX_NOTE = 'Nhập tay giá đóng cửa VN-Index (HOSE) từ báo chí: 31/12/2019 960,99; 31/1/2020 936,62; 28/2/2020 880,16; 31/3/2020 662,53; 29/4/2020 768,98; 29/5/2020 864,48; 30/6/2020 824,94'


def has_vnstock():
    try:
        import vnstock  # noqa: F401
        return True
    except ImportError:
        return False


def yahoo_vn(sym):
    """Dự phòng khi không có vnstock: giá đóng cửa từ Yahoo Finance (mã .VN, đơn vị VND)."""
    return yahoo(sym + '.VN', START, END)['Close'].astype(float), 'Yahoo Finance (.VN)'


def vn_history(sym):
    """Giá đóng cửa ngày từ vnstock; thử API mới (Quote) rồi API cũ (Vnstock().stock)."""
    last = None
    for source in ('VCI', 'TCBS'):
        try:
            try:
                from vnstock import Quote
                df = Quote(symbol=sym, source=source).history(start=START, end=END, interval='1D')
            except ImportError:
                from vnstock import Vnstock
                df = Vnstock().stock(symbol=sym, source=source).quote.history(start=START, end=END, interval='1D')
            df['time'] = pd.to_datetime(df['time'])
            s = df.set_index('time')['close'].astype(float).sort_index()
            if len(s) > 100:
                return s, source
        except Exception as e:  # nguồn lỗi thì thử nguồn khác
            last = e
        time.sleep(1.5)
    raise RuntimeError(f'Không tải được {sym}: {last}')


def at(s, d):
    s = s[s.index <= pd.Timestamp(d)]
    return float(s.iloc[-1]) if len(s) else None


def worldbank(ind, country):
    url = f'https://api.worldbank.org/v2/country/{country}/indicator/{ind}'
    js = requests.get(url, params={'format': 'json', 'date': '2019:2021'}, timeout=60).json()  # API treo nếu User-Agent lạ, dùng UA mặc định
    return {row['date']: r(row['value'], 2) for row in js[1]} if len(js) > 1 and js[1] else {}


def main():
    out = {'meta': {'sources': [
        {'name': 'vnstock (dữ liệu VCI/TCBS)', 'items': 'VN-Index và ' + ', '.join(sum(BASKETS.values(), [])), 'url': 'https://github.com/thinh-vu/vnstock'},
        {'name': 'Yahoo Finance qua yfinance', 'items': 'GC=F (vàng), VND=X (USD/VND)', 'url': 'https://finance.yahoo.com/'},
        {'name': 'World Bank Open Data', 'items': 'NY.GDP.MKTP.KD.ZG, FP.CPI.TOTL.ZG', 'url': 'https://data.worldbank.org/'},
        {'name': 'Ngân hàng Nhà nước Việt Nam', 'items': 'Lãi suất tái cấp vốn, nhập tay', 'url': 'https://www.sbv.gov.vn/'},
        {'name': 'Tổng cục Thống kê', 'items': 'GDP theo quý, nhập tay', 'url': GSO_SRC[0]},
    ], 'notes': [
        'Rổ ngành = bình quân đều các mã đại diện, chỉ số 100 = đóng cửa 31/12/2019.',
        'Giá cổ phiếu từ vnstock là giá đã điều chỉnh theo quyền, đơn vị nghìn đồng.',
        'Vàng là giá vàng thế giới quy đổi VND, không phải giá vàng miếng SJC trong nước.',
    ]}, 'turns': TURNS, 'baskets': BASKETS, 'monthly': {}, 'turnIndex': {}, 'macro': {}}

    series, used = {}, {}
    use_vnstock = has_vnstock()
    if use_vnstock:
        syms = [INDEX] + sum(BASKETS.values(), [])
    else:
        print('Không có vnstock: lấy cổ phiếu từ Yahoo Finance (.VN), VN-Index nhập tay.')
        syms = sum(BASKETS.values(), [])
        series[INDEX] = pd.Series({pd.Timestamp(d): v for d, v in VNINDEX_MANUAL.items()}).sort_index()
        used[INDEX] = 'Nhập tay (báo chí)'
        out['meta']['sources'][0] = {'name': 'Yahoo Finance qua yfinance', 'items': ', '.join(s + '.VN' for s in syms), 'url': 'https://finance.yahoo.com/'}
        out['meta']['sources'].append({'name': 'VN-Index (HOSE)', 'items': VNINDEX_NOTE})
        out['meta']['notes'][1] = 'Giá cổ phiếu lấy từ Yahoo Finance (mã .VN), đơn vị VND, theo cách điều chỉnh riêng của Yahoo (khác vnstock).'
        out['meta']['notes'].append('VN-Index nhập tay cho 7 mốc lượt chơi; monthly.VNINDEX chỉ có các tháng đó.')
    for sym in syms:
        print('vnstock' if use_vnstock else 'Yahoo', sym, '...')
        series[sym], used[sym] = vn_history(sym) if use_vnstock else yahoo_vn(sym)
    gold = yahoo('GC=F', START, END)['Close']; fx = yahoo('VND=X', START, END)['Close']
    gold_vnd = (gold * fx.reindex(gold.index).ffill() / 1e6).dropna()  # triệu VND/ounce
    series['GOLD_VND'] = gold_vnd
    out['meta']['vnstockSource'] = used

    month_ends = pd.date_range('2019-01-31', '2021-12-31', freq='ME')
    for sym, s in series.items():
        if sym == INDEX and not use_vnstock:
            out['monthly'][sym] = {pd.Timestamp(d).strftime('%Y-%m'): v for d, v in VNINDEX_MANUAL.items()}
            continue
        out['monthly'][sym] = {d.strftime('%Y-%m'): r(at(s, d), 2) for d in month_ends}

    def idx(syms):
        base = [at(series[x], TURNS[0]) for x in syms]
        return [r(sum(at(series[x], d) / b for x, b in zip(syms, base)) / len(syms) * 100, 1) for d in TURNS]
    for k, syms in BASKETS.items():
        out['turnIndex'][k] = idx(syms)
    out['turnIndex']['vnindex'] = idx([INDEX])
    out['turnIndex']['gold'] = idx(['GOLD_VND'])
    out['vnindexClose'] = [r(at(series[INDEX], d), 2) for d in TURNS]

    out['macro']['sbvRefi'] = SBV_REFI
    out['macro']['gsoGdpYoY'] = GSO_GDP_Q
    out['macro']['gsoSources'] = GSO_SRC
    out['macro']['usdvndMonthly'] = {d.strftime('%Y-%m'): r(at(fx, d), 0) for d in month_ends}
    for name, ind in [('gdpGrowth', 'NY.GDP.MKTP.KD.ZG'), ('inflation', 'FP.CPI.TOTL.ZG')]:
        out['macro'][name] = {'VN': worldbank(ind, 'VN'), 'WLD': worldbank(ind, 'WLD')}

    vi = out['vnindexClose']
    if not vi[0] or abs(vi[0] - 960.99) > 2:
        print('CẢNH BÁO: VN-Index 31/12/2019 =', vi[0], 'khác 960,99 đã biết', file=sys.stderr)
    write('real-vn2020', out, 'vn2020')


if __name__ == '__main__':
    main()
