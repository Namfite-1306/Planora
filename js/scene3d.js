/* Planora · scene3d.js
 * Cảnh 3D khối vuông (CSS 3D, không cần thư viện) cho vòng tiền của doanh nghiệp:
 * Két tiền → Kho hàng → Khách hàng → Sổ nợ khách → quay về Két. Lương bay ra khỏi két.
 * Chiều cao mỗi khối theo số tiền đang nằm ở đó. Két âm thì đỏ và rung.
 * Mỗi lần vẽ lại, hoạt hoạ chạy lại từ đầu (khoảng 4,5 giây), rồi dừng ở trạng thái cuối.
 * Giảm chuyển động: ẩn các hạt bay, chỉ giữ khối và nhãn số.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const S = 300; // cạnh mặt sàn (px, trước khi thu nhỏ trên điện thoại)
  const ST = {
    cash: { x: 40, y: 186, w: 74, d: 74, top: '#3ccf9a', s: '#1f9e70', e: '#178057', name: 'Két tiền' },
    inv: { x: 40, y: 40, w: 74, d: 74, top: '#d9a066', s: '#a8703c', e: '#8a5a2e', name: 'Kho hàng' },
    cust: { x: 186, y: 40, w: 74, d: 74, top: '#9db8e8', s: '#6a87bf', e: '#536fa3', name: 'Khách hàng' },
    ar: { x: 186, y: 186, w: 74, d: 74, top: '#f4c06a', s: '#cf9636', e: '#b07a22', name: 'Sổ nợ khách' },
  };
  const ctr = (k) => [ST[k].x + ST[k].w / 2, ST[k].y + ST[k].d / 2];
  const hOf = (v) => Math.round(10 + Math.min(96, Math.max(0, v) / 3.2));

  // Hộp 3D: mặt trên + hai mặt nhìn thấy (nam, tây) theo góc nhìn đẳng cự
  function box(w, d, h, top, s, e, cls, inner) {
    return `<div class="b3 ${cls || ''}" style="width:${w}px;height:${d}px;--h:${h}px">
      <i class="b3t" style="background:${top}">${inner || ''}</i><i class="b3s" style="background:${s}"></i><i class="b3e" style="background:${e}"></i></div>`;
  }
  function station(k, v, label, sub, warn) {
    const c = ST[k], h = hOf(v);
    const deco = k === 'cash' ? '<b class="dial"></b>' : k === 'inv' ? '<b class="crate"></b>' : k === 'ar' ? '<b class="lines"></b>' : '<b class="door"></b>';
    return `<div class="st ${warn ? 'warn' : ''}" style="left:${c.x}px;top:${c.y}px">${box(c.w, c.d, h, warn ? '#e2553f' : c.top, warn ? '#b53a26' : c.s, warn ? '#962c1b' : c.e, '', deco)}
      <div class="bill" style="--h:${h + 18}px"><b>${label}</b>${sub != null ? `<span>${sub}</span>` : ''}</div></div>`;
  }
  // Hạt bay: n khối nhỏ từ điểm a tới điểm b, bắt đầu ở giây d
  function tokens(a, b, color, d, n, kind) {
    let out = '';
    for (let i = 0; i < n; i++) {
      out += `<div class="tk ${kind}" style="--x0:${a[0] - 10}px;--y0:${a[1] - 10}px;--x1:${b[0] - 10}px;--y1:${b[1] - 10}px;--d:${(d + i * 0.14).toFixed(2)}s;--c:${color}">${box(20, 20, kind === 'paper' ? 4 : 14, color, 'rgba(0,0,0,.25)', 'rgba(0,0,0,.4)')}</div>`;
    }
    return out;
  }
  const n3 = (v) => (v > 0.5 ? Math.max(1, Math.min(5, Math.round(v / 40) + 1)) : 0);

  /* m: một tháng của mô phỏng (từ lesson-cfo) hoặc null cho bản minh hoạ không số.
   * h: tiện ích định dạng {fmt, esc}. opts.loop: lặp vô hạn (màn Khái niệm). */
  function scene(h, m, opts) {
    opts = opts || {};
    const f = (v) => (h.fmt ? h.fmt(v).replace(' triệu ₫', ' tr') : Math.round(v));
    const demo = !m;
    const v = demo ? { cash: 120, inv: 60, cust: 40, ar: 90 } : { cash: m.low, inv: m.invVal, cust: 30, ar: m.arEnd };
    const neg = !demo && m.low < 0;
    let fx = '';
    // 1 · trả nguyên liệu: tiền từ két sang kho, thành hàng
    const pay = demo ? 80 : m.paySup;
    fx += tokens(ctr('cash'), ctr('inv'), '#5fe0b0', 0.2, demo ? 3 : n3(pay), 'money');
    // lương bay ra khỏi két
    fx += tokens(ctr('cash'), [ctr('cash')[0] - 20, 360], '#b59cf0', 0.6, demo ? 2 : 2, 'money');
    // 2 · giao hàng cho khách
    const rev = demo ? 120 : m.rev;
    fx += tokens(ctr('inv'), ctr('cust'), '#e0a060', 1.3, demo ? 3 : n3(rev), 'crate');
    // 3 · khách nợ (giấy nợ vào sổ) hoặc trả ngay
    const credit = demo ? 120 : Math.max(0, m.rev - m.nowIn);
    if (credit > 0.5) fx += tokens(ctr('cust'), ctr('ar'), '#fff6dc', 2.4, n3(credit), 'paper');
    if (!demo && m.nowIn > 0.5) fx += tokens(ctr('cust'), ctr('cash'), '#5fe0b0', 2.4, n3(m.nowIn), 'money');
    // 4 · khoản nợ đến hạn quay về két thành tiền
    const back = demo ? 120 : m.arIn;
    if (back > 0.5) fx += tokens(ctr('ar'), ctr('cash'), '#5fe0b0', 3.4, n3(back), 'money');
    const caps = demo
      ? [['1', 'Trả tiền nguyên liệu', 'tiền thành hàng'], ['2', 'Giao hàng cho khách', 'ghi doanh thu'], ['3', 'Khách ghi nợ', 'chưa có tiền'], ['4', 'Khách trả tiền', 'tiền về két']]
      : [['1', 'Trả nguyên liệu', '−' + f(pay)], ['2', 'Giao hàng', 'doanh thu ' + f(rev)],
        ['3', m.nowIn > 0.5 && credit < 0.5 ? 'Khách trả ngay' : 'Khách ghi nợ', m.nowIn > 0.5 ? (credit > 0.5 ? `nợ ${f(credit)}, thu ngay ${f(m.nowIn)}` : '+' + f(m.nowIn)) : f(credit)],
        ['4', 'Tiền nợ cũ về két', back > 0.5 ? '+' + f(back) : 'chưa có khoản nào']];
    const aria = demo ? 'Hoạt hoạ vòng tiền: tiền trong két trả cho nguyên liệu thành hàng trong kho, hàng giao cho khách, khách ghi nợ vào sổ, đến hạn khách trả thì tiền quay về két.'
      : `Tháng ${m.t}: trả nguyên liệu ${f(pay)}, giao hàng doanh thu ${f(rev)}, khách còn nợ ${f(m.arEnd)}, tiền nợ cũ về két ${f(back)}, két cuối tháng ${f(m.low)}.`;
    return `<div class="s3wrap ${opts.loop ? 'loop' : ''}">
      <div class="s3" role="img" aria-label="${aria}"><div class="s3cam"><div class="s3floor" style="width:${S}px;height:${S}px">
        <svg class="s3path" viewBox="0 0 ${S} ${S}" aria-hidden="true">
          <path d="M${ctr('cash')} L${ctr('inv')} L${ctr('cust')} L${ctr('ar')} Z" fill="none" stroke="rgba(23,42,58,.35)" stroke-width="6" stroke-dasharray="10 8"/>
        </svg>
        ${station('cash', neg ? 0 : v.cash, ST.cash.name, demo ? null : (neg ? 'thiếu ' + f(-m.low) : f(m.low)), neg)}
        ${station('inv', v.inv, ST.inv.name, demo ? null : f(m.invVal))}
        ${station('cust', v.cust, ST.cust.name, demo ? null : `mua ${m.sold} lô`)}
        ${station('ar', v.ar, ST.ar.name, demo ? null : f(m.arEnd))}
        ${fx}
      </div></div></div>
      <ol class="s3cap">${caps.map((c, i) => `<li style="--d:${[0.2, 1.3, 2.4, 3.4][i]}s"><span>${c[0]}</span><b>${h.esc ? h.esc(c[1]) : c[1]}</b><small>${h.esc ? h.esc(c[2]) : c[2]}</small></li>`).join('')}</ol>
      ${demo ? '' : `<p class="small muted s3note">Khối cao hay thấp theo số tiền đang nằm ở đó cuối tháng ${m.t}. Lương ${f(m.F)} bay ra khỏi két mỗi tháng.${neg ? ' <b class="neg">Két đỏ: tháng này phải vay nóng.</b>' : ''}</p>`}
      <button class="btn small ghost s3replay" data-act="Lreplay">Phát lại hoạt hoạ</button>
    </div>`;
  }

  G.scene3d = scene;
})();
