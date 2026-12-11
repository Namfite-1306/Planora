/* Planora · trip-2020.js · Hành trình thời gian: Việt Nam, 31/12/2019 → 30/6/2020
 * Chỉ có thị trường: một tài khoản 1 tỷ đồng, sáu phiên (mỗi phiên là một tháng), tin thật, lời đồn lộ đúng sai ở phiên sau.
 * Giá: rổ cổ phiếu đại diện (bình quân đều, 100 = đóng cửa 31/12/2019) và VN-Index từ js/data/real-vn2020.js.
 * Không có dữ liệu thật thì dùng chuỗi mô phỏng theo xu hướng và ghi rõ.
 * Trạng thái: store.trip (lượt đang chơi), store.tripRes (kết quả tốt nhất). Thao tác có tiền tố T.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const N = 6, START = 1000, STEPS = [50, 200];
  const FEE_BUY = 0.0015, FEE_SELL = 0.0025, FEE_GOLD = 0.005;
  const DATES = ['31/12/2019', '31/1/2020', '28/2/2020', '31/3/2020', '29/4/2020', '29/5/2020', '30/6/2020'];

  const ASSETS = [
    { id: 'vni', tk: 'VNI', name: 'Quỹ chỉ số VN-Index', sub: 'Cả thị trường HOSE', color: '#4a7bd1' },
    { id: 'travel', tk: 'HVN·VJC', name: 'Hàng không', sub: 'Vietnam Airlines, Vietjet', color: '#d1643f' },
    { id: 'steel', tk: 'HPG·HSG·NKG', name: 'Thép', sub: 'Hòa Phát, Hoa Sen, Nam Kim', color: '#8a96a3' },
    { id: 'tech', tk: 'FPT·CMG', name: 'Công nghệ', sub: 'FPT, CMC', color: '#3fb6a8' },
    { id: 'health', tk: 'DHG·IMP·DMC', name: 'Dược', sub: 'Dược Hậu Giang, Imexpharm, Domesco', color: '#7fc36a' },
    { id: 'retail', tk: 'MWG·PNJ·FRT', name: 'Bán lẻ', sub: 'Thế Giới Di Động, PNJ, FPT Retail', color: '#c7a13a' },
    { id: 'gold', tk: 'VÀNG', name: 'Vàng', sub: 'Giá thế giới quy đổi VND', color: '#e0b84a' },
  ];
  const A = Object.fromEntries(ASSETS.map((x) => [x.id, x]));

  /* ---------- Giá ---------- */
  const SIM = {
    vni: [960.99, 941.8, 884.3, 672.7, 730.4, 836.1, 874.5], travel: [100, 97, 86, 60, 52, 57, 61], steel: [100, 99, 95, 72, 77, 90, 101],
    tech: [100, 101, 97, 75, 83, 95, 104], health: [100, 104, 111, 97, 108, 115, 112], retail: [100, 99, 93, 73, 78, 90, 97], gold: [100, 103, 106, 108, 112, 114, 117],
  };
  const RV = (G.REAL && G.REAL.vn2020) || null;
  const ok7 = (a) => Array.isArray(a) && a.length >= 7 && a.every((x) => x > 0);
  const PX = {}; let real = false;
  for (const x of ASSETS) {
    let s = null;
    if (RV) {
      if (x.id === 'vni') s = ok7(RV.vnindexClose) ? RV.vnindexClose : RV.turnIndex && ok7(RV.turnIndex.vnindex) ? RV.turnIndex.vnindex.map((v) => v * 9.6099) : null;
      else s = RV.turnIndex && ok7(RV.turnIndex[x.id]) ? RV.turnIndex[x.id] : null;
    }
    if (s) real = true;
    PX[x.id] = (s || SIM[x.id]).slice(0, 7);
  }
  const chg = (a, t) => PX[a][t + 1] / PX[a][t] - 1; // biến động trong tháng sau phiên t

  /* ---------- Tin thật theo phiên (điều đã xảy ra tới ngày của phiên) ---------- */
  const SRC = {
    VH: ['Vũ Hán', '#7a3b2e'], BYT: ['Bộ Y tế', '#2e6b5e'], WHO: ['WHO', '#2f5f9e'], CP: ['Chính phủ', '#9e2f2f'], NHNN: ['NHNN', '#6b4fa0'],
    FED: ['Fed', '#35506b'], TT: ['Thị trường', '#3a4652'], DL: ['Du lịch', '#a0662f'], MY: ['Mỹ', '#35506b'],
  };
  const SESS = [
    { title: 'Cuối năm yên ả', news: [
      ['VH', '31/12', 'Ủy ban Y tế Vũ Hán (Trung Quốc) thông báo 27 ca viêm phổi chưa rõ nguyên nhân.'],
      ['TT', '31/12', 'VN-Index khép lại năm 2019 ở 960,99 điểm. Bảng điện bình lặng, thanh khoản thấp trước kỳ nghỉ.'],
    ] },
    { title: 'Tết và tin xấu', news: [
      ['BYT', '23/1', 'Việt Nam ghi nhận hai ca nhiễm virus corona mới đầu tiên, tại TP.HCM.'],
      ['TT', '30/1', 'Phiên đầu tiên sau Tết: sắc đỏ phủ bảng điện, nhóm hàng không bị bán mạnh.'],
      ['WHO', '30/1', 'WHO tuyên bố dịch là tình trạng khẩn cấp y tế công cộng gây quan ngại quốc tế.'],
    ] },
    { title: 'Biên giới đóng lại', news: [
      ['CP', '1/2', 'Thủ tướng công bố dịch. Các hãng bay Việt Nam dừng mọi chuyến bay đến và đi Trung Quốc đại lục.'],
      ['BYT', '13/2', 'Cách ly toàn xã Sơn Lôi (Vĩnh Phúc) trong 20 ngày.'],
      ['BYT', '26/2', 'Cả 16 ca nhiễm tại Việt Nam đều đã khỏi bệnh.'],
      ['MY', '28/2', 'Chứng khoán Mỹ có tuần giảm mạnh nhất kể từ khủng hoảng 2008.'],
    ] },
    { title: 'Tháng Ba đen', news: [
      ['BYT', '6/3', 'Hà Nội ghi nhận ca nhiễm thứ 17, chấm dứt chuỗi 22 ngày không có ca mới.'],
      ['TT', '9/3', 'VN-Index mất hơn 6% trong một phiên, cú rơi mạnh nhất trong nhiều năm.'],
      ['WHO', '11/3', 'WHO tuyên bố Covid-19 là đại dịch toàn cầu.'],
      ['FED', '15/3', 'Fed hạ lãi suất về 0–0,25% và mua tài sản quy mô lớn.'],
      ['NHNN', '17/3', 'NHNN giảm lãi suất điều hành, lãi suất tái cấp vốn từ 6% xuống 5%.'],
      ['CP', '31/3', 'Chỉ thị 16: cách ly toàn xã hội trên cả nước trong 15 ngày, từ 1/4.'],
    ] },
    { title: 'Cả nước đứng yên', news: [
      ['TT', '20/4', 'Giá dầu WTI hợp đồng tháng 5 rơi xuống âm 37 USD một thùng, lần đầu trong lịch sử.'],
      ['TT', '4/2020', 'Giá vàng thế giới vượt 1.700 USD một ounce, cao nhất từ năm 2012.'],
      ['CP', '23/4', 'Phần lớn các tỉnh thành nới giãn cách, cửa hàng dần mở cửa trở lại.'],
    ] },
    { title: 'Mở cửa trở lại', news: [
      ['MY', '8/5', 'Tỷ lệ thất nghiệp của Mỹ tháng 4 vọt lên 14,7%.'],
      ['NHNN', '12/5', 'NHNN giảm lãi suất lần hai, tái cấp vốn còn 4,5%.'],
      ['DL', '5/2020', 'Ngành du lịch phát động kích cầu “Người Việt Nam đi du lịch Việt Nam”, đường bay nội địa tăng chuyến.'],
    ] },
  ];

  /* ---------- Lời đồn: đúng hay sai tính thẳng từ giá thật của tháng sau ---------- */
  const DESKP = { CH: ['Nhóm chat', '#5a6b7a'], DD: ['Diễn đàn', '#7a5a3a'], MG: ['Môi giới', '#3a6b5a'], DN: ['Đồng nghiệp', '#6a4a7a'] };
  const p1 = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x) * 100, 1)}%`;
  const NOISE_WHY = 'Nhiễu: không có nguồn, chỉ là tiếng ồn.';
  const DESK = [
    [['CH', 'Bệnh lạ bên Vũ Hán thôi, chẳng ảnh hưởng gì tới chứng khoán đâu.', (t) => ({ ok: chg('travel', t) > -0.05 && chg('vni', t) > -0.01, why: `Hàng không ${p1(chg('travel', t))}, VN-Index ${p1(chg('vni', t))} trong tháng 1.` })],
     ['MG', 'Thép đầu năm sẽ hút tiền nhờ đầu tư công.', (t) => ({ ok: chg('steel', t) > chg('vni', t), why: `Thép ${p1(chg('steel', t))} so với VN-Index ${p1(chg('vni', t))}.` })]],
    [['DD', 'Khẩu trang cháy hàng, cổ phiếu dược sẽ tăng gấp đôi!', (t) => ({ ok: chg('health', t) > 0.5, why: `Rổ dược tháng 2: ${p1(chg('health', t))}.` })],
     ['DN', 'Đóng đường bay Trung Quốc thì hàng không còn giảm nữa.', (t) => ({ ok: chg('travel', t) < 0, why: `Hàng không tháng 2: ${p1(chg('travel', t))}.` })]],
    [['CH', 'Đáy rồi, giờ là lúc múc!', (t) => ({ ok: chg('vni', t) > 0, why: `VN-Index tháng 3: ${p1(chg('vni', t))}.` })],
     ['MG', 'Có biến thì vàng là chỗ trú ẩn.', (t) => ({ ok: chg('gold', t) > chg('vni', t), why: `Vàng ${p1(chg('gold', t))} so với VN-Index ${p1(chg('vni', t))}.` })]],
    [['CH', 'Ngân hàng sắp phong tỏa tiền gửi, rút hết về đi!', () => ({ ok: false, why: 'Không có lệnh phong tỏa nào. Ngân hàng vẫn hoạt động suốt thời gian giãn cách.' })],
     ['MG', 'Lãi suất giảm rồi, cổ phiếu sẽ bật mạnh từ đáy.', (t) => ({ ok: chg('vni', t) > 0.05, why: `VN-Index tháng 4: ${p1(chg('vni', t))}.` })]],
    [['DD', 'Rổ dược sẽ còn tăng gấp đôi nữa.', (t) => ({ ok: chg('health', t) > 0.5, why: `Rổ dược tháng 5: ${p1(chg('health', t))}.` })],
     ['DN', 'Mở lại du lịch nội địa, hàng không sẽ dẫn đầu đà hồi.', (t) => ({ ok: chg('travel', t) > chg('vni', t), why: `Hàng không ${p1(chg('travel', t))} so với VN-Index ${p1(chg('vni', t))}.` })]],
    [['CH', 'Hồi xong rồi, tháng 6 còn tăng mạnh nữa.', (t) => ({ ok: chg('vni', t) > 0.03, why: `VN-Index tháng 6: ${p1(chg('vni', t))}.` })],
     ['MG', 'Thép đang được gom âm thầm.', (t) => ({ ok: chg('steel', t) > 0, why: `Thép tháng 6: ${p1(chg('steel', t))}.` })]],
  ];

  const SR = () => G.siren;
  const deskOf = (w, t) => { const base = DESK[t].map(([k, tx, f]) => [k, tx, f]); const ex = SR() ? SR().noise(w, t, 'vn').map(([k, tx]) => [k, tx, () => ({ ok: false, noise: true, why: NOISE_WHY })]) : []; return SR() ? SR().shuffle(w, t, base.concat(ex)) : base; };
  const sigOf = (w, t) => (SR() ? SR().signal(w, PX.vni, t) : null);
  /* ---------- Tiện ích ---------- */
  function nf(v, d = 0) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  const money = (x) => (Math.abs(x) >= 1000 ? `${nf(x / 1000, 2)} tỷ` : `${nf(x, Math.abs(x) < 10 ? 1 : 0)} tr`);
  const pct = p1;
  const cls = (x) => (x > 0.0005 ? 'up' : x < -0.0005 ? 'down' : '');
  const pxf = (a, v) => nf(v, a === 'vni' ? 2 : 1);
  const fee = (a) => (a === 'gold' ? FEE_GOLD : null);

  function blank() { return { step: 'intro', t: 0, cash: START, units: {}, ord: {}, hist: [START], err: [], last: null, nOrd: 0 }; }
  const val = (w, a, t) => (w.units[a] || 0) * PX[a][t == null ? w.t : t];
  const equity = (w, t) => w.cash + ASSETS.reduce((s, x) => s + val(w, x.id, t), 0);

  function check(w) {
    const err = []; let cash = w.cash;
    for (const x of ASSETS) { const d = w.ord[x.id] || 0; if (d < 0) { if (-d > val(w, x.id) + 0.01) err.push(`Bạn chỉ đang giữ ${money(val(w, x.id))} ${x.name}, không bán được ${money(-d)}.`); cash += -d * (1 - (fee(x.id) || FEE_SELL)); } }
    for (const x of ASSETS) { const d = w.ord[x.id] || 0; if (d > 0) cash -= d * (1 + (fee(x.id) || FEE_BUY)); }
    if (cash < -0.01) err.push(`Thiếu ${money(-cash)} tiền mặt cho các lệnh mua.`);
    return { err, cash };
  }
  function commit(w) {
    const c = check(w);
    if (c.err.length) { w.err = c.err; return false; }
    const E0 = equity(w), t0 = w.t, v0 = {};
    let n = 0;
    for (const x of ASSETS) {
      const d = w.ord[x.id] || 0, p = PX[x.id][w.t];
      if (!d) continue; n++;
      if (d < 0 && -d >= val(w, x.id) - 0.5) { w.cash += val(w, x.id) * (1 - (fee(x.id) || FEE_SELL)); w.units[x.id] = 0; continue; }
      w.units[x.id] = (w.units[x.id] || 0) + d / p;
      w.cash -= d > 0 ? d * (1 + (fee(x.id) || FEE_BUY)) : d * (1 - (fee(x.id) || FEE_SELL));
    }
    const Ea = equity(w);
    for (const x of ASSETS) v0[x.id] = val(w, x.id);
    w.nOrd += n;
    w.t++;
    const pnl = ASSETS.filter((x) => v0[x.id] > 0.01).map((x) => ({ a: x.id, v0: v0[x.id], d: val(w, x.id) - v0[x.id] }));
    const rum = deskOf(w, t0).map(([k, tx, f]) => Object.assign({ k, tx }, f(t0)));
    w.last = { t: t0, E0, Ea, fees: E0 - Ea, pnl, rum, n };
    w.hist.push(equity(w));
    w.ord = {}; w.err = []; w.step = 'after';
    return true;
  }
  function verdict(ret, bench) {
    if (ret >= 0.1) return ['Đi trước cơn sóng', 'Bạn kiếm lời giữa lúc cả thị trường hoảng loạn.'];
    if (ret > bench + 0.02) return ['Thắng thị trường', 'Bạn vẫn lỗ hoặc lãi ít, nhưng hơn hẳn người nằm im với VN-Index.'];
    if (ret >= -0.02) return ['Giữ được vốn', 'Sáu tháng bão tố và tài khoản gần như nguyên vẹn.'];
    return ['Bị sóng cuốn', 'Thị trường đã thắng ván này. Thử lại với nhịp khác?'];
  }
  function finish(store, w) {
    if (w.done) return; w.done = true;
    const E = equity(w), ret = E / START - 1, bench = PX.vni[N] / PX.vni[0] - 1;
    const prev = store.tripRes;
    const r = { diff: w.diff || 'normal', E, ret, bench, n: w.nOrd, v: verdict(ret, bench)[0], plays: (prev ? prev.plays : 0) + 1 };
    if (!prev || ret >= prev.ret) store.tripRes = r; else prev.plays = r.plays;
  }

  /* ---------- Giao diện ---------- */
  const sav = (bg, txt, h) => `<span class="sav" style="background:${bg}" aria-hidden="true">${h.esc(txt)}</span>`;
  const dot = (x) => `<i class="wdot" style="background:${x.color}" aria-hidden="true"></i>`;
  function spark(series, w = 220, hgt = 54, cls2 = '') {
    const mn = Math.min(...series), mx = Math.max(...series), sx = w / (series.length - 1);
    const pts = series.map((v, i) => `${(i * sx).toFixed(1)},${(hgt - 4 - ((v - mn) / (mx - mn || 1)) * (hgt - 8)).toFixed(1)}`).join(' ');
    return `<svg class="spark ${cls2}" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }

  function vIntro(store, w, h) {
    const r = store.tripRes;
    return `<div class="paper sc tintro">
      <span class="tag hist">Hành trình thời gian</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">Việt Nam, cuối 2019</h2>
      <p class="lead">31/12/2019. Vũ Hán vừa báo cáo một cụm viêm phổi lạ. Bạn có 1 tỷ đồng và sáu tháng.</p>
      <div class="wchips"><i>6 phiên, mỗi phiên một tháng</i><i>Vốn 1 tỷ đồng</i><i>Không vay, không bán khống</i><i>Phí mua 0,15% · bán 0,25%</i></div>
      ${r ? `<p class="wbest">Kỷ lục của bạn: ${money(r.E)} (${pct(r.ret)}) · ${h.esc(r.v)} · đã chơi ${r.plays} lần</p>` : ''}
      ${SR() ? SR().diffPick(store, h) : ''}
      <p class="small muted">${real ? 'Giá là giá lịch sử thật (Yahoo Finance, HOSE). Tin là sự kiện có thật. Tài khoản và lời đồn là hư cấu.' : 'Chưa có tệp dữ liệu thật: giá đang là chuỗi mô phỏng theo xu hướng.'}</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button><button class="btn primary" data-act="Tstart">Bắt đầu · 31/12/2019</button></div>
    </div>`;
  }

  function newsList(items, h) {
    return `<ul class="wnews">${items.map(([k, d, tx], i) => `<li class="nin" style="--i:${i}">${sav(SRC[k][1], k.slice(0, 3), h)}<div><b>${h.esc(SRC[k][0])}</b> <small class="muted">${h.esc(d)}</small><p>${h.esc(tx)}</p></div></li>`).join('')}</ul>`;
  }

  function vTrade(store, w, h) {
    const S = SESS[w.t], [s1, s2] = STEPS, c = check(w);
    const tape = ASSETS.map((x) => { const p = PX[x.id][w.t], q = w.t ? PX[x.id][w.t - 1] : null, dd = q ? p / q - 1 : 0; return `<span class="tki ${dd > 0 ? 'up' : dd < 0 ? 'dn' : ''}">${h.esc(x.name)} ${pxf(x.id, p)}${q ? ` ${dd >= 0 ? '▲' : '▼'}${nf(Math.abs(dd) * 100, 1)}%` : ''}</span>`; }).join('');
    const rows = ASSETS.map((x) => {
      const a = x.id, p = PX[a][w.t], prev = w.t ? PX[a][w.t - 1] : null, v = val(w, a), d = w.ord[a] || 0;
      const ctl = (dv) => { const dis = (dv < 0 && v + Math.min(0, d) + dv < -0.5) || (dv > 0 && d >= 0 && c.cash < 1); return `<button class="btn small" data-act="Tord" data-a="${a}" data-v="${dv}" ${dis ? 'disabled' : ''}>${dv > 0 ? '+' : '−'}${Math.abs(dv)} tr</button>`; };
      return `<div class="wo${d ? ' has' : ''}">
        <div class="wn">${dot(x)}<div><b>${h.esc(x.name)}</b> <small class="muted">${h.esc(x.tk)}</small><small>${h.esc(x.sub)}</small></div></div>
        <div class="wp"><b class="pf0" data-pf="${prev ? (p >= prev ? 'up' : 'dn') : ''}">${pxf(a, p)}</b>${prev ? `<small class="${cls(p / prev - 1)}">${pct(p / prev - 1)} tháng qua</small>` : '<small>&nbsp;</small>'}</div>
        <div class="wv"><small>Đang giữ</small><b>${v > 0.5 ? money(v) : '—'}</b></div>
        <div class="wctl">${ctl(-s2)}${ctl(-s1)}<span class="wamt${d > 0 ? ' up' : d < 0 ? ' down' : ''}" aria-live="polite">${d ? (d > 0 ? 'Mua ' : 'Bán ') + money(Math.abs(d)) : 'Không đặt lệnh'}</span>${ctl(s1)}${ctl(s2)}${v > 0.5 ? `<button class="btn small ghost" data-act="Tall" data-a="${a}">Bán hết</button>` : ''}</div>
      </div>`;
    }).join('');
    const nOrd = Object.values(w.ord).filter(Boolean).length;
    const E = equity(w);
    const errs = w.err && w.err.length ? `<div class="note warn" role="alert">${w.err.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : '';
    const desk = `<h3 style="margin:12px 0 4px">Lời đồn</h3><ul class="wnews desk">${deskOf(w, w.t).map(([k, tx], i) => `<li class="nin" style="--i:${i + S.news.length}">${sav(DESKP[k][1], k, h)}<div><b>${h.esc(DESKP[k][0])}</b><p>“${h.esc(tx)}”</p></div></li>`).join('')}</ul>`;
    return `<div class="tkr wtape" aria-hidden="true"><div class="tkr-run"><span>${tape}</span><span>${tape}</span></div></div><div class="wall">
      <section class="paper sc wcol">
        <div class="tick"><b>Phiên ${w.t + 1}/${N}</b><span>${h.esc(DATES[w.t])}</span></div>
        <h2 id="h" tabindex="-1" style="margin:6px 0">${h.esc(S.title)}</h2>
        ${SR() ? SR().box(sigOf(w, w.t), h) : ''}
        ${newsList(S.news, h)}
        ${desk}
      </section>
      <section class="paper sc wcol">
        <h3 style="margin-top:0">Bảng lệnh</h3>
        <div class="tsum"><div><small>Tổng tài sản</small><b>${money(E)}</b><small class="${cls(E / START - 1)}">${pct(E / START - 1)} từ đầu</small></div><div><small>Tiền mặt sau lệnh</small><b class="${c.cash < -0.01 ? 'down' : ''}">${money(c.cash)}</b></div></div>
        <div class="wb">${rows}</div>
        ${errs}
        <div class="row end" style="margin-top:10px">${nOrd ? '<button class="btn ghost small" data-act="Tclear">Xoá các lệnh</button>' : ''}<button class="btn primary" data-act="Tcommit">${nOrd ? `Khớp ${nOrd} lệnh, đóng phiên` : 'Không giao dịch, đóng phiên'}</button></div>
      </section></div>`;
  }

  function vAfter(store, w, h) {
    const L = w.last, E1 = equity(w), dE = E1 - L.E0, t0 = L.t;
    const mv = ASSETS.map((x) => ({ x, c: chg(x.id, t0) })).sort((a, b) => b.c - a.c);
    const pnl = L.pnl.length ? `<table class="calc small"><thead><tr><th>Bạn đang giữ</th><th>Biến động</th><th>Lãi/lỗ</th></tr></thead><tbody>${L.pnl.map((r) => `<tr><td>${dot(A[r.a])}${h.esc(A[r.a].name)}</td><td class="${cls(chg(r.a, t0))}">${pct(chg(r.a, t0))}</td><td class="${cls(r.d)}">${r.d >= 0 ? '+' : '−'}${money(Math.abs(r.d))}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Bạn cầm toàn tiền mặt trong tháng này.</p>';
    const rum = `<ul class="wnews desk reveal">${L.rum.map((r) => `<li>${sav(DESKP[r.k][1], r.k, h)}<div><b>${h.esc(DESKP[r.k][0])}</b> <span class="tag ${r.ok ? 'ok' : 'rumor'}">${r.ok ? 'Đúng' : r.noise ? 'Nhiễu' : 'Sai'}</span><p>“${h.esc(r.tx)}”</p><small>${h.esc(r.why)}</small></div></li>`).join('')}</ul>`;
    const last = w.t >= N;
    return `<div class="wall">
      <section class="paper sc wcol">
        <div class="tick"><b>Đóng phiên ${t0 + 1}/${N}</b><span>${h.esc(DATES[t0])} → ${h.esc(DATES[w.t])}</span></div>
        <div class="bigd ${cls(dE)}"><small>Tài khoản tháng này</small><b>${dE >= 0 ? '+' : '−'}${money(Math.abs(dE))}</b><span>${money(E1)} · ${pct(E1 / START - 1)} từ đầu</span></div>
        ${(() => { const j = SR() && SR().judge(sigOf(w, t0)); return j ? `<p class="sjudge"><span class="tag ${j.cls}">${h.esc(j.tag)}</span> ${h.esc(j.text)}</p>` : ''; })()}
        ${L.fees > 0.05 ? `<p class="small muted">Phí và thuế giao dịch: ${money(L.fees)}.</p>` : ''}
        ${pnl}
        <h3 style="margin:12px 0 4px">Bảng điện cả tháng</h3>
        <div class="mvlist">${mv.map(({ x, c }) => `<div class="${cls(c)}"><span>${dot(x)}${h.esc(x.name)}</span><b>${pct(c)}</b></div>`).join('')}</div>
      </section>
      <section class="paper sc wcol">
        <h3 style="margin-top:0">Lời đồn tháng trước</h3>
        ${rum}
        <div class="row end" style="margin-top:12px"><button class="btn primary" data-act="Tnext">${last ? 'Xem kết quả' : `Mở phiên ${w.t + 1} · ${h.esc(DATES[w.t])}`}</button></div>
      </section></div>`;
  }

  function vEnd(store, w, h) {
    const E = equity(w), ret = E / START - 1, bench = PX.vni[N] / PX.vni[0] - 1, [vt, vs] = verdict(ret, bench);
    const best = store.tripRes;
    const mine = w.hist.map((e) => e / START), idx = PX.vni.map((v) => v / PX.vni[0]);
    const all = mine.concat(idx), mn = Math.min(...all), mx = Math.max(...all);
    const line = (s) => s.map((v, i) => `${(i * 60).toFixed(0)},${(110 - ((v - mn) / (mx - mn || 1)) * 100).toFixed(1)}`).join(' ');
    return `<div class="paper sc tend">
      <span class="tag hist">Hành trình thời gian · 30/6/2020</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(vt)}</h2>
      <p class="lead">${h.esc(vs)}</p>
      <div class="bigd ${cls(ret)}"><small>Tài khoản cuối cùng</small><b>${money(E)}</b><span>${pct(ret)} · VN-Index ${pct(bench)} · giữ tiền mặt ±0%</span></div>
      <svg class="tchart" viewBox="-6 -4 372 124" preserveAspectRatio="none" aria-label="Tài khoản của bạn so với VN-Index qua sáu tháng"><polyline points="${line(idx)}" class="ci"/><polyline points="${line(mine)}" class="cm"/></svg>
      <p class="small"><span class="lg cm"></span> Tài khoản của bạn &nbsp; <span class="lg ci"></span> VN-Index</p>
      <div class="wbadges">${w.diff === 'crisis' ? '<i class="dcr">Độ khó Khủng hoảng</i>' : ''}<i>${w.nOrd} lệnh</i>${best ? `<i>Kỷ lục: ${money(best.E)} (${pct(best.ret)})</i>` : ''}</div>
      <p class="small muted">Ngoài đời: VN-Index đóng cửa 30/6/2020 ở 824,94 điểm, rồi vượt 1.100 điểm vào cuối năm 2020.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button><button class="btn primary" data-act="Treset">Chơi lại</button></div>
    </div>`;
  }

  function view(store, h) {
    const w = W(store);
    return { intro: vIntro, trade: vTrade, after: vAfter, end: vEnd }[w.step](store, w, h);
  }
  function seedRun(store, w) { w.seed = SR() ? SR().newSeed() : 1; w.diff = store.settings && store.settings.diff === 'crisis' ? 'crisis' : 'normal'; }
  const W = (store) => (store.trip && store.trip.hist ? store.trip : (store.trip = blank()));
  const act = {
    Tstart: (store) => { const w = W(store); if (w.step !== 'intro') return; w.step = 'trade'; seedRun(store, w); },
    Tord: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; let dv = Number(d.v); if (dv > 0 && (w.ord[d.a] || 0) >= 0) { const room = Math.floor(check(w).cash / (1 + (fee(d.a) || FEE_BUY)) * 100) / 100; dv = Math.min(dv, room); if (dv < 1) { w.err = ['Hết tiền mặt. Bán bớt thứ khác nếu muốn mua thêm.']; return; } } const n = Math.round(((w.ord[d.a] || 0) + dv) * 100) / 100; if (Math.abs(n) < 0.01) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Tall: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; w.ord[d.a] = -Math.floor(val(w, d.a) * 100) / 100; w.err = []; },
    Tclear: (store) => { const w = W(store); w.ord = {}; w.err = []; },
    Tcommit: (store) => { const w = W(store); if (w.step === 'trade') commit(w); },
    Tnext: (store) => { const w = W(store); if (w.step !== 'after') return; if (w.t >= N) { finish(store, w); w.step = 'end'; } else w.step = 'trade'; },
    Treset: (store) => { store.trip = blank(); },
  };
  function meta(store) {
    const w = W(store), t = Math.min(w.t, N);
    const peak = Math.max(...PX.vni.slice(0, t + 1)), dd = 1 - PX.vni[t] / peak, m = t ? PX.vni[t] / PX.vni[t - 1] - 1 : 0;
    const panic = Math.max(0, Math.min(1, 0.12 + dd * 2.2 + Math.max(0, -m) * 2));
    return {
      label: 'Hành trình thời gian · Việt Nam 2020', date: DATES[t], sess: w.step === 'trade' || w.step === 'after' ? `Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : '',
      panic: w.step === 'intro' ? 0.15 : panic, diff: w.diff || 'normal', siren: w.step === 'trade' ? (sigOf(w, w.t) || {}).dir || null : undefined, live: w.step === 'trade', key: 'trip:' + w.step + ':' + w.t, commit: 'Tcommit', clear: 'Tclear',
      open: w.step === 'trade' ? { kicker: `Phiên ${w.t + 1}/${N} · ${DATES[w.t]}`, title: SESS[w.t].title, move: t ? `VN-Index ${nf(PX.vni[t], 2)} ${m >= 0 ? '▲' : '▼'}${nf(Math.abs(m) * 100, 1)}%` : `VN-Index ${nf(PX.vni[0], 2)}`, up: m >= 0 } : null,
      equity: w.step === 'intro' ? '' : money(equity(w)),
      after: w.step === 'after' && w.last ? { rel: (equity(w) - w.last.E0) / w.last.E0, ev: [] } : null,
      end: w.step === 'end' ? { win: equity(w) >= START || equity(w) / START - 1 > PX.vni[N] / PX.vni[0] - 1 } : null,
    };
  }

  G.trip = {
    id: 'vn2020', view, act, meta, blank, PX, DATES, SESS, DESK, ASSETS, real, equity, check, N,
    status: (store) => { const w = store.trip, r = store.tripRes; const best = r ? `Kỷ lục ${pct(r.ret)}` : ''; if (!w || w.step === 'intro') return best || 'Chưa chơi'; if (w.step === 'end') return best || 'Đã xong'; return `Đang ở phiên ${Math.min(w.t + 1, N)}/${N}${best ? ' · ' + best : ''}`; },
    started: (store) => !!(store.trip && store.trip.step !== 'intro' && store.trip.step !== 'end'),
    key: (store) => (store.trip ? store.trip.step + store.trip.t : ''),
    spark: () => spark(PX.vni),
  };
})();
