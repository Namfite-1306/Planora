/* Planora · learn.js · Học thêm, tuỳ chọn (v1.13)
 * 1. Thuật ngữ minh họa: từ khó trong màn (ký quỹ, bán khống, đòn bẩy…) được gạch chân. Bấm vào mở một thẻ kiểu truyện tranh
 *    4 khung, kèm một thanh kéo để thử con số. Ai không cần thì bỏ qua: không bấm thì không hiện gì.
 * 2. Sơ đồ thị trường ở màn giới thiệu: mỗi mã là gì, thuộc nhóm nào, vì sao có mặt (không lộ tên thật).
 * 3. "Các mã trong màn là ai" ở màn kết quả: tên thật và biến động cả màn.
 * API: G.learn.chips(keys, h) · G.learn.map(o, h) · G.learn.reveal(rows, d0, d1, h) · G.learn.card(key) · G.learn.mark(root)
 * Mở / đóng thẻ do app.js xử lý (data-act="gloss" / "glossX"); thanh kéo cập nhật tại chỗ, không vẽ lại cả màn.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sp = (x, d = 0) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x), d)}`;
  const cls = (x) => (x > 0.0001 ? 'up' : x < -0.0001 ? 'down' : '');
  const bar = (v, mark, bad) => `<span class="gl-bar${bad ? ' bad' : ''}"><i style="width:${Math.max(0, Math.min(100, v)).toFixed(1)}%"></i>${mark != null ? `<em style="left:${mark}%"></em>` : ''}</span>`;

  /* ---------- Thuật ngữ: 4 khung tranh + một thanh kéo ---------- */
  // p: [biểu tượng, lời thoại]; sim: { lab, min, max, step, v, unit, out(v) → html }
  const T = {
    'ban-khong': { t: 'Bán khống', one: 'Vay cổ phiếu để bán trước, mua lại trả sau. Giá giảm thì lãi, giá tăng thì lỗ.',
      p: [['🤝', 'Bạn mượn 1 cổ phiếu của người khác, hứa trả lại sau.'], ['💵', 'Bán ngay cổ phiếu đó ở giá 100, cầm 100 tiền mặt.'], ['📉', 'Giá rơi còn 60: mua lại 1 cổ phiếu, trả cho người cho mượn.'], ['😀', 'Bạn giữ lại 40 tiền lãi. Nhưng nếu giá tăng, lỗ không có giới hạn.']],
      sim: { lab: 'Giá cổ phiếu sau khi bạn bán khống 100 triệu', min: -80, max: 150, step: 5, v: -30, unit: '%', out: (v) => { const pl = -v; return `<p>Giá ${sp(v)}% → bạn ${pl >= 0 ? 'lãi' : 'lỗ'} <b class="${cls(pl)}">${nf(Math.abs(pl))} triệu</b>.</p>${bar(50 + pl / 3, 50, pl < 0)}<small>${v > 100 ? 'Giá tăng hơn gấp đôi: bạn mất nhiều hơn cả số tiền đã bán. Đó là lý do bán khống rất rủi ro.' : 'Lãi tối đa là 100% (giá về 0). Lỗ thì không có trần.'}</small>`; } } },
    'ky-quy': { t: 'Ký quỹ và gọi ký quỹ', one: 'Vay công ty chứng khoán để mua thêm. Khi vốn của bạn tụt quá thấp so với khoản đang giữ, bạn bị buộc bán.',
      p: [['👛', 'Bạn có 100 triệu, vay thêm 50 triệu, mua 150 triệu cổ phiếu.'], ['📉', 'Thị trường giảm. Cổ phiếu mất giá nhưng khoản vay 50 triệu vẫn nguyên.'], ['📞', 'Vốn còn lại dưới 40% số cổ phiếu đang giữ: công ty chứng khoán gọi ký quỹ.'], ['🔨', 'Không nộp thêm tiền thì họ bán bớt cổ phiếu của bạn, đúng lúc giá xấu.']],
      sim: { lab: 'Thị trường giảm bao nhiêu? (vốn 100, vay 50, ngưỡng 40%)', min: 0, max: 60, step: 1, v: 20, unit: '%', out: (v) => { const pos = 150 * (1 - v / 100), eq = pos - 50, r = eq / pos; return `<p>Cổ phiếu còn <b>${nf(pos)} triệu</b>, vốn của bạn còn <b class="${eq < 100 ? 'down' : ''}">${nf(eq)} triệu</b> (${nf(r * 100)}% số đang giữ).</p>${bar(r * 100, 40, r < 0.4)}<small>${r < 0.4 ? '📞 Bị gọi ký quỹ! Vạch trắng là ngưỡng 40%.' : `Còn an toàn. Giảm tới ${nf((1 - 50 / 90) * 100)}% thì bị gọi ký quỹ.`}</small>`; } } },
    'don-bay': { t: 'Đòn bẩy', one: 'Dùng tiền vay để giữ vị thế lớn hơn số vốn mình có. Lãi và lỗ đều bị nhân lên.',
      p: [['🪵', 'Đòn bẩy giống cái xà beng: lực nhỏ nâng được vật nặng.'], ['💰', 'Vốn 1 tỷ, vay thêm 2 tỷ: bạn giữ 3 tỷ cổ phiếu, đòn bẩy 3 lần.'], ['📈', 'Thị trường tăng 10%: bạn lãi 300 triệu, tức 30% vốn.'], ['💥', 'Thị trường giảm 10%: bạn mất 30% vốn. Giảm 33% là mất sạch.']],
      sim: { lab: 'Thị trường đi bao nhiêu? (vốn 1 tỷ)', min: -40, max: 40, step: 1, v: -10, unit: '%', out: (v) => { const r1 = v, r3 = Math.max(-100, v * 3); return `<p>Không vay: <b class="${cls(r1)}">${sp(r1)}%</b> vốn · Đòn bẩy 3 lần: <b class="${cls(r3)}">${sp(r3)}%</b> vốn.</p>${bar(50 + r1 / 2, 50, r1 < 0)}${bar(50 + r3 / 2, 50, r3 < 0)}<small>${r3 <= -100 ? '💥 Vốn đã mất sạch, khoản vay vẫn phải trả.' : 'Thanh trên: không vay. Thanh dưới: đòn bẩy 3 lần.'}</small>`; } } },
    'han-muc': { t: 'Hạn mức tỷ trọng', one: 'Điều lệ quỹ giới hạn mỗi tài sản chỉ được chiếm tối đa một phần tài sản, để quỹ không "bỏ hết trứng vào một giỏ".',
      p: [['🧺', 'Quỹ có nhiều giỏ. Mỗi giỏ chỉ được chứa tối đa một phần số trứng.'], ['📏', 'Ví dụ: vàng tối đa 20%, mỗi cổ phiếu tối đa 40% tài sản.'], ['🚦', 'Thanh Hạn mức trên cùng: xanh là ổn, vàng là sát, đỏ là vượt.'], ['🧾', 'Đóng phiên khi đang vượt: mất 0,5% tài sản cộng 10% phần vượt.']],
      sim: { lab: 'Bạn dồn bao nhiêu % quỹ 1 tỷ vào vàng? (hạn mức 20%)', min: 0, max: 60, step: 1, v: 25, unit: '%', out: (v) => { const ex = Math.max(0, v - 20), fee = ex > 0 ? 5 + ex * 10 / 100 * 10 : 0; return `<p>Vàng chiếm <b>${nf(v)}%</b>. ${ex > 0 ? `Vượt ${nf(ex)} điểm %: phạt khoảng <b class="down">${nf(fee, 1)} triệu</b> mỗi phiên.` : 'Trong hạn mức, không bị phạt.'}</p>${bar((v / 60) * 100, (20 / 60) * 100, ex > 0)}<small>Vạch là hạn mức 20%.</small>`; } } },
    'etf': { t: 'Quỹ ETF và chỉ số tham chiếu', one: 'Quỹ ETF mua cùng lúc cả rổ cổ phiếu theo một chỉ số. Kết quả của rổ này là "thị trường" để so với bạn.',
      p: [['🧺', 'Một chứng chỉ quỹ ETF là một phần nhỏ của cả rổ cổ phiếu.'], ['🧩', 'Rổ gồm hàng chục công ty lớn nhất sàn, chia theo tỷ trọng.'], ['📊', 'Mua ETF là mua "cả thị trường" chỉ bằng một lệnh.'], ['🏁', '"Thắng thị trường" nghĩa là kết quả của bạn tốt hơn quỹ này.']],
      sim: { lab: 'Rổ của bạn có bao nhiêu công ty?', min: 1, max: 30, step: 1, v: 1, unit: ' công ty', out: (v) => { const loss = 100 / v; return `<p>Nếu một công ty phá sản, bạn mất <b class="down">${nf(loss, 1)}%</b> tiền.</p>${bar(loss, null, loss > 20)}<small>${v >= 20 ? 'Phân tán rộng: một cú sốc riêng lẻ chỉ gây vết xước.' : 'Càng ít công ty, rủi ro riêng của từng công ty càng lớn.'}</small>`; } } },
    'trai-phieu': { t: 'Trái phiếu', one: 'Cho nhà nước hoặc doanh nghiệp vay để nhận lãi cố định. Lãi suất thị trường giảm thì giá trái phiếu đang có tăng, và ngược lại.',
      p: [['📜', 'Trái phiếu là giấy nợ: bạn cho vay, nhận lãi đều đặn, cuối kỳ được trả gốc.'], ['🏛️', 'Trái phiếu nhà nước gần như không vỡ nợ: kênh trú ẩn khi hoảng loạn.'], ['⚖️', 'Lãi suất giảm: trái phiếu cũ trả lãi cao hơn nên đắt lên.'], ['⏳', 'Kỳ hạn càng dài, giá càng nhạy với lãi suất.']],
      sim: { lab: 'Lãi suất thị trường thay đổi bao nhiêu điểm %?', min: -3, max: 3, step: 0.25, v: -1, unit: ' điểm %', out: (v) => { const l = -16 * v, s = -2 * v; return `<p>Trái phiếu 20 năm: <b class="${cls(l)}">${sp(l, 0)}%</b> · Trái phiếu 1–3 năm: <b class="${cls(s)}">${sp(s, 1)}%</b>.</p>${bar(50 + l, 50, l < 0)}${bar(50 + s, 50, s < 0)}<small>Ước tính thô theo thời hạn bình quân (khoảng 16 năm và 2 năm).</small>`; } } },
    'thanh-khoan': { t: 'Thanh khoản và độ sâu thị trường', one: 'Thị trường hấp thụ được bao nhiêu tiền mà giá không chạy. Thị trường mỏng thì lệnh lớn đẩy giá đi xa.',
      p: [['🛒', 'Muốn bán nhanh, bạn phải nhường giá cho người mua.'], ['🌊', 'Thị trường "sâu": nhiều người mua bán, lệnh lớn cũng ít làm lệch giá.'], ['🏜️', 'Khi hoảng loạn, người mua biến mất: thị trường "mỏng" đi.'], ['⚡', 'Phiên sốc thanh khoản: lệnh khớp lệch giá vài phần trăm.']],
      sim: { lab: 'Cỡ lệnh của bạn so với giao dịch bình thường của cả phiên', min: 1, max: 50, step: 1, v: 10, unit: '%', out: (v) => { const calm = v * 0.1, panic = v * 0.25; return `<p>Giá lệch khoảng <b>${nf(calm, 1)}%</b> lúc bình thường, <b class="down">${nf(panic, 1)}%</b> lúc hoảng loạn.</p>${bar(calm * 8, null, false)}${bar(panic * 8, null, true)}<small>Con số minh họa, cùng cách tính giả định của trò chơi.</small>`; } } },
    'vay-qua-dem': { t: 'Vay qua đêm (repo)', one: 'Ngân hàng đầu tư vay tiền mỗi đêm, cầm cố chứng khoán. Bên cho vay sợ thì đòi thêm tài sản hoặc ngừng cho vay.',
      p: [['🌙', 'Mỗi tối, bàn giao dịch vay tiền đến sáng hôm sau để giữ vị thế.'], ['🔁', 'Sáng hôm sau trả, tối lại vay. Bình thường không ai để ý.'], ['😨', 'Một ngân hàng lớn đổ: bên cho vay hoảng, chỉ cho vay ít hơn.'], ['🔥', 'Thiếu tiền vay, bàn phải bán tháo ngay trong đêm, ở giá xấu.']],
      sim: { lab: 'Đòn bẩy được phép sau khi bị cắt (vốn 1 tỷ, đang giữ 4 tỷ)', min: 1, max: 4, step: 0.5, v: 2, unit: ' lần', out: (v) => { const sell = 4 - v, pen = sell * 0.03 * 1000; return `<p>Phải bán ngay <b>${nf(sell, 1)} tỷ</b> vị thế, phạt trượt giá khoảng <b class="down">${nf(pen)} triệu</b>.</p>${bar((sell / 3) * 100, null, sell > 0)}<small>Lehman và Bear Stearns sụp chính vì nguồn vay ngắn hạn này biến mất trong vài ngày.</small>`; } } },
    'doi-tac': { t: 'Rủi ro đối tác', one: 'Rủi ro bên giữ tiền hay làm ăn với bạn đổ vỡ, dù bạn không hề mua tài sản của họ.',
      p: [['🏦', 'Quỹ gửi tài sản ở một công ty môi giới để giao dịch.'], ['💣', 'Công ty môi giới phá sản.'], ['🔒', 'Tài sản của quỹ bị kẹt trong thủ tục phá sản nhiều năm.'], ['🧠', 'Bài học: hỏi "ai đang giữ tiền của mình?"']],
      sim: { lab: 'Phần tài sản gửi ở bên môi giới vừa phá sản', min: 0, max: 80, step: 5, v: 40, unit: '%', out: (v) => `<p>Quỹ 2 tỷ bị kẹt <b class="down">${nf((v / 100) * 2000)} triệu</b> không dùng được.</p>${bar(v, null, v > 0)}<small>Trong màn chơi, phần bị kẹt và tỷ lệ thu hồi là giả định.</small>` } },
  };
  // Mẫu tìm trong chữ để gạch chân (theo thứ tự ưu tiên)
  const PAT = [['ky-quy', /gọi ký quỹ|vay ký quỹ|ký quỹ/i], ['ban-khong', /bán khống/i], ['don-bay', /đòn bẩy/i], ['vay-qua-dem', /vay qua đêm/i], ['doi-tac', /rủi ro đối tác|bên môi giới/i], ['thanh-khoan', /độ sâu thị trường|thanh khoản/i], ['han-muc', /hạn mức/i], ['etf', /quỹ ETF|chỉ số tham chiếu/i], ['trai-phieu', /trái phiếu/i]];

  function chips(keys, h) {
    const ks = keys.filter((k) => T[k]);
    if (!ks.length) return '';
    return `<div class="glchips"><small>Từ khó trong màn, bấm để xem tranh minh họa (tuỳ chọn):</small><div class="chips">${ks.map((k) => `<button class="chip gl-chip" data-act="gloss" data-g="${k}">📖 ${esc(T[k].t)}</button>`).join('')}</div></div>`;
  }
  function card(key) {
    const x = T[key]; if (!x) return '';
    const S = x.sim;
    return `<div class="gl-ov" data-act="glossX" aria-hidden="true"></div>
    <div class="glc" role="dialog" aria-modal="true" aria-labelledby="glH" tabindex="-1">
      <header><small>Học thêm · tuỳ chọn</small><h3 id="glH">${esc(x.t)}</h3><button class="btn ghost small gl-x" data-act="glossX" aria-label="Đóng">✕</button></header>
      <p class="gl-one">${esc(x.one)}</p>
      <ol class="gl-strip">${x.p.map(([ic, tx], i) => `<li style="--i:${i}"><span class="gl-n">${i + 1}</span><span class="gl-ic" aria-hidden="true">${ic}</span><p>${esc(tx)}</p></li>`).join('')}</ol>
      ${S ? `<div class="gl-sim"><label for="glIn"><b>Kéo thử</b> · ${esc(S.lab)}: <output id="glV">${esc(nf(S.v, S.step < 1 ? 2 : 0) + S.unit)}</output></label>
        <input id="glIn" type="range" min="${S.min}" max="${S.max}" step="${S.step}" value="${S.v}" data-glsim="${key}">
        <div class="gl-out" aria-live="polite">${S.out(S.v)}</div></div>` : ''}
      <div class="row end"><button class="btn primary small" data-act="glossX">Đã hiểu, quay lại chơi</button></div>
    </div>`;
  }
  function sim(el) {
    const x = T[el.dataset.glsim]; if (!x || !x.sim) return;
    const v = Number(el.value), S = x.sim, box = el.closest('.glc');
    if (!box) return;
    const o = box.querySelector('.gl-out'), lab = box.querySelector('#glV');
    if (o) o.innerHTML = S.out(v);
    if (lab) lab.textContent = nf(v, S.step < 1 ? 2 : 0) + S.unit;
  }
  document.addEventListener('input', (e) => { const el = e.target.closest && e.target.closest('[data-glsim]'); if (el) sim(el); });

  // Gạch chân từ khó trong màn chơi: mỗi từ chỉ gạch lần đầu trong mỗi khung, bỏ qua nút, ô nhập, bảng giá, bảng đặt lệnh
  const SKIP = 'button, a, input, select, textarea, label, svg, .tkt, .pboard, .itape, .glc, .gl, .mbar, .cbar, summary, .tag, .sav, .glchips, .mapx';
  function mark(root) {
    if (!root || !root.querySelectorAll) return;
    const boxes = root.querySelectorAll('section, .paper, .tut');
    const seenBox = new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim().length > 3 && n.parentElement && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const box = n.parentElement.closest('section, .tut, .paper') || root;
      const seen = seenBox.get(box) || new Set(); seenBox.set(box, seen);
      let best = null;
      for (const [k, re] of PAT) { if (seen.has(k)) continue; const m = re.exec(n.nodeValue); if (m && (!best || m.index < best.i)) best = { k, i: m.index, len: m[0].length }; }
      if (!best) continue;
      seen.add(best.k);
      const after = n.splitText(best.i); after.splitText(best.len);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gl'; b.dataset.act = 'gloss'; b.dataset.g = best.k; b.title = 'Xem giải thích bằng tranh';
      b.textContent = after.nodeValue; after.parentNode.replaceChild(b, after);
    }
    void boxes;
  }

  /* ---------- Sơ đồ thị trường ---------- */
  // o = { ctx: [3 câu bối cảnh], groups: [[id, tên nhóm]], assets: [{ tk, name, sub, color, grp, why }] }
  function map(o, h) {
    const e = h && h.esc ? h.esc : esc, A = o.assets || [];
    return `<div class="mapx" aria-label="Sơ đồ thị trường">
      <h3>Sơ đồ thị trường</h3>
      ${o.ctx && o.ctx.length ? `<ul class="mx-ctx">${o.ctx.map((c) => `<li>${e(c)}</li>`).join('')}</ul>` : ''}
      <div class="mx-g">${(o.groups || []).map(([g, t]) => { const xs = A.filter((x) => x.grp === g); return xs.length ? `<section class="mx-col"><h4>${e(t)}</h4>${xs.map((x) => `<div class="mx-a"><i style="background:${e(x.color || '#7fe0e0')}" aria-hidden="true"></i><div><b>${e(x.tk)}</b> <span>${e(x.name)}</span><small>${e(x.why || x.sub || '')}</small></div></div>`).join('')}</section>` : ''; }).join('')}</div>
      <small class="muted">Tên thật của từng mã được tiết lộ ở màn kết quả.</small>
    </div>`;
  }
  function reveal(rows, d0, d1, h) {
    const e = h && h.esc ? h.esc : esc;
    const pc = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${nf(Math.abs(x) * 100, 1)}%`;
    return `<div class="mapx rv"><h3>Các mã trong màn là ai?</h3><div class="wcmpw"><table class="calc small mx-t"><thead><tr><th>Mã trong game</th><th>Ngoài đời</th><th>${e(d0)} → ${e(d1)}</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><i class="wdot" style="background:${e(r.color || '#7fe0e0')}" aria-hidden="true"></i><b>${e(r.tk)}</b><br><small>${e(r.name)}</small></td><td>${e(r.real || '')}</td><td class="${r.ret == null ? '' : r.ret > 0.0005 ? 'up' : r.ret < -0.0005 ? 'down' : ''}">${r.ret == null ? '—' : `<b>${pc(r.ret)}</b>`}${r.from ? `<br><small>từ ${e(r.from)}</small>` : ''}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  }
  G.learn = { T, chips, card, sim, mark, map, reveal };
})();
