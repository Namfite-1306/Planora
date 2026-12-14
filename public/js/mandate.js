/* Planora · mandate.js · Mục tiêu và hạn mức đầu tư (v1.5, v1.6: phí theo phần vượt, hạn mức trên tổng vị thế khi có đòn bẩy)
 * Mỗi màn có một mục tiêu lợi nhuận và các hạn mức tỷ trọng, như điều lệ của một quỹ thật.
 * Hạn mức được kiểm tra mỗi lần đóng phiên, sau khi khớp lệnh, theo giá của phiên đó.
 * Vi phạm không chặn lệnh. Mỗi phiên vi phạm mất 0,5% tài sản cộng 10% giá trị phần vượt hạn mức tỷ trọng (v1.6), và mất sao "Tuân thủ".
 * Vượt trần tiền mặt chỉ mất phí 0,5% (giữ tiền là rủi ro bỏ lỡ cơ hội, không phải rủi ro tập trung).
 * v1.6: spec.gross = true thì tỷ trọng tính trên tổng vị thế (vai có đòn bẩy), không tính trên vốn.
 * v1.13: thước đo hạn mức (xanh / vàng / đỏ) thay cho dòng chữ liệt kê; thanh "Hạn mức" luôn hiện ở thanh trên cùng;
 *        cảnh báo ngay trong bảng đặt lệnh; điều lệ rút gọn 3 dòng; spec.beat = true: mục tiêu là thắng thị trường,
 *        không có hạn mức (vai Nhà đầu tư cá nhân).
 * Ba sao cuối màn: đạt mục tiêu lợi nhuận · thắng chỉ số tham chiếu · vi phạm hạn mức không quá 1 phiên.
 * Vai "thắng thị trường": thắng thị trường · giữ được vốn ban đầu · không bị gọi ký quỹ.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const FEE = 0.005, EXCESS = 0.1, NEAR = 0.8;
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = (x, d = 0) => `${nf(x * 100, d)}%`;
  const sp = (x, d = 1) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x) * 100, d)}%`;
  const esc0 = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasCaps = (spec) => !!(spec && ((spec.caps && Object.keys(spec.caps).length) || spec.single != null || spec.cash != null));

  // spec: { target, beat, caps: { gold: 0.2, ...assetId: cap }, single: 0.4, cash: 0.3 | null, exempt: [ids không áp hạn mức đơn lẻ], names: {id: tên}, gross }
  // pos: { assetId: giá trị (âm nếu bán khống) }, cash, equity
  const capOf = (spec, a) => (spec.caps && spec.caps[a] != null ? spec.caps[a] : spec.exempt && spec.exempt.includes(a) ? null : spec.single);
  function baseOf(spec, pos, equity) {
    const gross = Object.values(pos).reduce((s, v) => s + Math.abs(v), 0);
    return { base: spec.gross ? Math.max(equity, gross) : equity, of: spec.gross && gross > equity ? 'tổng vị thế' : 'tài sản' };
  }
  function breaches(spec, pos, cash, equity) {
    const out = [];
    if (!(equity > 0) || !hasCaps(spec)) return out;
    const { base, of } = baseOf(spec, pos, equity);
    for (const [a, v] of Object.entries(pos)) {
      const w = Math.abs(v) / base, cap = capOf(spec, a);
      if (cap != null && w > cap + 0.005) out.push({ a, w, cap, ex: (w - cap) * base, text: `${v < 0 ? 'Vị thế bán khống ' : ''}${spec.names[a] || a} chiếm ${pc(w)} ${of}, hạn mức ${pc(cap)}` });
    }
    if (spec.cash != null && cash / equity > spec.cash + 0.005) out.push({ a: 'cash', w: cash / equity, cap: spec.cash, ex: 0, text: `Tiền mặt chiếm ${pc(cash / equity)} tài sản, tối đa ${pc(spec.cash)}: quỹ phải giải ngân` });
    return out;
  }
  // Phí vi phạm của một phiên: 0,5% tài sản + 10% giá trị phần vượt hạn mức
  function fee(br, equity) { return br && br.length && equity > 0 ? equity * FEE + br.reduce((s, x) => s + Math.max(0, x.ex || 0), 0) * EXCESS : 0; }
  function rulesText(spec) {
    const r = [];
    if (!hasCaps(spec)) return ['Vai này không có hạn mức tỷ trọng'];
    if (spec.caps && spec.caps.gold != null) r.push(`Vàng tối đa ${pc(spec.caps.gold)}`);
    for (const [a, c] of Object.entries(spec.caps || {})) if (a !== 'gold') r.push(`${spec.names[a] || a} tối đa ${pc(c)}`);
    if (spec.single != null) r.push(`Mỗi tài sản khác tối đa ${pc(spec.single)}${spec.exempt && spec.exempt.length ? ` (trừ ${spec.exempt.map((a) => spec.names[a] || a).join(', ')})` : ''}${spec.gross ? ', tính trên tổng vị thế' : ''}`);
    if (spec.cash != null) r.push(`Tiền mặt tối đa ${pc(spec.cash)}`);
    return r;
  }
  // v1.13 · Điều lệ rút gọn: 3 dòng quan trọng nhất
  function goalText(spec, endTxt) { return spec.beat ? `Thắng thị trường${endTxt ? ` tới ${endTxt}` : ''}: lãi nhiều hơn (hoặc lỗ ít hơn) chỉ số tham chiếu` : `Lãi ${sp(spec.target, 0)}${endTxt ? ` tới ${endTxt}` : ''}`; }
  function short(spec, endTxt) {
    const r = [goalText(spec, endTxt)];
    if (!hasCaps(spec)) { r.push('Không có hạn mức tỷ trọng: bạn tự quyết định phân bổ'); r.push('Giữ được vốn ban đầu cũng là một thành công'); return r; }
    const ex = [];
    for (const [a, c] of Object.entries(spec.caps || {})) ex.push(`${spec.names[a] || a} ${pc(c)}`);
    r.push(`Không dồn quá ${pc(spec.single != null ? spec.single : 1)} vào một tài sản${ex.length ? ` (riêng ${ex.join(', ')})` : ''}${spec.gross ? ', tính trên tổng vị thế' : ''}`);
    r.push(`${spec.cash != null ? `Tiền mặt không quá ${pc(spec.cash)}. ` : ''}Vượt hạn mức khi đóng phiên thì bị phạt`);
    return r;
  }

  /* ---------- v1.13 · Thước đo hạn mức ---------- */
  // Mỗi thước đo: { k, label, w (tỷ trọng), cap, lvl: ok | near | over }
  function meters(spec, pos, cash, equity) {
    if (!hasCaps(spec) || !(equity > 0)) return [];
    const { base } = baseOf(spec, pos, equity), out = [], lv = (w, cap) => (w > cap + 0.005 ? 'over' : w >= cap * NEAR ? 'near' : 'ok');
    for (const [a, cap] of Object.entries(spec.caps || {})) { const w = Math.abs(pos[a] || 0) / base; out.push({ k: a, label: spec.names[a] || a, w, cap, lvl: lv(w, cap) }); }
    if (spec.single != null) {
      let top = null;
      for (const [a, v] of Object.entries(pos)) {
        if ((spec.caps && spec.caps[a] != null) || (spec.exempt && spec.exempt.includes(a))) continue;
        const w = Math.abs(v) / base; if (!top || w > top.w) top = { a, w };
      }
      const w = top ? top.w : 0;
      out.push({ k: 'single', label: top && w > 0.0005 ? `Lớn nhất: ${spec.names[top.a] || top.a}` : 'Mỗi tài sản khác', w, cap: spec.single, lvl: lv(w, spec.single) });
    }
    if (spec.cash != null) { const w = Math.max(0, cash / equity); out.push({ k: 'cash', label: 'Tiền mặt', w, cap: spec.cash, lvl: lv(w, spec.cash) }); }
    return out;
  }
  const LVL = { ok: 'trong hạn mức', near: 'gần chạm hạn mức', over: 'vượt hạn mức' };
  function metersHtml(items, h) {
    const e = h && h.esc ? h.esc : esc0;
    if (!items.length) return '';
    return `<ul class="mmeter">${items.map((x) => { const sc = Math.max(x.cap * 1.5, x.w, 0.01); return `<li class="mm-${x.lvl}" aria-label="${e(x.label)}: ${pc(x.w)}, hạn mức ${pc(x.cap)}, ${LVL[x.lvl]}"><span class="mm-l">${e(x.label)}</span><span class="mm-b" aria-hidden="true"><i style="width:${Math.min(100, (x.w / sc) * 100).toFixed(1)}%"></i><em style="left:${((x.cap / sc) * 100).toFixed(1)}%"></em></span><b>${pc(x.w)}<small>/${pc(x.cap)}</small></b></li>`; }).join('')}</ul>`;
  }
  // Thanh "Hạn mức" luôn hiện ở thanh trên cùng: chip mục tiêu + từng hạn mức
  function strip(spec, live) {
    const items = live.items || [];
    const g = spec.beat
      ? (() => { const d = live.ret - live.bench, k = d > 0.0005 ? 'ok' : d < -0.0005 ? 'bad' : ''; return `<span class="ls-g ${k}" title="Mục tiêu: thắng thị trường"><small>Mục tiêu: thắng thị trường</small><b>${k === 'ok' ? '▲ Đang thắng' : k === 'bad' ? '▼ Đang thua' : '■ Đang ngang'}</b><small>bạn ${sp(live.ret)} · thị trường ${sp(live.bench)}</small></span>`; })()
      : `<span class="ls-g ${live.ret >= spec.target ? 'ok' : ''}" title="Mục tiêu lợi nhuận"><small>Mục tiêu ${sp(spec.target, 0)}</small><b>${sp(live.ret)}</b></span>`;
    const m = items.map((x) => `<span class="ls-m mm-${x.lvl}" title="${esc0(x.label)}: ${pc(x.w)}, hạn mức ${pc(x.cap)}"><small>${esc0(x.k === 'single' ? 'Mỗi mã' : x.label)}</small><b>${pc(x.w)}<i>/${pc(x.cap)}</i></b><span class="ls-bar" aria-hidden="true"><i style="width:${Math.min(100, (x.w / Math.max(x.cap, 0.01)) * 100).toFixed(0)}%"></i></span></span>`).join('');
    const over = items.filter((x) => x.lvl === 'over').length;
    return `<div class="lstrip${over ? ' bad' : ''}" role="group" aria-label="Hạn mức của bạn${live.off ? ', áp dụng từ phiên 2' : ''}"><span class="ls-h">${hasCaps(spec) ? `Hạn mức${live.off ? '<small>từ phiên 2</small>' : live.after ? '<small>sau lệnh</small>' : ''}` : 'Không hạn mức'}</span>${g}${m}</div>`;
  }
  // Cảnh báo trong bảng đặt lệnh: lim = { name, cap, cur, oth, E, gross, cash, ccap, on } · v: số tiền lệnh (âm là bán), thay lệnh đang chờ của mã
  function warnFor(lim, v) {
    if (!lim || !(lim.E > 0)) return null;
    const nx = lim.cur + v, base = lim.gross ? Math.max(lim.E, lim.oth + Math.abs(nx)) : lim.E, w = Math.abs(nx) / base;
    const later = lim.on ? '' : ' Hạn mức áp dụng từ phiên 2.';
    if (lim.cap != null && w > lim.cap + 0.005) return { lvl: 'over', t: `Lệnh này sẽ đẩy ${lim.name} lên ${pc(w)} ${lim.gross && base > lim.E ? 'tổng vị thế' : 'tài sản'}, vượt hạn mức ${pc(lim.cap)}. Đóng phiên như vậy sẽ bị phạt.${later}` };
    const cw = lim.ccap != null ? (lim.cash - v) / lim.E : null;
    if (cw != null && cw > lim.ccap + 0.005 && v < 0) return { lvl: 'over', t: `Sau lệnh bán, tiền mặt chiếm ${pc(cw)} tài sản, vượt mức tối đa ${pc(lim.ccap)}.${later}` };
    if (lim.cap != null && w >= lim.cap * NEAR) return { lvl: 'near', t: `Sau lệnh, ${lim.name} chiếm ${pc(w)}, sát hạn mức ${pc(lim.cap)}.` };
    if (lim.cap != null) return { lvl: 'ok', t: `Sau lệnh, ${lim.name} chiếm ${pc(w)} (hạn mức ${pc(lim.cap)}).` };
    return null;
  }
  function panel(spec, live, h) {
    // live: { ret, bench, breaches, strikes, E (tài sản, để ước tính phí), money (định dạng tiền), items (thước đo) }
    const b = live.breaches || [];
    const goal = spec.beat
      ? `<div class="mrow"><span>Mục tiêu</span><b>Thắng thị trường</b><small class="${live.ret - live.bench > 0.0005 ? 'up' : live.ret - live.bench < -0.0005 ? 'down' : ''}">bạn ${sp(live.ret)} · thị trường ${sp(live.bench)}</small></div>`
      : `<div class="mrow"><span>Mục tiêu</span><b>${sp(spec.target, 0)} tới cuối màn</b><small class="${live.ret >= spec.target ? 'up' : ''}">hiện ${sp(live.ret)}</small></div>`;
    if (!hasCaps(spec)) return `<div class="mand">${goal}<small class="mok">Vai này không có hạn mức tỷ trọng. Bạn chỉ cần thắng thị trường, hoặc ít nhất giữ được vốn.</small></div>`;
    return `<div class="mand${b.length ? ' bad' : ''}">${goal}
      ${metersHtml(live.items || [], h)}
      ${b.length ? `<div class="mwarn" role="alert"><b>Sau lệnh, quỹ sẽ vi phạm hạn mức:</b>${b.map((x) => `<span>${h.esc(x.text)}</span>`).join('')}<small>Đóng phiên khi đang vi phạm: mất ${pc(FEE, 1)} tài sản cộng ${pc(EXCESS)} phần vượt tỷ trọng${live.E > 0 && live.money ? `, khoảng ${h.esc(live.money(fee(b, live.E)))}` : ''}.</small></div>` : '<small class="mok">Danh mục sau lệnh nằm trong hạn mức.</small>'}
      ${live.strikes ? `<small class="muted">Đã vi phạm ${nf(live.strikes)} phiên.</small>` : ''}
      <details class="more mfull"><summary>Xem điều lệ đầy đủ</summary><small>${h.esc(rulesText(spec).join(' · '))}. Phạt mỗi phiên vi phạm: ${pc(FEE, 1)} tài sản cộng ${pc(EXCESS)} giá trị phần vượt.</small></details>
    </div>`;
  }
  // Điều lệ ở màn giới thiệu: 3 dòng + nút xem đầy đủ
  function introBox(spec, endTxt, benchName, h) {
    const e = h && h.esc ? h.esc : esc0;
    const full = hasCaps(spec) ? `${rulesText(spec).join(' · ')}. Hạn mức áp dụng từ phiên 2. Mỗi phiên đóng cửa khi danh mục vượt hạn mức, quỹ mất ${nf(FEE * 100, 1)}% tài sản cộng ${nf(EXCESS * 100, 0)}% giá trị phần vượt hạn mức tỷ trọng; vượt trần tiền mặt chỉ mất ${nf(FEE * 100, 1)}%. Ba sao: đạt mục tiêu, thắng ${benchName}, tuân thủ hạn mức. Trong lúc chơi, thanh "Hạn mức" trên cùng luôn cho biết bạn đang ở đâu.` : '';
    return `<div class="mand intro"><div class="mrow"><span>Nhiệm vụ</span><b>3 điều cần nhớ</b></div><ol class="mshort">${short(spec, endTxt).map((x) => `<li>${e(x)}</li>`).join('')}</ol>${full ? `<details class="more mfull"><summary>Xem đầy đủ</summary><small>${e(full)}</small></details>` : ''}</div>`;
  }
  function stars(spec, ret, bench, strikes, alive = true, x = {}) {
    const s = spec.beat ? [
      { ok: alive && ret > bench, t: `Thắng thị trường (${sp(bench)})` },
      { ok: alive && ret >= 0, t: 'Giữ được vốn ban đầu' },
      { ok: alive && !(x.mc > 0), t: x.mc ? `Không bị gọi ký quỹ (bị gọi ${nf(x.mc)} lần)` : 'Không bị gọi ký quỹ' },
    ] : [
      { ok: alive && ret >= spec.target, t: `Đạt mục tiêu ${sp(spec.target, 0)}` },
      { ok: alive && ret > bench, t: `Thắng chỉ số tham chiếu (${bench >= 0 ? '+' : '−'}${pc(Math.abs(bench), 1)})` },
      { ok: alive && strikes <= 1, t: strikes ? `Tuân thủ hạn mức (vi phạm ${nf(strikes)} phiên)` : 'Tuân thủ hạn mức' },
    ];
    return { n: s.filter((q) => q.ok).length, list: s };
  }
  function starsHtml(st, h) {
    return `<div class="stars"><div class="sbig" aria-label="${nf(st.n)} trên 3 sao">${'★'.repeat(st.n)}<i>${'★'.repeat(3 - st.n)}</i></div><ul>${st.list.map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '✗'} ${h.esc(x.t)}</li>`).join('')}</ul></div>`;
  }
  G.mandate = { breaches, fee, panel, stars, starsHtml, rulesText, short, goalText, meters, metersHtml, strip, warnFor, introBox, hasCaps, capOf, FEE, EXCESS };
})();
