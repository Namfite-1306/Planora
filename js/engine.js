/* Planora · engine.js
 * Luật chơi thuần (không chạm DOM): hồ sơ, mở lượt, điều tra, biến cố, chốt, kết quả,
 * so sánh chuẩn, hồ sơ hành vi. Mọi thay đổi ghi vào "run" và lưu sau mỗi thao tác.
 * Chốt lượt là idempotent: run.hist[t-1] đã có thì không tính lại.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const SAVE_KEY = 'planora.v02';
  const POINTS = 3;
  const FEE = { stock: 0.0015, sellTax: 0.001, gold: 0.005 };

  const r1 = (x) => Math.round(x * 10) / 10;
  const fmt = (x) => {
    const v = Math.abs(x) < 0.05 ? 0 : x;
    return v.toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 0 }) + ' triệu ₫';
  };
  const pct = (x) => Math.round(x) + '%';
  const uid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ================= Lưu trữ ================= */
  let memoryStore = null;
  function blankStore() {
    return { v: 2, settings: { sound: false, reduced: false, glossary: true }, draft: null, profile: null, runs: {}, current: null };
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return Object.assign(blankStore(), JSON.parse(raw));
    } catch (e) { /* bộ nhớ trình duyệt không dùng được */ }
    return memoryStore || blankStore();
  }
  function save(store) {
    memoryStore = store;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); return true; } catch (e) { return false; }
  }

  /* ================= Hồ sơ ================= */
  function defs(type) { return type === 'cfo' ? G.CFO : G.INV; }
  function profileFromTemplate(type, tpl) {
    return { type, templateId: tpl.id, name: tpl.name, char: tpl.char, v: Object.assign({}, tpl.v) };
  }
  function cfoComboValid(v) { return (G.CFO.valid[v.industry] || []).includes(v.market); }
  function profileChar(p) {
    if (p.type === 'cfo') return G.CFO.industry[p.v.industry].char;
    return G.INV.income[p.v.income].char;
  }
  /* Các dòng tác động có thể đối chiếu, hiện ở màn xem trước */
  function profileEffects(p) {
    const D = defs(p.type);
    return D.fields.map((f) => ({ label: f.label, value: D[f.key][p.v[f.key]].label, effect: D[f.key][p.v[f.key]].effect }));
  }
  function investorMonthly(v) {
    const I = G.INV;
    return I.income[v.income].living + I.family[v.family].v + I.debt[v.debt].v;
  }
  function topConstraints(p) {
    if (p.type === 'investor') {
      const v = p.v, I = G.INV, out = [];
      const inc = I.income[v.income], mon = investorMonthly(v);
      out.push(`Thu nhập ${fmt(inc.base)} mỗi lượt, chi bắt buộc ${fmt(mon)} mỗi lượt.`);
      if (v.horizon === 'in') out.push(`Cần ${fmt(goalDepositAmt(v))} cho mục tiêu ở đầu lượt 4.`);
      if (inc.exposure) out.push(inc.effect);
      if (v.debt !== 'none') out.push(I.debt[v.debt].effect);
      return out.slice(0, 3);
    }
    const v = p.v, C = G.CFO, ind = C.industry[v.industry], k = C.scale[v.scale].k;
    return [
      `Chi phí cố định ${fmt(ind.fixed * k)} mỗi lượt, nhập hàng theo kế hoạch ${fmt(ind.baseCost * k)}.`,
      C.collection[v.collection].effect,
      C.debt[v.debt].turn ? `Nợ gốc ${fmt(30 * k)} đến hạn đầu lượt ${C.debt[v.debt].turn}.` : 'Không có nợ đến hạn trong chương.',
    ];
  }
  function goalDepositAmt(v) {
    const cap = G.INV.capital[v.capital].v;
    return r1(Math.max(5, cap * 0.3));
  }

  /* ================= Tạo lượt chạy ================= */
  function newRun(store, chapterId, profile) {
    const ch = G.CH[chapterId];
    const run = {
      id: uid(), chapterId, profile: JSON.parse(JSON.stringify(profile)), createdAt: Date.now(),
      phase: 'open', tab: 'news', turn: 1, log: [], hist: [], moments: [], predictions: [], opened: {}, done: false,
      reflection: '', quizAnswer: null,
    };
    run.s = profile.type === 'cfo' ? initCFO(ch, profile.v) : initInvestor(ch, profile.v);
    store.runs[run.id] = run;
    store.current = run.id;
    return run;
  }
  function initInvestor(ch, v) {
    const cap = G.INV.capital[v.capital].v;
    return {
      kind: 'investor', cash: cap, pending: 0, reserveMonths: 1, savings: { principal: 0, accrued: 0 },
      units: { gold: 0 }, baskets: [], targets: { cash: 100, savings: 0, gold: 0 },
      unpaid: 0, incomeAdj: {}, livingAdj: {}, deferred: [], startCapital: cap,
      metrics: { risk: [], reserveOK: 0, reserveTurns: 0, fomo: 0, fomoVerified: 0, changes: 0, bottom: 0, panic: 0, oblSell: 0, maxConc: 0, groups: 0, reports: 0 },
      bench: { deposit: cap, gold: cap, vnindex: cap },
      cur: null,
    };
  }
  function initCFO(ch, v) {
    const C = G.CFO, k = C.scale[v.scale].k, ind = C.industry[v.industry], col = C.collection[v.collection];
    const rev = ind.baseCost * k * ind.markup;
    const rec = [];
    // Khoản phải thu từ trước chương (trạng thái ổn định)
    for (let i = 1; i <= col.lag; i++) rec.push({ turn: i, amount: r1(rev * (1 - (col.dep || 0))), label: 'Phải thu từ đơn trước chương', export: v.industry === 'textile' });
    return {
      kind: 'cfo', cash: C.buffer[v.buffer].v * k, receivables: rec, inventory: 0,
      debt: C.debt[v.debt].turn ? { amount: 30 * k, turn: C.debt[v.debt].turn } : { amount: 30 * k, turn: null },
      staff: 'keep', costMult: 1, markupAdd: 0, demandCut: 0, unpaid: 0,
      metrics: { minCash: Infinity, onTime: 0, late: 0, committed: 0, sold: 0, planned: 0, jobs: [] },
      cur: null,
    };
  }

  /* ================= Giá và định giá (cá nhân) ================= */
  const RISKY = (s) => ['gold', ...s.baskets];
  function price(ch, asset, idx) { return (ch.prices[asset] || [])[Math.min(idx, 6)] || 100; }
  function posValue(ch, s, asset, idx) { return (s.units[asset] || 0) * price(ch, asset, idx); }
  function savingsValue(s) { return s.savings.principal + s.savings.accrued; }
  function investable(ch, s, idx) {
    return s.cash + savingsValue(s) + RISKY(s).reduce((a, k) => a + posValue(ch, s, k, idx), 0);
  }
  function wealth(ch, s, idx) { return investable(ch, s, idx) + s.pending; }
  function currentPct(ch, s, idx) {
    const T = investable(ch, s, idx) || 1, out = { cash: (s.cash / T) * 100, savings: (savingsValue(s) / T) * 100 };
    RISKY(s).forEach((k) => (out[k] = (posValue(ch, s, k, idx) / T) * 100));
    return out;
  }
  function monthly(run) { return investorMonthly(run.profile.v); }
  function reserveAmt(run) { return r1(run.s.reserveMonths * monthly(run)); }

  /* ================= Mở chương ================= */
  function startChapter(run, selectedBaskets) {
    const s = run.s;
    if (s.kind === 'investor') {
      s.baskets = selectedBaskets.slice(0, 4);
      s.baskets.forEach((b) => { s.units[b] = 0; s.targets[b] = 0; });
    }
    run.phase = 'play';
    openTurn(run);
  }

  /* ================= Mở lượt ================= */
  function openTurn(run) {
    const t = run.turn, s = run.s, ch = G.CH[run.chapterId];
    if (s.cur && s.cur.turn === t) return; // đã mở
    const L = [];
    if (s.kind === 'investor') {
      const v = run.profile.v, I = G.INV, cash0 = s.cash;
      if (s.pending > 0) { L.push(['Tiền bán chờ đã về', s.pending]); s.cash += s.pending; s.pending = 0; }
      if (s.savings.principal > 0) { const a = s.savings.principal * ch.savingsRate / 100; s.savings.accrued += a; L.push(['Lãi tiết kiệm tích luỹ (chưa rút)', a, 'info']); }
      const inc = I.income[v.income].base * (ch.incomeMod[v.income] || [])[t - 1] + (s.incomeAdj[t] || 0);
      L.push(['Thu nhập lượt này', inc]);
      const living = I.income[v.income].living + (s.livingAdj[t] || 0);
      L.push(['Chi phí sinh hoạt', -living]);
      if (I.family[v.family].v) L.push([I.family[v.family].label, -I.family[v.family].v]);
      if (I.debt[v.debt].v) L.push([I.debt[v.debt].label, -I.debt[v.debt].v]);
      if (v.horizon === 'in' && t === 4) L.push(['Khoản cho mục tiêu đến hạn', -goalDepositAmt(v)]);
      s.deferred.filter((d) => d.turn === t).forEach((d) => L.push([d.label, -d.amount]));
      if (s.unpaid > 0) L.push(['Khoản chưa thanh toán lượt trước + phí trễ 5%', -r1(s.unpaid * 1.05)]);
      let net = 0; L.forEach((x) => { if (x[2] !== 'info' && x[0] !== 'Tiền bán chờ đã về') net += x[1]; });
      s.cash += net; s.unpaid = 0;
      s.externalNet = net;
      let shortNote = null;
      if (s.cash < 0 && s.savings.principal > 0) {
        const take = Math.min(-s.cash, s.savings.principal);
        const lost = s.savings.accrued * (take / s.savings.principal);
        s.savings.principal -= take; s.savings.accrued -= lost; s.cash += take;
        L.push(['Tự động rút tiết kiệm trước hạn để trả khoản đến hạn', take]);
        L.push(['Lãi mất do rút trước hạn', -lost, 'info']);
        shortNote = 'auto-savings';
      }
      if (s.cash < 0) {
        s.unpaid = -s.cash; s.cash = 0;
        L.push(['Khoản chưa thanh toán được, chuyển sang lượt sau', -s.unpaid, 'warn']);
        moment(run, 1, `Thiếu ${fmt(s.unpaid)} cho khoản đến hạn ở đầu lượt ${t}. Tài sản chưa kịp bán ra tiền.`);
        shortNote = 'unpaid';
      }
      s.cur = { turn: t, points: POINTS, opened: {}, verified: {}, eventChecked: false, event: null, eventChoice: null, prediction: null, payNow: 0, fomo: [], startTargets: Object.assign({}, s.targets), short: shortNote, openLog: L, cashPrev: cash0, cashOpen: s.cash };
      // mục tiêu mặc định = tỷ trọng hiện tại
      const cp = currentPct(ch, s, t - 1);
      Object.keys(s.targets).forEach((k) => (s.targets[k] = Math.round((cp[k] || 0) / 5) * 5));
      normalizeTargets(s);
      s.cur.startTargets = Object.assign({}, s.targets);
    } else {
      const v = run.profile.v, C = G.CFO, k = C.scale[v.scale].k, ind = C.industry[v.industry];
      const due = s.receivables.filter((r) => r.turn <= t);
      due.forEach((r) => L.push(['Thu: ' + r.label, r.amount]));
      s.receivables = s.receivables.filter((r) => r.turn > t);
      const fixed = ind.fixed * k * (s.staff === 'cut' ? 0.8 : 1);
      L.push(['Lương và chi phí cố định', -fixed]);
      if (s.debt.turn === t) L.push(['Trả nợ gốc đến hạn', -s.debt.amount]);
      if (s.unpaid > 0) L.push(['Nghĩa vụ chưa trả lượt trước + phí trễ 5%', -r1(s.unpaid * 1.05)]);
      let net = 0; L.forEach((x) => (net += x[1]));
      s.cash += net; s.unpaid = 0;
      let short = null;
      if (s.cash < 0) {
        s.unpaid = -s.cash; s.cash = 0; short = 'unpaid';
        L.push(['Không đủ tiền trả nghĩa vụ, ghi nợ trễ sang lượt sau', -s.unpaid, 'warn']);
        moment(run, 1, `Đầu lượt ${t}, két thiếu ${fmt(s.unpaid)} để trả lương và nợ đến hạn.`);
      }
      const cap = C.scale[v.scale].cap * (s.staff === 'cut' ? 0.8 : 1);
      s.cur = { turn: t, points: POINTS, opened: {}, verified: {}, eventChecked: false, event: null, eventChoice: null, prediction: null,
        purchase: Math.min(100, Math.floor(cap / 25) * 25), staff: s.staff, negotiate: false, special: [], oneOff: [], cancel: null, clearance: null, short, openLog: L };
    }
    run.log.push({ turn: t, kind: 'open', lines: L });
    takeSnap(run);
  }

  /* ================= Thử lại lượt cùng điều kiện ================= */
  // Ảnh chụp trạng thái ngay sau khi mở lượt: cùng tiền, cùng tin, cùng biến cố. Thử lại = khôi phục ảnh chụp.
  function takeSnap(run) {
    if (!run.id) return; // lượt chạy giả (phương án chuẩn) không cần ảnh chụp
    run.snap = { turn: run.turn, data: JSON.stringify({ s: run.s, log: run.log, moments: run.moments, predictions: run.predictions, opened: run.opened }) };
  }
  function fixInf(s) { if (s && s.metrics && (s.metrics.minCash === null || s.metrics.minCash === undefined)) s.metrics.minCash = Infinity; return s; }
  function canRetry(run) { return run.phase === 'result' && !!run.hist[run.turn - 1] && run.snap && run.snap.turn === run.turn; }
  function tryRecord(res) {
    if (res.kind === 'cfo') return { kind: 'cfo', purchase: res.purchase, staff: res.choice && res.choice.staff, negotiate: res.choice && res.choice.negotiate, eventChoice: res.eventChoice, cash: res.cash, receivables: res.receivables, inventory: res.inventory, profit: res.profit, sold: res.sold };
    return { kind: 'investor', wealth: res.wealth, cash: res.cash, pending: res.pending, riskShare: res.riskShare, fills: res.fills.length, eventChoice: res.eventChoice, fees: res.fees };
  }
  function retryTurn(run) {
    if (!canRetry(run)) return false;
    const t = run.turn, res = run.hist[t - 1];
    run.tries = run.tries || {};
    (run.tries[t] = run.tries[t] || []).push(tryRecord(res));
    const d = JSON.parse(run.snap.data);
    run.s = fixInf(d.s); run.log = d.log; run.moments = d.moments; run.predictions = d.predictions; run.opened = d.opened;
    run.hist.length = t - 1;
    run.phase = 'play'; run.tab = 'decide';
    run.log.push({ turn: t, kind: 'event', text: `Thử lại lượt ${t} với cùng điều kiện (lần ${run.tries[t].length + 1})` });
    return true;
  }

  function normalizeTargets(s) {
    const keys = Object.keys(s.targets);
    let sum = keys.reduce((a, k) => a + s.targets[k], 0);
    s.targets.cash += 100 - sum;
    if (s.targets.cash < 0) {
      // trừ bớt vào tài sản lớn nhất
      let over = -s.targets.cash; s.targets.cash = 0;
      keys.filter((k) => k !== 'cash').sort((a, b) => s.targets[b] - s.targets[a]).forEach((k) => {
        const d = Math.min(over, s.targets[k]); s.targets[k] -= d; over -= d;
      });
    }
  }

  function moment(run, prio, text, extra) {
    run.moments.push(Object.assign({ turn: run.turn, prio, text }, extra || {}));
  }

  /* ================= Điều tra ================= */
  function newsFor(run) { return G.CH[run.chapterId].news[run.turn - 1] || []; }
  function findNews(run, id) {
    for (const turnNews of G.CH[run.chapterId].news) for (const n of turnNews) if (n.id === id) return n;
    return null;
  }
  // kind: report (1), verify (1), expert (2)
  function investigate(run, newsId, kind) {
    const cur = run.s.cur, key = newsId + ':' + kind;
    if (run.opened[key]) return { ok: true, free: true };
    const cost = kind === 'expert' ? 2 : 1;
    if (cur.points < cost) return { ok: false, reason: `Cần ${cost} điểm, còn ${cur.points}.` };
    cur.points -= cost;
    run.opened[key] = { turn: run.turn, at: Date.now() };
    if (run.s.kind === 'investor') run.s.metrics.reports++;
    if (kind === 'verify') cur.verified[newsId] = true;
    run.log.push({ turn: run.turn, kind: 'read', text: `${kind === 'expert' ? 'Hỏi chuyên gia' : kind === 'verify' ? 'Kiểm chứng' : 'Đọc báo cáo'}: ${findNews(run, newsId).title}`, cost });
    return { ok: true, cost };
  }

  /* ================= Dự đoán ================= */
  function recordPrediction(run, node, dir) {
    if (run.s.cur.prediction) return false;
    run.s.cur.prediction = { node, dir };
    run.predictions.push({ turn: run.turn, node, dir, result: null });
    run.log.push({ turn: run.turn, kind: 'predict', text: `Dự đoán: ${nodeLabel(run, node)} ${dir > 0 ? 'tăng' : 'giảm'}` });
    return true;
  }
  function nodeLabel(run, id) { const n = G.CH[run.chapterId].chain.nodes.find((x) => x.id === id); return n ? n.label : id; }
  function scorePredictions(run) {
    const st = G.CH[run.chapterId].chain.status;
    run.predictions.forEach((p) => {
      if (p.result === true) return;
      const before = st[p.turn - 1][p.node];
      for (let t = p.turn + 1; t <= run.turn; t++) {
        const now = st[t - 1][p.node];
        const changed = !before || before[0] !== 'seen' || before[1] !== now?.[1];
        if (now && now[0] === 'seen' && changed) {
          p.result = now[1] === p.dir; p.observedTurn = t;
          if (p.result) moment(run, 3, `Bạn dự đoán đúng ${nodeLabel(run, p.node)} ${p.dir > 0 ? 'tăng' : 'giảm'} trước khi điều đó xảy ra ở lượt ${t}.`, { turn: p.turn });
          break;
        }
      }
    });
  }

  /* ================= Ngữ cảnh cho biến cố ================= */
  function ctx(run) {
    const s = run.s, ch = G.CH[run.chapterId], p = run.profile.v, t = run.turn;
    const c = { p, s, t, fmt, run };
    if (s.kind === 'investor') {
      const I = G.INV;
      Object.assign(c, {
        reserveAmt: () => reserveAmt(run),
        cashOutsideReserve: () => Math.max(0, s.cash - reserveAmt(run)),
        goalDeposit: () => goalDepositAmt(p),
        incomeBase: () => I.income[p.income].base,
        incomeThisTurn: () => r1(I.income[p.income].base * ch.incomeMod[p.income][t - 1] + (s.incomeAdj[t] || 0)),
        holdingValue: (b) => posValue(ch, s, b, t - 1),
        priceNow: (b) => price(ch, b, t - 1),
        selected: (b) => s.baskets.includes(b),
        payNow: (amt, label) => {
          const before = s.cash; s.cash -= amt; s.cur.payNow += amt;
          if (s.cash < 0) {
            if (s.savings.principal > 0) { const take = Math.min(-s.cash, s.savings.principal); const lost = s.savings.accrued * (take / s.savings.principal); s.savings.principal -= take; s.savings.accrued -= lost; s.cash += take; }
            if (s.cash < 0) { s.unpaid += -s.cash; s.cash = 0; moment(run, 1, `Không đủ tiền trả ${label}, còn nợ lại sang lượt sau.`); }
          }
          if (s.cash < reserveAmt(run) && before >= reserveAmt(run)) moment(run, 2, `${label} làm tiền khả dụng xuống dưới mức dự phòng bạn đặt.`);
          run.log.push({ turn: t, kind: 'event', text: `Đã trả ${label}: ${fmt(amt)}` });
        },
        payFromSavings: (amt, label) => {
          const take = Math.min(amt, s.savings.principal), lost = s.savings.principal ? s.savings.accrued * (take / s.savings.principal) : 0;
          s.savings.principal -= take; s.savings.accrued -= lost;
          if (take < amt) s.cash -= amt - take;
          run.log.push({ turn: t, kind: 'event', text: `Rút tiết kiệm trước hạn ${fmt(take)} để trả ${label}. Mất lãi ${fmt(lost)}.` });
          moment(run, 2, `Bạn rút tiết kiệm trước hạn để trả ${label}, mất ${fmt(lost)} lãi tích luỹ.`);
        },
        defer: (amt, fee, label) => { s.deferred.push({ turn: t + 1, amount: amt + fee, label }); run.log.push({ turn: t, kind: 'event', text: `Dời ${label} sang lượt ${t + 1}, phí ${fmt(fee)}` }); },
        incomeAdj: (turn, d, label) => { s.incomeAdj[turn] = (s.incomeAdj[turn] || 0) + d; run.log.push({ turn: t, kind: 'event', text: `${label}: ${d > 0 ? '+' : ''}${fmt(d)} ở lượt ${turn}` }); },
        livingAdj: (turn, d) => { s.livingAdj[turn] = (s.livingAdj[turn] || 0) + d; run.log.push({ turn: t, kind: 'event', text: `Điều chỉnh chi sinh hoạt lượt ${turn}: ${fmt(d)}` }); },
        raiseReserveTo: (amt) => { s.reserveMonths = Math.max(s.reserveMonths, Math.ceil((amt / monthly(run)) * 2) / 2); run.log.push({ turn: t, kind: 'event', text: `Nâng dự phòng lên ${s.reserveMonths} tháng (${fmt(reserveAmt(run))})` }); },
        shiftTarget: (b, d) => { const take = Math.min(-d, s.targets[b] || 0); s.targets[b] -= take; s.targets.cash += take; },
        fomo: (b, d) => {
          if (!s.targets.hasOwnProperty(b)) return;
          const verified = (ch.news[t - 1] || []).some((n) => n.rumor && s.cur.verified[n.id]);
          const take = Math.min(d, s.targets.cash); s.targets[b] += take; s.targets.cash -= take;
          s.cur.fomo.push(b); s.metrics.fomo++;
          if (verified) s.metrics.fomoVerified++;
          moment(run, 2, `Bạn tăng ${pct(take)} rổ ${basketName(ch, b)} ngay sau khi nghe rủ mua${verified ? ', sau khi đã kiểm chứng' : ' chưa kiểm chứng'}.`);
          run.log.push({ turn: t, kind: 'event', text: `Tăng ${pct(take)} rổ ${basketName(ch, b)} theo tin đồn` });
        },
        verifyNews: (id) => { const r = investigate(run, id, 'verify'); const n = findNews(run, id); run.log.push({ turn: t, kind: 'event', text: `Kết quả kiểm chứng: ${n.verify}` }); return r; },
        note: (text) => run.log.push({ turn: t, kind: 'event', text }),
        moment: (prio, text) => moment(run, prio, text),
        // nhận lại tiền ngay trong lượt (ví dụ được giảm tiền phòng, gửi về nhà ít hơn)
        refund: (amt, label) => { s.cash += amt; s.cur.payNow -= amt; run.log.push({ turn: t, kind: 'event', text: `${label}: +${fmt(amt)}` }); },
      });
    } else {
      const C = G.CFO, ind = C.industry[p.industry], k = C.scale[p.scale].k;
      Object.assign(c, {
        k: () => k,
        baseCost: () => ind.baseCost * k,
        marketLabel: () => C.market[p.market].label,
        plannedPurchaseCost: () => purchaseCost(run),
        availableCash: () => r1(cfoCashAfterPlan(run)),
        setPurchase: (lv) => { s.cur.purchase = lv; },
        oneOff: (amt, label) => { s.cur.oneOff.push({ amount: amt, label }); run.log.push({ turn: t, kind: 'event', text: `${label}: ${fmt(amt)}` }); },
        special: (o) => { s.cur.special.push(o); run.log.push({ turn: t, kind: 'event', text: `Nhận ${o.label}: ứng ${fmt(o.cost)}, thu ${fmt(o.revenue)} sau ${o.lag} lượt` }); moment(run, 1, `Bạn nhận ${o.label.toLowerCase()}, ứng ${fmt(o.cost)} trước khi thu ${fmt(o.revenue)} sau ${o.lag} lượt.`); },
        cancel: (share, mode) => { s.cur.cancel = { share, mode }; run.log.push({ turn: t, kind: 'event', text: `Xử lý đơn huỷ: ${mode === 'keep' ? 'giữ làm tồn kho' : mode === 'resell' ? 'bán lại nguyên liệu' : 'giữ tiền cọc'}` }); moment(run, 2, `Đơn bị huỷ sau khi đã mua nguyên liệu. Bạn chọn ${mode === 'keep' ? 'giữ làm tồn kho' : mode === 'resell' ? 'bán lại lấy tiền ngay' : 'giữ tiền cọc theo hợp đồng'}.`); },
        clearance: (share, ratio) => { s.cur.clearance = { share, ratio }; },
        costMult: (m, label) => { s.costMult = m; run.log.push({ turn: t, kind: 'event', text: label }); },
        passPrice: (up, cut) => { s.markupAdd += up; s.demandCut += cut; },
        delayReceivables: (n) => { s.receivables.forEach((r) => { if (r.export) r.turn += n; }); s.cur.delayExport = n; run.log.push({ turn: t, kind: 'event', text: `Các khoản phải thu xuất khẩu chậm thêm ${n} lượt` }); moment(run, 2, `Chứng từ xuất xứ làm tiền hàng xuất khẩu về chậm thêm ${n} lượt.`); },
        note: (text) => run.log.push({ turn: t, kind: 'event', text }),
      });
    }
    return c;
  }
  function basketName(ch, id) { const b = ch.baskets.find((x) => x.id === id); return b ? b.name : id === 'gold' ? 'Vàng' : id; }

  /* ================= Biến cố giữa lượt ================= */
  // Gọi ở lần "Xem lại phương án" đầu tiên. Trả về id biến cố hoặc null.
  function checkEvent(run) {
    const s = run.s;
    if (s.cur.eventChecked) return s.cur.event;
    s.cur.eventChecked = true;
    const ch = G.CH[run.chapterId], c = ctx(run);
    const kind = s.kind;
    const cands = ch.events.filter((e) => e.kind === kind && e.turn === run.turn && safe(() => e.when(c)));
    cands.sort((a, b) => a.prio - b.prio); // ổn định: giữ thứ tự khai báo khi cùng mức
    s.cur.event = cands.length ? cands[0].id : null;
    if (s.cur.event) run.log.push({ turn: run.turn, kind: 'event', text: 'Biến cố: ' + cands[0].card(c).title });
    return s.cur.event;
  }
  function safe(fn) { try { return fn(); } catch (e) { console.warn(e); return false; } }
  function eventCard(run) {
    const ev = G.CH[run.chapterId].events.find((e) => e.id === run.s.cur.event);
    return ev ? ev.card(ctx(run)) : null;
  }
  function chooseEvent(run, optId) {
    const s = run.s;
    if (s.cur.eventChoice) return false; // đã chọn, không áp dụng lần hai
    const card = eventCard(run); if (!card) return false;
    const opt = card.options.find((o) => o.id === optId);
    if (!opt || opt.disabled) return false;
    opt.apply(ctx(run));
    s.cur.eventChoice = optId;
    s.cur.eventChoiceLabel = opt.label;
    moment(run, 3, `Biến cố “${card.title}”: bạn chọn ${opt.label.charAt(0).toLowerCase() + opt.label.slice(1)}.`);
    return true;
  }

  /* ================= Kiểm tra phương án ================= */
  function reviewInvestor(run) {
    const s = run.s, ch = G.CH[run.chapterId], t = run.turn, idx = t - 1;
    const keys = Object.keys(s.targets), sum = keys.reduce((a, k) => a + s.targets[k], 0);
    const T = investable(ch, s, idx), issues = [], notes = [];
    if (sum !== 100) issues.push(sum < 100 ? `Tổng tỷ trọng đang thiếu ${100 - sum}%.` : `Tổng tỷ trọng đang vượt ${sum - 100}%.`);
    const orders = [];
    let buy = 0;
    keys.forEach((k) => {
      if (k === 'cash') return;
      const cur = k === 'savings' ? savingsValue(s) : posValue(ch, s, k, idx);
      const tgt = (T * s.targets[k]) / 100, d = tgt - cur;
      if (Math.abs(d) < 0.05) return;
      orders.push({ k, d, name: k === 'savings' ? 'Tiết kiệm có kỳ hạn' : basketName(ch, k) });
      if (d > 0) buy += d * (k === 'savings' ? 1 : 1 + (k === 'gold' ? FEE.gold : FEE.stock));
    });
    const withdraw = orders.filter((o) => o.k === 'savings' && o.d < 0).reduce((a, o) => a - o.d, 0);
    const bp = s.cash + withdraw;
    if (buy > bp + 0.05) notes.push(`Lệnh mua dự kiến ${fmt(buy)} vượt tiền khả dụng ${fmt(bp)}. Tiền bán trong lượt chỉ về đầu lượt sau, nên hệ thống sẽ giảm số lượng mua.`);
    const riskShare = RISKY(s).reduce((a, k) => a + (s.targets[k] || 0), 0);
    const rmax = G.INV.risk[run.profile.v.risk].max;
    if (riskShare > rmax) notes.push(`Tài sản rủi ro ${riskShare}% vượt khẩu vị đã chọn (${rmax}%). Bạn vẫn có thể chốt.`);
    const cashAfter = (T * s.targets.cash) / 100;
    if ((T * s.targets.cash) / 100 < reserveAmt(run) - 0.05) notes.push(`Tiền dự kiến ${fmt((T * s.targets.cash) / 100)} thấp hơn mức dự phòng ${fmt(reserveAmt(run))}.`);
    if (withdraw > 0) notes.push(`Rút trước hạn ${fmt(withdraw)} tiết kiệm sẽ mất phần lãi tích luỹ tương ứng.`);
    if (run.profile.v.horizon === 'in' && t <= 3) {
      const need = goalDepositAmt(run.profile.v);
      if ((T * s.targets.cash) / 100 < need) notes.push(`Đầu lượt 4 cần ${fmt(need)}. Tài sản bán ở lượt ${t} chỉ thành tiền ở đầu lượt ${t + 1}.`);
    }
    return { ok: issues.length === 0, issues, notes, orders, buy, bp, T, riskShare, cashAfter };
  }

  function purchaseCost(run) {
    const s = run.s, p = run.profile.v, ind = G.CFO.industry[p.industry], k = G.CFO.scale[p.scale].k;
    return (ind.baseCost * k * s.cur.purchase) / 100 * s.costMult;
  }
  function cfoCashAfterPlan(run) {
    const s = run.s;
    const sp = s.cur.special.reduce((a, o) => a + o.cost - (o.depositIn || 0), 0);
    const one = s.cur.oneOff.reduce((a, o) => a + o.amount, 0);
    return s.cash - purchaseCost(run) - sp - one;
  }
  function cfoDemand(run) {
    const ch = G.CH[run.chapterId], p = run.profile.v, s = run.s, k = G.CFO.scale[p.scale].k, ind = G.CFO.industry[p.industry];
    const f = ch.cfoDemand[p.industry][run.turn - 1], w = ch.exposureWeight[p.market] ?? 1;
    const eff = (1 - (1 - f) * w) * (1 - s.demandCut);
    return ind.baseCost * k * eff;
  }
  function cfoCap(run) {
    const p = run.profile.v; return G.CFO.scale[p.scale].cap * (run.s.cur.staff === 'cut' ? 0.8 : 1);
  }
  function reviewCFO(run) {
    const s = run.s, issues = [], notes = [];
    const after = cfoCashAfterPlan(run);
    if (after < -0.05) issues.push(`Thiếu ${fmt(-after)} cho kế hoạch nhập và các khoản đã nhận. Giảm mức nhập hoặc bỏ bớt đơn.`);
    if (s.cur.purchase > cfoCap(run)) issues.push(`Mức nhập ${s.cur.purchase}% vượt công suất ${cfoCap(run)}%.`);
    const dem = cfoDemand(run), units = purchaseUnits(run) + s.inventory;
    if (units > dem * 1.15) notes.push(`Hàng sẵn có (${fmt(units)} giá vốn) nhiều hơn nhu cầu dự kiến (${fmt(dem)}). Phần dư sẽ thành tồn kho.`);
    if (units < dem * 0.85) notes.push(`Hàng sẵn có thấp hơn nhu cầu dự kiến, có thể mất doanh thu.`);
    const lag = G.CFO.collection[run.profile.v.collection].lag;
    if (lag > 0) notes.push(`Tiền bán của lượt này về sau ${s.cur.negotiate ? lag - 1 : lag} lượt.`);
    const nextDue = s.debt.turn && s.debt.turn > run.turn ? `Nợ gốc ${fmt(s.debt.amount)} đến hạn đầu lượt ${s.debt.turn}.` : null;
    if (nextDue) notes.push(nextDue);
    return { ok: issues.length === 0, issues, notes, after, dem };
  }
  function purchaseUnits(run) {
    const p = run.profile.v, ind = G.CFO.industry[p.industry], k = G.CFO.scale[p.scale].k;
    return (ind.baseCost * k * run.s.cur.purchase) / 100;
  }

  /* Tác động dự kiến của một mức nhập: tiền còn lại, tồn kho, doanh thu và lượt thu tiền, tiền 3 lượt tới.
   * Ước tính trên nhu cầu dự kiến hiện tại; chưa biết biến cố và cú sốc của lượt sau. */
  function cfoProject(run, lv) {
    const s = run.s, p = run.profile.v, C = G.CFO, ind = C.industry[p.industry], k = C.scale[p.scale].k, cur = s.cur;
    const keep = cur.purchase; cur.purchase = lv;
    const after = cfoCashAfterPlan(run), units = purchaseUnits(run);
    cur.purchase = keep;
    const dem = cfoDemand(run), goods = s.inventory + units, sold = Math.min(goods, dem), inv = Math.max(0, goods - sold);
    const col = C.collection[p.collection];
    let lag = col.lag; if (cur.negotiate && lag > 0) lag -= 1;
    const rev = sold * (ind.markup + s.markupAdd) * (cur.negotiate && col.lag > 0 ? 0.97 : 1);
    const dep = lag > 0 && col.dep ? rev * col.dep : 0;
    const cashEnd = after + (lag === 0 ? rev : dep);
    const fixed = ind.fixed * k * (cur.staff === 'cut' ? 0.8 : 1);
    const path = [];
    let c = cashEnd;
    for (let i = 1; i <= 3; i++) {
      const tt = run.turn + i;
      if (tt > G.CH[run.chapterId].turns) break;
      const inflow = s.receivables.filter((r) => r.turn === tt).reduce((a, r) => a + r.amount, 0) + (lag > 0 && run.turn + lag === tt ? rev - dep : 0);
      c = c + inflow - fixed - (s.debt.turn === tt ? s.debt.amount : 0);
      path.push({ turn: tt, cash: c, inflow });
    }
    return { lv, after, cashEnd, units, sold, inv, rev, lag, collectTurn: lag > 0 ? run.turn + lag : run.turn, path };
  }

  /* ================= Chốt lượt ================= */
  function commit(run) {
    const t = run.turn;
    if (run.hist[t - 1]) return run.hist[t - 1]; // idempotent
    const res = run.s.kind === 'investor' ? commitInvestor(run) : commitCFO(run);
    res.pointsLeft = run.s.cur.points;
    run.hist[t - 1] = res;
    scorePredictions(run);
    run.phase = 'result';
    return res;
  }

  function commitInvestor(run) {
    const s = run.s, ch = G.CH[run.chapterId], t = run.turn, o = t - 1, cl = t;
    const before = { cash: s.cash, wealthOpen: wealth(ch, s, o), pending: s.pending };
    const rv = reviewInvestor(run);
    const lines = [], fills = [];
    let fees = 0, unfilled = 0;
    // 1. Rút tiết kiệm (về tiền ngay, mất lãi)
    rv.orders.filter((x) => x.k === 'savings' && x.d < 0).forEach((x) => {
      const take = Math.min(-x.d, s.savings.principal + s.savings.accrued);
      const lost = s.savings.principal > 0 ? s.savings.accrued * Math.min(1, take / s.savings.principal) : 0;
      s.savings.principal = Math.max(0, s.savings.principal - take); s.savings.accrued = Math.max(0, s.savings.accrued - lost);
      s.cash += take; lines.push(['Rút tiết kiệm trước hạn', take]); if (lost > 0.01) lines.push(['Lãi mất do rút sớm', -lost, 'info']);
    });
    // 2. Bán (tiền chờ về đầu lượt sau)
    let soldRisky = 0;
    rv.orders.filter((x) => x.k !== 'savings' && x.d < 0).forEach((x) => {
      const u = Math.min(s.units[x.k], -x.d / price(ch, x.k, o));
      const gross = u * price(ch, x.k, cl), fee = gross * (x.k === 'gold' ? FEE.gold : FEE.stock + FEE.sellTax);
      s.units[x.k] -= u; s.pending += gross - fee; fees += fee; soldRisky += gross;
      fills.push({ name: x.name, side: 'Bán', value: gross, fee, note: 'Tiền về đầu lượt sau' });
    });
    // 3. Mua (giới hạn sức mua, khớp giá đóng lượt)
    const buys = rv.orders.filter((x) => x.d > 0).map((x) => {
      if (x.k === 'savings') return { x, cost: x.d, u: 0 };
      const u = x.d / price(ch, x.k, o), cost = u * price(ch, x.k, cl) * (1 + (x.k === 'gold' ? FEE.gold : FEE.stock));
      return { x, u, cost };
    });
    const totalCost = buys.reduce((a, b) => a + b.cost, 0);
    const f = totalCost > s.cash ? Math.max(0, s.cash / totalCost) : 1;
    let boughtRisky = 0;
    buys.forEach((b) => {
      const cost = b.cost * f;
      if (b.x.k === 'savings') { s.savings.principal += cost; fills.push({ name: b.x.name, side: 'Gửi', value: cost, fee: 0 }); }
      else {
        const u = b.u * f, gross = u * price(ch, b.x.k, cl), fee = gross * (b.x.k === 'gold' ? FEE.gold : FEE.stock);
        s.units[b.x.k] += u; fees += fee; boughtRisky += gross;
        fills.push({ name: b.x.name, side: 'Mua', value: gross, fee, partial: f < 1 ? b.cost * (1 - f) : 0 });
      }
      s.cash -= cost;
      if (f < 1) unfilled += b.cost * (1 - f);
    });
    s.cash = Math.max(0, s.cash);
    if (unfilled > 0.05) moment(run, 2, `Lệnh mua chỉ khớp một phần, còn ${fmt(unfilled)} chưa khớp vì tiền bán trong lượt chưa về.`);

    // 4. Chỉ số cuối lượt
    const W = wealth(ch, s, cl);
    const riskV = RISKY(s).reduce((a, k) => a + posValue(ch, s, k, cl), 0);
    const riskShare = W ? (riskV / W) * 100 : 0;
    const m = s.metrics;
    m.risk.push(riskShare);
    m.reserveTurns++;
    const resOK = s.cash >= reserveAmt(run) - 0.05;
    if (resOK) m.reserveOK++; else moment(run, 2, `Cuối lượt ${t}, tiền khả dụng ${fmt(s.cash)} thấp hơn mức dự phòng ${fmt(reserveAmt(run))}.`);
    const changed = Object.keys(s.targets).some((k) => s.targets[k] !== s.cur.startTargets[k]);
    if (changed) m.changes++;
    const vi = ch.prices.vnindex, prevDrop = t >= 2 && vi[o] / vi[o - 1] < 0.95, dropNow = vi[cl] / vi[o] < 0.95;
    if (prevDrop && boughtRisky > 0) m.bottom++;
    if (dropNow && soldRisky > 0) { if (s.cur.short || s.cur.payNow > 0) m.oblSell++; else m.panic++; }
    const vals = RISKY(s).map((k) => posValue(ch, s, k, cl)).concat([savingsValue(s)]).filter((v) => v > W * 0.05);
    m.groups = Math.max(m.groups, vals.length);
    const conc = W ? Math.max(0, ...RISKY(s).map((k) => (posValue(ch, s, k, cl) / W) * 100)) : 0;
    m.maxConc = Math.max(m.maxConc, conc);
    if (conc > 50) moment(run, 2, `Một rổ chiếm ${pct(conc)} tài sản ở lượt ${t}.`);

    // 5. Chuẩn so sánh (cùng vốn đầu, cùng dòng tiền ngoài)
    const net = (s.externalNet || 0) - s.cur.payNow;
    s.bench.deposit = s.bench.deposit * (1 + ch.savingsRate / 100) + net;
    s.bench.gold = s.bench.gold * (ch.prices.gold[cl] / ch.prices.gold[o]) + net;
    s.bench.vnindex = s.bench.vnindex * (ch.prices.vnindex[cl] / ch.prices.vnindex[o]) + net;

    const res = {
      turn: t, kind: 'investor', before, fills, fees, unfilled, wealth: W, cash: s.cash, pending: s.pending,
      savings: savingsValue(s), riskShare, resOK, reserve: reserveAmt(run), bench: Object.assign({}, s.bench),
      eventTitle: s.cur.event ? eventCard(run)?.title : null, eventChoice: s.cur.eventChoiceLabel || null,
      explain: explainInvestor(run, before, W, fees),
      openLog: s.cur.openLog, changed, extNet: net,
    };
    run.log.push({ turn: t, kind: 'result', text: `Chốt lượt ${t}: tổng tài sản ${fmt(W)}` });
    return res;
  }
  function explainInvestor(run, before, W, fees) {
    const s = run.s, ch = G.CH[run.chapterId], t = run.turn, out = [];
    RISKY(s).forEach((k) => {
      const u = s.units[k]; if (u < 1e-6) return;
      const ch1 = price(ch, k, t) / price(ch, k, t - 1) - 1;
      if (Math.abs(ch1) > 0.005) out.push(`${basketName(ch, k)} ${ch1 > 0 ? 'tăng' : 'giảm'} ${pct(Math.abs(ch1 * 100))} trong lượt.`);
    });
    if (fees > 0.01) out.push(`Phí và thuế giao dịch: ${fmt(fees)}.`);
    if (s.pending > 0.01) out.push(`${fmt(s.pending)} tiền bán đang chờ, về đầu lượt ${t + 1}.`);
    if (s.cur.payNow > 0) out.push(`Biến cố trong lượt đã dùng ${fmt(s.cur.payNow)}.`);
    return out;
  }

  function commitCFO(run) {
    const s = run.s, p = run.profile.v, C = G.CFO, ind = C.industry[p.industry], k = C.scale[p.scale].k, t = run.turn, cur = s.cur;
    const col = C.collection[p.collection];
    const before = { cash: s.cash, inventory: s.inventory, receivables: s.receivables.reduce((a, r) => a + r.amount, 0) };
    const lines = [];
    // xả tồn kho (trên tồn kho cũ)
    if (cur.clearance && s.inventory > 0) {
      const q = s.inventory * cur.clearance.share, got = q * cur.clearance.ratio;
      s.inventory -= q; s.cash += got; lines.push(['Xả tồn kho', got]);
    }
    // chi nhập hàng
    const pc = purchaseCost(run), pu = purchaseUnits(run);
    s.cash -= pc; lines.push(['Nhập hàng / nguyên liệu', -pc]);
    cur.oneOff.forEach((o) => { s.cash -= o.amount; lines.push([o.label, -o.amount]); });
    let goods = s.inventory + pu;
    let demand = cfoDemand(run);
    // huỷ đơn
    if (cur.cancel) {
      const cu = pu * cur.cancel.share;
      demand = Math.max(0, demand - cu);
      if (cur.cancel.mode === 'resell') { goods -= cu; s.cash += cu * 0.7 * s.costMult; lines.push(['Bán lại nguyên liệu của đơn huỷ', cu * 0.7 * s.costMult]); }
      if (cur.cancel.mode === 'fee') { const fee = cu * (ind.markup + s.markupAdd) * 0.3; s.cash += fee; lines.push(['Giữ tiền cọc của đơn huỷ', fee]); }
    }
    const sold = Math.min(goods, demand);
    const revenue = sold * (ind.markup + s.markupAdd);
    s.inventory = Math.max(0, goods - sold);
    // thu tiền
    let lag = col.lag;
    let rev = revenue;
    if (cur.negotiate && lag > 0) { lag -= 1; rev *= 0.97; lines.push(['Chiết khấu để thu sớm 1 lượt', -(revenue - rev), 'info']); }
    const dep = col.dep ? rev * col.dep : 0;
    if (lag === 0) { s.cash += rev; lines.push(['Doanh thu thu ngay', rev]); }
    else {
      if (dep) { s.cash += dep; lines.push(['Tiền cọc theo hợp đồng', dep]); }
      s.receivables.push({ turn: t + lag + (cur.delayExport || 0), amount: rev - dep, label: `Đơn lượt ${t}`, export: p.industry === 'textile' });
      lines.push([`Phải thu, về đầu lượt ${t + lag + (cur.delayExport || 0)}`, rev - dep, 'info']);
    }
    // đơn đặc biệt
    cur.special.forEach((o) => {
      s.cash -= o.cost; lines.push(['Ứng cho ' + o.label.toLowerCase(), -o.cost]);
      if (o.depositIn) { s.cash += o.depositIn; lines.push(['Đặt cọc nhận được', o.depositIn]); }
      s.receivables.push({ turn: t + o.lag + (cur.delayExport || 0), amount: o.revenue - (o.depositIn || 0), label: o.label, export: p.industry === 'textile' });
      lines.push([`Phải thu ${o.label.toLowerCase()}, về đầu lượt ${t + o.lag}`, o.revenue - (o.depositIn || 0), 'info']);
    });
    // nhân sự
    if (cur.staff !== s.staff) {
      if (cur.staff === 'cut') moment(run, 2, `Bạn giảm ca ở lượt ${t}, chi phí cố định giảm 20% nhưng việc làm và công suất cũng giảm.`);
      s.staff = cur.staff;
    }
    const m = s.metrics;
    const committed = s.receivables.reduce((a, r) => a + r.amount, 0);
    m.minCash = Math.min(m.minCash ?? Infinity, s.cash);
    if (cur.short) m.late++; else m.onTime++;
    m.sold += sold; m.planned += ind.baseCost * k;
    const jobs = Math.round(ind.jobs * k * (s.staff === 'cut' ? 0.8 : 1));
    m.jobs.push(jobs);
    m.committed = Math.max(m.committed, committed);
    if (s.cash < ind.fixed * k) moment(run, 1, `Cuối lượt ${t}, két còn ${fmt(s.cash)}, không đủ trả một tháng lương ${fmt(ind.fixed * k)} nếu khách trả chậm.`);

    const fixedPaid = (cur.openLog || []).filter((x) => x[0] === 'Lương và chi phí cố định').reduce((a, x) => a - x[1], 0);
    const cogs = sold * s.costMult;
    const res = {
      choice: { staff: cur.staff, negotiate: !!cur.negotiate, special: cur.special.map((o) => o.label), cancel: cur.cancel, clearance: cur.clearance },
      profit: revenue - cogs - fixedPaid, cogs, fixedPaid, lag: lag + (cur.delayExport || 0),
      turn: t, kind: 'cfo', before, lines, sold, revenue, demand, cash: s.cash, inventory: s.inventory,
      receivables: committed, jobs, purchase: cur.purchase, eventTitle: s.cur.event ? eventCard(run)?.title : null,
      eventChoice: s.cur.eventChoiceLabel || null, openLog: cur.openLog,
      explain: [
        `Nhu cầu lượt này ${fmt(demand)} theo giá vốn, bán được ${fmt(sold)}.`,
        lag > 0 ? `Doanh thu ${fmt(rev)} chưa thành tiền ngay vì thu sau ${lag} lượt.` : `Doanh thu ${fmt(rev)} đã thành tiền.`,
        s.inventory > 0.5 ? `Tồn kho cuối lượt ${fmt(s.inventory)}.` : 'Không còn tồn kho đáng kể.',
      ],
    };
    run.log.push({ turn: t, kind: 'result', text: `Chốt lượt ${t}: tiền mặt ${fmt(s.cash)}` });
    return res;
  }

  /* ================= Sang lượt ================= */
  function nextTurn(run) {
    if (run.phase !== 'result') return;
    if (run.turn >= G.CH[run.chapterId].turns) { run.phase = 'reveal'; run.done = true; return; }
    run.turn++;
    run.phase = 'play'; run.tab = 'news';
    openTurn(run);
  }

  /* ================= Phương án giữ kế hoạch ban đầu (CFO) ================= */
  function cfoBaseline(chapterId, profile) {
    const fake = { chapterId, profile, turn: 1, log: [], hist: [], moments: [], predictions: [], opened: {} };
    fake.s = initCFO(G.CH[chapterId], profile.v);
    const out = [];
    for (let t = 1; t <= G.CH[chapterId].turns; t++) {
      fake.turn = t; openTurn(fake);
      fake.s.cur.purchase = 100;
      const r = cfoCashAfterPlan(fake);
      if (r < 0) fake.s.cur.purchase = Math.max(0, Math.floor(((fake.s.cash / (purchaseCost(fake) / 100)) || 0) / 25) * 25);
      out.push(commitCFO(fake).cash);
    }
    return out;
  }

  /* ================= Hồ sơ hành vi ================= */
  function investorAxes(run) {
    const m = run.s.metrics, n = run.hist.length, rmax = G.INV.risk[run.profile.v.risk].max;
    const avgRisk = m.risk.length ? m.risk.reduce((a, b) => a + b, 0) / m.risk.length : 0;
    const preds = run.predictions.length, ok = run.predictions.filter((p) => p.result === true).length;
    const ax = [
      { id: 'risk', label: 'Khẩu vị thể hiện', value: m.risk.length ? Math.min(100, avgRisk) : null,
        text: m.risk.length ? `Bình quân ${pct(avgRisk)} tài sản rủi ro, khẩu vị đã chọn ${rmax}%.` : null },
      { id: 'disc', label: 'Kỷ luật', value: m.reserveTurns ? (m.reserveOK / m.reserveTurns) * 100 : null,
        text: `Giữ mức dự phòng ${m.reserveOK}/${m.reserveTurns} lượt.` },
      { id: 'signal', label: 'Độ nhạy tín hiệu', value: preds ? (ok / preds) * 100 : null,
        text: preds ? `${ok}/${preds} dự đoán đường lan đúng trước khi tác động xuất hiện.` : null },
      { id: 'div', label: 'Đa dạng hoá', value: n ? Math.max(0, 100 - m.maxConc) : null,
        text: `Tối đa ${m.groups} nhóm tài sản cùng lúc, tập trung cao nhất ${pct(m.maxConc)}.` },
      { id: 'fomo', label: 'FOMO', value: m.fomo ? Math.min(100, m.fomo * 50) : n >= 2 ? 0 : null,
        text: m.fomo ? `${m.fomo} lần tăng vị thế sau lời rủ mua, ${m.fomoVerified} lần đã kiểm chứng. Một lần mua chưa đủ để kết luận.` : 'Chưa tăng vị thế theo tin đồn.' },
      { id: 'drop', label: 'Phản ứng khi giảm mạnh', value: m.panic + m.oblSell + m.bottom ? Math.min(100, (m.panic / Math.max(1, m.panic + m.oblSell + m.bottom)) * 100) : null,
        text: `Bán khi giảm do đổi ý: ${m.panic} · do nghĩa vụ tiền: ${m.oblSell} · mua sau nhịp giảm: ${m.bottom}.` },
    ];
    ax.forEach((a) => { if (a.value === null) a.text = 'Chưa đủ dữ liệu'; });
    return ax;
  }
  const PERSONAS = {
    gate: { name: 'Người gác đền', strength: 'Giữ được tiền cho khoản cần dùng trước khi tìm lợi nhuận.', trade: 'Có thể bỏ lỡ nhịp hồi khi giữ nhiều tiền.' },
    bottom: { name: 'Thợ săn đáy', strength: 'Dám mua khi giá đã giảm sâu.', trade: 'Cần đủ tiền dự phòng để không phải bán lại sớm.' },
    surfer: { name: 'Người lướt sóng', strength: 'Phản ứng nhanh với thay đổi.', trade: 'Đổi danh mục nhiều làm tăng phí và dễ phản ứng với nhiễu.' },
    crowd: { name: 'Người theo đám đông', strength: 'Bắt được tín hiệu đang lan nhanh.', trade: 'Dễ mua theo tin chưa kiểm chứng.' },
    arch: { name: 'Kiến trúc sư danh mục', strength: 'Phân tán rủi ro qua nhiều nhóm tài sản.', trade: 'Lợi nhuận có thể thấp hơn khi một ngành bứt lên.' },
    macro: { name: 'Nhà chiến lược vĩ mô', strength: 'Lần theo chuỗi tác động trước khi giá phản ánh.', trade: 'Tốn điểm điều tra, cần kiên nhẫn chờ tín hiệu xác nhận.' },
  };
  function persona(run) {
    const m = run.s.metrics, n = run.hist.length;
    const evidence = m.changes + m.fomo + run.predictions.length;
    if (n < 2 || evidence < 2) return null;
    const avgRisk = m.risk.reduce((a, b) => a + b, 0) / (m.risk.length || 1);
    const disc = m.reserveOK / Math.max(1, m.reserveTurns);
    const ok = run.predictions.filter((p) => p.result).length;
    const sc = {
      gate: disc >= 0.8 && avgRisk <= G.INV.risk[run.profile.v.risk].max ? disc + (1 - avgRisk / 100) : 0,
      bottom: m.bottom ? 1 + m.bottom * 0.5 : 0,
      surfer: m.changes >= 4 ? m.changes / 6 + 0.5 : 0,
      crowd: m.fomo ? 1.1 + m.fomo * 0.4 - m.fomoVerified * 0.3 : 0,
      arch: m.groups >= 3 && m.maxConc < 40 ? 1.2 : 0,
      macro: ok >= 2 ? 1 + ok * 0.3 + m.reports * 0.03 : 0,
    };
    const best = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
    if (!sc[best]) return null;
    return Object.assign({ id: best }, PERSONAS[best]);
  }
  function cfoCard(run) {
    const m = run.s.metrics, pr = run.profile.v.priority;
    return {
      onTime: m.onTime, late: m.late, minCash: m.minCash === Infinity || m.minCash == null ? run.s.cash : m.minCash, committed: m.committed,
      growth: m.planned ? (m.sold / m.planned) * 100 : 0, jobs: m.jobs.length ? Math.min(...m.jobs) : 0, priority: pr,
    };
  }
  function topMoments(run) {
    return run.moments.slice().sort((a, b) => a.prio - b.prio || a.turn - b.turn)
      .filter((m, i, arr) => arr.findIndex((x) => x.text === m.text) === i).slice(0, 3);
  }

  G.engine = {
    POINTS, fmt, pct, r1, load, save, blankStore,
    profileFromTemplate, profileEffects, profileChar, topConstraints, cfoComboValid, investorMonthly, goalDepositAmt,
    newRun, startChapter, openTurn, newsFor, findNews, investigate, recordPrediction, nodeLabel,
    checkEvent, eventCard, chooseEvent, reviewInvestor, reviewCFO, commit, nextTurn,
    price, posValue, savingsValue, investable, wealth, currentPct, reserveAmt, monthly, basketName, normalizeTargets,
    cfoCashAfterPlan, cfoDemand, cfoCap, purchaseCost, cfoBaseline,
    investorAxes, persona, cfoCard, topMoments, RISKY,
    retryTurn, canRetry, cfoProject, ctx,
  };
})();
