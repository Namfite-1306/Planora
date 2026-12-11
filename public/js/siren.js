/* Planora · siren.js · Chỉ báo rủi ro và độ khó (v1.5; tên cũ "còi báo động")
 * Chỉ báo chỉ nói HƯỚNG rủi ro (tăng / giảm / trung tính), không nói phiên nào hay sâu bao nhiêu.
 * Chỉ báo không đáng tin tuyệt đối: mỗi lượt chơi có hạt giống riêng, quyết định phiên nào chỉ báo đúng, trễ
 * (phản ứng với cú rơi đã qua), báo sai (ngược hướng) hay im lặng. Giá vẫn là giá lịch sử thật.
 *   Thường:      đúng 65%, muộn 20%, sai 15%, không im lặng
 *   Khủng hoảng: đúng 35%, muộn 25%, sai 20%, im lặng 20%; đồng hồ 45 giây; thêm hai lời đồn nhiễu mỗi phiên
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const MIX = { normal: [['true', 0.65], ['late', 0.2], ['false', 0.15]], crisis: [['true', 0.35], ['late', 0.25], ['false', 0.2], ['silent', 0.2]] };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dirOf = (r) => (r <= -0.04 ? 'up' : r >= 0.04 ? 'down' : 'flat');
  const OPP = { up: 'down', down: 'up', flat: 'up' };

  function signal(w, B, t) {
    t = t == null ? w.t : t;
    if (t >= B.length - 1) return null;
    const diff = w.diff === 'crisis' ? 'crisis' : 'normal';
    const r = rng((w.seed || 1) * 7919 + t * 104729)();
    let acc = 0, kind = 'true';
    for (const [k, p] of MIX[diff]) { acc += p; if (r < acc) { kind = k; break; } }
    const rn = B[t + 1] / B[t] - 1, rp = t ? B[t] / B[t - 1] - 1 : 0, truth = dirOf(rn);
    const dir = kind === 'true' ? truth : kind === 'late' ? dirOf(rp) : kind === 'false' ? OPP[truth] : null;
    return { kind, dir, truth, rn };
  }
  const TXT = {
    up: ['Chỉ báo rủi ro: TĂNG', 'Các tín hiệu xấu đang dồn lại. Chỉ báo không cho biết điều chỉnh đến lúc nào, sâu bao nhiêu, và có thể phát tín hiệu sai.'],
    down: ['Chỉ báo rủi ro: GIẢM', 'Áp lực bán có dấu hiệu hạ nhiệt. Cũng có thể chỉ là một nhịp hồi kỹ thuật.'],
    flat: ['Chỉ báo rủi ro: TRUNG TÍNH', 'Các chỉ báo thành phần trái chiều nhau. Thị trường có thể đi theo bất cứ hướng nào.'],
    none: ['Chỉ báo rủi ro: KHÔNG CÓ TÍN HIỆU', 'Mô hình không phát tín hiệu phiên này. Không có tín hiệu không có nghĩa là an toàn.'],
  };
  function box(sig, h) {
    if (!sig) return '';
    const k = sig.dir || 'none', [t, d] = TXT[k];
    return `<div class="siren s-${k}" role="status"><i aria-hidden="true"></i><div><b>${h.esc(t)}</b><small>${h.esc(d)}</small></div></div>`;
  }
  function judge(sig) {
    if (!sig) return null;
    const pc = `${sig.rn > 0 ? '+' : sig.rn < 0 ? '−' : ''}${Math.abs(sig.rn * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
    if (!sig.dir) return { cls: 'rumor', tag: 'Không tín hiệu', text: `Chỉ báo không phát tín hiệu, chỉ số tham chiếu đi ${pc}.` };
    if (sig.dir === sig.truth) return { cls: 'ok', tag: 'Tín hiệu đúng', text: `Chỉ số tham chiếu đi ${pc}.` };
    if (sig.kind === 'late') return { cls: 'rumor', tag: 'Tín hiệu trễ', text: `Chỉ báo phản ánh biến động đã qua, còn phiên này chỉ số tham chiếu đi ${pc}.` };
    return { cls: 'rumor', tag: 'Tín hiệu sai', text: `Chỉ số tham chiếu đi ${pc}, ngược với chỉ báo.` };
  }
  const POOL = {
    us: [['TR', 'Nghe nói một quỹ lớn ở Connecticut sắp sập, ngày mai họ phải bán tháo hết.'], ['GT', 'Ông anh tôi làm ở Fed bảo tuần này sẽ có tin cực tốt.'], ['NB', 'Có tin đồn Warren Buffett đang gom thêm cổ phiếu ngân hàng.'], ['TR', 'Biểu đồ đã thành mẫu hình đáy kép, chắc chắn tăng.'], ['GT', 'Nhóm đầu tư của tôi đang chuyển hết sang vàng, ai chậm là thiệt.'], ['NB', 'Một ngân hàng châu Á đang đàm phán mua lại cả phố Wall.'], ['TR', 'Thứ Hai tới sẽ đóng cửa sàn để chống bán tháo.'], ['GT', 'Đợt này còn tệ hơn năm 1929, bán hết đi.']],
    vn: [['CH', 'Nghe nói có quỹ ngoại sắp gom mạnh, chuẩn bị tăng trần.'], ['DD', 'Biểu đồ VN-Index đã thủng đáy, về 500 điểm là chắc.'], ['DN', 'Người quen ở ngân hàng bảo sắp có gói cứu trợ chứng khoán.'], ['CH', 'Cổ phiếu cảng biển sẽ còn tăng mười phiên trần.'], ['DD', 'Sắp tạm ngừng giao dịch vài phiên để chống bán tháo.'], ['DN', 'Vàng sắp lên 60 triệu một lượng, mua ngay kẻo lỡ.'], ['CH', 'Đội lái đang kéo thép, bám theo là ăn.'], ['DD', 'Khối ngoại sẽ rút hết vốn khỏi Việt Nam trong tuần này.']],
    vn24: [['CH', 'Nghe nói có quỹ ngoại sắp gom mạnh, chuẩn bị tăng trần.'], ['DD', 'Biểu đồ đã thủng hỗ trợ, VN-Index về 900 điểm là chắc.'], ['DN', 'Người quen ở ngân hàng bảo sắp có gói hỗ trợ chứng khoán.'], ['CH', 'Đội lái đang kéo bất động sản, bám theo là ăn.'], ['DD', 'Sắp thu hẹp biên độ giao dịch xuống 3% để chặn bán tháo.'], ['DN', 'Vàng miếng sắp lên 150 triệu một lượng, mua ngay kẻo lỡ.'], ['CH', 'Tuần sau khối ngoại mua ròng nghìn tỷ, tin nội bộ.'], ['DD', 'Sắp có thông báo hoãn giao dịch để chống bán tháo.']],
  };
  function noise(w, t, market) {
    if (w.diff !== 'crisis') return [];
    const P = POOL[market] || POOL.vn, r = rng((w.seed || 1) * 31 + t * 977 + 5), out = [], used = {};
    while (out.length < 2) { const i = Math.floor(r() * P.length); if (!used[i]) { used[i] = 1; out.push(P[i]); } }
    return out;
  }
  // Xáo thứ tự lời đồn ổn định theo hạt giống, để lời đồn nhiễu không luôn nằm cuối
  function shuffle(w, t, arr) {
    const r = rng((w.seed || 1) * 13 + t * 31 + 9), a = arr.slice();
    if (w.diff !== 'crisis') return a;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const newSeed = () => 1 + Math.floor(Math.random() * 2147483000);
  const DIFF = { normal: { name: 'Thường', desc: 'Chỉ báo rủi ro phát tín hiệu mọi phiên, đúng khoảng 65% số phiên, có lúc trễ hoặc sai.' }, crisis: { name: 'Khủng hoảng', desc: 'Chỉ báo đúng khoảng 35% số phiên, có phiên không phát tín hiệu; đồng hồ 45 giây; thêm lời đồn nhiễu.' } };
  function diffPick(store, h) {
    const cur = store.settings && store.settings.diff === 'crisis' ? 'crisis' : 'normal';
    return `<div class="dpick"><h3>Độ khó</h3><div class="chips">${Object.entries(DIFF).map(([k, v]) => `<button class="chip" aria-pressed="${cur === k}" data-act="setting" data-k="diff" data-v="${k}">${v.name}</button>`).join('')}</div><p class="small muted">${h.esc(DIFF[cur].desc)}</p></div>`;
  }
  G.siren = { signal, box, judge, noise, shuffle, newSeed, diffPick, DIFF, dirOf };
})();
