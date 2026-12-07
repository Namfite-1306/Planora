/* Planora · lesson-cfo.js
 * Chương học mẫu "Có lãi mà vẫn hết tiền" · CFO · dòng tiền và khoản phải thu.
 * Mạch học: Tình huống → Khái niệm → Công thức → Quyết định (thay biến số) → Kết quả (quan sát hệ quả)
 *           → So sánh và thử lại cùng điều kiện → Vận dụng vào tình huống mới → Tổng kết.
 * Hai tầng: Cơ bản (tiền, phải thu, tồn kho, lợi nhuận ≠ tiền) và Nâng cao (trả chậm nhà cung cấp,
 * DSO, DIO, DPO, chu kỳ chuyển đổi tiền mặt).
 * Mô hình thuần trong LM.simulate (không chạm DOM). Giao diện trả về HTML, thao tác qua data-act="L*".
 * Đơn vị thời gian thống nhất: 1 lượt = 1 tháng = 30 ngày. Đơn vị tiền: triệu ₫. Số liệu là giả định để học.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});

  /* ================= Mô hình ================= */
  const P = {
    company: 'Xưởng may Bình Minh',
    C0: 100,            // tiền mặt đầu tháng 1
    F: 25,              // lương và chi phí cố định mỗi tháng
    cost: 20,           // giá vốn một lô hàng (nguyên liệu + gia công)
    price: 30,          // giá bán một lô cho khách quen
    base: [4, 4, 5, 5, 4, 4], // đơn khách quen dự kiến mỗi tháng (lô), với kỳ thu 1 tháng
    oldAR: 120,         // khách quen còn nợ tiền hàng tháng trước chương, về đầu tháng 1
    hot: 0.03,          // lãi vay nóng mỗi tháng trên số dư nợ
    T: 6,
    termMult: { 0: 0.75, 1: 1, 2: 1.15 }, // kỳ thu ngắn hơn → mất một phần khách; dài hơn → thêm khách
    cashDisc: 0.03,     // giảm giá 3% khi đòi thu ngay
    supplierUp: 0.03,   // trả chậm nhà cung cấp 1 tháng: giá nguyên liệu +3%
    big: {
      credit: { units: 4, months: [2, 3], dep: 0, label: 'Nhận đơn siêu thị · thu sau 2 tháng' },
      deposit: { units: 3, months: [2, 3], dep: 0.3, label: 'Nhận nếu siêu thị cọc 30% · còn 3 lô/tháng' },
    },
  };
  const DEFAULT_PLAN = { big: 'no', term: 1, buy: 100, supplier: 0 };
  const r1 = (x) => Math.round(x * 10) / 10;

  function simulate(plan, stress) {
    stress = stress || {};
    const T = P.T, AR = [], due = (m, amt, label, from) => AR.push({ due: m, amt, label, from });
    due(1, P.oldAR, 'tiền hàng khách quen bán trước chương', 0);
    let cash = P.C0, inv = 0, debt = 0, apPrev = 0, profit = 0;
    const rows = [];
    const tm = P.termMult[plan.term], costU = P.cost * (plan.supplier ? 1 + P.supplierUp : 1);
    const pr = P.price * (plan.term === 0 ? 1 - P.cashDisc : 1);
    for (let t = 1; t <= T; t++) {
      const bigCfg = plan.big !== 'no' ? P.big[plan.big] : null;
      const b = bigCfg && bigCfg.months.includes(t) ? bigCfg.units : 0;
      const fReg = Math.round(P.base[t - 1] * tm);
      const units = Math.round(((fReg + b) * plan.buy) / 100);
      const dReg = Math.round(fReg * (1 - (stress.cut || 0)));
      const invOpen = inv, avail = inv + units;
      const soldBig = Math.min(avail, b), soldReg = Math.min(avail - soldBig, dReg);
      inv = avail - soldBig - soldReg;
      const revReg = soldReg * pr, revBig = soldBig * P.price;
      const late = t >= 2 ? stress.late || 0 : 0;
      let nowIn = 0, dep = 0;
      if (revReg > 0) {
        if (plan.term === 0) nowIn += revReg;
        else due(t + plan.term + late, revReg, `doanh thu khách quen tháng ${t}`, t);
      }
      if (revBig > 0) {
        dep = revBig * bigCfg.dep; nowIn += dep;
        due(t + 2 + late, revBig - dep, `doanh thu đơn siêu thị tháng ${t}`, t);
      }
      const arItems = AR.filter((x) => x.due === t), arIn = arItems.reduce((a, x) => a + x.amt, 0);
      const purchase = units * costU;
      const paySup = plan.supplier ? apPrev : purchase;
      apPrev = plan.supplier ? purchase : 0;
      const interest = debt * P.hot;
      const open = cash;
      let end = open + arIn + nowIn - paySup - P.F - interest;
      const low = end;
      let borrow = 0, repay = 0;
      if (end < 0) { borrow = -end; debt += borrow; end = 0; }
      else if (debt > 0) { repay = Math.min(debt, end); debt -= repay; end -= repay; }
      const rev = revReg + revBig, cogs = (soldReg + soldBig) * costU;
      const pf = rev - cogs - P.F - interest;
      profit += pf;
      const arOpen = AR.filter((x) => x.due > t);
      const arEnd = arOpen.reduce((a, x) => a + x.amt, 0);
      rows.push({ t, open, arIn, arItems, nowIn, dep, paySup, purchase, F: P.F, interest, low, borrow, repay, end, debt,
        units, sold: soldReg + soldBig, soldReg, soldBig, dem: dReg + b, missed: Math.max(0, dReg + b - soldReg - soldBig),
        invOpen, inv, invVal: inv * costU, rev, cogs, pf, arEnd, arOpen: arOpen.map((x) => Object.assign({}, x)) });
      cash = end;
    }
    const lowRow = rows.reduce((a, r) => (r.low < a.low ? r : a), rows[0]);
    const short = rows.filter((r) => r.borrow > 0.05).map((r) => r.t);
    const last = rows[T - 1];
    return {
      rows, profit, cash, debt, net: cash - debt, ar: last.arEnd, invVal: last.invVal, low: lowRow.low, lowMonth: lowRow.t,
      short, missed: rows.reduce((a, r) => a + r.missed, 0), interest: rows.reduce((a, r) => a + r.interest, 0),
      ccc: cccOf(plan),
    };
  }
  // Chu kỳ chuyển đổi tiền mặt theo ngày (1 tháng = 30 ngày)
  function cccOf(plan) {
    const dso = plan.term * 30, dpo = plan.supplier ? 30 : 0, dio = plan.buy > 100 ? 30 * ((plan.buy - 100) / 100) * 1 : 0;
    return { dso, dio: Math.round(dio), dpo, ccc: Math.round(dso + dio - dpo) };
  }

  /* ================= Trạng thái bài học ================= */
  function blank() {
    return { v: 1, step: 'intro', level: 'basic', plan: Object.assign({}, DEFAULT_PLAN), stress: { late: 0, cut: 0 },
      seen: { intro: true }, check: null, open: null, why: false, attempts: [], last: null, apply: {}, applyDone: false, explain: '' };
  }
  function L(store) {
    if (!store.lesson || store.lesson.v !== 1) store.lesson = blank();
    const ls = store.lesson; ls.pre = ls.pre || {}; ls.post = ls.post || {};
    return ls;
  }

  /* ================= Văn bản và tiện ích ================= */
  const STEPS = [
    ['intro', 'Tình huống'], ['pre', 'Kiểm tra đầu'], ['concept', 'Khái niệm'], ['formula', 'Công thức'],
    ['decide', 'Quyết định'], ['result', 'Kết quả'], ['apply', 'Vận dụng'], ['post', 'Kiểm tra cuối'], ['done', 'Tổng kết'],
  ];
  const termLabel = { 0: 'Thu ngay · giảm giá 3%', 1: 'Cho trả sau 1 tháng', 2: 'Cho trả sau 2 tháng' };
  const bigLabel = { no: 'Không nhận đơn siêu thị', credit: P.big.credit.label, deposit: P.big.deposit.label };
  const supLabel = { 0: 'Trả nhà cung cấp ngay', 1: 'Trả chậm 1 tháng · giá +3%' };
  function planText(plan, adv) {
    const out = [bigLabel[plan.big], termLabel[plan.term], `Nhập ${plan.buy}% đơn dự kiến`];
    if (adv || plan.supplier) out.push(supLabel[plan.supplier]);
    return out;
  }
  function stressText(st) {
    const o = [];
    if (st.late) o.push('khách trả trễ 1 tháng');
    if (st.cut) o.push('đơn khách quen giảm 25%');
    return o.length ? o.join(' + ') : 'hoàn cảnh bình thường';
  }
  const sameStress = (a, b) => (a.late || 0) === (b.late || 0) && (a.cut || 0) === (b.cut || 0);

  /* ================= Thành phần giao diện ================= */
  function stepper(ls, h) {
    const idx = STEPS.findIndex((s) => s[0] === ls.step);
    return `<nav class="lsteps" aria-label="Tiến trình bài học">${STEPS.map(([k, label], i) => {
      const can = ls.seen[k];
      return `<button class="lstep ${i === idx ? 'on' : ''} ${can ? 'seen' : ''}" ${can ? `data-act="Lgo" data-to="${k}"` : 'disabled'} ${i === idx ? 'aria-current="step"' : ''}><span>${i + 1}</span>${h.esc(label)}</button>`;
    }).join('')}</nav>`;
  }

  // Sơ đồ vòng tiền: Tiền → Tồn kho → Doanh thu → Phải thu → Tiền. Hạt sáng chạy theo vòng (tắt khi giảm chuyển động).
  function flowLoop(h, vals) {
    const v = vals || {};
    const box = (cls, title, sub, val) => `<div class="fl-box ${cls}"><b>${title}</b><small>${sub}</small>${val != null ? `<span class="num">${h.fmt(val)}</span>` : ''}</div>`;
    const arr = (txt) => `<div class="fl-arr" aria-hidden="true"><i></i><small>${txt}</small></div>`;
    return `<div class="flow" role="img" aria-label="Vòng tiền: tiền mặt dùng để nhập hàng thành tồn kho, bán hàng tạo doanh thu, bán chịu tạo khoản phải thu, thu tiền thì khoản phải thu trở lại thành tiền mặt.">
      ${box('f-cash', vals ? 'Tiền trả nguyên liệu' : 'Tiền mặt', vals ? 'ra khỏi két' : 'trong két', v.cash)}${arr('nhập hàng')}
      ${box('f-inv', vals ? 'Tồn kho cuối tháng' : 'Tồn kho', 'tiền nằm trong hàng', v.inv)}${arr('bán hàng')}
      ${box('f-rev', 'Doanh thu', 'ghi vào lợi nhuận', v.rev)}${arr(v.lag != null ? (v.lag ? `khách nợ ${v.lag} tháng` : 'thu ngay') : 'bán chịu')}
      ${box('f-ar', vals ? 'Khách còn nợ cuối tháng' : 'Khoản phải thu', vals ? 'chưa thành tiền' : 'khách còn nợ', v.ar)}${arr('thu tiền')}
      ${box('f-cash2', vals ? 'Tiền khách trả về' : 'Tiền mặt', 'vào két tháng này', v.back)}
    </div>`;
  }

  function cashChart(h, sim, compareSim) {
    const W = 620, H = 220, Lp = 46, Rp = 10, Tp = 18, Bp = 30, n = sim.rows.length;
    const vals = sim.rows.map((r) => r.low).concat(compareSim ? compareSim.rows.map((r) => r.low) : []);
    let hi = Math.max(50, ...vals), lo = Math.min(0, ...vals);
    hi += (hi - lo) * 0.12; lo -= (hi - lo) * 0.06;
    const Y = (x) => Tp + ((hi - x) * (H - Tp - Bp)) / (hi - lo);
    const bw = (W - Lp - Rp) / n;
    const bars = sim.rows.map((r, i) => {
      const x = Lp + i * bw + bw * 0.18, w = bw * (compareSim ? 0.34 : 0.64), y0 = Y(0), y = Y(r.low);
      const neg = r.low < 0;
      return `<rect x="${x}" y="${Math.min(y, y0)}" width="${w}" height="${Math.max(2, Math.abs(y - y0))}" fill="${neg ? '#a3321d' : '#14675d'}"/>
        <text x="${x + w / 2}" y="${neg ? y + 14 : y - 4}" font-size="12" text-anchor="middle" fill="${neg ? '#a3321d' : '#172a3a'}" font-weight="700">${Math.round(r.low)}</text>`;
    }).join('');
    const bars2 = compareSim ? compareSim.rows.map((r, i) => {
      const x = Lp + i * bw + bw * 0.54, w = bw * 0.3, y0 = Y(0), y = Y(r.low);
      return `<rect x="${x}" y="${Math.min(y, y0)}" width="${w}" height="${Math.max(2, Math.abs(y - y0))}" fill="none" stroke="#6b4fa0" stroke-width="3" stroke-dasharray="5 3"/>`;
    }).join('') : '';
    const labels = sim.rows.map((r, i) => `<text x="${Lp + i * bw + bw / 2}" y="${H - 10}" font-size="12" text-anchor="middle" fill="#4f5d6a">Th ${r.t}</text>`).join('');
    const fl = `<line x1="${Lp}" x2="${W - Rp}" y1="${Y(P.F)}" y2="${Y(P.F)}" stroke="#e9b949" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - Rp}" y="${Y(P.F) - 4}" font-size="11" text-anchor="end" fill="#8a6a10">1 kỳ lương ${P.F}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tiền trong két cuối mỗi tháng trước khi vay nóng: ${sim.rows.map((r) => 'tháng ' + r.t + ' ' + Math.round(r.low)).join(', ')} triệu đồng">
      <line x1="${Lp}" x2="${W - Rp}" y1="${Y(0)}" y2="${Y(0)}" stroke="#172a3a" stroke-width="2"/>
      <text x="${Lp - 6}" y="${Y(0) + 4}" font-size="11" text-anchor="end" fill="#4f5d6a">0</text>
      <text x="${Lp - 6}" y="${Y(hi) + 10}" font-size="11" text-anchor="end" fill="#4f5d6a">${Math.round(hi)}</text>
      ${fl}${bars}${bars2}${labels}</svg>`;
  }

  function kpis(h, sim) {
    const lowTxt = sim.low < 0 ? `thiếu ${h.fmt(-sim.low)}` : h.fmt(sim.low);
    return `<div class="compare lk">
      <div class="stat ${sim.low < 0 ? 'bad' : ''}"><span class="small">Két thấp nhất</span><b class="num ${sim.low < 0 ? 'neg' : ''}">${lowTxt}</b><span class="small muted">tháng ${sim.lowMonth}</span></div>
      <div class="stat"><span class="small">Tháng phải vay nóng</span><b class="num ${sim.short.length ? 'neg' : 'pos'}">${sim.short.length ? sim.short.map((t) => 'Th ' + t).join(', ') : 'Không'}</b><span class="small muted">lãi ${Math.round(P.hot * 100)}%/tháng</span></div>
      <div class="stat"><span class="small">Lợi nhuận 6 tháng</span><b class="num">${h.fmt(sim.profit)}</b><span class="small muted">trên sổ sách</span></div>
      <div class="stat"><span class="small">Tiền ròng cuối tháng 6</span><b class="num">${h.fmt(sim.net)}</b><span class="small muted">tiền trừ nợ vay nóng</span></div>
      <div class="stat"><span class="small">Tiền còn kẹt cuối tháng 6</span><b class="num">${h.fmt(sim.ar + sim.invVal)}</b><span class="small muted">phải thu ${Math.round(sim.ar)} · tồn kho ${Math.round(sim.invVal)}</span></div>
    </div>`;
  }

  // Phép tính một tháng, mở được từng dòng
  function monthCalc(h, r) {
    const line = (label, v, note) => `<tr><td>${label}${note ? `<br><span class="small muted">${note}</span>` : ''}</td><td class="r">${h.money(v, true)}</td></tr>`;
    const plain = (v) => `<span class="num ${v < 0 ? 'neg' : ''}">${h.fmt(v)}</span>`;
    return `<table class="openlog calc"><tbody>
      <tr><td>Tiền đầu tháng</td><td class="r">${plain(r.open)}</td></tr>
      ${r.arIn ? line('+ Thu tiền khách nợ', r.arIn, r.arItems.map((x) => h.esc(x.label)).join('; ')) : line('+ Thu tiền khách nợ', 0, 'không có khoản nào đến hạn tháng này')}
      ${r.nowIn ? line(r.dep ? '+ Tiền thu ngay / tiền cọc' : '+ Tiền bán thu ngay', r.nowIn) : ''}
      ${line('− Trả tiền nguyên liệu', -r.paySup, r.paySup ? (r.paySup === r.purchase ? `${r.units} lô nhập trong tháng` : 'lô nhập tháng trước (trả chậm)') : 'đã hoãn sang tháng sau')}
      ${line('− Lương và chi phí cố định', -r.F)}
      ${r.interest > 0.05 ? line('− Lãi vay nóng', -r.interest) : ''}
      <tr class="tot"><td><b>= Tiền cuối tháng trước khi vay</b></td><td class="r"><b>${plain(r.low)}</b></td></tr>
      ${r.borrow > 0.05 ? `<tr><td colspan="2" class="neg small"><b>Két âm ${h.fmt(r.borrow)}</b>: phải vay nóng để trả lương. Nợ vay còn ${h.fmt(r.debt)}.</td></tr>` : ''}
      ${r.repay > 0.05 ? `<tr><td colspan="2" class="small">Trả bớt vay nóng ${h.fmt(r.repay)}.</td></tr>` : ''}
    </tbody></table>`;
  }

  // Giải thích nhân quả cho tháng thấp nhất, sinh từ số liệu
  function whyLow(h, sim) {
    const r = sim.rows[sim.lowMonth - 1];
    const out = [];
    out.push(`Tháng ${r.t}, két còn ${h.fmt(r.low)} sau khi trả mọi khoản: ${h.fmt(r.open)} đầu tháng + ${h.fmt(r.arIn + r.nowIn)} tiền vào − ${h.fmt(r.paySup + r.F + r.interest)} tiền ra.`);
    const pending = r.arOpen.filter((x) => x.from >= 1);
    if (pending.length) {
      const tot = pending.reduce((a, x) => a + x.amt, 0);
      out.push(`Lúc đó ${h.fmt(tot)} doanh thu đã ghi vào lợi nhuận nhưng chưa thành tiền: ${pending.map((x) => `${h.esc(x.label)} (${h.fmt(x.amt)}, về tháng ${x.due})`).join('; ')}.`);
    }
    if (r.paySup > 0) out.push(`Trong khi đó, tiền nguyên liệu ${h.fmt(r.paySup)} và lương ${h.fmt(r.F)} phải trả ngay trong tháng.`);
    if (r.inv > 0.01) out.push(`${r.inv} lô hàng nhập dư còn nằm trong kho, giữ ${h.fmt(r.invVal)} tiền chưa bán được.`);
    if (sim.short.length) out.push(`Kết quả: có lãi trên sổ nhưng tháng ${sim.short.join(', ')} phải vay nóng, tốn ${h.fmt(sim.interest)} lãi vay.`);
    else out.push('Két không âm tháng nào, vì tiền về kịp trước các khoản phải trả.');
    return out;
  }

  /* ================= Màn 1 · Tình huống ================= */
  function vIntro(ls, h) {
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <span class="tag">Chương học mẫu · CFO</span><span class="tag sim">Số liệu giả định để học</span>
      <h2 id="h" tabindex="-1" style="margin-top:10px">Có lãi mà vẫn hết tiền</h2>
      <p class="muted">Dòng tiền và khoản phải thu · khoảng 12 phút · 1 lượt = 1 tháng</p>
      <div class="nora">${h.SP.char('nora', 4, 'bob')}<div class="bubble">Bạn là CFO của <b>${P.company}</b>. Một chuỗi siêu thị muốn đặt thêm 4 lô mỗi tháng, nhưng chỉ trả tiền sau 2 tháng. Đơn lớn làm lợi nhuận tăng. Câu hỏi là: <b>két có đủ tiền trả lương trong lúc chờ khách trả không?</b></div></div>
      <div class="lq"><span class="small">Câu hỏi của chương</span><b>Vì sao một doanh nghiệp đang có lãi vẫn có thể thiếu tiền trả lương?</b></div>
      <h3>Sau chương này, bạn sẽ</h3>
      <ul><li>Phân biệt <b>doanh thu</b> với <b>tiền thu được</b>.</li>
        <li>Tính được tiền cuối tháng từ tiền vào, tiền ra và thời điểm thu tiền.</li>
        <li>Giải thích vì sao kỳ thu tiền, mức nhập hàng và đơn lớn làm két lên xuống.</li>
        <li>Áp dụng cách nghĩ này vào một doanh nghiệp khác.</li></ul>
      <h3>Chọn cấp độ</h3>
      <div class="chips" role="group" aria-label="Cấp độ">
        <button class="chip" aria-pressed="${ls.level === 'basic'}" data-act="Llevel" data-v="basic">Cơ bản<br><small>tiền, phải thu, tồn kho, lợi nhuận</small></button>
        <button class="chip" aria-pressed="${ls.level === 'adv'}" data-act="Llevel" data-v="adv">Nâng cao<br><small>thêm trả chậm nhà cung cấp, DSO, DIO, DPO, chu kỳ tiền mặt</small></button>
      </div>
      <div class="row end" style="margin-top:14px"><button class="btn ghost" data-act="Lexit">Về sảnh</button><button class="btn primary" data-act="Lgo" data-to="pre">Bắt đầu</button></div>
    </div>`;
  }

  /* ================= Màn 2 · Khái niệm ================= */
  function vConcept(ls, h) {
    const ck = ls.check;
    const opts = [
      ['0', 'Không tăng đồng nào', true],
      ['30', 'Tăng 30 triệu (phần lãi)', false],
      ['120', 'Tăng 120 triệu', false],
    ];
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <h2 id="h" tabindex="-1">Tiền đi một vòng trước khi quay về két</h2>
      <p>Mỗi lô hàng biến tiền thành hàng, hàng thành doanh thu, doanh thu thành khoản khách nợ, rồi mới quay về thành tiền.</p>
      ${G.scene3d ? G.scene3d(h, null, { loop: true }) : flowLoop(h)}
      <div class="cards" style="margin-top:12px">
        <div class="cc"><b>Doanh thu ≠ tiền thu được</b><p class="small">Doanh thu ghi khi giao hàng. Tiền chỉ vào két khi khách trả. Nếu khách trả sau 2 tháng, doanh thu tháng 2 thành tiền ở tháng 4.</p></div>
        <div class="cc"><b>${h.term('khoản phải thu', 'Khoản phải thu')}</b><p class="small">Số tiền khách còn nợ. Kỳ thu càng dài, càng nhiều tiền nằm ở đây thay vì trong két.</p></div>
        <div class="cc"><b>Tồn kho</b><p class="small">Hàng đã trả tiền mua nhưng chưa bán. Nhập dư thì tiền nằm trong kho.</p></div>
        <div class="cc"><b>Lợi nhuận</b><p class="small">Doanh thu − giá vốn hàng đã bán − chi phí. Lợi nhuận cho biết có lời không, nhưng không cho biết lúc nào có tiền.</p></div>
      </div>
      <div class="field" style="margin-top:12px"><h3>Kiểm tra nhanh</h3>
        <p>Tháng 1, xưởng giao 4 lô, giá bán 30 triệu một lô, giá vốn 20 triệu. Khách trả sau 1 tháng. <b>Cuối tháng 1, tiền trong két tăng bao nhiêu nhờ đơn này?</b></p>
        <div class="opts">${opts.map(([k, t, ok]) => `<button class="btn ${ck === k ? (ok ? 'okb' : 'badb') : ''}" data-act="Lcheck" data-v="${k}" ${ck ? 'aria-disabled="true"' : ''}>${t}</button>`).join('')}</div>
        ${ck ? `<div class="note">${ck === '0' ? '<b>Đúng.</b> ' : '<b>Chưa đúng.</b> '}Doanh thu tháng 1 là 4 × 30 = 120 triệu và lợi nhuận gộp là 4 × (30 − 20) = 40 triệu. Nhưng khách trả sau 1 tháng nên tiền về ở tháng 2. Cuối tháng 1, đơn này chưa đưa đồng nào vào két. Trong khi đó, 80 triệu tiền nguyên liệu đã phải trả.</div>` : ''}
      </div>
      <div class="row end"><button class="btn" data-act="Lgo" data-to="intro">Quay lại</button><button class="btn primary" data-act="Lgo" data-to="formula" ${ck ? '' : 'disabled'}>Sang công thức</button></div>
    </div>`;
  }

  /* ================= Màn 3 · Công thức ================= */
  function vFormula(ls, h) {
    const sim = simulate(DEFAULT_PLAN, {}), r = sim.rows[1];
    const adv = ls.level === 'adv';
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <h2 id="h" tabindex="-1">Cách tính tiền trong két mỗi tháng</h2>
      <div class="formula"><b>Tiền cuối tháng</b> = Tiền đầu tháng + <span class="pos">Tiền thu từ khách</span> − <span class="neg">Tiền trả nhà cung cấp</span> − <span class="neg">Lương và chi phí cố định</span></div>
      <div class="formula small"><b>Phải thu cuối tháng</b> = Phải thu đầu tháng + Doanh thu bán chịu − Tiền khách trả</div>
      <div class="formula small"><b>Lợi nhuận tháng</b> = Doanh thu − Giá vốn hàng đã bán − Chi phí. <span class="muted">Không có dòng nào nói về thời điểm thu tiền.</span></div>
      <h3 style="margin-top:12px">Ví dụ với kế hoạch bình thường, tháng 2</h3>
      <p class="small muted">Không nhận đơn siêu thị, khách quen trả sau 1 tháng, nhập đúng đơn dự kiến.</p>
      ${monthCalc(h, r)}
      <div class="compare" style="margin-top:8px"><div class="stat"><span class="small">Lợi nhuận tháng 2</span><b class="num">${h.fmt(r.pf)}</b><span class="small muted">${h.fmt(r.rev)} − ${h.fmt(r.cogs)} − ${h.fmt(r.F)}</span></div>
        <div class="stat"><span class="small">Tiền tăng trong tháng 2</span><b class="num">${h.fmt(r.low - r.open)}</b><span class="small muted">khác lợi nhuận vì tiền về lệch tháng</span></div></div>
      ${adv ? `<div class="field"><h3>Tầng nâng cao · chu kỳ chuyển đổi tiền mặt</h3>
        <div class="formula"><b>CCC</b> = DSO + DIO − DPO</div>
        <ul class="small"><li><b>DSO</b>: số ngày bình quân khách trả tiền. Cho trả sau 1 tháng → 30 ngày.</li>
          <li><b>DIO</b>: số ngày hàng nằm trong kho. Nhập vừa đủ bán → gần 0. Nhập dư 20% → hàng nằm thêm khoảng 6 ngày.</li>
          <li><b>DPO</b>: số ngày bạn được nợ nhà cung cấp. Trả chậm 1 tháng → 30 ngày.</li></ul>
        <p class="small"><b>Vốn lưu động cần giữ</b> ≈ CCC × giá vốn bình quân mỗi ngày. Ví dụ giá vốn 80 triệu/tháng (≈ 2,7 triệu/ngày), CCC 60 ngày → cần khoảng 160 triệu nằm trong phải thu và tồn kho.</p></div>` : ''}
      <details class="why"><summary>Vì sao? Giả định và giới hạn của mô hình</summary>
        <ul class="small"><li>1 lượt = 1 tháng = 30 ngày. Tiền vào và ra được cộng gộp theo tháng, không tính theo từng ngày.</li>
          <li>Khách trả đúng hạn, trừ khi bạn bật kịch bản "khách trả trễ". Mô hình chưa tính nợ xấu (khách không trả).</li>
          <li>Thiếu tiền thì vay nóng, lãi ${Math.round(P.hot * 100)}%/tháng, trả ngay khi có tiền.</li>
          <li>Chưa có thuế, khấu hao và chi phí lưu kho. Giá bán và giá vốn cố định cả 6 tháng.</li></ul></details>
      <div class="row end"><button class="btn" data-act="Lgo" data-to="concept">Quay lại</button><button class="btn primary" data-act="Lgo" data-to="decide">Thử ra quyết định</button></div>
    </div>`;
  }

  /* ================= Màn 4 · Quyết định ================= */
  function optChip(h, ls, key, val, label) {
    const plan = Object.assign({}, ls.plan, { [key]: val }), s = simulate(plan, ls.stress);
    const on = ls.plan[key] === val;
    const lowTxt = s.low < 0 ? `<span class="neg">thiếu ${Math.round(-s.low)} ở Th ${s.lowMonth}</span>` : `két thấp nhất ${Math.round(s.low)} (Th ${s.lowMonth})`;
    return `<button class="chip opt" aria-pressed="${on}" data-act="Lplan" data-k="${key}" data-v="${val}"><span>${h.esc(label)}</span>
      <small>${lowTxt} · lãi ${Math.round(s.profit)}${key === 'buy' ? ` · tồn cuối ${Math.round(s.invVal)}` : ''}${key === 'term' && val ? ` · tiền về sau ${val} tháng` : ''}</small></button>`;
  }
  function vDecide(ls, h) {
    const adv = ls.level === 'adv';
    const sim = simulate(ls.plan, ls.stress);
    const m = sim.rows[ls.open ? ls.open - 1 : sim.lowMonth - 1];
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <div class="lq"><span class="small">Câu hỏi chính</span><b>Chọn phương án nào để vừa tăng lợi nhuận, vừa không phải vay nóng trả lương?</b></div>
      <h2 id="h" tabindex="-1" class="sr">Quyết định</h2>
      <div class="lgrid">
        <div>
          <div class="field"><h3>1 · Đơn của chuỗi siêu thị <span class="small muted">(4 lô/tháng, tháng 2 và 3)</span></h3>
            <div class="opts">${['no', 'credit', 'deposit'].map((v) => optChip(h, ls, 'big', v, bigLabel[v])).join('')}</div></div>
          <div class="field"><h3>2 · Kỳ thu tiền khách quen</h3>
            <div class="opts">${[0, 1, 2].map((v) => optChip(h, ls, 'term', v, termLabel[v])).join('')}</div>
            <div class="effect">Thu ngay thì mất khoảng 25% khách. Cho trả sau 2 tháng thì thêm khoảng 15% khách.</div></div>
          <div class="field"><h3>3 · Mức nhập nguyên liệu so với đơn dự kiến</h3>
            <div class="opts">${[80, 100, 120].map((v) => optChip(h, ls, 'buy', v, v === 80 ? 'Nhập 80% · giữ tiền, có thể mất đơn' : v === 100 ? 'Nhập 100% · vừa đủ đơn' : 'Nhập 120% · dư hàng phòng khi đơn tăng')).join('')}</div></div>
          ${adv ? `<div class="field"><h3>4 · Điều khoản với nhà cung cấp <span class="tag">Nâng cao</span></h3>
            <div class="opts">${[0, 1].map((v) => optChip(h, ls, 'supplier', v, supLabel[v])).join('')}</div></div>` : ''}
          <div class="field"><h3>Thử tình huống xấu</h3>
            <p class="small muted">Những chuyện này chưa chắc xảy ra. Bật lên để xem két của bạn có trụ được không.</p>
            <div class="chips"><button class="chip" aria-pressed="${!!ls.stress.late}" data-act="Lstress" data-k="late">Khách trả trễ thêm 1 tháng</button>
            <button class="chip" aria-pressed="${!!ls.stress.cut}" data-act="Lstress" data-k="cut">Đơn khách quen giảm 25%</button></div></div>
        </div>
        <div>
          <h3>Kết quả dự kiến <span class="small muted">· đổi ngay khi bạn chọn khác</span></h3>
          <div class="fig">${cashChart(h, sim)}</div>
          <p class="small muted" style="margin-top:0">Cột: tiền trong két cuối mỗi tháng trước khi vay. Cột đỏ là tháng két âm. Vạch vàng: một kỳ lương. Chạm tháng để xem phép tính.</p>
          <div class="chips mpick">${sim.rows.map((r) => `<button class="chip ${r.low < 0 ? 'neg' : ''}" aria-pressed="${m.t === r.t}" data-act="Lmonth" data-t="${r.t}">Th ${r.t}</button>`).join('')}</div>
          ${kpis(h, sim)}
          <h3 style="margin-top:12px">Tháng ${m.t}: tiền đi đâu</h3>
          ${G.scene3d ? G.scene3d(h, m) : flowLoop(h, { cash: m.paySup, inv: m.invVal, rev: m.rev, ar: m.arEnd, back: m.arIn, lag: ls.plan.term })}
          ${adv ? `<p class="small"><b>CCC của phương án</b> ≈ ${sim.ccc.dso} + ${sim.ccc.dio} − ${sim.ccc.dpo} = <b>${sim.ccc.ccc} ngày</b></p>` : ''}
        </div>
      </div>
      <div class="row end" style="margin-top:12px"><button class="btn" data-act="Lgo" data-to="formula">Xem lại công thức</button>
        <button class="btn primary" data-act="Lcommit">Chốt phương án</button></div>
    </div>`;
  }

  /* ================= Màn 5 · Kết quả ================= */
  function vResult(ls, h) {
    const a = ls.last;
    if (!a) { ls.step = 'decide'; return vDecide(ls, h); }
    const sim = simulate(a.plan, a.stress), adv = ls.level === 'adv';
    const prev = ls.attempts.filter((x) => x.n !== a.n && sameStress(x.stress, a.stress)).slice(-1)[0];
    const prevSim = prev ? simulate(prev.plan, prev.stress) : null;
    const m = sim.rows[(ls.open || sim.lowMonth) - 1];
    const others = ls.attempts.length > 1;
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <h2 id="h" tabindex="-1">Kết quả lần thử ${a.n} · ${h.esc(stressText(a.stress))}</h2>
      <div class="ccr">
        <div class="ccr-col"><span class="ccr-n">1</span><h3>Bạn chọn</h3><ul class="small">${planText(a.plan, adv).map((x) => `<li>${h.esc(x)}</li>`).join('')}</ul></div>
        <div class="ccr-col"><span class="ccr-n">2</span><h3>Phép tính tháng ${m.t}${m.t === sim.lowMonth ? ' · thấp nhất' : ''}</h3>${monthCalc(h, m)}
          <div class="chips mpick">${sim.rows.map((r) => `<button class="chip ${r.low < 0 ? 'neg' : ''}" aria-pressed="${m.t === r.t}" data-act="Lmonth" data-t="${r.t}">Th ${r.t}</button>`).join('')}</div></div>
        <div class="ccr-col"><span class="ccr-n">3</span><h3>Hệ quả</h3>
          ${(() => {
            const k = sim.lowMonth, pf = sim.rows.slice(0, k).reduce((a, x) => a + x.pf, 0), dc = sim.rows[k - 1].low - P.C0;
            const sc = Math.max(60, Math.abs(pf), Math.abs(dc));
            const bar = (v, cls) => `<div class="bar ${cls}"><span style="width:${Math.max(2, (Math.abs(v) / sc) * 100)}%;${v < 0 ? 'background:#a3321d' : ''}"></span></div>`;
            return `<p class="small" style="margin:0 0 6px"><b>Từ tháng 1 đến hết tháng ${k}</b></p><div class="pvc">
              <div><span class="small">Lợi nhuận cộng dồn</span>${bar(pf, '')}<b class="num ${pf < 0 ? 'neg' : ''}">${h.fmt(pf)}</b></div>
              <div><span class="small">Tiền trong két thay đổi</span>${bar(dc, 'cash')}<b class="num ${dc < 0 ? 'neg' : ''}">${h.fmt(dc)}</b></div></div>
              <p class="small muted">Cả 6 tháng: lợi nhuận ${h.fmt(sim.profit)}, tiền ròng tăng ${h.fmt(sim.net - P.C0)}. Hai con số gần nhau khi tiền đã về hết; khác biệt nằm ở <b>thời điểm</b>.</p>`;
          })()}
          <p class="small">${sim.short.length ? `<span class="neg"><b>Vay nóng ở tháng ${sim.short.join(', ')}</b></span>, tốn ${h.fmt(sim.interest)} lãi.` : '<span class="pos"><b>Không tháng nào phải vay nóng.</b></span>'} ${sim.missed ? `Mất ${sim.missed} lô đơn vì thiếu hàng.` : ''} Cuối kỳ còn ${h.fmt(sim.ar)} khách nợ${sim.invVal > 0.5 ? ` và ${h.fmt(sim.invVal)} hàng tồn` : ''}.</p>
        </div>
      </div>
      ${G.scene3d ? `<h3 style="margin-top:12px">Tháng ${m.t}: tiền đi đâu</h3>${G.scene3d(h, m)}` : ''}
      <div class="fig" style="margin-top:10px">${cashChart(h, sim, prevSim)}</div>
      ${prevSim ? `<div class="legend"><span><i style="background:#14675d"></i>Lần ${a.n}</span><span><i style="background:#fff;border-color:#6b4fa0;border-style:dashed"></i>Lần ${prev.n} · cùng hoàn cảnh</span></div>` : ''}
      <div class="row" style="margin-top:8px"><button class="btn ${ls.why ? 'primary' : ''}" data-act="Lwhy" aria-expanded="${ls.why}">Vì sao?</button></div>
      ${ls.why ? `<div class="note"><b>Vì sao két thấp nhất ở tháng ${sim.lowMonth}?</b><ul>${whyLow(h, sim).map((x) => `<li>${x}</li>`).join('')}</ul>
        <b>Cơ chế</b><p class="small">Lợi nhuận ghi nhận khi giao hàng. Tiền mặt thay đổi khi tiền thật sự vào hoặc ra. Khoảng cách giữa hai thời điểm này là phần két phải tự gánh. Kỳ thu càng dài, đơn càng lớn, khoảng cách càng sâu.</p>
        ${adv ? `<p class="small"><b>Theo CCC.</b> Phương án này có DSO ${sim.ccc.dso} ngày, DIO ≈ ${sim.ccc.dio}, DPO ${sim.ccc.dpo} → CCC ≈ ${sim.ccc.ccc} ngày. Mỗi ngày CCC tăng thêm là thêm một ngày giá vốn phải ứng bằng tiền của mình.</p>` : ''}
        <b>Giả định và giới hạn</b><p class="small">Khách trả đúng hạn trừ khi bật kịch bản trễ; chưa tính nợ xấu, thuế, chi phí kho. Đây là mô hình học, không phải dự báo cho doanh nghiệp thật.</p></div>` : ''}
      ${others ? `<h3 style="margin-top:14px">So sánh các lần thử</h3>${compareTable(h, ls)}` : '<p class="small muted" style="margin-top:12px">Thử lại với lựa chọn khác để so sánh hai phương án trong cùng hoàn cảnh.</p>'}
      <div class="row end" style="margin-top:12px">
        <button class="btn" data-act="Lretry">Thử lại cùng tình huống</button>
        <button class="btn primary" data-act="Lgo" data-to="apply">Sang bài vận dụng</button></div>
    </div>`;
  }
  function compareTable(h, ls) {
    const cur = ls.last;
    const rows = ls.attempts.slice(-5);
    return `<div class="scroll"><table class="fills"><thead><tr><th>Lần</th><th>Phương án</th><th>Điều kiện</th><th class="r">Lợi nhuận</th><th class="r">Két thấp nhất</th><th class="r">Vay nóng</th><th class="r">Vốn kẹt</th></tr></thead><tbody>
      ${rows.map((x) => `<tr ${x.n === cur.n ? 'class="cur"' : ''}><td>${x.n}</td><td class="small">${h.esc(planText(x.plan, ls.level === 'adv').join(' · '))}</td><td class="small">${h.esc(stressText(x.stress))}${sameStress(x.stress, cur.stress) ? '' : ' <span class="tag rumor">khác hoàn cảnh</span>'}</td>
        <td class="r num">${Math.round(x.profit)}</td><td class="r num ${x.low < 0 ? 'neg' : ''}">${Math.round(x.low)} · Th ${x.lowMonth}</td><td class="r">${x.short.length ? x.short.map((t) => 'Th ' + t).join(', ') : '–'}</td><td class="r num">${Math.round(x.stuck)}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="small muted">Chỉ nên so sánh các lần có cùng hoàn cảnh. Đơn vị: triệu ₫.</p>`;
  }

  /* ================= Màn 6 · Vận dụng ================= */
  // Tình huống mới: cửa hàng điện máy chuyển sang bán trả góp. Chấm theo giải thích và vận dụng, không theo lợi nhuận.
  const APPLY = {
    story: 'Cửa hàng điện máy Hưng Phát đang bán thu tiền ngay: mỗi tháng bán 100 triệu, giá vốn 70 triệu, chi phí cố định 20 triệu, két có 60 triệu. Chủ cửa hàng muốn cho khách trả góp: khách trả toàn bộ sau 3 tháng, doanh số tăng lên 130 triệu mỗi tháng (giá vốn 91 triệu). Nhà cung cấp vẫn đòi trả ngay.',
    qs: [
      { id: 'q1', kind: 'apply', q: 'Nếu bắt đầu trả góp từ tháng 1, tiền trong két cuối tháng 1 là bao nhiêu?',
        opts: [['a', '+79 triệu'], ['b', '+19 triệu'], ['c', '−51 triệu'], ['d', '−11 triệu']], ok: ['c'],
        explain: '60 (đầu tháng) + 0 (khách chưa trả) − 91 (trả hàng nhập) − 20 (chi phí cố định) = −51 triệu. Lợi nhuận tháng 1 vẫn dương: 130 − 91 − 20 = 19 triệu.' },
      { id: 'q2', kind: 'explain', q: 'Câu nào giải thích đúng nhất vì sao cửa hàng có lãi mà vẫn thiếu tiền?',
        opts: [['a', 'Vì giá vốn tăng từ 70 lên 91 triệu.'], ['b', 'Vì doanh thu ghi nhận khi bán, nhưng tiền về sau 3 tháng, trong khi tiền hàng và chi phí phải trả ngay.'], ['c', 'Vì bán nhiều hơn thì lợi nhuận giảm.'], ['d', 'Vì chi phí cố định quá cao.']], ok: ['b'],
        explain: 'Giá vốn tăng vì bán nhiều hàng hơn, biên lợi nhuận không đổi. Nguyên nhân là độ lệch thời gian: tiền ra ngay, tiền vào sau 3 tháng.' },
      { id: 'q3', kind: 'apply', multi: true, q: 'Chọn tất cả cách giảm thiếu hụt mà vẫn giữ được doanh số tăng thêm.',
        opts: [['a', 'Đề nghị nhà cung cấp cho trả chậm 1–2 tháng.'], ['b', 'Thu trước 30% khi khách ký hợp đồng trả góp.'], ['c', 'Nhập thêm hàng để bán nhiều hơn nữa.'], ['d', 'Chuyển khoản trả góp cho công ty tài chính để nhận tiền sớm, chấp nhận chiết khấu.']], ok: ['a', 'b', 'd'],
        explain: 'A làm tiền ra chậm lại, B và D làm tiền vào sớm hơn: cả ba thu hẹp khoảng lệch. Nhập thêm hàng làm tiền ra nhiều hơn trong khi tiền vào vẫn chậm, nên két càng thiếu.' },
      { id: 'q4', kind: 'apply', q: 'Với kế hoạch trả góp và không đổi gì khác, tháng nào là tháng đầu tiên tiền khách trả quay về két?',
        opts: [['a', 'Tháng 2'], ['b', 'Tháng 3'], ['c', 'Tháng 4'], ['d', 'Tháng 6']], ok: ['c'],
        explain: 'Bán tháng 1, khách trả sau 3 tháng → tiền về tháng 4. Ba tháng đầu, két phải tự gánh hàng và chi phí: khoảng 3 × (91 + 20) = 333 triệu trước khi có đồng tiền góp đầu tiên.' },
    ],
    adv: { id: 'q5', kind: 'apply', q: 'Nâng cao: cửa hàng có DSO 90 ngày, hàng nằm kho 15 ngày, được nhà cung cấp cho nợ 30 ngày. Chu kỳ chuyển đổi tiền mặt bằng bao nhiêu?',
      opts: [['a', '135 ngày'], ['b', '75 ngày'], ['c', '45 ngày'], ['d', '105 ngày']], ok: ['b'],
      explain: 'CCC = DSO + DIO − DPO = 90 + 15 − 30 = 75 ngày. Với giá vốn khoảng 3 triệu/ngày, cửa hàng cần khoảng 225 triệu vốn lưu động.' },
  };
  function applyQs(ls) { return APPLY.qs.concat(ls.level === 'adv' ? [APPLY.adv] : []); }
  // Đánh giá lời giải thích tự do theo ba ý của rubric
  const RUBRIC = [
    { k: 'timing', label: 'Nói tới độ lệch thời gian giữa ghi doanh thu và thu tiền', re: /(sau|chậm|trễ|chưa (thu|về|trả)|thời (điểm|gian)|tháng|phải thu|trả góp|nợ)/i },
    { k: 'outflow', label: 'Nói tới các khoản phải trả ngay (hàng nhập, lương, chi phí)', re: /(trả ngay|trả trước|nhập|nguyên liệu|lương|chi phí|nhà cung cấp|tiền hàng)/i },
    { k: 'distinct', label: 'Phân biệt lợi nhuận với tiền mặt', re: /(lợi nhuận|lãi|doanh thu).*(tiền|két)|(tiền|két).*(lợi nhuận|lãi|doanh thu)/i },
  ];
  function rubricOf(text) { return RUBRIC.map((r) => ({ label: r.label, ok: r.re.test(text || '') })); }

  function vApply(ls, h) {
    const qs = applyQs(ls), ans = ls.apply;
    const q = (x) => {
      const a = ans[x.id], done = a && a.submitted, pick = (a && a.pick) || [];
      const correct = done && pick.length === x.ok.length && x.ok.every((k) => pick.includes(k));
      return `<div class="field"><h3>${x.kind === 'explain' ? '<span class="tag">Giải thích</span>' : '<span class="tag hist">Vận dụng</span>'}${h.esc(x.q)}</h3>
        <div class="opts">${x.opts.map(([k, t]) => {
          const sel = pick.includes(k), cls = done ? (x.ok.includes(k) ? 'okb' : sel ? 'badb' : '') : '';
          return `<button class="btn ${cls}" data-act="Lpick" data-q="${x.id}" data-k="${k}" aria-pressed="${sel}" ${done ? 'aria-disabled="true"' : ''}>${x.multi ? (sel ? '☑ ' : '☐ ') : ''}${h.esc(t)}</button>`;
        }).join('')}</div>
        ${!done ? `<div class="row" style="margin-top:8px"><button class="btn small primary" data-act="Lsubmit" data-q="${x.id}" ${pick.length ? '' : 'disabled'}>Kiểm tra</button></div>`
          : `<div class="note">${correct ? '<b>Đúng.</b> ' : '<b>Chưa đúng.</b> '}${h.esc(x.explain)}</div>`}
      </div>`;
    };
    const rb = ls.explainDone ? rubricOf(ls.explain) : null;
    const allDone = qs.every((x) => ans[x.id] && ans[x.id].submitted) && ls.explainDone;
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <span class="tag">Tình huống mới</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">Cửa hàng điện máy muốn bán trả góp</h2>
      <div class="lq"><span class="small">Bối cảnh</span><span>${h.esc(APPLY.story)}</span></div>
      <p class="small muted">Phần này kiểm tra bạn hiểu và áp dụng được tới đâu. Lợi nhuận ở bài trước không được tính.</p>
      ${qs.map(q).join('')}
      <div class="field"><h3><span class="tag">Giải thích</span>Bằng lời của bạn: hãy khuyên chủ cửa hàng một câu trước khi chuyển sang trả góp.</h3>
        ${ls.explainDone ? `<div class="note">Bạn viết: “${h.esc(ls.explain)}”</div>
          <ul class="rubric">${rb.map((x) => `<li class="${x.ok ? 'pos' : 'muted'}">${x.ok ? '✔' : '○'} ${h.esc(x.label)}</li>`).join('')}</ul>
          <p class="small muted">Gợi ý tự chấm, dựa trên từ khoá. Câu mẫu: “Trả góp làm lợi nhuận tăng nhưng tiền về sau 3 tháng, trong khi tiền hàng và chi phí phải trả ngay, nên cần chuẩn bị khoảng 330 triệu hoặc xin nhà cung cấp trả chậm.”</p>`
          : `<label class="sr" for="lexp">Lời khuyên của bạn</label><textarea id="lexp" placeholder="Ví dụ: Trước khi cho trả góp, anh chị cần…"></textarea>
          <div class="row" style="margin-top:8px"><button class="btn small primary" data-act="Lexplain">Gửi lời khuyên</button></div>`}
      </div>
      <div class="row end"><button class="btn" data-act="Lgo" data-to="result">Quay lại kết quả</button>
        <button class="btn primary" data-act="Lgo" data-to="post" ${allDone ? '' : 'disabled'}>Làm kiểm tra cuối</button></div>
    </div>`;
  }

  /* ================= Kiểm tra nhanh trước và sau ================= */
  // Hai bộ câu hỏi tương đương: cùng ý, khác tình huống. Đo người chơi hiểu thêm bao nhiêu sau chương.
  const UNSURE = ['z', 'Mình không chắc'];
  const PRE = [
    { id: 'a', q: 'Một cửa hàng bán được 100 triệu trong tháng, khách hẹn trả sau 2 tháng. Cuối tháng đó, tiền trong két tăng bao nhiêu nhờ khoản bán này?',
      opts: [['a', '100 triệu'], ['b', 'Bằng phần lãi trên khoản bán'], ['c', 'Không tăng đồng nào'], UNSURE], ok: 'c' },
    { id: 'b', q: 'Một doanh nghiệp đang có lãi thì chắc chắn đủ tiền trả lương. Câu này…',
      opts: [['a', 'Đúng'], ['b', 'Sai'], UNSURE], ok: 'b' },
    { id: 'c', q: 'Khách trả tiền ngày càng chậm. Cách nào giúp doanh nghiệp bớt thiếu tiền?',
      opts: [['a', 'Nhập thêm hàng để bán nhiều hơn'], ['b', 'Xin nhà cung cấp cho trả chậm'], ['c', 'Giảm giá bán cho khách'], UNSURE], ok: 'b' },
  ];
  const POST = [
    { id: 'a', q: 'Quán cà phê nhận tiệc 50 triệu của một công ty, công ty trả sau 1 tháng. Cuối tháng tổ chức tiệc, tiền trong két của quán tăng bao nhiêu nhờ đơn này?',
      opts: [['a', '50 triệu'], ['b', 'Không tăng đồng nào'], ['c', 'Bằng phần lãi của bữa tiệc'], UNSURE], ok: 'b',
      explain: 'Công ty chưa trả nên tiền chưa vào két. Doanh thu và lãi được ghi, nhưng tiền về tháng sau.' },
    { id: 'b', q: 'Một công ty báo lãi lớn nhưng vẫn phải vay nóng để trả lương. Điều này…',
      opts: [['a', 'Không thể xảy ra'], ['b', 'Có thể xảy ra, vì tiền bán hàng chưa về kịp'], ['c', 'Chỉ xảy ra khi công ty gian lận sổ sách'], UNSURE], ok: 'b',
      explain: 'Lãi ghi khi giao hàng, còn tiền về khi khách trả. Nếu tiền ra trước, tiền vào sau, két vẫn có thể âm dù đang lãi.' },
    { id: 'c', q: 'Khách của một xưởng xin trả chậm thêm 1 tháng. Cách nào giúp két đỡ hụt?',
      opts: [['a', 'Thu trước một phần tiền cọc'], ['b', 'Nhập thêm nguyên liệu dự trữ'], ['c', 'Tăng ca để làm nhiều hàng hơn'], UNSURE], ok: 'a',
      explain: 'Tiền cọc làm tiền vào sớm hơn. Nhập thêm hay làm thêm hàng đều làm tiền ra nhiều hơn trong lúc tiền vào vẫn chậm.' },
  ];
  const quizScore = (set, ans) => set.filter((x) => ans[x.id] === x.ok).length;
  function quizView(ls, h, kind) {
    const set = kind === 'pre' ? PRE : POST, ans = ls[kind], done = kind === 'post' && ls.postDone;
    const all = set.every((x) => ans[x.id]);
    const intro = kind === 'pre'
      ? '<p>Trước khi học, bạn trả lời nhanh 3 câu. Không tính điểm, không cần đúng: cuối chương bạn sẽ làm 3 câu tương tự để thấy mình hiểu thêm bao nhiêu. Không chắc thì chọn “Mình không chắc”.</p>'
      : '<p>Ba câu cuối, cùng ý với 3 câu lúc đầu nhưng tình huống khác.</p>';
    return `<div class="paper lesson">${stepper(ls, h)}
      <h2 id="h" tabindex="-1">${kind === 'pre' ? 'Kiểm tra nhanh trước khi học' : 'Kiểm tra cuối'}</h2>${intro}
      ${set.map((x, i) => `<div class="field"><h3>${i + 1}. ${h.esc(x.q)}</h3><div class="opts">${x.opts.map(([k, t]) => {
        const sel = ans[x.id] === k, cls = done ? (k === x.ok ? 'okb' : sel ? 'badb' : '') : '';
        return `<button class="btn ${cls}" data-act="Lquiz" data-set="${kind}" data-q="${x.id}" data-k="${k}" aria-pressed="${sel}" ${done ? 'aria-disabled="true"' : ''}>${h.esc(t)}</button>`;
      }).join('')}</div>${done ? `<div class="note">${ans[x.id] === x.ok ? '<b>Đúng.</b> ' : '<b>Chưa đúng.</b> '}${h.esc(x.explain)}</div>` : ''}</div>`).join('')}
      <div class="row end">${kind === 'pre'
        ? `<button class="btn" data-act="Lgo" data-to="intro">Quay lại</button><button class="btn primary" data-act="Lgo" data-to="concept" ${all ? '' : 'disabled'}>Bắt đầu học</button>`
        : done ? '<button class="btn primary" data-act="Lgo" data-to="done">Xem tổng kết</button>'
          : `<button class="btn" data-act="Lgo" data-to="apply">Quay lại</button><button class="btn primary" data-act="LpostDone" ${all ? '' : 'disabled'}>Nộp bài</button>`}</div>
    </div>`;
  }

  /* ================= Màn 7 · Tổng kết ================= */
  function score(ls) {
    const qs = applyQs(ls), ok = (x) => { const a = ls.apply[x.id]; return a && a.submitted && a.pick.length === x.ok.length && x.ok.every((k) => a.pick.includes(k)); };
    const ex = qs.filter((x) => x.kind === 'explain'), ap = qs.filter((x) => x.kind === 'apply');
    const rb = rubricOf(ls.explain).filter((x) => x.ok).length;
    return {
      explain: { got: ex.filter(ok).length + (ls.check === '0' ? 1 : 0) + (rb >= 2 ? 1 : 0), of: ex.length + 2 },
      apply: { got: ap.filter(ok).length, of: ap.length },
      tries: ls.attempts.length,
      safe: ls.attempts.filter((a) => !a.short.length && sameStress(a.stress, {})).length,
      stressed: ls.attempts.some((a) => a.stress.late || a.stress.cut),
    };
  }
  function vDone(ls, h) {
    const s = score(ls);
    const lvl = (x) => (x.got >= x.of ? 'Vững' : x.got >= Math.ceil(x.of / 2) ? 'Đang hình thành' : 'Cần ôn lại');
    return `<div class="paper lesson">
      ${stepper(ls, h)}
      <h2 id="h" tabindex="-1">Tổng kết · Có lãi mà vẫn hết tiền</h2>
      ${ls.postDone ? `<div class="note"><b>Bạn hiểu thêm bao nhiêu?</b><div class="pp"><span>Trước: ${quizScore(PRE, ls.pre)}/3</span><span class="arrow">→</span><span class="pos">Sau: ${quizScore(POST, ls.post)}/3</span></div></div>` : ''}
      <div class="compare">
        <div class="stat"><span class="small">Giải thích được</span><b>${lvl(s.explain)}</b><span class="small muted">${s.explain.got}/${s.explain.of} bằng chứng</span></div>
        <div class="stat"><span class="small">Vận dụng được</span><b>${lvl(s.apply)}</b><span class="small muted">${s.apply.got}/${s.apply.of} câu tình huống mới</span></div>
        <div class="stat"><span class="small">Thử nghiệm</span><b>${s.tries} lần</b><span class="small muted">${s.stressed ? 'đã thử biến số bất định' : 'chưa thử biến số bất định'}</span></div>
      </div>
      <div class="note"><b>Điều quan trọng nhất.</b> Lợi nhuận trả lời câu hỏi “có lời không”. Dòng tiền trả lời câu hỏi “có tiền lúc cần không”. Khi kỳ thu dài hơn kỳ trả, doanh nghiệp phải tự ứng tiền cho khoảng chênh đó, và đơn càng lớn thì khoản ứng càng lớn.</div>
      ${s.explain.got < s.explain.of || s.apply.got < s.apply.of ? `<p class="small">Gợi ý: mở lại bước Kết quả, bấm <b>Vì sao?</b> ở tháng két thấp nhất, rồi thử phương án “cọc 30%” để thấy tiền cọc kéo két lên thế nào.</p>` : ''}
      ${!s.stressed ? '<p class="small">Bạn chưa thử biến số bất định. Hãy quay lại Quyết định, bật “khách trả trễ thêm 1 tháng” và xem phương án của bạn còn an toàn không.</p>' : ''}
      <h3>Áp dụng tiếp</h3>
      <p class="small">Ở <b>Du hành 10</b> với hồ sơ CFO dệt may, bạn sẽ gặp đúng bài toán này: đơn giao sớm cần ứng nguyên liệu trước, trong khi tiền hàng xuất khẩu về sau 2 lượt.</p>
      <div class="row end"><button class="btn" data-act="Lreset">Học lại từ đầu</button><button class="btn" data-act="Lgo" data-to="decide">Thử thêm phương án</button><button class="btn primary" data-act="Lexit">Về sảnh</button></div>
    </div>`;
  }

  /* ================= Điều phối ================= */
  function view(store, h) {
    const ls = L(store);
    const V = { pre: (a, b) => quizView(a, b, 'pre'), post: (a, b) => quizView(a, b, 'post'), intro: vIntro, concept: vConcept, formula: vFormula, decide: vDecide, result: vResult, apply: vApply, done: vDone };
    return (V[ls.step] || vIntro)(ls, h);
  }
  const act = {
    Lgo: (store, d) => { const ls = L(store); ls.step = d.to; ls.seen[d.to] = true; ls.open = null; if (d.to !== 'result') ls.why = false; },
    Llevel: (store, d) => { const ls = L(store); ls.level = d.v; if (d.v === 'basic') ls.plan.supplier = 0; },
    Lcheck: (store, d) => { const ls = L(store); if (!ls.check) ls.check = d.v; },
    Lplan: (store, d) => { const ls = L(store), k = d.k; ls.plan[k] = k === 'big' ? d.v : +d.v; ls.open = null; },
    Lstress: (store, d) => { const ls = L(store); ls.stress[d.k] = ls.stress[d.k] ? 0 : d.k === 'cut' ? 0.25 : 1; ls.open = null; },
    Lmonth: (store, d) => { L(store).open = +d.t; },
    Lcommit: (store) => {
      const ls = L(store), sim = simulate(ls.plan, ls.stress);
      const a = { n: ls.attempts.length + 1, plan: Object.assign({}, ls.plan), stress: Object.assign({}, ls.stress), profit: r1(sim.profit), net: r1(sim.net),
        low: r1(sim.low), lowMonth: sim.lowMonth, short: sim.short, stuck: r1(sim.ar + sim.invVal) };
      ls.attempts.push(a); if (ls.attempts.length > 12) ls.attempts.shift();
      ls.last = a; ls.step = 'result'; ls.seen.result = true; ls.open = null; ls.why = false;
    },
    Lreplay: () => {},
    Lquiz: (store, d) => { const ls = L(store); if (d.set === 'post' && ls.postDone) return; ls[d.set][d.q] = d.k; },
    LpostDone: (store) => { const ls = L(store); if (POST.every((x) => ls.post[x.id])) ls.postDone = true; },
    Lwhy: (store) => { const ls = L(store); ls.why = !ls.why; },
    Lretry: (store) => { const ls = L(store); ls.stress = Object.assign({}, ls.last.stress); ls.plan = Object.assign({}, ls.last.plan); ls.step = 'decide'; ls.open = null; ls.why = false; },
    Lpick: (store, d) => {
      const ls = L(store), q = applyQs(ls).find((x) => x.id === d.q); if (!q) return;
      const a = ls.apply[q.id] || (ls.apply[q.id] = { pick: [], submitted: false });
      if (a.submitted) return;
      if (q.multi) { const i = a.pick.indexOf(d.k); if (i >= 0) a.pick.splice(i, 1); else a.pick.push(d.k); } else a.pick = [d.k];
    },
    Lsubmit: (store, d) => { const a = L(store).apply[d.q]; if (a && a.pick.length) a.submitted = true; },
    Lexplain: (store) => { const ls = L(store), v = ((document.getElementById('lexp') || {}).value || '').trim(); if (v) { ls.explain = v.slice(0, 600); ls.explainDone = true; } },
    Lreset: (store) => { store.lesson = blank(); },
  };

  G.lesson = { view, act, simulate, PRE, POST, quizScore, P, DEFAULT_PLAN, rubricOf, blank, title: 'Có lãi mà vẫn hết tiền', sub: 'CFO · dòng tiền và khoản phải thu' };
})();
