"""Tải dữ liệu thật cho màn Giả định · Phố Wall 2008.
Chạy:  python tools/fetch_wall2008.py
Ra:    data/real-wall2008.json và js/data/real-wall2008.js

Nguồn:
- Yahoo Finance (yfinance): ^GSPC (S&P 500), SPY (khối lượng để ước độ sâu thị trường), GS, JPM, AIG, GC=F (vàng COMEX).
  AIG gộp cổ phiếu 1:20 ngày 1/7/2009; Yahoo đã điều chỉnh toàn bộ lịch sử nên script chia lại cho 20
  để giá khớp với giá báo chí năm 2008 (giá "trước gộp").
- FRED (St. Louis Fed): VIXCLS, DFF, TEDRATE, DGS10, CSUSHPINSA.
- Lehman (LEH, sau phá sản là LEHMQ): đã huỷ niêm yết, không có ở nguồn miễn phí. Giá nhập tay từ báo chí, gần đúng.
"""
import sys
import pandas as pd
from _common import fred, yahoo, on_or_before, r, write

SESSIONS = ['2008-09-12', '2008-09-15', '2008-09-17', '2008-09-29', '2008-10-10', '2008-10-13', '2008-11-20', '2009-03-09', '2009-12-31']
START, END = '2008-06-01', '2010-01-08'

# Lehman: giá đóng cửa nhập tay. 12/9 và 15/9 là giá NYSE (báo chí ngày 13/9 và 16/9/2008);
# từ 17/9 là giá giao dịch OTC (LEHMQ) làm tròn, gần đúng.
LEH_MANUAL = [3.65, 0.21, 0.13, 0.13, 0.05, 0.05, 0.05, 0.03, 0.0]
LEH_NOTE = 'Nhập tay: 12/9/2008 đóng cửa 3,65 USD, 15/9/2008 đóng cửa 0,21 USD (NYSE, theo báo chí); sau đó là giá OTC của LEHMQ, làm tròn, gần đúng.'


def main():
    out = {'meta': {'sources': [
        {'name': 'Yahoo Finance qua yfinance', 'items': '^GSPC, SPY, GS, JPM, AIG, GC=F', 'url': 'https://finance.yahoo.com/'},
        {'name': 'FRED, Federal Reserve Bank of St. Louis', 'items': 'VIXCLS, DFF, TEDRATE, DGS10, CSUSHPINSA', 'url': 'https://fred.stlouisfed.org/'},
        {'name': 'Lehman Brothers (LEH/LEHMQ)', 'items': LEH_NOTE},
        {'name': 'Mốc sự kiện', 'items': 'The Financial Crisis: A Timeline of Events and Policy Actions, Federal Reserve Bank of St. Louis', 'url': 'https://www.stlouisfed.org/financial-crisis/full-timeline'},
    ], 'notes': [
        'Giá AIG đã chia lại cho 20 để về giá trước đợt gộp cổ phiếu 1:20 ngày 1/7/2009.',
        'Vàng là giá hợp đồng tương lai COMEX (GC=F), gần với giá giao ngay.',
        'adv = trung bình giá trị giao dịch 20 phiên trước mỗi mốc, triệu USD; S&P 500 dùng quỹ SPY.',
    ]}, 'sessions': SESSIONS, 'px': {}, 'adv': {}, 'macro': {}, 'daily': {}}

    ysym = {'spx': '^GSPC', 'gs': 'GS', 'jpm': 'JPM', 'aig': 'AIG', 'gold': 'GC=F', 'spy': 'SPY'}
    Y = {}
    for k, t in ysym.items():
        print('Yahoo', t, '...'); Y[k] = yahoo(t, START, END)
    Y['aig'] = Y['aig'].assign(Close=Y['aig']['Close'] / 20, Volume=Y['aig']['Volume'] * 20)

    for k in ['spx', 'gs', 'jpm', 'aig', 'gold']:
        out['px'][k] = [r(on_or_before(Y[k]['Close'], d), 2 if k != 'aig' else 3) for d in SESSIONS]
    out['px']['leh'] = LEH_MANUAL

    for k, src in [('spx', 'spy'), ('gs', 'gs'), ('jpm', 'jpm'), ('aig', 'aig')]:
        dv = (Y[src]['Close'] * Y[src]['Volume'] / 1e6).rolling(20).mean()
        out['adv'][k] = [r(on_or_before(dv, d), 0) for d in SESSIONS]

    for k in ['VIXCLS', 'DFF', 'TEDRATE', 'DGS10']:
        print('FRED', k, '...'); s = fred(k, START, END)
        out['macro'][k] = [r(on_or_before(s, d), 2) for d in SESSIONS]
    cs = fred('CSUSHPINSA', '2005-01-01', '2010-01-01')
    out['macro']['CSUSHPINSA_monthly'] = {d.strftime('%Y-%m'): r(v, 2) for d, v in cs.items()}

    # chuỗi ngày để vẽ biểu đồ: S&P 500 và VIX từ 1/9/2008 đến 31/12/2009
    vix = fred('VIXCLS', '2008-09-01', '2009-12-31')
    spx = Y['spx']['Close']; spx = spx[(spx.index >= '2008-09-01') & (spx.index <= '2009-12-31')]
    out['daily'] = {'dates': [d.strftime('%Y-%m-%d') for d in spx.index], 'spx': [r(v, 2) for v in spx.values],
                    'vix': [r(on_or_before(vix, d), 2) for d in spx.index]}

    # kiểm tra nhanh với giá đóng cửa S&P 500 đã biết
    known = {'2008-09-15': 1192.70, '2008-09-29': 1106.42, '2009-03-09': 676.53}
    for d, v in known.items():
        got = out['px']['spx'][SESSIONS.index(d)]
        if got is None or abs(got - v) > 0.5:
            print('CẢNH BÁO: S&P 500 ngày', d, 'là', got, 'khác giá đã biết', v, file=sys.stderr)
    write('real-wall2008', out, 'wall2008')


if __name__ == '__main__':
    main()
