/* Planora · profile.js · Bảng phân tích hành vi và khẩu vị rủi ro cuối mỗi chương (v1.13)
 * Mỗi lần đóng phiên, màn chơi ghi một bản ghi hành vi bằng G.profile.rec(o):
 *   risk  tỷ trọng tài sản rủi ro (cổ phiếu, kể cả bán khống) trên vốn, sau lệnh
 *   top   tỷ trọng của tài sản lớn nhất · lev  tổng vị thế / vốn · n  số lệnh trong phiên
 *   mk    biến động của chỉ số tham chiếu ở giai đoạn ngay trước phiên · buyR / sellR  phần vốn mua / bán tài sản rủi ro
 * G.profile.type(list) → 'tt' | 'cb' | 'mh' (thận trọng / cân bằng / mạo hiểm)
 * G.profile.html(list, h, opt) → khối HTML: nhãn khẩu vị, bốn thước đo, phản ứng khi thị trường giảm, lời khuyên.
 * Đây là thước đo hành vi trong trò chơi, không phải đánh giá khẩu vị rủi ro theo chuẩn của công ty chứng khoán.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc0 = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r3 = (x) => Math.round(num(x) * 1000) / 1000;

  function rec(o) { return { risk: r3(o.risk), top: r3(o.top), lev: r3(o.lev || 1), n: Math.round(num(o.n)), mk: r3(o.mk), buyR: r3(o.buyR), sellR: r3(o.sellR), sh: o.short ? 1 : 0 }; }

  function score(list) {
    const L = (Array.isArray(list) ? list : []).filter((x) => x && typeof x === 'object');
    if (!L.length) return null;
    const avg = (k) => L.reduce((s, x) => s + num(x[k]), 0) / L.length;
    const risk = clamp(avg('risk') / 0.9, 0, 1), top = clamp((avg('top') - 0.1) / 0.5, 0, 1);
    const lev = clamp((Math.max(...L.map((x) => num(x.lev, 1))) - 1) / 1.5, 0, 1), freq = clamp(avg('n') / 3, 0, 1);
    const drops = L.filter((x) => num(x.mk) <= -0.05);
    const net = drops.reduce((s, x) => s + num(x.buyR) - num(x.sellR), 0);
    const react = !drops.length ? 'none' : net > 0.05 ? 'buy' : net < -0.05 ? 'sell' : 'hold';
    const shorted = L.some((x) => x.sh);
    let total = 0.45 * risk + 0.2 * top + 0.2 * lev + 0.15 * freq + (shorted ? 0.08 : 0) + (react === 'sell' ? 0.04 : 0);
    total = clamp(total, 0, 1);
    return { risk, top, lev, freq, react, drops: drops.length, shorted, total, type: total < 0.35 ? 'tt' : total < 0.62 ? 'cb' : 'mh', n: L.length };
  }
  const TYPES = {
    tt: ['Thận trọng', '#3ccf7a', 'Bạn ưu tiên giữ vốn: ít tiền đặt vào tài sản rủi ro, phân tán và ít giao dịch. Cách này giúp sống sót qua khủng hoảng, nhưng có thể bỏ lỡ những đợt hồi phục mạnh.', 'Thử đặt ra một tỷ lệ cổ phiếu tối thiểu và giữ kỷ luật mua thêm khi giá đã giảm sâu.'],
    cb: ['Cân bằng', '#7fe0e0', 'Bạn chia tiền giữa tài sản rủi ro và trú ẩn, chấp nhận dao động vừa phải để đổi lấy lợi nhuận. Đây là khẩu vị phổ biến của nhà đầu tư dài hạn.', 'Giữ tỷ trọng mục tiêu và tái cân bằng định kỳ thay vì chạy theo tin tức.'],
    mh: ['Mạo hiểm', '#ff7866', 'Bạn dồn nhiều tiền vào tài sản rủi ro, tập trung vào ít mã, dùng đòn bẩy hoặc giao dịch dày. Lãi có thể lớn, nhưng một cú sốc là đủ xoá nhiều phiên công sức.', 'Đặt trước mức lỗ tối đa chấp nhận được và giới hạn tỷ trọng mỗi mã trước khi vào lệnh.'],
  };
  const REACT = {
    buy: ['Mua thêm khi thị trường giảm', 'Bạn tranh thủ giá rẻ khi người khác sợ. Đúng khi doanh nghiệp còn khỏe, sai khi đang "bắt dao rơi".'],
    sell: ['Bán ra khi thị trường giảm', 'Bạn cắt giảm rủi ro khi giá đi xuống. Bảo vệ được vốn, nhưng dễ bán đúng đáy nếu thị trường hồi nhanh.'],
    hold: ['Đứng yên khi thị trường giảm', 'Bạn không phản ứng theo cảm xúc. Kỷ luật này giúp tránh bán đáy, miễn là danh mục ban đầu hợp lý.'],
    none: ['Chưa gặp đợt giảm mạnh', 'Trong các phiên bạn chơi, thị trường chưa có giai đoạn giảm từ 5% trở lên.'],
  };
  function type(list) { const s = score(list); return s ? s.type : null; }
  function html(list, h, opt = {}) {
    const s = score(list); if (!s) return '';
    const e = h && h.esc ? h.esc : esc0, [nm, c, tx, tip] = TYPES[s.type], [rt, rx] = REACT[s.react];
    const bar = (lab, v, hint) => `<li><span>${e(lab)}</span><i aria-hidden="true"><b style="width:${Math.round(v * 100)}%"></b></i><em>${e(hint)}</em></li>`;
    const lv = (v) => (v < 0.34 ? 'thấp' : v < 0.67 ? 'vừa' : 'cao');
    return `<section class="prof" style="--pc:${c}" aria-label="Phân tích hành vi">
      <header><small>Phân tích hành vi của bạn</small><b>Khẩu vị rủi ro: ${e(nm)}</b></header>
      <div class="pf-gauge" role="meter" aria-label="Điểm khẩu vị rủi ro" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.total * 100)}"><i style="left:${(s.total * 100).toFixed(0)}%"></i><span>Thận trọng</span><span>Cân bằng</span><span>Mạo hiểm</span></div>
      <p>${e(tx)}</p>
      <ul class="pf-bars">
        ${bar('Tỷ trọng tài sản rủi ro', s.risk, lv(s.risk))}
        ${bar('Mức tập trung vào một mã', s.top, lv(s.top))}
        ${opt.lev ? bar('Dùng đòn bẩy', s.lev, lv(s.lev)) : ''}
        ${bar('Tần suất giao dịch', s.freq, lv(s.freq))}
      </ul>
      <p class="pf-r"><b>${e(rt)}.</b> ${e(rx)}${s.shorted ? ' Bạn đã dùng bán khống: đặt cược giá giảm là một công cụ rủi ro cao.' : ''}</p>
      <p class="small pf-tip">Gợi ý cho lần sau: ${e(tip)}</p>
      <small class="muted">Phân tích dựa trên ${nf(s.n)} phiên bạn vừa chơi, chỉ phản ánh hành vi trong trò chơi.</small>
    </section>`;
  }
  G.profile = { rec, score, type, html, TYPES };
})();
