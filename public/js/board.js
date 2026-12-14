/* Planora · board.js · Bảng giá kiểu sàn Phố Wall và băng chỉ số chạy (v1.11; v1.13: cảnh báo hạn mức trong bảng đặt lệnh, o.lim)
 * G.priceBoard(o, h) trả về HTML một bảng điện: nền đen, chữ số kiểu đèn LED, ▲▼ xanh/đỏ, băng chữ chạy.
 * o = { sess: 'Phiên 4/9', when: 'ngày 28, tháng thứ 4', rows: [{ tk, name, color, p, prev, p0, hi, lo, fmt }] }
 *   p: giá phiên này · prev: giá phiên trước (null ở phiên đầu) · p0: giá đầu màn · hi/lo: cao/thấp từ đầu màn
 *   fmt(v): định dạng giá theo đơn vị của màn
 * Trên điện thoại bảng là thẻ "Bảng giá"; trên máy tính bảng nằm trên hai cột. */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const nf = (v, d) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dir = (x) => (x > 0.0005 ? 'up' : x < -0.0005 ? 'down' : 'flat');
  const ar = (x) => (x > 0.0005 ? '▲' : x < -0.0005 ? '▼' : '■');
  const pc = (x) => `${x > 0.0005 ? '+' : x < -0.0005 ? '−' : ''}${nf(Math.abs(x) * 100, 1)}%`;

  G.priceBoard = function (o, h) {
    const esc = h && h.esc ? h.esc : (s) => String(s);
    const R = (o.rows || []).filter((r) => r && r.p > 0);
    let up = 0, dn = 0, fl = 0;
    const body = R.map((r, i) => {
      const d1 = r.prev ? r.p / r.prev - 1 : 0, d0 = r.p0 ? r.p / r.p0 - 1 : 0, k = dir(d1);
      if (k === 'up') up++; else if (k === 'down') dn++; else fl++;
      const f = r.fmt || ((v) => nf(v, 2));
      const abs = r.prev ? f(Math.abs(r.p - r.prev)) : '—';
      return `<tr class="pb-r ${k}${r.prev ? ' pb-new' : ''}" style="--i:${i}"${r.id ? ` data-act="tkOpen" data-a="${esc(r.id)}" tabindex="0" title="Xem biểu đồ và đặt lệnh ${esc(r.name)}"` : ''}>
        <th scope="row"><i class="pb-dot" style="background:${esc(r.color || 'currentColor')}"></i><b>${esc(r.tk)}</b><small>${esc(r.name)}</small></th>
        <td class="pb-p"><span>${f(r.p)}</span></td>
        <td class="pb-a pb-x">${r.prev ? `${ar(d1)} ${abs}` : '—'}</td>
        <td class="pb-c">${r.prev ? `${ar(d1)} ${pc(d1)}` : '—'}<small class="pb-m ${dir(d0)}">${ar(d0)} ${pc(d0)}</small></td>
        <td class="pb-s pb-x2 ${dir(d0)}">${ar(d0)} ${pc(d0)}</td>
        <td class="pb-x pb-hl">${f(r.hi)}</td>
        <td class="pb-x pb-hl">${f(r.lo)}</td>
      </tr>`;
    }).join('');
    const tape = R.map((r) => { const d1 = r.prev ? r.p / r.prev - 1 : 0, f = r.fmt || ((v) => nf(v, 2)); return `<span class="pb-ti ${dir(d1)}"><b>${esc(r.tk)}</b> ${f(r.p)} ${r.prev ? `${ar(d1)} ${pc(d1)}` : ''}</span>`; }).join('');
    return `<section class="pboard" data-pane="board" aria-labelledby="pbH">
      <header class="pb-h"><h3 id="pbH">Bảng giá</h3><span class="pb-when">${esc(o.sess || '')}${o.when ? ` · ${esc(o.when)}` : ''}</span><span class="pb-live" aria-hidden="true"><i></i>Trực tiếp</span></header>
      ${o.noTape ? '' : `<div class="pb-tape" aria-hidden="true"><div class="pb-run"><span>${tape}</span><span>${tape}</span></div></div>`}
      <div class="pb-wrap"><table class="pb-t">
        <thead><tr><th scope="col">Mã</th><th scope="col">Giá${o.unit ? ` <small class="pb-u">(${esc(o.unit)})</small>` : ''}</th><th scope="col" class="pb-x">+/−</th><th scope="col">% phiên<small class="pb-m">từ đầu màn</small></th><th scope="col" class="pb-x2">Từ đầu</th><th scope="col" class="pb-x">Cao</th><th scope="col" class="pb-x">Thấp</th></tr></thead>
        <tbody>${body}</tbody>
      </table></div>
      <footer class="pb-f"><span class="up">▲ ${up} tăng</span><span class="down">▼ ${dn} giảm</span><span class="flat">■ ${fl} đứng</span><small>% phiên: so với phiên trước · Từ đầu: so với đầu màn</small></footer>
    </section>`;
  };

  /* Băng chỉ số chạy toàn chiều ngang dưới thanh trên cùng: chỉ số vĩ mô (nếu có) rồi giá từng mã */
  G.indexTape = function (macro, rows, h) {
    const esc = h && h.esc ? h.esc : (s) => String(s);
    const m = (macro || []).map((x) => `<span class="ix"><b>${esc(x.k)}</b> ${esc(x.v)}${x.ch ? ` <em class="${x.cl || ''}">${esc(x.ch)}</em>` : ''}</span>`).join('');
    const r = (rows || []).filter((x) => x && x.p > 0).map((x) => { const d = x.prev ? x.p / x.prev - 1 : 0, f = x.fmt || ((v) => nf(v, 2)); return `<span class="ix"><b>${esc(x.tk)}</b> ${f(x.p)}${x.prev ? ` <em class="${dir(d)}">${ar(d)} ${pc(d)}</em>` : ''}</span>`; }).join('');
    const all = m + r;
    return all ? `<div class="itape" aria-hidden="true"><div class="itape-run"><span>${all}</span><span>${all}</span></div></div>` : '';
  };

  /* Dựng các dòng của bảng từ một chuỗi giá theo phiên */
  G.boardRow = function (x, series, t, fmt) {
    const s = series.slice(0, t + 1).filter((v) => typeof v === 'number' && isFinite(v) && v > 0);
    if (!s.length) return null;
    return { id: x.id, tk: x.tk, name: x.name, color: x.color, p: s[s.length - 1], prev: s.length > 1 ? s[s.length - 2] : null, p0: s[0], hi: Math.max(...s), lo: Math.min(...s), fmt };
  };
  /* v1.12 · Bảng chi tiết một mã (bấm vào mã trên bảng giá hoặc thẻ tài sản)
   * o = { P, a, tk, name, sub, color, series, fmt, money, p, prev, p0, hi, lo, held, d, maxBuy, maxSell, steps:[s1,s2],
   *       amtFmt, d0, d1, sellName, note } · trạng thái giao diện lấy từ G.ui.state.tk = { a, side, amt } */
  const sv = (s, W, H, pad) => {
    const pts = s.map((v, i) => [i, v]).filter(([, v]) => typeof v === 'number' && isFinite(v) && v > 0);
    if (!pts.length) return { d: '', a: '', last: null, y: () => 0 };
    const lo = Math.min(...pts.map((q) => q[1])), hi = Math.max(...pts.map((q) => q[1])), rg = hi - lo || hi * 0.02 || 1;
    const n = Math.max(1, s.length - 1), x = (i) => pad + (i / n) * (W - pad * 2), y = (v) => pad + (1 - (v - lo) / rg) * (H - pad * 2);
    const d = pts.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const a = `${d}L${x(pts[pts.length - 1][0]).toFixed(1)},${H - pad}L${x(pts[0][0]).toFixed(1)},${H - pad}Z`;
    return { d, a, last: [x(pts[pts.length - 1][0]), y(pts[pts.length - 1][1])], y, n: pts.length };
  };
  G.ticket = function (o, h) {
    const esc = h && h.esc ? h.esc : (s) => String(s);
    const st = (G.ui && G.ui.state.tk) || {};
    const f = o.fmt || ((v) => nf(v, 2)), M = o.money || ((v) => nf(v, 0)), af = o.amtFmt || M;
    const [s1, s2] = o.steps || [1, 5], K = o.inK || 1;
    const canSell = o.maxSell > s1 * 0.01, canBuy = o.maxBuy > s1 * 0.01;
    let side = st.side === 'sell' ? 'sell' : 'buy';
    if (side === 'sell' && !canSell && canBuy) side = 'buy';
    const max = Math.max(0, side === 'buy' ? o.maxBuy : o.maxSell);
    const cur = o.d && (o.d > 0) === (side === 'buy') ? Math.abs(o.d) : null;
    const r2 = (v) => Math.round(v * 1e6) / 1e6;
    let amt = st.amt != null && st.side === side ? +st.amt : cur != null ? cur : Math.min(s1, max);
    amt = r2(Math.max(0, Math.min(amt, max)));
    const d1 = o.prev ? o.p / o.prev - 1 : 0, d0 = o.p0 ? o.p / o.p0 - 1 : 0;
    const W = 600, H = 200, c = sv(o.series || [], W, H, 10), up = d0 >= 0;
    const y0 = o.p0 && c.y ? c.y(o.p0) : null;
    const chip = (v, t) => { v = r2(Math.min(v, max)); return `<button class="chip" data-act="tkAmt" data-v="${v}" aria-pressed="${Math.abs(v - amt) < 1e-9}" ${v <= 0 ? 'disabled' : ''}>${t}</button>`; };
    const sideName = side === 'buy' ? 'mua' : (o.sellName || 'bán');
    const ok = amt > s1 * 0.001;
    const an = G.ui && G.ui.state.tkF ? ' tk-anim' : '';
    return `<div class="tk-ov${an}" data-act="tkClose" aria-hidden="true"></div>
    <div class="tkt${an}" role="dialog" aria-modal="true" aria-labelledby="tkH" tabindex="-1" style="--tk:${esc(o.color || 'var(--act)')}">
      <header class="tk-h"><i class="pb-dot" style="background:${esc(o.color || 'currentColor')}"></i><div><h3 id="tkH">${esc(o.tk)}</h3><small>${esc(o.name)}${o.sub ? `<span class="tk-sub"> · ${esc(o.sub)}</span>` : ''}</small></div><button class="btn ghost small tk-x" data-act="tkClose" aria-label="Đóng bảng chi tiết">✕</button></header>
      <div class="tk-a">
      <div class="tk-px"><b class="tk-p ${dir(d1)}">${f(o.p)}</b><span class="${dir(d1)}">${o.prev ? `${ar(d1)} ${f(Math.abs(o.p - o.prev))} · ${pc(d1)}` : 'Phiên đầu'}<small>so với phiên trước</small></span></div>
      <dl class="tk-st"><div><dt>Đầu màn</dt><dd>${f(o.p0)}</dd></div><div><dt>Từ đầu</dt><dd class="${dir(d0)}">${ar(d0)} ${pc(d0)}</dd></div><div><dt>Cao</dt><dd>${f(o.hi)}</dd></div><div><dt>Thấp</dt><dd>${f(o.lo)}</dd></div></dl>
      <figure class="tk-ch ${up ? 'up' : 'down'}"><div class="tk-cv"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Biểu đồ giá ${esc(o.name)} từ đầu màn tới phiên này: ${pc(d0)}">
        <defs><linearGradient id="tkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        ${[0.25, 0.5, 0.75].map((q) => `<line class="tk-g" x1="0" x2="${W}" y1="${H * q}" y2="${H * q}"/>`).join('')}
        ${y0 != null && c.n > 1 ? `<line class="tk-ref" x1="0" x2="${W}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}"/>` : ''}
        ${c.n > 1 ? `<path d="${c.a}" fill="url(#tkG)"/><path class="tk-l" d="${c.d}" vector-effect="non-scaling-stroke"/>` : ''}
      </svg>${c.last ? `<i class="tk-dot" style="left:${((c.last[0] / W) * 100).toFixed(2)}%;top:${((c.last[1] / H) * 100).toFixed(2)}%"></i>` : ''}</div>
        <figcaption><span>${esc(o.d0 || 'Đầu màn')}</span><span class="tk-ref-l">${c.n > 1 ? '- - giá đầu màn' : 'Mới có một phiên giá'}</span><span>${esc(o.d1 || 'Phiên này')}</span></figcaption></figure>
      <div class="tk-hold"><div><small>Đang giữ</small><b>${esc(o.held || '—')}</b></div><div><small>Lệnh đang chờ</small><b class="${o.d > 0 ? 'up' : o.d < 0 ? 'down' : ''}">${o.d ? `${o.d > 0 ? 'Mua' : 'Bán'} ${af(Math.abs(o.d))}` : 'Chưa có'}</b></div></div>
      </div>
      <div class="tk-ord">
        <div class="tk-side" role="group" aria-label="Chiều lệnh"><button class="chip buy" data-act="tkSide" data-s="buy" aria-pressed="${side === 'buy'}" ${canBuy ? '' : 'disabled'}>Mua</button><button class="chip sell" data-act="tkSide" data-s="sell" aria-pressed="${side === 'sell'}" ${canSell ? '' : 'disabled'}>${esc(o.sellName ? o.sellName[0].toUpperCase() + o.sellName.slice(1) : 'Bán')}</button></div>
        <label class="tk-lb" for="tkIn">Số tiền muốn ${esc(sideName)} <small>tối đa ${af(max)}</small></label>
        <div class="tk-amt"><button class="btn ghost" data-act="tkAmt" data-v="${r2(Math.max(0, amt - s1))}" aria-label="Bớt ${af(s1)}" ${amt <= 0 ? 'disabled' : ''}>−</button><span class="tk-iw"><input id="tkIn" class="tk-in" type="number" inputmode="decimal" min="0" max="${r2(max * K)}" step="${r2(s1 * K)}" value="${r2(amt * K)}" data-tkin="1" data-max="${max}" data-k="${K}"><small>${esc(o.inU || '')}</small></span><button class="btn ghost" data-act="tkAmt" data-v="${r2(Math.min(max, amt + s1))}" aria-label="Thêm ${af(s1)}" ${amt >= max ? 'disabled' : ''}>+</button></div>
        <div class="chips tk-q">${chip(s1, nf(r2(Math.min(s1, max) * K), 0))}${chip(s2, nf(r2(Math.min(s2, max) * K), 0))}${chip(max * 0.25, '25%')}${chip(max * 0.5, '50%')}${chip(max, 'Tối đa')}</div>
        ${(() => { // v1.13: cảnh báo hạn mức trước khi bấm đặt lệnh; app.js cập nhật lại khi gõ số tiền
          if (!o.lim || !G.mandate) return '';
          const wn = G.mandate.warnFor(o.lim, side === 'buy' ? amt : -amt);
          return `<p class="tk-warn${wn ? ' ' + wn.lvl : ''}" data-lim="${esc(JSON.stringify(o.lim))}" role="status"${wn ? '' : ' hidden'}>${wn ? esc(wn.t) : ''}</p>`;
        })()}
        ${o.note ? `<p class="small muted tk-note">${esc(o.note)}</p>` : ''}
        <div class="tk-go">${o.d ? `<button class="btn ghost" data-act="${o.P}set" data-a="${esc(o.a)}" data-v="0">Huỷ lệnh chờ</button>` : ''}<button class="btn primary ${side}" data-act="${o.P}set" data-a="${esc(o.a)}" data-v="${side === 'buy' ? amt : -amt}" ${ok ? '' : 'disabled'}>Đặt lệnh ${esc(sideName)}<span class="tk-v"> ${af(amt)}</span></button></div>
        <p class="small muted">Lệnh khớp khi bạn đóng phiên. Đặt lại sẽ thay lệnh đang chờ của mã này.</p>
      </div>
    </div>`;
  };
})();
