/* Planora · dash.js · Bảng tài sản bằng hình (v1.18)
 * G.dash(o, h) trả về HTML gồm: 3 ô tóm tắt, biểu đồ tăng trưởng (bạn / thị trường / mục tiêu),
 * biểu đồ mức giảm từ đỉnh (drawdown) dùng chung trục phiên, và danh sách tài sản đang giữ với tỷ trọng, lãi/lỗ phiên trước.
 * o = { title, N, eq: [tài sản sau mỗi phiên, phần tử 0 là vốn đầu], bench: [lợi nhuận thị trường, 0 là 0], benchName,
 *       short(v), shortUnit: cách ghi tiền gọn cho danh sách đang giữ (bỏ trống thì dùng money),
 *       target: lợi nhuận mục tiêu | null, money(v), inner: true nếu nằm trong một khung có sẵn,
 *       hold: { E, cash, rows: [{ name, color, v (âm là bán khống), pl (lãi/lỗ phiên trước) | null }] } | null }
 * Đỉnh và mức giảm tính theo giá trị lúc đóng phiên (game không có giá giữa phiên). */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const EPS = 0.0005, TOP = 7;
  const pc = (x, d = 1) => `${x > EPS ? '+' : x < -EPS ? '−' : ''}${nf(Math.abs(x) * 100, d)}%`;
  const ar = (x) => (x > EPS ? '▲' : x < -EPS ? '▼' : '■');
  const dir = (x) => (x > EPS ? 'up' : x < -EPS ? 'down' : '');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let uid = 0;

  // Mức giảm từ đỉnh sau mỗi phiên (0 → 1) và phiên giảm sâu nhất
  function drawdown(eq) {
    let peak = -Infinity, worst = 0, at = 0;
    const dd = eq.map((v, i) => { peak = Math.max(peak, v); const d = peak > 0 ? clamp(1 - v / peak, 0, 1) : 0; if (d > worst) { worst = d; at = i; } return d; });
    return { dd, worst, at, now: dd[dd.length - 1] || 0 };
  }
  // Mốc trục tròn số, luôn có 0
  function ticks(lo, hi, n) {
    const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw - 1e-12), out = [];
    for (let k = Math.ceil(lo / st - 1e-9); k * st <= hi + 1e-9; k++) out.push(k * st);
    return out;
  }
  const pts = (s, X, Y) => s.map((v, i) => `${X(i).toFixed(2)},${Y(v).toFixed(2)}`).join(' ');

  function holdings(H, esc, short, unit) {
    if (!H) return '';
    const E = H.E > 0 ? H.E : 0;
    let rows = H.rows.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    if (rows.length > TOP) {
      const rest = rows.slice(TOP - 1), known = rest.filter((r) => r.pl != null);
      rows = rows.slice(0, TOP - 1).concat({ name: `${rest.length} mã khác`, color: 'var(--muted)', v: rest.reduce((s, r) => s + Math.abs(r.v), 0), pl: known.length ? known.reduce((s, r) => s + r.pl, 0) : null });
    }
    if (Math.abs(H.cash) > E * 0.0005) rows.push({ name: H.cash < 0 ? 'Tiền đang vay' : 'Tiền mặt', color: 'var(--muted)', v: H.cash, cash: true, pl: null });
    const mv = Math.max(1e-9, ...rows.map((r) => Math.abs(r.v))), mp = Math.max(1e-9, ...rows.map((r) => Math.abs(r.pl || 0))), any = rows.some((r) => r.pl != null);
    const li = rows.map((r) => {
      const w = E ? Math.abs(r.v) / E : 0, d = r.pl == null ? 0 : r.pl, k = Math.abs(d) < 1e-9 ? '' : d > 0 ? 'up' : 'down';
      return `<li${r.cash ? ' class="cash"' : ''}><span class="dsh-n"><i style="background:${esc(r.color)}"></i><span>${esc(r.name)}</span>${!r.cash && r.v < 0 ? '<small>bán khống</small>' : ''}<b>${short(Math.abs(r.v))}</b></span>
        <span class="dsh-w"><span class="dsh-tr"><i style="width:${((Math.abs(r.v) / mv) * 100).toFixed(1)}%"></i></span><b>${nf(w * 100)}%</b></span>
        ${any ? `<span class="dsh-p ${k}">${r.pl == null ? '' : `<span class="dsh-pt" aria-hidden="true"><i style="width:${((Math.abs(d) / mp) * 50).toFixed(1)}%"></i></span><b>${k === 'up' ? '▲ +' : k === 'down' ? '▼ −' : ''}${short(Math.abs(d))}</b>`}</span>` : ''}</li>`;
    }).join('');
    return `<div class="dsh-r"><h4>Đang giữ${unit ? ` <small>(${unit})</small>` : ''}</h4><div class="dsh-hd${any ? '' : ' one'}" aria-hidden="true"><span>Tỷ trọng trên vốn</span>${any ? `<span>Lãi/lỗ phiên trước</span>` : ''}</div><ul class="dsh-h${any ? '' : ' one'}">${li}</ul></div>`;
  }

  G.dash = function (o, h) {
    const esc = h && h.esc ? h.esc : (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const N = Math.max(1, o.N), S = o.eq[0], M = o.money, id = `dsh${++uid}`;
    if (!(S > 0)) return '';
    const me = o.eq.map((v) => v / S - 1), t = me.length - 1, bm = (o.bench || []).slice(0, t + 1), D = drawdown(o.eq);
    const now = me[t], b = bm.length ? bm[bm.length - 1] : null, gap = b == null ? 0 : now - b;
    const X = (i) => (i / N) * 100;
    // Trục tăng trưởng: một thang % duy nhất cho bạn, thị trường và mục tiêu
    const all = me.concat(bm, [0], o.target != null ? [o.target] : []);
    let lo = Math.min(...all), hi = Math.max(...all);
    if (hi - lo < 0.1) { const c = (hi + lo) / 2; lo = Math.min(lo, c - 0.05); hi = Math.max(hi, c + 0.05); }
    const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const Y = (v) => ((hi - v) / (hi - lo)) * 100, y0 = Y(0);
    // Trục mức giảm: 0 ở trên, càng xuống càng sâu
    const dm = Math.max(0.05, D.worst * 1.15), YD = (v) => (v / dm) * 100;
    const area = `0,${y0.toFixed(2)} ${pts(me, X, Y)} ${X(t).toFixed(2)},${y0.toFixed(2)}`;
    const areaD = `0,0 ${pts(D.dd, X, YD)} ${X(t).toFixed(2)},0`;
    // Nhãn cuối đường: tách nhau tối thiểu 10% chiều cao
    let la = Y(now), lb = b == null ? null : Y(b);
    if (lb != null && Math.abs(la - lb) < 11) { const c = clamp((la + lb) / 2, 6, 94), s = la <= lb ? 1 : -1; la = c - 5.5 * s; lb = c + 5.5 * s; }
    const lab = (y, k, n, v) => `<span class="dsh-e ${k}" style="left:${X(t).toFixed(2)}%;top:${y.toFixed(2)}%"><i></i><span class="nm">${n} </span><b>${pc(v)}</b></span>`;
    const yt = ticks(lo, hi, 4), dt = ticks(0, dm, 2);
    const data = JSON.stringify(me.map((v, i) => ({ n: i ? `Sau phiên ${i}` : 'Đầu màn', m: M(o.eq[i]), r: pc(v), b: bm[i] == null ? '' : pc(bm[i]), d: D.dd[i] > EPS ? `−${nf(D.dd[i] * 100, 1)}%` : 'ở đỉnh' })));
    const sum = `Tài sản ${pc(now)} so với đầu màn${b == null ? '' : `, thị trường ${pc(b)}`}. ${D.now > EPS ? `Đang thấp hơn đỉnh ${nf(D.now * 100, 1)}%` : 'Đang ở đỉnh'}, mức giảm sâu nhất ${nf(D.worst * 100, 1)}%.`;
    const tile = (k, l, v, s) => `<div class="${k}"><small>${l}</small><b>${v}</b><small>${s}</small></div>`;
    const H = holdings(o.hold, esc, o.short || M, o.shortUnit), T = o.inner ? 'div' : 'section';
    return `<${T} class="${o.inner ? 'dsh in' : 'paper sc wcol lbox dsh'}" data-pane="port" aria-label="${esc(o.title || 'Tài sản của bạn')}">
      <h3 class="lh">${esc(o.title || 'Tài sản của bạn')}</h3>
      <div class="dsh-k">
        ${tile(dir(now), 'Tăng trưởng', `${ar(now)} ${pc(now)}`, M(o.eq[t]))}
        ${tile(D.now > EPS ? 'down' : '', 'Giảm từ đỉnh', D.now > EPS ? `▼ −${nf(D.now * 100, 1)}%` : 'Ở đỉnh', D.worst > EPS ? `sâu nhất −${nf(D.worst * 100, 1)}%<span class="wd">, phiên ${D.at}</span>` : 'chưa giảm lần nào')}
        ${b == null ? '' : tile(dir(gap), 'So<span class="wd"> với</span> thị trường', `${ar(gap)} ${gap > EPS ? '+' : gap < -EPS ? '−' : ''}${nf(Math.abs(gap) * 100, 1)}<span class="wd"> điểm %</span>`, `<span class="wd">thị trường ${pc(b)}</span><span class="nw">điểm %</span>`)}
      </div>
      <div class="dsh-g${H ? '' : ' solo'}">
        <div class="dsh-l" tabindex="0" role="group" aria-label="Biểu đồ theo phiên, dùng phím trái phải để xem từng phiên. ${esc(sum)}" data-dsh="${esc(data)}" data-n="${N}">
          <div class="dsh-c"><b>Tăng trưởng từ đầu màn</b><span class="dsh-lg"><span><i class="me"></i>Bạn</span>${b == null ? '' : `<span><i class="bm"></i>Thị trường (${esc(o.benchName)})</span>`}${o.target != null ? '<span><i class="tg"></i>Mục tiêu</span>' : ''}</span></div>
          <div class="dsh-pl eq">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs><clipPath id="${id}u"><rect x="0" y="0" width="100" height="${clamp(y0, 0, 100).toFixed(2)}"/></clipPath><clipPath id="${id}d"><rect x="0" y="${clamp(y0, 0, 100).toFixed(2)}" width="100" height="${(100 - clamp(y0, 0, 100)).toFixed(2)}"/></clipPath></defs>
              ${yt.map((v) => `<line class="${Math.abs(v) < 1e-9 ? 'z' : 'g'}" x1="0" x2="100" y1="${Y(v).toFixed(2)}" y2="${Y(v).toFixed(2)}"/>`).join('')}
              ${t ? `<polygon class="au" clip-path="url(#${id}u)" points="${area}"/><polygon class="ad" clip-path="url(#${id}d)" points="${area}"/>` : ''}
              ${o.target != null ? `<line class="tg" x1="0" x2="100" y1="${Y(o.target).toFixed(2)}" y2="${Y(o.target).toFixed(2)}"/>` : ''}
              ${t && b != null ? `<polyline class="bm" points="${pts(bm, X, Y)}"/>` : ''}
              ${t ? `<polyline class="me" points="${pts(me, X, Y)}"/>` : ''}
            </svg>
            ${yt.map((v) => `<span class="dsh-y" style="top:${Y(v).toFixed(2)}%">${pc(v, Math.abs(v * 100 - Math.round(v * 100)) > 0.01 ? 1 : 0)}</span>`).join('')}
            ${o.target != null ? `<span class="dsh-t" style="top:${Y(o.target).toFixed(2)}%">Mục tiêu ${pc(o.target, 0)}</span>` : ''}
            <i class="dsh-o" style="left:${X(t).toFixed(2)}%;top:${Y(now).toFixed(2)}%"></i>
            ${t ? lab(la, 'me', 'Bạn', now) + (lb == null ? '' : lab(lb, 'bm', 'Thị trường', b)) : '<span class="dsh-0">Đường tài sản bắt đầu vẽ sau khi bạn đóng phiên đầu tiên</span>'}
          </div>
          <div class="dsh-c"><b>Mức giảm từ đỉnh (drawdown)</b></div>
          <div class="dsh-pl dd">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              ${dt.map((v) => `<line class="${v ? 'g' : 'z'}" x1="0" x2="100" y1="${YD(v).toFixed(2)}" y2="${YD(v).toFixed(2)}"/>`).join('')}
              ${D.worst > EPS ? `<polygon class="ad" points="${areaD}"/><polyline class="dl" points="${pts(D.dd, X, YD)}"/>` : ''}
            </svg>
            ${dt.map((v) => `<span class="dsh-y" style="top:${YD(v).toFixed(2)}%">${v ? `−${nf(v * 100, Math.abs(v * 100 - Math.round(v * 100)) > 0.01 ? 1 : 0)}%` : '0%'}</span>`).join('')}
            ${D.worst > EPS ? `<i class="dsh-o dn" style="left:${X(D.at).toFixed(2)}%;top:${YD(D.worst).toFixed(2)}%"></i><span class="dsh-e dn" style="left:${X(D.at).toFixed(2)}%;top:${clamp(YD(D.worst), 14, 86).toFixed(2)}%"><span class="nm">sâu nhất </span><b>−${nf(D.worst * 100, 1)}%</b></span>` : ''}
          </div>
          <div class="dsh-x" aria-hidden="true">${Array.from({ length: N + 1 }, (_, i) => `<span${i > t ? ' class="nx"' : ''} style="left:${X(i).toFixed(2)}%">${i || 'Đầu'}</span>`).join('')}<em>phiên</em></div>
          <i class="dsh-v" hidden></i><div class="dsh-tip" role="status" hidden></div>
        </div>
        ${H}
      </div>
    </${T}>`;
  };
  G.dash.drawdown = drawdown;

  /* ---------- Xem từng phiên: di chuột, chạm, hoặc phím trái phải ---------- */
  function show(box, i) {
    let d; try { d = JSON.parse(box.dataset.dsh); } catch (e) { return; }
    i = clamp(i, 0, d.length - 1);
    const pl = box.querySelector('.dsh-pl'), v = box.querySelector('.dsh-v'), tip = box.querySelector('.dsh-tip'), q = d[i];
    const B = box.getBoundingClientRect(), R = pl.getBoundingClientRect(), x = R.left - B.left + (i / +box.dataset.n) * R.width;
    box.dataset.i = i; v.hidden = tip.hidden = false; v.style.left = `${x}px`;
    tip.textContent = '';
    const add = (tag, txt, c, to) => { const e = document.createElement(tag); e.textContent = txt; if (c) e.className = c; (to || tip).appendChild(e); return e; };
    add('small', q.n);
    for (const [k, val, n] of [['me', `${q.m} · ${q.r}`, 'bạn'], ['bm', q.b, 'thị trường'], ['dn', q.d, 'từ đỉnh']]) { if (!val) continue; const r = add('div', ''); add('i', '', k, r); add('b', val, '', r); add('span', n, '', r); }
    const w = tip.offsetWidth; tip.style.left = innerWidth <= 640 ? '0' : `${clamp(x + 12 + w > B.width ? x - w - 12 : x + 12, 0, Math.max(0, B.width - w))}px`;
  }
  const hide = (box) => { box.querySelector('.dsh-v').hidden = box.querySelector('.dsh-tip').hidden = true; };
  const boxOf = (ev) => (ev.target && ev.target.closest ? ev.target.closest('.dsh-l') : null);
  if (typeof document !== 'undefined' && document.addEventListener) {
    const at = (ev) => {
      const box = boxOf(ev); if (!box) return;
      const R = box.querySelector('.dsh-pl').getBoundingClientRect();
      show(box, Math.round(((ev.clientX - R.left) / R.width) * +box.dataset.n));
    };
    document.addEventListener('pointermove', at); document.addEventListener('pointerdown', at);
    document.addEventListener('pointerout', (ev) => { const box = boxOf(ev); if (box && ev.pointerType === 'mouse' && !box.contains(ev.relatedTarget)) hide(box); });
    document.addEventListener('focusout', (ev) => { const box = boxOf(ev); if (box) hide(box); });
    document.addEventListener('keydown', (ev) => {
      const box = boxOf(ev), k = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
      if (!box) return;
      if (ev.key === 'Escape') { hide(box); return; }
      if (!k) return;
      ev.preventDefault();
      const shown = !box.querySelector('.dsh-tip').hidden;
      show(box, shown ? +box.dataset.i + k : 1e9);
    });
  }
})();
