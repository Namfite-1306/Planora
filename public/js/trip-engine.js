/* Planora · trip-engine.js · Bộ máy chung cho các màn "Hành trình thời gian" (v1.5, v1.6: nhận xét cuối màn, phí vi phạm theo phần vượt, kiểm tra bản lưu; v1.7: tên màn không lộ thời kỳ, giấu ngày thật khi chơi, đường giá)
 * G.makeTrip(cfg) dựng một màn: tài khoản tiền đồng, N phiên, tin thật, lời đồn lộ đúng sai ở phiên sau,
 * chỉ báo rủi ro trên chỉ số tham chiếu, mục tiêu và hạn mức (js/mandate.js).
 * Cơ chế lệnh (giữ như v1.4): lệnh khớp ở giá đầu phiên, rồi mới áp biến động của giai đoạn; tiền bán về ngay.
 * Hạn mức được kiểm sau khi khớp, theo giá phiên đó, từ phiên 2 trở đi; vi phạm thì trừ phí vi phạm.
 * cfg: { id, P (tiền tố thao tác), key, resKey, label, start, steps, assets, px, dates, bench, benchName,
 *        src, sess, desk, deskp, mandate, intro, endNote, verdicts, noise, real, map }
 * v1.13: điều lệ rút gọn 3 dòng, sơ đồ thị trường ở màn giới thiệu và màn kết quả, thanh hạn mức, cảnh báo hạn mức
 *        trong bảng đặt lệnh, bảng phân tích hành vi; độ khó Khủng hoảng: lệnh trượt giá 0,5% và 2 phiên sốc (lệch 4%).
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const FEE_BUY = 0.0015, FEE_SELL = 0.0025, FEE_GOLD = 0.005, V = 15;
  function nf(v, d = 0) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  const p1 = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x) * 100, 1)}%`;
  const money = (x) => (Math.abs(x) >= 1000 ? `${nf(x / 1000, 2)} tỷ` : `${nf(x, Math.abs(x) < 10 ? 1 : 0)} tr`);
  const cls = (x) => (x > 0.0005 ? 'up chv' : x < -0.0005 ? 'down chv' : '');
  const vnDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d}/${m}/${y}`; };
  const NOISE_WHY = 'Nhiễu: không có nguồn, chỉ là tiếng ồn.';

  G.makeTrip = function (cfg) {
    const P = cfg.P, N = cfg.dates.length - 1, START = cfg.start || 1000, STEPS = cfg.steps || [50, 200];
    const ASSETS = cfg.assets, A = Object.fromEntries(ASSETS.map((x) => [x.id, x])), PX = cfg.px, B = cfg.bench;
    const TM = G.timemask(cfg.dates[0]), NAME = cfg.name || cfg.label;
    const DATES = cfg.dates.map(vnDate), SESS = cfg.sess, SRC = cfg.src, DESKP = cfg.deskp, MS = cfg.mandate;
    MS.names = MS.names || Object.fromEntries(ASSETS.map((x) => [x.id, x.name]));
    const chg = (a, t) => PX[a][t + 1] / PX[a][t] - 1;
    const SR = () => G.siren, MD = () => G.mandate;
    const fee = (a) => (a === 'gold' ? FEE_GOLD : null);
    const pxf = (a, v) => nf(v, v >= 1000 ? 0 : 1);
    const benchRet = (t = N) => PX[B][t] / PX[B][0] - 1;

    // Lời đồn: [nguồn, câu, (c) => ({ ok, why })], c(a) là biến động của tài sản a trong giai đoạn sau phiên
    const deskOf = (w, t) => {
      const base = cfg.desk[t].map(([k, tx, f]) => [k, tx, (tt) => f((a) => chg(a, tt), p1)]);
      const ex = SR() ? SR().noise(w, t, cfg.noise || 'vn').map(([k, tx]) => [k, tx, () => ({ ok: false, noise: true, why: NOISE_WHY })]) : [];
      return SR() ? SR().shuffle(w, t, base.concat(ex)) : base;
    };
    const sigOf = (w, t) => (SR() ? SR().signal(w, PX[B], t) : null);
    // v1.13: Khủng hoảng: thị trường mỏng (trượt giá THIN), phiên sốc trượt thêm SHOCK
    const shockOf = (w, t) => (SR() && SR().shockAt && SR().shockAt(w, t == null ? w.t : t, N) ? SR().SHOCK : 0);
    const slipOf = (w, t) => (w.diff === 'crisis' && SR() ? (SR().THIN || 0) : 0) + shockOf(w, t);
    const risky = (a) => a !== 'gold' && !A[a].bond;

    function blank() { return { v: V, step: 'intro', t: 0, cash: START, units: {}, ord: {}, hist: [START], err: [], last: null, nOrd: 0, strikes: 0, mfees: 0 }; }
    const val = (w, a, t) => (w.units[a] || 0) * PX[a][t == null ? w.t : t];
    const equity = (w, t) => w.cash + ASSETS.reduce((s, x) => s + val(w, x.id, t), 0);
    const posOf = (w, extra) => Object.fromEntries(ASSETS.map((x) => [x.id, val(w, x.id) + ((extra && extra[x.id]) || 0)]));
    const mandOn = (t) => t >= 1;

    function check(w) {
      const err = []; let cash = w.cash;
      for (const x of ASSETS) { const d = w.ord[x.id] || 0; if (d < 0) { if (-d > val(w, x.id) + 0.01) err.push(`Bạn chỉ đang giữ ${money(val(w, x.id))} ${x.name}, không bán được ${money(-d)}.`); cash += -d * (1 - (fee(x.id) || FEE_SELL)); } }
      for (const x of ASSETS) { const d = w.ord[x.id] || 0; if (d > 0) cash -= d * (1 + (fee(x.id) || FEE_BUY)); }
      if (cash < -0.01) err.push(`Thiếu ${money(-cash)} tiền mặt cho các lệnh mua.`);
      return { err, cash };
    }
    // Hạn mức của danh mục nếu khớp các lệnh đang đặt (xấp xỉ, bỏ qua phí)
    function preview(w) {
      const c = check(w), pos = posOf(w, w.ord), E = c.cash + Object.values(pos).reduce((s, v) => s + v, 0);
      return { c, br: MD() ? MD().breaches(MS, pos, c.cash, E) : [] };
    }
    function chargeFee(w, F) {
      if (w.cash >= F) { w.cash -= F; return; }
      const rem = F - Math.max(0, w.cash); w.cash = Math.min(w.cash, 0);
      const inv = ASSETS.reduce((s, x) => s + val(w, x.id), 0);
      if (inv > 0) { const k = Math.max(0, 1 - rem / inv); for (const x of ASSETS) w.units[x.id] = (w.units[x.id] || 0) * k; }
    }
    function commit(w) {
      const c = check(w);
      if (c.err.length) { w.err = c.err; return false; }
      const E0 = equity(w), t0 = w.t, sl = slipOf(w, t0);
      let n = 0, buyR = 0, sellR = 0;
      for (const x of ASSETS) {
        const d = w.ord[x.id] || 0, p = PX[x.id][w.t];
        if (!d) continue; n++;
        if (risky(x.id)) { if (d > 0) buyR += d; else sellR -= d; }
        if (d < 0 && -d >= val(w, x.id) - 0.5) { w.cash += val(w, x.id) * (1 - (fee(x.id) || FEE_SELL)) * (1 - sl); w.units[x.id] = 0; continue; }
        w.units[x.id] = (w.units[x.id] || 0) + d / (p * (1 + Math.sign(d) * sl));
        w.cash -= d > 0 ? d * (1 + (fee(x.id) || FEE_BUY)) : d * (1 - (fee(x.id) || FEE_SELL));
      }
      const Ea = equity(w);
      let br = [], mfee = 0;
      if (MD() && mandOn(t0)) {
        br = MD().breaches(MS, posOf(w), w.cash, Ea);
        if (br.length) { mfee = MD().fee(br, Ea); chargeFee(w, mfee); w.strikes = (w.strikes || 0) + 1; w.mfees = (w.mfees || 0) + mfee; }
      }
      const v0 = posOf(w);
      // v1.13: ghi hành vi của phiên cho bảng phân tích khẩu vị rủi ro
      if (G.profile) {
        const Eb = Math.max(Ea, 1e-9);
        (w.bx = w.bx || []).push(G.profile.rec({ risk: ASSETS.reduce((s2, x) => s2 + (risky(x.id) ? v0[x.id] : 0), 0) / Eb, top: Math.max(0, ...ASSETS.map((x) => v0[x.id])) / Eb, lev: 1, n, mk: t0 ? PX[B][t0] / PX[B][t0 - 1] - 1 : 0, buyR: buyR / Eb, sellR: sellR / Eb }));
      }
      w.nOrd += n;
      w.t++;
      const pnl = ASSETS.filter((x) => v0[x.id] > 0.01).map((x) => ({ a: x.id, v0: v0[x.id], d: val(w, x.id) - v0[x.id] }));
      const rum = deskOf(w, t0).map(([k, tx, f]) => Object.assign({ k, tx }, f(t0)));
      w.last = { t: t0, E0, Ea, fees: E0 - Ea, pnl, rum, n, br: br.map((x) => x.text), mfee, shock: shockOf(w, t0) };
      w.hist.push(equity(w));
      w.ord = {}; w.err = []; w.step = 'after';
      return true;
    }
    // v1.6: tách bậc "có lãi nhưng thua thị trường" và "đứng ngoài đợt tăng"; "Giữ được vốn" chỉ khi thị trường không tăng mạnh
    function verdict(ret, bench, st) {
      const V2 = cfg.verdicts, bn = cfg.benchName;
      if (st.n === 3) return V2[0];
      if (ret >= MS.target) return V2[1];
      if (ret > bench) return V2[2];
      if (ret > 0.02) return ['Có lãi nhưng thua thị trường', `Tài khoản ${p1(ret)}, còn ${bn} ${p1(bench)}. Nằm im với ${bn} sẽ được nhiều hơn ${nf((bench - ret) * 100, 1)} điểm %.`];
      if (ret >= -0.02 && bench <= 0.05) return V2[3];
      if (ret >= -0.02) return ['Đứng ngoài đợt tăng', `Tài khoản gần như đứng yên (${p1(ret)}) trong khi ${bn} ${p1(bench)}. Giữ tiền an toàn nhưng cũng có giá của nó.`];
      return V2[4];
    }
    function result(w) {
      const E = equity(w), ret = E / START - 1, bench = benchRet();
      const st = MD() ? MD().stars(MS, ret, bench, w.strikes || 0) : { n: 0, list: [] };
      return { E, ret, bench, st, v: verdict(ret, bench, st) };
    }
    function finish(store, w) {
      if (w.done) return; w.done = true;
      const R = result(w), prev = store[cfg.resKey] && store[cfg.resKey].v === V ? store[cfg.resKey] : null;
      const r = { v: V, diff: w.diff || 'normal', E: R.E, ret: R.ret, bench: R.bench, stars: R.st.n, n: w.nOrd, verdict: R.v[0], plays: (prev ? prev.plays : 0) + 1, prof: G.profile && w.bx ? G.profile.type(w.bx) : null };
      if (!prev || r.stars > (prev.stars || 0) || (r.stars === (prev.stars || 0) && r.ret >= prev.ret)) store[cfg.resKey] = r; else prev.plays = r.plays;
    }

    /* ---------- Giao diện ---------- */
    const sav = (bg, txt, h) => `<span class="sav" style="background:${bg}" aria-hidden="true">${h.esc(txt)}</span>`;
    const dot = (x) => `<i class="wdot" style="background:${x.color}" aria-hidden="true"></i>`;
    function spark(series, w = 220, hgt = 54) {
      const mn = Math.min(...series), mx = Math.max(...series), sx = w / (series.length - 1);
      const pts = series.map((v, i) => `${(i * sx).toFixed(1)},${(hgt - 4 - ((v - mn) / (mx - mn || 1)) * (hgt - 8)).toFixed(1)}`).join(' ');
      return `<svg class="spark" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
    }
    const best = (store) => (store[cfg.resKey] && store[cfg.resKey].v === V ? store[cfg.resKey] : null);
    const starTxt = (n) => { n = Math.max(0, Math.min(3, Math.round(Number(n)) || 0)); return '★'.repeat(n) + '☆'.repeat(3 - n); };

    function vIntro(store, w, h) {
      const r = best(store), I = cfg.intro;
      return `<div class="paper sc tintro">
        <div data-pg="1"><span class="tag hist">Hành trình thời gian</span>
        <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(I.title)}</h2>
        <p class="lead">${h.esc(I.lead)}</p>
        <div class="wchips">${I.chips.map((c) => `<i>${h.esc(c)}</i>`).join('')}<i>Phí mua 0,15% · bán 0,25%</i></div>
        ${cfg.map && G.learn ? G.learn.map({ ctx: cfg.map.ctx, groups: cfg.map.groups, assets: ASSETS }, h) : ''}</div>
        <div data-pg="2">${MD() ? MD().introBox(MS, DATES[N], cfg.benchName, h) : ''}
        ${G.learn ? G.learn.chips(['han-muc', 'etf', 'thanh-khoan', 'trai-phieu'].filter((k) => k !== 'trai-phieu' || ASSETS.some((x) => x.bond)), h) : ''}
        ${r ? `<p class="wbest">Kỷ lục của bạn: ${starTxt(r.stars || 0)} · ${money(r.E)} (${p1(r.ret)}) · ${h.esc(r.verdict)} · đã chơi ${nf(r.plays)} lần</p>` : ''}</div>
        <div data-pg="3">${SR() ? SR().diffPick(store, h) : ''}${G.pacePick ? G.pacePick(store, h) : ''}
        <p class="small muted">${h.esc(cfg.real ? 'Giá là giá lịch sử thật (Yahoo Finance, HOSE). Tin là sự kiện có thật. Tài khoản và lời đồn là hư cấu.' : 'Chưa có tệp dữ liệu thật.')}</p>
        <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button><button class="btn primary" data-act="${P}start">Bắt đầu · ${h.esc(DATES[0])}</button></div></div>
      </div>`;
    }
    function newsList(items, h) {
      return `<ul class="wnews">${items.map(([k, d, tx], i) => `<li class="nin" style="--i:${i}">${sav(SRC[k][1], k.slice(0, 3), h)}<div><b>${h.esc(SRC[k][0])}</b><p>${h.esc(tx)}</p></div></li>`).join('')}</ul>`;
    }
    // v1.9: chọn cỡ lệnh trên điện thoại (nút Mua/Bán mỗi dòng dùng cỡ này)
    const stepSel = (s1, s2, u, h) => G.stepSel ? G.stepSel(s1, s2, u, h) : '';
    function vTrade(store, w, h) {
      const S = SESS[w.t], [s1, s2] = STEPS, pv = preview(w), c = pv.c;
      const E = equity(w);
      const rowOf = (x) => {
        const a = x.id, p = PX[a][w.t], prev = w.t ? PX[a][w.t - 1] : null, v = val(w, a), d = w.ord[a] || 0;
        const ctl = (dv) => { const dis = (dv < 0 && v + Math.min(0, d) + dv < -0.5) || (dv > 0 && d >= 0 && c.cash < 1); return `<button class="btn small ${dv > 0 ? 'buy' : 'sell'} ${Math.abs(dv) === s2 ? 's2' : 's1'}" data-act="${P}ord" data-a="${a}" data-v="${dv}" ${dis ? 'disabled' : ''} aria-label="${dv > 0 ? 'Mua' : 'Bán'} ${Math.abs(dv)} triệu ${h.esc(x.name)}"><span class="bl">${dv > 0 ? '+' : '−'}${Math.abs(dv)} tr</span><span class="bm">${dv > 0 ? 'Mua' : 'Bán'}</span></button>`; };
        // v1.12: Mua/Bán mở bảng chi tiết để chọn số tiền
        const tko = (sg) => { const dis = sg < 0 ? v + Math.min(0, d) < 0.5 && d >= 0 : c.cash < 1 && d <= 0; return `<button class="btn small ${sg > 0 ? 'buy' : 'sell'} tko" data-act="tkOpen" data-a="${a}" data-s="${sg > 0 ? 'buy' : 'sell'}" ${dis ? 'disabled' : ''} aria-label="${sg > 0 ? 'Mua' : 'Bán'} ${h.esc(x.name)}: chọn số tiền"><span class="bm">${sg > 0 ? 'Mua' : 'Bán'}</span></button>`; };
        const wt = E > 0 ? (v + d) / E : 0;
        return `<div class="wo${d ? ' has' : ''}">
          <button type="button" class="wn" data-act="tkOpen" data-a="${a}" aria-label="Xem biểu đồ và đặt lệnh ${h.esc(x.name)}">${dot(x)}<span><b>${h.esc(x.name)}</b> <small class="muted">${h.esc(x.tk)}</small><small>${h.esc(x.sub)}</small></span></button>
          <div class="wp"><b class="pf0" data-pf="${prev ? (p >= prev ? 'up' : 'dn') : ''}">${pxf(a, p)}</b>${prev ? `<small class="${cls(p / prev - 1)}"><span class="chg">${p1(p / prev - 1)}</span><span class="xl"> từ phiên trước</span></small>` : '<small class="xl">&nbsp;</small>'}${G.miniSpark ? G.miniSpark(PX[a].slice(0, w.t + 1), x.name) : ''}</div>
          <div class="wv"><small>Đang giữ<span class="xs">:</span></small><b>${v > 0.5 ? money(v) : '—'}</b>${v + d > 0.5 ? `<small class="muted">${nf(wt * 100, 0)}% sau lệnh</small>` : ''}</div>
          <div class="wctl">${tko(-1)}<span class="wamt${d > 0 ? ' up' : d < 0 ? ' down' : ''}" aria-live="polite">${d ? (d > 0 ? 'Mua ' : 'Bán ') + money(Math.abs(d)) : 'Không đặt lệnh'}</span>${tko(1)}${v > 0.5 ? `<button class="btn small ghost xall" data-act="${P}all" data-a="${a}">Bán hết</button>` : ''}</div>
        </div>`;
      };
      // v1.11: hai ô lệnh Cổ phiếu / Vàng (và trái phiếu nếu màn có)
      const SAFE = (x) => x.id === 'gold' || x.bond;
      const stk = ASSETS.filter((x) => !SAFE(x)).map(rowOf).join(''), safe = ASSETS.filter(SAFE), bnd = safe.map(rowOf).join('');
      const nOrd = Object.values(w.ord).filter(Boolean).length;
      const errs = w.err && w.err.length ? `<div class="note warn" role="alert">${w.err.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : '';
      const items = MD() ? MD().meters(MS, posOf(w, w.ord), pv.c.cash, E) : [];
      const mand = MD() ? (mandOn(w.t) ? MD().panel(MS, { ret: E / START - 1, breaches: pv.br, strikes: w.strikes || 0, E, money, items }, h) : MD().panel(MS, { ret: E / START - 1, breaches: [], strikes: 0, E, money, items }, h).replace('<small class="mok">Danh mục sau lệnh nằm trong hạn mức.</small>', `<small class="mok">Phiên làm quen: hạn mức áp dụng từ phiên 2${pv.br.length ? `. Nếu là phiên 2, danh mục này sẽ vi phạm: ${h.esc(pv.br.map((x) => x.text).join('; '))}` : ''}.</small>`)) : '';
      const shk = shockOf(w);
      const shockNote = shk ? `<div class="note warn shock" role="alert"><b>⚡ Phiên sốc thanh khoản.</b> Người mua và người bán rút khỏi thị trường. Lệnh phiên này khớp lệch ${nf(shk * 100)}% so với bảng giá (mua đắt hơn, bán rẻ hơn). Đứng yên cũng là một lựa chọn.</div>` : '';
      // v1.11: băng chỉ số chạy và bảng giá kiểu Phố Wall
      const bfmt = (v) => pxf(null, v);
      const brows = ASSETS.map((x) => (G.boardRow ? G.boardRow(x, PX[x.id], w.t, bfmt) : null)).filter(Boolean);
      const itape = G.indexTape ? G.indexTape([], brows, h) : '';
      const board = G.priceBoard ? G.priceBoard({ sess: `Phiên ${w.t + 1}/${N}`, when: DATES[w.t], rows: brows, noTape: true }, h) : '';
      return `${itape}<div class="lay">
        <div class="lside">
          <section class="paper sc wcol lbox lrisk">
            <h3 class="lh">Rủi ro</h3>
            <div data-pane="news">${SR() ? SR().box(sigOf(w, w.t), h) : ''}</div>
            <div class="tsum" data-pane="port"><div><small>Tổng tài sản</small><b>${money(E)}</b><small class="${cls(E / START - 1)}">${p1(E / START - 1)} từ đầu</small></div><div><small>Tiền mặt sau lệnh</small><b class="${c.cash < -0.01 ? 'down' : ''}">${money(c.cash)}</b><small class="muted">${E > 0 ? nf((c.cash / E) * 100, 0) : 0}% tài sản</small></div></div>
            <div data-pane="port">${mand}</div>
          </section>
          <section class="paper sc wcol lbox lnews" data-pane="news">
            <h3 class="lh">Tin tức</h3>
            <div class="tick"><b>Phiên ${w.t + 1}/${N}</b><span>${h.esc(DATES[w.t])} · phiên sau: ${h.esc(DATES[w.t + 1])}</span></div>
            <h2 id="h" tabindex="-1" style="margin:6px 0">${h.esc(S.title)}</h2>
            ${shockNote}
            ${newsList(S.news, h)}
          </section>
          <section class="paper sc wcol lbox ldesk" data-pane="news">
            <h3 class="lh">Tin đồn <small>đúng sai lộ ra ở phiên sau</small></h3>
            <ul class="wnews desk">${deskOf(w, w.t).map(([k, tx], i) => `<li class="nin" style="--i:${i + S.news.length}">${sav(DESKP[k][1], k, h)}<div><b>${h.esc(DESKP[k][0])}</b><p>“${h.esc(tx)}”</p></div></li>`).join('')}</ul>
          </section>
        </div>
        <div class="lmain">
          ${board}
          ${shk ? `<div data-pane="ord">${shockNote}</div>` : ''}
          <div class="lord">
            <section class="paper sc wcol lbox" data-pane="ord"><h3 class="lh">Cổ phiếu <small>bấm vào tài sản để xem biểu đồ và đặt lệnh</small></h3><div class="wb">${stk}</div></section>
            <section class="paper sc wcol lbox" data-pane="ord"><h3 class="lh">${safe.some((x) => x.bond) ? 'Trái phiếu và vàng' : 'Vàng'} <small>tài sản trú ẩn</small></h3><div class="wb">${bnd}</div></section>
          </div>
          ${errs}
          <div class="row end crow" style="margin-top:12px">${nOrd ? `<button class="btn ghost small" data-act="${P}clear">Xoá các lệnh</button>` : ''}<button class="btn primary" data-act="${P}commit">${nOrd ? `Khớp ${nOrd} lệnh, đóng phiên` : 'Không giao dịch, đóng phiên'}</button></div>
        </div></div>${tkHtml(w, pv, h)}`;
    }
    function tkHtml(w, pv, h) {
      const st = G.ui && G.ui.state.tk; if (!st || !A[st.a] || !G.ticket) return '';
      const x = A[st.a], a = x.id, s = PX[a].slice(0, w.t + 1), d = w.ord[a] || 0, v = val(w, a), f = fee(a) || FEE_BUY;
      const maxBuy = Math.max(0, Math.floor(((pv.c.cash + Math.max(d, 0) * (1 + f)) / (1 + f)) * 100) / 100);
      // v1.13: cảnh báo hạn mức ngay trong bảng đặt lệnh (lệnh mới thay lệnh đang chờ của mã này)
      const cap = MD() ? MD().capOf(MS, a) : null, E = equity(w);
      const lim = MD() && MD().hasCaps(MS) ? { name: x.name, cap: cap == null ? null : cap, cur: v, oth: 0, E, gross: false, cash: pv.c.cash + d, ccap: MS.cash, on: mandOn(w.t) } : null;
      const sl = slipOf(w);
      return G.ticket({ P, a, lim, tk: x.tk, name: x.name, sub: x.sub, color: x.color, series: s, fmt: (q) => pxf(a, q), money, amtFmt: money,
        p: s[w.t], prev: w.t ? s[w.t - 1] : null, p0: s[0], hi: Math.max(...s), lo: Math.min(...s), held: v > 0.5 ? money(v) : '—', d,
        maxBuy, maxSell: Math.floor(v * 100) / 100, steps: STEPS, inU: 'triệu đồng', d0: DATES[0], d1: DATES[w.t],
        note: `${sl ? `${shockOf(w) ? '⚡ Phiên sốc: ' : 'Thị trường mỏng: '}lệnh khớp lệch ${nf(sl * 100, 1)}% so với giá trên bảng. ` : ''}Phí ${nf(f * 100, 2)}% khi mua.` }, h);
    }
    const fold = (k, t, body) => (G.fold ? G.fold(k, t, body) : `<h3 style="margin:12px 0 4px">${t}</h3>${body}`);
    function vAfter(store, w, h) {
      const L = w.last, E1 = equity(w), dE = E1 - L.E0, t0 = L.t;
      const mv = ASSETS.map((x) => ({ x, c: chg(x.id, t0) })).sort((a, b) => b.c - a.c);
      const pnl = L.pnl.length ? `<table class="calc small"><thead><tr><th>Bạn đang giữ</th><th>Biến động</th><th>Lãi/lỗ</th></tr></thead><tbody>${L.pnl.map((r) => `<tr><td>${dot(A[r.a])}${h.esc(A[r.a].name)}</td><td class="${cls(chg(r.a, t0))}">${p1(chg(r.a, t0))}</td><td class="${cls(r.d)}">${r.d >= 0 ? '+' : '−'}${money(Math.abs(r.d))}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Bạn cầm toàn tiền mặt trong giai đoạn này.</p>';
      const rum = `<ul class="wnews desk reveal">${L.rum.map((r) => `<li>${sav(DESKP[r.k][1], r.k, h)}<div><b>${h.esc(DESKP[r.k][0])}</b> <span class="tag ${r.ok ? 'ok' : 'rumor'}">${r.ok ? 'Đúng' : r.noise ? 'Nhiễu' : 'Sai'}</span><p>“${h.esc(r.tx)}”</p><small>${h.esc(r.why)}</small></div></li>`).join('')}</ul>`;
      const last = w.t >= N;
      const brk = L.br && L.br.length ? `<div class="note warn"><b>Vi phạm hạn mức, mất ${money(L.mfee)} phí vi phạm.</b>${L.br.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : mandOn(t0) && MD() ? '<p class="small mok">Danh mục nằm trong hạn mức.</p>' : '';
      return `<div class="wall wafter">
        <section class="paper sc wcol">
          <div class="tick"><b>Đóng phiên ${t0 + 1}/${N}</b><span>${h.esc(DATES[t0])} → ${h.esc(DATES[w.t])}</span></div>
          <div class="bigd ${cls(dE)}"><small>Tài khoản giai đoạn này</small><b>${dE >= 0 ? '+' : '−'}${money(Math.abs(dE))}</b><span>${money(E1)} · ${p1(E1 / START - 1)} từ đầu · mục tiêu ${p1(MS.target)}</span></div>
          ${(() => { const j = SR() && SR().judge(sigOf(w, t0)); return j ? `<p class="sjudge"><span class="tag ${j.cls}">${h.esc(j.tag)}</span> ${h.esc(j.text)}</p>` : ''; })()}
          ${L.shock ? `<p class="small sin">⚡ Phiên sốc thanh khoản: các lệnh của bạn khớp lệch ${nf(L.shock * 100)}% so với bảng giá.</p>` : ''}
          ${brk}
          ${L.fees > 0.05 ? `<p class="small muted">Phí và thuế giao dịch: ${money(L.fees)}.</p>` : ''}
          ${fold('pnl', 'Lãi/lỗ từng tài sản', pnl)}
          ${fold('mv', 'Bảng điện cả giai đoạn', `<div class="mvlist">${mv.map(({ x, c }) => `<div class="${cls(c)}"><span>${dot(x)}${h.esc(x.name)}</span><b>${p1(c)}</b></div>`).join('')}</div>`)}
        </section>
        <section class="paper sc wcol">
          ${fold('rum', 'Lời đồn phiên trước: ai nói đúng?', rum)}
          <div class="row end nrow" style="margin-top:12px"><button class="btn primary" data-act="${P}next">${last ? 'Xem kết quả' : `Mở phiên ${w.t + 1} · ${h.esc(DATES[w.t])}`}</button></div>
        </section></div>`;
    }
    function vEnd(store, w, h) {
      const R = result(w), [vt, vs] = R.v, r = best(store);
      const mine = w.hist.map((e) => e / START), idx = PX[B].map((v) => v / PX[B][0]);
      const all = mine.concat(idx), mn = Math.min(...all), mx = Math.max(...all), sx = 360 / N;
      const line = (s) => s.map((v, i) => `${(i * sx).toFixed(0)},${(110 - ((v - mn) / (mx - mn || 1)) * 100).toFixed(1)}`).join(' ');
      return `<div class="paper sc tend">
        <span class="tag hist">Hành trình thời gian · ${h.esc(DATES[N])}</span>
        <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(vt)}</h2>
        <p class="lead">${h.esc(vs)}</p>
        ${MD() ? MD().starsHtml(R.st, h) : ''}
        <div class="bigd ${cls(R.ret)}"><small>Tài khoản cuối cùng</small><b>${money(R.E)}</b><span>${p1(R.ret)} · ${h.esc(cfg.benchName)} ${p1(R.bench)} · mục tiêu ${p1(MS.target)}</span></div>
        <svg class="tchart" viewBox="-6 -4 372 124" preserveAspectRatio="none" aria-label="Tài khoản của bạn so với ${h.esc(cfg.benchName)}"><polyline points="${line(idx)}" class="ci"/><polyline points="${line(mine)}" class="cm"/></svg>
        <p class="small"><span class="lg cm"></span> Tài khoản của bạn &nbsp; <span class="lg ci"></span> ${h.esc(cfg.benchName)}</p>
        <div class="wbadges">${w.diff === 'crisis' ? '<i class="dcr">Độ khó Khủng hoảng</i>' : ''}<i>${nf(w.nOrd)} lệnh</i>${w.strikes ? `<i>Vi phạm hạn mức ${nf(w.strikes)} phiên · phí ${money(w.mfees || 0)}</i>` : ''}${r ? `<i>Kỷ lục: ${starTxt(r.stars || 0)} ${money(r.E)} (${p1(r.ret)})</i>` : ''}</div>
        ${G.profile && w.bx && w.bx.length ? G.profile.html(w.bx, h, { lev: false, short: false }) : ''}
        ${cfg.reveal ? `<div class="reveal"><small>Bạn vừa đi qua</small><b>${h.esc(cfg.realName || '')}</b><span>${h.esc(cfg.reveal)}</span></div>` : ''}
        ${G.learn ? G.learn.reveal(ASSETS.map((x) => ({ tk: x.tk, name: x.name, real: x.real, color: x.color, ret: PX[x.id][N] / PX[x.id][0] - 1 })), DATES[0], DATES[N], h) : ''}
        <p class="small muted">${h.esc(cfg.endNote)}</p>
        <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button><button class="btn primary" data-act="${P}reset">Chơi lại</button></div>
      </div>`;
    }
    // v1.6: bản lưu hỏng (phiên ngoài khoảng, bước lạ, số không phải số) thì bắt đầu lại thay vì làm kẹt game
    const STEPS_OK = ['intro', 'trade', 'after', 'end'], num = (x) => typeof x === 'number' && isFinite(x);
    function valid(w) {
      if (!w || typeof w !== 'object' || w.v !== V || !STEPS_OK.includes(w.step)) return false;
      if (!Number.isInteger(w.t) || w.t < 0 || w.t > N || (w.step === 'trade' && w.t >= N)) return false;
      if (!Array.isArray(w.hist) || !w.hist.length || !w.hist.every(num) || !num(w.cash)) return false;
      if (!w.units || typeof w.units !== 'object' || !w.ord || typeof w.ord !== 'object') return false;
      for (const o of [w.units, w.ord]) for (const [k, v] of Object.entries(o)) if (!A[k] || !num(v)) return false;
      if (w.step === 'after' && (!w.last || !Number.isInteger(w.last.t) || !Array.isArray(w.last.rum) || !Array.isArray(w.last.pnl))) return false;
      for (const k of ['nOrd', 'strikes', 'mfees']) if (w[k] != null && !num(w[k])) return false;
      if (w.bx != null && !(Array.isArray(w.bx) && w.bx.every((x) => x && typeof x === 'object'))) return false;
      return true;
    }
    const W = (store) => (valid(store[cfg.key]) ? store[cfg.key] : (store[cfg.key] = blank()));
    // v1.7: trong lúc chơi mọi ngày tháng thật được đổi thành thời gian tương đối; màn kết quả mới lộ thời kỳ
    function view(store, h) { const w = W(store), out = { intro: vIntro, trade: vTrade, after: vAfter, end: vEnd }[w.step](store, w, h); return w.step === 'end' ? out : TM.maskHtml(out); }
    function seedRun(store, w) { w.seed = SR() ? SR().newSeed() : 1; w.diff = store.settings && store.settings.diff === 'crisis' ? 'crisis' : 'normal'; }
    const act = {};
    act[P + 'start'] = (store) => { const w = W(store); if (w.step !== 'intro') return; w.step = 'trade'; seedRun(store, w); };
    act[P + 'ord'] = (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; let dv = Number(d.v); if (dv > 0 && (w.ord[d.a] || 0) >= 0) { const room = Math.floor((check(w).cash / (1 + (fee(d.a) || FEE_BUY))) * 100) / 100; dv = Math.min(dv, room); if (dv < 1) { w.err = ['Hết tiền mặt. Bán bớt thứ khác nếu muốn mua thêm.']; return; } } const n = Math.round(((w.ord[d.a] || 0) + dv) * 100) / 100; if (Math.abs(n) < 0.01) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; };
    // v1.12: đặt lệnh từ bảng chi tiết: v > 0 mua v triệu, v < 0 bán, 0 huỷ; thay lệnh đang chờ của mã đó
    act[P + 'set'] = (store, d) => {
      const w = W(store); if (w.step !== 'trade' || !A[d.a]) return;
      let v = Number(d.v) || 0; const old = w.ord[d.a]; delete w.ord[d.a];
      if (v > 0) { const room = Math.floor((check(w).cash / (1 + (fee(d.a) || FEE_BUY))) * 100) / 100; v = Math.min(v, room); if (v < 0.01) { if (old) w.ord[d.a] = old; w.err = ['Hết tiền mặt. Bán bớt thứ khác nếu muốn mua thêm.']; return; } }
      if (v < 0) v = Math.max(v, -Math.floor(val(w, d.a) * 100) / 100);
      v = Math.round(v * 100) / 100; if (Math.abs(v) >= 0.01) w.ord[d.a] = v;
      w.err = []; if (G.ui) G.ui.state.tk = null;
    };
    act[P + 'all'] = (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; w.ord[d.a] = -Math.floor(val(w, d.a) * 100) / 100; w.err = []; };
    act[P + 'clear'] = (store) => { const w = W(store); w.ord = {}; w.err = []; };
    act[P + 'commit'] = (store) => { const w = W(store); if (G.ui) G.ui.state.tk = null; if (w.step === 'trade') commit(w); };
    act[P + 'next'] = (store) => { const w = W(store); if (w.step !== 'after') return; if (w.t >= N) { finish(store, w); w.step = 'end'; } else w.step = 'trade'; };
    act[P + 'reset'] = (store) => { store[cfg.key] = blank(); };

    function meta(store) {
      const w = W(store), t = Math.min(w.t, N), S = PX[B];
      const peak = Math.max(...S.slice(0, t + 1)), dd = 1 - S[t] / peak, m = t ? S[t] / S[t - 1] - 1 : 0;
      const panic = Math.max(0, Math.min(1, 0.1 + dd * 2.2 + Math.max(0, -m) * 2));
      const R = w.step === 'end' ? result(w) : null;
      return {
        label: w.step === 'end' ? `${cfg.kicker || 'Hành trình thời gian'} · ${NAME} · ${cfg.realName || ''}` : `${cfg.kicker || 'Hành trình thời gian'} · ${NAME}`, date: w.step === 'end' ? DATES[t] : TM.mask(DATES[t]), sess: w.step === 'trade' || w.step === 'after' ? `Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : '',
        panic: w.step === 'intro' ? 0.12 : panic, diff: w.diff || 'normal', siren: w.step === 'trade' ? (sigOf(w, w.t) || {}).dir || null : undefined, live: w.step === 'trade', key: cfg.id + ':' + w.step + ':' + w.t, commit: P + 'commit', clear: P + 'clear',
        open: w.step === 'trade' ? { kicker: TM.mask(`Phiên ${w.t + 1}/${N} · ${DATES[w.t]}`), title: TM.mask(SESS[w.t].title), move: t ? `${cfg.benchName} ${pxf(B, S[t])} ${m >= 0 ? '▲' : '▼'}${nf(Math.abs(m) * 100, 1)}%` : `${cfg.benchName} ${pxf(B, S[0])}`, up: m >= 0, chg: m, shock: !!shockOf(w) } : null,
        equity: w.step === 'intro' ? '' : money(equity(w)),
        strip: w.step === 'trade' && MD() ? (() => { const pv = preview(w), E = equity(w); return MD().strip(MS, { ret: E / START - 1, bench: PX[B][w.t] / PX[B][0] - 1, items: MD().meters(MS, posOf(w, w.ord), pv.c.cash, E), off: !mandOn(w.t), after: Object.keys(w.ord).length > 0 }); })() : '',
        after: w.step === 'after' && w.last ? { rel: (equity(w) - w.last.E0) / w.last.E0, ev: w.last.br && w.last.br.length ? ['cut'] : [] } : null,
        end: R ? { win: R.st.n >= 2 } : null,
      };
    }
    return {
      id: cfg.id, name: NAME, months: cfg.months, prefix: P, view, act, meta, blank, repair: (store) => { store[cfg.key] = blank(); }, PX, DATES, SESS, ASSETS, real: !!cfg.real, equity, check, N, bench: B, mandate: MS,
      status: (store) => { const w = store[cfg.key], r = best(store); const b = r ? `Kỷ lục ${starTxt(r.stars || 0)} ${p1(r.ret)}` : ''; if (!w || w.v !== V || w.step === 'intro') return b || 'Chưa chơi'; if (w.step === 'end') return b || 'Đã xong'; return `Đang ở phiên ${Math.min(w.t + 1, N)}/${N}${b ? ' · ' + b : ''}`; },
      started: (store) => { const w = store[cfg.key]; return !!(w && w.v === V && w.step !== 'intro' && w.step !== 'end'); },
      key: (store) => (store[cfg.key] ? store[cfg.key].step + store[cfg.key].t : ''),
      spark: () => spark(PX[B]),
    };
  };
})();
