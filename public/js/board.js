/* Planora · board.js · Bảng giá kiểu sàn Phố Wall và băng chỉ số chạy (v1.11)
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
      return `<tr class="pb-r ${k}${r.prev ? ' pb-new' : ''}" style="--i:${i}">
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
    return { tk: x.tk, name: x.name, color: x.color, p: s[s.length - 1], prev: s.length > 1 ? s[s.length - 2] : null, p0: s[0], hi: Math.max(...s), lo: Math.min(...s), fmt };
  };
})();
