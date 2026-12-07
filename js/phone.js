/* Planora · phone.js
 * Màn "Đầu tháng" cho nhà đầu tư cá nhân ở các chương có dữ liệu ch.phone (hiện là Du hành 07):
 *   1. Ví tiền 3D: tiền vào (thu nhập) và tiền ra (sinh hoạt, gửi về nhà, trả góp) chảy qua ví; ví cao hay thấp theo số tiền.
 *   2. Điện thoại của nhân vật: tin nhanh, tin nhắn từ người thân, nhóm chat. Một số tin cần trả lời gấp (có đồng hồ).
 * Trả lời tin nhắn có thể đổi tiền, đổi phương án hoặc ghi vào nhật ký hành vi. Hết giờ thì game tự chọn câu mặc định.
 * Khi bật "Giảm chuyển động", không có hoạt hoạ và không có đồng hồ đếm ngược.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const E = () => G.engine;
  const seen = new Set(); // tin đã chạy hiệu ứng hiện ra (không chạy lại khi vẽ lại màn hình)
  const deadlines = {}; // hạn trả lời: khoá runId:tinId → thời điểm (ms)
  const appearAt = {}; // lúc tin hiện ra trên màn hình (ms)
  const visible = new Set(); // tháng đã thấy điện thoại trên màn hình: đồng hồ chỉ chạy khi người chơi nhìn thấy tin
  let timer = null, observer = null;
  const played = new Set(); // ví 3D đã chạy hoạt hoạ ở tháng này

  const chOf = (run) => G.CH[run.chapterId];
  function has(run) { return !!(run && run.s.kind === 'investor' && chOf(run).phone && run.s.cur && run.s.cur.turn === run.turn); }
  function showing(run) { return has(run) && run.phase === 'play' && !run.s.cur.introDone; }

  function ctx(run) {
    const c = E().ctx(run);
    c.reply = (id) => ((run.s.phone || {})[id] || {}).r;
    c.risky = () => E().RISKY(run.s).reduce((a, k) => a + E().posValue(chOf(run), run.s, k, run.turn - 1), 0);
    return c;
  }
  function list(run) {
    const c = ctx(run);
    return chOf(run).phone.filter((m) => m.turn === run.turn && (!m.when || safe(() => m.when(c))));
  }
  function safe(fn) { try { return fn(); } catch (e) { console.warn(e); return false; } }
  function answered(run, m) { return !!(run.s.phone && run.s.phone[m.id]); }
  function pending(run) { return list(run).filter((m) => m.replies && !answered(run, m)); }

  function reply(run, mid, rid, timedOut) {
    const m = list(run).find((x) => x.id === mid); if (!m || !m.replies || answered(run, m)) return false;
    const o = m.replies.find((x) => x.id === rid); if (!o) return false;
    const c = ctx(run);
    if (!timedOut && o.off && o.off(c)) return false;
    run.s.phone = run.s.phone || {};
    const rec = { r: rid, to: !!timedOut, t: run.turn };
    if (o.apply) safe(() => o.apply(c));
    if (o.check) { const n = E().findNews(run, o.check); if (n) rec.check = `${n.verify}. ${n.verifyNote}`; }
    rec.back = timedOut ? m.late || null : o.back ? o.back(c) : null;
    run.s.phone[mid] = rec;
    if (timedOut) run.log.push({ turn: run.turn, kind: 'event', text: `Không kịp trả lời tin của ${m.from}` });
    return true;
  }

  /* ---------- Điện thoại ---------- */
  function bubbleText(m, c) { return typeof m.text === 'function' ? m.text(c) : m.text; }
  function phoneView(run, h, opts) {
    opts = opts || {};
    const c = ctx(run), reduced = h.reduced, now = Date.now();
    let delay = 0.6, out = '';
    list(run).forEach((m) => {
      const key = run.id + ':' + run.turn + ':' + m.id, fresh = !seen.has(key) && !reduced;
      const d = fresh ? delay : 0; if (fresh) delay += m.tone === 'push' ? 0.7 : 1.3;
      const rec = (run.s.phone || {})[m.id];
      const anim = fresh ? ` style="--d:${d.toFixed(2)}s"` : '';
      if (m.tone === 'push') {
        out += `<div class="ph-push ${m.urgent ? 'urgent' : ''} ${fresh ? 'new' : ''}"${anim}><b>${h.esc(m.from)}</b><span>${h.esc(bubbleText(m, c))}</span></div>`;
        seen.add(key); return;
      }
      let body = `<div class="ph-msg ${m.tone} ${fresh ? 'new' : ''}"${anim}>
        <span class="ph-av" aria-hidden="true">${h.esc(m.av || m.from[0])}</span>
        <div class="ph-col"><span class="ph-from">${h.esc(m.from)}</span>
        ${fresh ? '<span class="ph-typing" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}
        <p class="ph-b">${h.esc(bubbleText(m, c))}</p></div></div>`;
      if (rec) {
        const o = m.replies.find((x) => x.id === rec.r);
        if (rec.to) body += `<p class="ph-sys warn">⏱ Bạn chưa kịp trả lời.</p>`;
        else if (o && o.say) body += `<p class="ph-b me">${h.esc(o.say)}</p>`;
        if (rec.check) body += `<p class="ph-sys">🔎 Kết quả kiểm tra: ${h.esc(rec.check)}</p>`;
        if (rec.back) body += `<div class="ph-msg ${m.tone}"><span class="ph-av" aria-hidden="true">${h.esc(m.av || m.from[0])}</span><div class="ph-col"><p class="ph-b">${h.esc(rec.back)}</p></div></div>`;
        if (!rec.to && o && o.note) body += `<p class="ph-sys">${h.esc(o.note)}</p>`;
      } else if (m.replies) {
        let tm = '';
        if (m.timer && !reduced && !opts.noTimer) {
          if (!appearAt[key]) appearAt[key] = now + (d + 0.8) * 1000;
          if (deadlines[key]) {
            const left = Math.max(0, (deadlines[key] - now) / 1000);
            tm = `<div class="ph-timer run" role="timer" aria-label="Cần trả lời trong ${Math.ceil(left)} giây"><i style="animation-duration:${left.toFixed(1)}s"></i><span>Cần trả lời gấp</span></div>`;
          } else tm = `<div class="ph-timer wait" data-k="${key}" data-t="${m.timer}" role="timer" aria-label="Cần trả lời trong ${m.timer} giây"><i></i><span>Cần trả lời gấp · ${m.timer} giây</span></div>`;
        }
        body += `<div class="ph-replies ${fresh ? 'new' : ''}"${fresh ? ` style="--d:${(d + 0.8).toFixed(2)}s"` : ''}>${tm}${m.replies.map((o) => {
          const off = o.off && o.off(c);
          return `<button class="ph-rep" data-act="phReply" data-m="${m.id}" data-r="${o.id}" ${off ? `aria-disabled="true" title="${h.esc(off)}"` : ''}>${h.esc(o.label)}${off ? `<small>${h.esc(off)}</small>` : ''}</button>`;
        }).join('')}</div>`;
      }
      out += body; seen.add(key);
    });
    const n = pending(run).length;
    return `<div class="phone" aria-label="Điện thoại của bạn">
      <div class="ph-bar"><span>Tháng ${run.turn}</span><span class="ph-notch"></span><span>${n ? `${n} tin chờ trả lời` : 'Đã đọc hết'}</span></div>
      <div class="ph-scr" aria-live="polite">${out}</div></div>`;
  }

  /* ---------- Ví tiền 3D ---------- */
  function box(w, d, hgt, top, s, e, inner, h0) {
    return `<div class="b3" style="width:${w}px;height:${d}px;--h:${hgt}px${h0 != null ? `;--h0:${h0}px` : ''}">
      <i class="b3t" style="background:${top}">${inner || ''}</i><i class="b3s" style="background:${s}"></i><i class="b3e" style="background:${e}"></i></div>`;
  }
  function tokens(a, b, color, d, n) {
    let out = '';
    for (let i = 0; i < n; i++) out += `<div class="tk money" style="--x0:${a[0] - 9}px;--y0:${a[1] - 9}px;--x1:${b[0] - 9}px;--y1:${b[1] - 9}px;--d:${(d + i * 0.16).toFixed(2)}s;--c:${color}">${box(18, 18, 10, color, 'rgba(0,0,0,.25)', 'rgba(0,0,0,.4)')}</div>`;
    return out;
  }
  const nTok = (v) => Math.max(1, Math.min(5, Math.round(v / 2.5)));
  const hOf = (v) => Math.round(8 + Math.min(120, Math.max(0, v) * 2.6));

  function walletData(run) {
    const s = run.s, cur = s.cur, L = cur.openLog || [];
    const ins = [], outs = []; let short = 0;
    L.forEach((x) => {
      if (x[2] === 'info') return;
      if (x[2] === 'warn') { short = -x[1]; return; }
      if (x[1] > 0.001 || x[0] === 'Thu nhập lượt này') ins.push([x[0] === 'Thu nhập lượt này' ? 'Thu nhập' : x[0], x[1]]);
      else if (x[1] < 0) outs.push([x[0], -x[1]]);
    });
    const open = cur.cashOpen != null ? cur.cashOpen : s.cash;
    const prev = cur.cashPrev != null ? cur.cashPrev : open - L.reduce((a, x) => a + (x[2] ? 0 : x[1]), 0);
    return { ins, outs, short, prev, open, now: s.cash, monthly: E().monthly(run) };
  }

  function wallet(run, h) {
    const W = walletData(run), f = (v) => h.fmt(v).replace(' triệu ₫', ' tr');
    const key = run.id + ':' + run.turn, animate = !played.has(key) && !h.reduced; played.add(key);
    // mặt sàn 300×300; góc sau (x lớn, y nhỏ) là nguồn tiền vào, góc trước (x nhỏ, y lớn) là các khoản chi
    const P = { wallet: [180, 36, 80], in: [[24, 30], [24, 120]], out: [[24, 220], [128, 222], [222, 196]] };
    const ctr = (x, y, w) => [x + w / 2, y + w / 2];
    const wc = ctr(P.wallet[0], P.wallet[1], P.wallet[2]);
    let outs = W.outs.slice();
    if (outs.length > 3) { const rest = outs.slice(2).reduce((a, x) => a + x[1], 0); outs = outs.slice(0, 2).concat([['Khoản khác', rest]]); }
    const ins = W.ins.slice(0, 2);
    const months = W.monthly ? W.now / W.monthly : 0, danger = months < 1.5 || W.short > 0;
    let st = '', fx = '';
    const station = (x, y, w, v, label, sub, cls, colors) => {
      const hh = Math.round(6 + Math.min(60, v * 4));
      st += `<div class="st ${cls}" style="left:${x}px;top:${y}px">${box(w, w, hh, colors[0], colors[1], colors[2], '')}
        <div class="bill" style="--h:${hh + 8}px;left:${w / 2}px;top:${w / 2}px"><b>${h.esc(label)}</b><span>${h.esc(sub)}</span></div></div>`;
    };
    ins.forEach((x, i) => {
      const [px, py] = P.in[i], zero = x[1] <= 0.001;
      station(px, py, 60, x[1], x[0].replace('Tiền bán chờ đã về', 'Tiền bán về').replace('Tự động rút tiết kiệm trước hạn để trả khoản đến hạn', 'Rút tiết kiệm'), zero ? '0 · không có' : '+' + f(x[1]), zero ? 'zero' : 'in', zero ? ['#cfc8b8', '#a9a291', '#8f897a'] : ['#3ccf9a', '#1f9e70', '#178057']);
      if (!zero) fx += tokens(ctr(px, py, 60), wc, '#5fe0b0', 0.3 + i * 0.3, nTok(x[1]));
    });
    outs.forEach((x, i) => {
      const [px, py] = P.out[i];
      station(px, py, 60, x[1], x[0].replace('Chi phí sinh hoạt', 'Sinh hoạt').replace('Khoản trả góp định kỳ', 'Trả góp').replace('Học phí trả góp', 'Học phí').replace('Khoản cho mục tiêu đến hạn', 'Tiền mục tiêu').replace('Khoản chưa thanh toán lượt trước + phí trễ 5%', 'Nợ tháng trước'), '−' + f(x[1]), 'out', ['#f0a07a', '#c97450', '#a95c3c']);
      fx += tokens(wc, ctr(px, py, 60), '#f6c34a', 1.5 + i * 0.45, nTok(x[1]));
    });
    const hw = hOf(W.open), h0 = hOf(W.prev);
    const wcol = danger ? ['#e2553f', '#b53a26', '#962c1b'] : ['#f3c64f', '#c99a25', '#a67c18'];
    st += `<div class="st wallet ${danger ? 'warn' : ''} ${animate ? 'grow' : ''}" style="left:${P.wallet[0]}px;top:${P.wallet[1]}px">${box(80, 80, hw, wcol[0], wcol[1], wcol[2], '<b class="dial"></b>', h0)}
      <div class="bill" style="--h:${hw + 20}px;left:40px;top:40px"><b>Ví của bạn</b><span>${f(W.open)}</span></div></div>`;
    const segs = Math.min(8, Math.max(1, Math.ceil(months)));
    const gauge = `<div class="wl-gauge ${danger ? 'bad' : months < 3 ? 'mid' : ''}">
      <div class="wl-num"><span class="small">Tiền trong ví đủ sống</span><b>${months.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng</b></div>
      <div class="wl-bar" aria-hidden="true">${Array.from({ length: Math.max(6, segs) }, (_, i) => `<i class="${i < Math.floor(months) ? 'on' : i < months ? 'half' : ''}"></i>`).join('')}</div>
      <p class="small">${W.short > 0 ? `<b>Ví không đủ trả các khoản đầu tháng, còn thiếu ${h.esc(h.fmt(W.short))}.</b> Khoản này chuyển sang tháng sau và bị tính phí trễ.`
        : danger ? '<b>Nếu tháng sau thu nhập vẫn thấp, ví sẽ cạn.</b> Tài sản khác phải bán trước một tháng mới thành tiền.'
        : months < 3 ? 'Ví đang mỏng dần. Hãy để ý các khoản phải chi trước khi mua bán.' : 'Ví vẫn đủ dày cho vài tháng chi tiêu.'}</p></div>`;
    const flow = W.open - W.prev;
    const aria = `Đầu tháng ${run.turn}: ví từ ${f(W.prev)} còn ${f(W.open)}. Tiền vào: ${ins.map((x) => `${x[0]} ${f(x[1])}`).join(', ') || 'không có'}. Tiền ra: ${outs.map((x) => `${x[0]} ${f(x[1])}`).join(', ')}.`;
    return `<div class="wl ${animate ? '' : 'still'}">
      <div class="s3 wl3" role="img" aria-label="${h.esc(aria)}"><div class="s3cam"><div class="s3floor" style="width:300px;height:300px">${st}${animate ? fx : ''}</div></div>
        <div class="wl-delta ${flow < 0 ? 'neg' : 'pos'}">${flow < 0 ? '−' : '+'}${f(Math.abs(flow))}<small>so với cuối tháng trước</small></div></div>
      ${gauge}</div>`;
  }

  /* ---------- Màn đầu tháng ---------- */
  function intro(run, h) {
    const c = chOf(run), n = pending(run).length, t = run.turn;
    const heads = (c.news[t - 1] || []).filter((x) => !x.rumor).map((x) => x.title);
    return `<div class="tick" aria-hidden="true"><b>TIN NÓNG</b><div class="tick-run"><span>${heads.concat(heads).map((x) => h.esc(x)).join(' • ')}</span></div></div>
      <div class="intro">
        <section class="paper intro-l">
          <span class="stamp">Đầu tháng ${t}/${c.turns}</span>
          <h2 id="h" tabindex="-1" style="margin-top:10px">${h.esc((c.mood || [])[t - 1] || 'Một tháng mới bắt đầu.')}</h2>
          <p class="small muted" style="margin:0">Tiền đầu tháng đã chảy vào và ra khỏi ví như sau:</p>
          ${wallet(run, h)}
        </section>
        <section class="intro-r">${phoneView(run, h)}
          <button class="btn primary intro-go" data-act="introDone" ${n ? 'disabled' : ''}>${n ? `Trả lời ${n} tin nhắn để tiếp tục` : `Vào tháng ${t} →`}</button>
        </section>
      </div>`;
  }

  // Hẹn giờ cho tin gần hết hạn nhất. cb(): vẽ lại màn hình.
  function arm(run, reduced, cb) {
    clearTimeout(timer); timer = null;
    if (observer) { observer.disconnect(); observer = null; }
    if (!showing(run) || reduced) return;
    const vk = run.id + ':' + run.turn;
    const go = () => { visible.add(vk); startBars(); schedule(run, cb); };
    if (visible.has(vk)) { go(); return; }
    const el = document.querySelector('.phone');
    if (!el || !('IntersectionObserver' in window)) { go(); return; }
    observer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { observer.disconnect(); observer = null; go(); } }, { threshold: 0.3 });
    observer.observe(el);
  }
  // Bắt đầu đếm ngược cho các tin đang chờ (khi điện thoại đã lọt vào màn hình)
  function startBars() {
    const now = Date.now();
    document.querySelectorAll('.ph-timer.wait').forEach((x) => {
      const k = x.dataset.k, from = Math.max(now, appearAt[k] || now);
      if (!deadlines[k]) deadlines[k] = from + (+x.dataset.t) * 1000;
      const i = x.querySelector('i');
      i.style.animationDelay = ((from - now) / 1000).toFixed(2) + 's';
      i.style.animationDuration = ((deadlines[k] - from) / 1000).toFixed(1) + 's';
      x.classList.remove('wait'); x.classList.add('run');
      x.querySelector('span').textContent = 'Cần trả lời gấp';
    });
  }
  function schedule(run, cb) {
    const now = Date.now(); let best = null;
    pending(run).forEach((m) => { const k = run.id + ':' + run.turn + ':' + m.id; if (m.timer && deadlines[k] && (!best || deadlines[k] < best.at)) best = { m, at: deadlines[k] }; });
    if (!best) return;
    timer = setTimeout(() => { if (showing(run) && reply(run, best.m.id, best.m.timeout, true)) cb(best.m); }, Math.max(0, best.at - now));
  }
  function stop() { clearTimeout(timer); timer = null; if (observer) { observer.disconnect(); observer = null; } }
  function forget(run) { visible.delete(run.id + ':' + run.turn); Object.keys(deadlines).forEach((k) => { if (k.startsWith(run.id + ':' + run.turn + ':')) { delete deadlines[k]; delete appearAt[k]; } }); played.delete(run.id + ':' + run.turn); Array.from(seen).forEach((k) => { if (k.startsWith(run.id + ':' + run.turn + ':')) seen.delete(k); }); }

  // Biến cố trong lượt hiển thị dạng tin nhắn
  function eventChat(h, ph, card) {
    return `<div class="phone mini"><div class="ph-scr"><div class="ph-msg person"><span class="ph-av" aria-hidden="true">${h.esc(ph.av || ph.from[0])}</span>
      <div class="ph-col"><span class="ph-from">${h.esc(ph.from)}</span><p class="ph-b">${h.esc(card.body)}</p></div></div></div></div>`;
  }

  G.phone = { has, showing, list, pending, reply, intro, wallet, phoneView, arm, stop, forget, eventChat };
})();
