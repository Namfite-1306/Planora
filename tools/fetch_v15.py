"""Planora v1.5 · tải một lần giá đóng cửa thật cho ba màn chơi (2008 kéo dài, Việt Nam 2019–2020 kéo dài, thuế quan 2024–2025).
Chạy:  py -3.14 tools/fetch_v15.py   (hoặc python tools/fetch_v15.py trong tools/.venv)
Ghi:   data/raw_v15.json  và in bản tóm tắt ra màn hình.
Nguồn: Yahoo Finance qua yfinance (giá đóng cửa chưa điều chỉnh cổ tức, khối lượng), FRED (fredgraph.csv, không cần key).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import ROOT, fred, yahoo, on_or_before, r

SETS = {
    'w08': {
        'dates': ['2007-07-02', '2007-10-09', '2008-03-14', '2008-06-30', '2008-09-12', '2008-09-15', '2008-09-17', '2008-09-29',
                  '2008-10-10', '2008-10-13', '2008-11-20', '2009-03-09', '2009-12-31'],
        'tickers': ['^GSPC', 'SPY', 'GS', 'JPM', 'AIG', 'GC=F', 'TLT', 'SHY', 'LQD', 'XLP'],
        'adv': ['SPY', 'GS', 'JPM', 'AIG', 'TLT', 'SHY', 'LQD', 'XLP'],
        'fred': ['VIXCLS', 'TEDRATE', 'DFF', 'DGS10', 'DGS3MO'],
        'start': '2007-05-01', 'end': '2010-01-08',
    },
    'vn20': {
        'dates': ['2019-06-28', '2019-09-30', '2019-12-31', '2020-01-31', '2020-02-28', '2020-03-31', '2020-04-29', '2020-05-29', '2020-06-30', '2020-12-31'],
        'tickers': ['HVN.VN', 'VJC.VN', 'HPG.VN', 'HSG.VN', 'NKG.VN', 'FPT.VN', 'CMG.VN', 'DHG.VN', 'IMP.VN', 'DMC.VN', 'MWG.VN', 'PNJ.VN', 'FRT.VN',
                    'E1VFVN30.VN', 'VCB.VN', 'GC=F', 'VND=X'],
        'adv': [], 'fred': [], 'start': '2019-05-01', 'end': '2021-01-08',
    },
    'tar': {
        'dates': ['2024-06-28', '2024-09-30', '2024-11-06', '2024-12-31', '2025-04-01', '2025-04-09', '2025-05-30', '2025-07-31', '2025-09-30'],
        'tickers': ['E1VFVN30.VN', 'FUEVFVND.VN', 'VHC.VN', 'ANV.VN', 'PTB.VN', 'TCM.VN', 'MSH.VN', 'KBC.VN', 'SZC.VN', 'GMD.VN', 'FPT.VN',
                    'VCB.VN', 'TCB.VN', 'MBB.VN', 'HPG.VN', 'HSG.VN', 'MWG.VN', 'PNJ.VN', 'GC=F', 'VND=X', '^GSPC'],
        'adv': [], 'fred': ['DFF', 'VIXCLS'], 'start': '2024-05-01', 'end': '2025-10-08',
    },
}


def main():
    out = {'meta': {'sources': ['Yahoo Finance qua yfinance', 'FRED, Ngân hàng Dự trữ Liên bang St. Louis']}}
    for name, S in SETS.items():
        o = {'dates': S['dates'], 'px': {}, 'adv': {}, 'fred': {}, 'missing': []}
        for t in S['tickers']:
            try:
                df = yahoo(t, S['start'], S['end'])
                c = df['Close']
                o['px'][t] = [r(on_or_before(c, d), 4) for d in S['dates']]
                o['px'][t + '@date'] = [str(c[c.index <= d].index[-1].date()) if (c.index <= d).any() else None for d in S['dates']]
                if t in S['adv']:
                    dv = (df['Close'] * df['Volume']).rolling(20).mean() / 1e6
                    o['adv'][t] = [r(on_or_before(dv, d), 0) for d in S['dates']]
                print(name, t, 'ok', o['px'][t])
            except Exception as e:
                o['missing'].append(t); print(name, t, 'LỖI', e)
        for f in S['fred']:
            try:
                s = fred(f, S['start'], S['end'])
                o['fred'][f] = [r(on_or_before(s, d), 3) for d in S['dates']]
                print(name, f, 'ok', o['fred'][f])
            except Exception as e:
                o['missing'].append(f); print(name, f, 'LỖI', e)
        out[name] = o
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    p = os.path.join(ROOT, 'data', 'raw_v15.json')
    with open(p, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False)
    print('Đã ghi', p)
    print('JSON_BEGIN'); print(json.dumps(out, ensure_ascii=False, separators=(',', ':'))); print('JSON_END')


if __name__ == '__main__':
    main()
