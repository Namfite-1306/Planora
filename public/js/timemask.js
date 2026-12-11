/* Planora · timemask.js · Giấu ngày thật trong lúc chơi (v1.7)
 * Người chơi không được biết mình đang ở thời kỳ nào cho tới màn kết quả.
 * G.timemask(startDate) trả về:
 *   mask(text)     đổi ngày, tháng, năm thật thành thời gian tương đối tính từ phiên đầu:
 *                  "12/9/2008" → "ngày 12, tháng thứ 15", "6/2007" → "trước khi vào màn", "năm 2008" → "năm thứ 2"
 *   maskHtml(html) như mask nhưng chỉ sửa phần chữ, không đụng vào thẻ và thuộc tính HTML
 * Tháng 1 là tháng của phiên đầu tiên. Năm chỉ bị đổi khi nằm trong khoảng 3 năm quanh màn chơi,
 * để các mốc lịch sử xa (1929, thập niên 1930) vẫn giữ nguyên.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  G.timemask = function (start) {
    // start: 'd/m/yyyy' hoặc 'yyyy-mm-dd'
    let y0, m0;
    if (/^\d{4}-/.test(start)) { const [y, m] = start.split('-').map(Number); y0 = y; m0 = m; } else { const [, m, y] = start.split('/').map(Number); y0 = y; m0 = m; }
    const near = (y) => y >= y0 - 3 && y <= y0 + 3;
    const mi = (m, y) => (y - y0) * 12 + (m - m0) + 1;
    const month = (m, y) => { const k = mi(m, y); return k >= 1 ? `tháng thứ ${k}` : 'trước khi vào màn'; };
    const year = (y) => (y >= y0 ? `năm thứ ${y - y0 + 1}` : y0 - y === 1 ? 'năm trước đó' : `${y0 - y} năm trước đó`);
    function mask(s) {
      if (s == null) return s;
      return String(s)
        // ngày đầy đủ: (ngày) d/m/yyyy
        .replace(/(?:ngày\s+)?\b(\d{1,2})\/(\d{1,2})\/((?:19|20)\d\d)\b/g, (all, d, m, y) => (near(+y) ? (mi(+m, +y) >= 1 ? `ngày ${+d}, tháng thứ ${mi(+m, +y)}` : 'trước khi vào màn') : all))
        // tháng/năm: (tháng) m/yyyy
        .replace(/(?:tháng\s+)?\b(\d{1,2})\/((?:19|20)\d\d)\b/g, (all, m, y) => (near(+y) ? month(+m, +y) : all))
        // năm đứng riêng: (năm) yyyy
        .replace(/(?:năm\s+)?\b((?:19|20)\d\d)\b/g, (all, y) => (near(+y) ? year(+y) : all));
    }
    function maskHtml(html) { return String(html).split(/(<[^>]*>)/).map((p) => (p.charAt(0) === '<' ? p : mask(p))).join(''); }
    return { mask, maskHtml, monthIndex: mi };
  };
})();

/* v1.7 · Đường giá nhỏ cạnh mỗi tài sản: diễn biến từ phiên đầu tới phiên hiện tại */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  G.miniSpark = function (series, label) {
    const s = series.filter((v) => typeof v === 'number' && isFinite(v) && v > 0);
    if (s.length < 2) return '<span class="mspk none" aria-hidden="true">phiên đầu</span>';
    const w = 84, h = 26, mn = Math.min(...s), mx = Math.max(...s), sx = w / (s.length - 1);
    const pts = s.map((v, i) => `${(i * sx).toFixed(1)},${(h - 3 - ((v - mn) / (mx - mn || 1)) * (h - 6)).toFixed(1)}`).join(' ');
    const ch = s[s.length - 1] / s[0] - 1, cl = ch > 0.0005 ? 'up' : ch < -0.0005 ? 'down' : '';
    const pc = `${ch > 0 ? '+' : ch < 0 ? '−' : ''}${Math.abs(ch * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
    const last = pts.split(' ').pop().split(',');
    return `<span class="mspk ${cl}" role="img" aria-label="${label ? label + ': ' : ''}${pc} từ đầu màn"><svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.8" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="2.4" fill="currentColor"/></svg><small>${pc} từ đầu màn</small></span>`;
  };
})();
