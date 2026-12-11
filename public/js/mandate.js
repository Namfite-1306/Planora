/* Planora · mandate.js · Mục tiêu và hạn mức đầu tư (v1.5, v1.6: phí theo phần vượt, hạn mức trên tổng vị thế khi có đòn bẩy)
 * Mỗi màn có một mục tiêu lợi nhuận và các hạn mức tỷ trọng, như điều lệ của một quỹ thật.
 * Hạn mức được kiểm tra mỗi lần đóng phiên, sau khi khớp lệnh, theo giá của phiên đó.
 * Vi phạm không chặn lệnh. Mỗi phiên vi phạm mất 0,5% tài sản cộng 10% giá trị phần vượt hạn mức tỷ trọng (v1.6), và mất sao "Tuân thủ".
 * Vượt trần tiền mặt chỉ mất phí 0,5% (giữ tiền là rủi ro bỏ lỡ cơ hội, không phải rủi ro tập trung).
 * v1.6: phí theo phần vượt để vi phạm không còn có lãi (trước đây dồn 100% vào vàng vẫn lời ròng sau phí 0,5%).
 * v1.6: spec.gross = true thì tỷ trọng tính trên tổng vị thế (vai có đòn bẩy), không tính trên vốn.
 * Ba sao cuối màn: đạt mục tiêu lợi nhuận · thắng chỉ số tham chiếu · vi phạm hạn mức không quá 1 phiên.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const FEE = 0.005, EXCESS = 0.1;
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = (x, d = 0) => `${nf(x * 100, d)}%`;

  // spec: { target, caps: { gold: 0.2, ...assetId: cap }, single: 0.4, cash: 0.3 | null, exempt: [ids không áp hạn mức đơn lẻ], names: {id: tên} }
  // pos: { assetId: giá trị (âm nếu bán khống) }, cash, equity
  function breaches(spec, pos, cash, equity) {
    const out = [];
    if (!(equity > 0)) return out;
    const gross = Object.values(pos).reduce((s, v) => s + Math.abs(v), 0);
    const base = spec.gross ? Math.max(equity, gross) : equity, of = spec.gross && gross > equity ? 'tổng vị thế' : 'tài sản';
    for (const [a, v] of Object.entries(pos)) {
      const w = Math.abs(v) / base;
      const cap = spec.caps && spec.caps[a] != null ? spec.caps[a] : spec.exempt && spec.exempt.includes(a) ? null : spec.single;
      if (cap != null && w > cap + 0.005) out.push({ a, w, cap, ex: (w - cap) * base, text: `${v < 0 ? 'Vị thế bán khống ' : ''}${spec.names[a] || a} chiếm ${pc(w)} ${of}, hạn mức ${pc(cap)}` });
    }
    if (spec.cash != null && cash / equity > spec.cash + 0.005) out.push({ a: 'cash', w: cash / equity, cap: spec.cash, ex: 0, text: `Tiền mặt chiếm ${pc(cash / equity)} tài sản, tối đa ${pc(spec.cash)}: quỹ phải giải ngân` });
    return out;
  }
  // Phí vi phạm của một phiên: 0,5% tài sản + 10% giá trị phần vượt hạn mức
  function fee(br, equity) { return br && br.length && equity > 0 ? equity * FEE + br.reduce((s, x) => s + Math.max(0, x.ex || 0), 0) * EXCESS : 0; }
  function rulesText(spec) {
    const r = [];
    if (spec.caps && spec.caps.gold != null) r.push(`Vàng tối đa ${pc(spec.caps.gold)}`);
    for (const [a, c] of Object.entries(spec.caps || {})) if (a !== 'gold') r.push(`${spec.names[a] || a} tối đa ${pc(c)}`);
    if (spec.single != null) r.push(`Mỗi tài sản khác tối đa ${pc(spec.single)}${spec.exempt && spec.exempt.length ? ` (trừ ${spec.exempt.map((a) => spec.names[a] || a).join(', ')})` : ''}${spec.gross ? ', tính trên tổng vị thế' : ''}`);
    if (spec.cash != null) r.push(`Tiền mặt tối đa ${pc(spec.cash)}`);
    return r;
  }
  function panel(spec, live, h) {
    // live: { ret, bench, breaches, strikes, E (tài sản, để ước tính phí), money (định dạng tiền) }
    const b = live.breaches || [];
    return `<div class="mand${b.length ? ' bad' : ''}">
      <div class="mrow"><span>Mục tiêu</span><b>${spec.target >= 0 ? '+' : ''}${pc(spec.target)} tới cuối màn</b><small class="${live.ret >= spec.target ? 'up' : ''}">hiện ${live.ret >= 0 ? '+' : ''}${pc(live.ret, 1)}</small></div>
      <div class="mrow"><span>Hạn mức</span><small>${h.esc(rulesText(spec).join(' · '))}</small></div>
      ${b.length ? `<div class="mwarn" role="alert"><b>Sau lệnh, quỹ sẽ vi phạm hạn mức:</b>${b.map((x) => `<span>${h.esc(x.text)}</span>`).join('')}<small>Đóng phiên khi đang vi phạm: mất ${pc(FEE, 1)} tài sản cộng ${pc(EXCESS)} phần vượt tỷ trọng${live.E > 0 && live.money ? `, khoảng ${h.esc(live.money(fee(b, live.E)))}` : ''}.</small></div>` : '<small class="mok">Danh mục sau lệnh nằm trong hạn mức.</small>'}
      ${live.strikes ? `<small class="muted">Đã vi phạm ${nf(live.strikes)} phiên.</small>` : ''}
    </div>`;
  }
  function stars(spec, ret, bench, strikes, alive = true) {
    const s = [
      { ok: alive && ret >= spec.target, t: `Đạt mục tiêu ${spec.target >= 0 ? '+' : ''}${pc(spec.target)}` },
      { ok: alive && ret > bench, t: `Thắng chỉ số tham chiếu (${bench >= 0 ? '+' : '−'}${pc(Math.abs(bench), 1)})` },
      { ok: alive && strikes <= 1, t: strikes ? `Tuân thủ hạn mức (vi phạm ${nf(strikes)} phiên)` : 'Tuân thủ hạn mức' },
    ];
    return { n: s.filter((x) => x.ok).length, list: s };
  }
  function starsHtml(st, h) {
    return `<div class="stars"><div class="sbig" aria-label="${nf(st.n)} trên 3 sao">${'★'.repeat(st.n)}<i>${'★'.repeat(3 - st.n)}</i></div><ul>${st.list.map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '✗'} ${h.esc(x.t)}</li>`).join('')}</ul></div>`;
  }
  G.mandate = { breaches, fee, panel, stars, starsHtml, rulesText, FEE, EXCESS };
})();
