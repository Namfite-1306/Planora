/* Planora · comic.js · lớp truyện tranh đêm cho các màn chơi (v1.9)
 * Trang chính giữ nguyên. Trong màn chơi:
 *   pop(o)          thông báo là một khung truyện trượt vào (khớp lệnh, hết giờ, gọi ký quỹ, lãi, rơi mạnh)
 *   after(lv, M)    gọi khi vừa đóng một phiên; nếu phiên đó có biến cố lớn thì mở cut scene, không thì hiện popup kết quả
 *   replay(lv)      xem lại cut scene của màn đang chơi
 *   burst(text, c)  chữ hiệu ứng trong bóng nổ răng cưa, dùng cho màn mở phiên
 * Cut scene gồm vài khung tranh rồi một trang tóm tắt dễ hiểu. Ngày được giấu bằng timemask, tên riêng qua anon,
 * nên cut scene không làm lộ thời kỳ trước màn kết quả. Biến động giá trong trang tóm tắt tính từ dữ liệu thật của màn.
 * Tranh vẽ bằng SVG theo cùng ngữ pháp với ảnh bìa: bóng người viền sáng teal, nét neon mảnh, màu nhấn của từng màn.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v) * 100, 1)}%`;
  const reduced = () => document.documentElement.classList.contains('reduced') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s) => document.querySelector(s);
  const TEAL = '#7fe0e0', SIL = '#050e17', RIM = 'stroke="#7fe0e0" stroke-opacity=".55" stroke-width="1.2"';
  const RED = '#ff5a47', GREEN = '#3ccf7a';

  /* ---------- Bóng nổ: vòng sao răng cưa không đều, vẽ bằng nét neon ---------- */
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const star = (k = 1) => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? 0.6 + rnd() * 0.14 : 0.94 + rnd() * 0.06) * k; return `${(50 + 48 * r * Math.cos(a)).toFixed(1)},${(40 + 38 * r * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const STAR = star(), STAR2 = star(0.82);
  const burst = (t, c = TEAL, s = '', fs = '', pos = '') => `<span class="cm-sfx" style="--sc:${c};${s ? `--s:${s};` : ''}${fs ? `--fs:${fs};` : ''}${pos}" aria-hidden="true"><svg viewBox="0 0 100 80" preserveAspectRatio="none"><polygon points="${STAR}"/><polygon points="${STAR2}"/></svg><b>${esc(t)}</b></span>`;

  /* ---------- Bóng người lữ khách: mũ phớt, áo khoác dài, cầm vali. Viền sáng chỉ ở mép ngoài. ---------- */
  const MAN = '<path d="M-17 -112 Q0 -117 17 -112 Q0 -107 -17 -112Z"/><path d="M-10 -113 L-9 -124 Q-4 -127 0 -124 Q4 -127 9 -124 L10 -113Z"/><path d="M-7 -112 Q-8 -100 -4 -97 V-93 H4 V-97 Q8 -100 7 -112Z"/><path d="M-5 -94 C-12 -93 -19 -91 -21 -86 L-22 -56 L-26 -20 Q-14 -17 -2 -19 L0 -26 L2 -19 Q14 -17 26 -21 L21 -56 L21 -86 C19 -91 12 -93 5 -94Z"/><path d="M-21 -84 Q-28 -70 -27 -52 L-26 -45 Q-22 -44 -22 -49 L-21 -62Z"/><path d="M21 -84 Q28 -70 28 -52 L29 -41 L25 -40 L23 -55Z"/><path d="M-9 -20 L-10 -3 L-17 0 H-5 L-4 -20Z"/><path d="M3 -20 L4 0 H13 L10 -3 L9 -20Z"/><rect x="18" y="-38" width="26" height="19" rx="2"/><path d="M26 -38 V-42 H36 V-38 H34 V-40 H28 V-38Z"/>';
  // vẽ bóng hai lần: lớp dưới là nét sáng dày hơn, lớp trên tô tối, nên nét chỉ lộ ra ở mép ngoài
  const rim = (shape, col = TEAL, w = 2.6) => `<g fill="${col}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" opacity=".9" filter="url(#cm-glow)">${shape}</g><g fill="${SIL}">${shape}</g>`;
  const man = (x, y, s = 1, col = TEAL) => `<g transform="translate(${x} ${y}) scale(${s})">${rim(MAN, col)}<g fill="none" stroke="${col}" stroke-opacity=".2" stroke-width="1"><path d="M-6 -93 L0 -85 L6 -93"/></g></g>`;

  /* ---------- Bộ phận dùng chung của tranh ---------- */
  const sky = (w = 400) => `<rect width="${w}" height="260" fill="url(#cm-sky)"/><rect width="${w}" height="260" fill="url(#cm-horizon)"/><rect width="${w}" height="260" fill="url(#cm-scr)" opacity=".45"/>`;
  const rays = (cx, cy, col, n = 26) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, b = ((i + 0.4) / n) * 6.283; return `<path d="M${cx} ${cy} L${(cx + 600 * Math.cos(a)).toFixed(0)} ${(cy + 600 * Math.sin(a)).toFixed(0)} L${(cx + 600 * Math.cos(b)).toFixed(0)} ${(cy + 600 * Math.sin(b)).toFixed(0)}Z" fill="${col}"/>`; }).join('');
  const svg = (inner, fit = 'slice', w = 400) => `<svg class="cm-ill${fit === 'meet' ? ' meet' : ''}" viewBox="0 0 ${w} 260" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${inner}</svg>`;
  // bảng điện: mỗi dòng [tên, giá trị, màu]; màu mặc định là đỏ
  const rows = (list, y0 = 30, h = 42) => `<rect width="400" height="260" fill="#071420"/><rect x="20" y="${y0 - 14}" width="360" height="${list.length * h + 14}" rx="4" fill="rgba(5,14,23,.92)" stroke="#7fe0e0" stroke-opacity=".5"/>` +
    list.map(([a, b, c], i) => `<rect x="30" y="${y0 - 6 + i * h}" width="340" height="${h - 6}" fill="${i % 2 ? 'rgba(22,50,70,.55)' : 'rgba(15,34,50,.55)'}"/><text x="42" y="${y0 + 15 + i * h}" font-family="IBM Plex Mono" font-weight="600" font-size="17" fill="#eaf6f4">${esc(a)}</text><text x="358" y="${y0 + 15 + i * h}" text-anchor="end" font-family="IBM Plex Mono" font-weight="700" font-size="17" fill="${c || RED}" filter="url(#cm-glow)">${esc(b)}</text>`).join('');
  const move = (g, id, t) => { const s = g && g.PX && g.PX[id]; return s && s[t - 1] > 0 && s[t] != null ? s[t] / s[t - 1] - 1 : null; };
  const arrow = (d) => (d == null ? '—' : `${d >= 0 ? '▲' : '▼'} ${nf(Math.abs(d) * 100, 1)}%`);

  const ART = {
    /* ---- màn I ---- */
    bankNight: () => svg(`${sky()}<rect width="400" height="260" fill="url(#cm-rain)"/>
      <circle cx="306" cy="74" r="15" fill="#dff6f4" opacity=".9" filter="url(#cm-glow)"/><circle cx="306" cy="74" r="40" fill="url(#cm-core)" opacity=".22"/>
      <path d="M104 232 V122 L200 84 L296 122 V232Z" fill="#081521" ${RIM}/><path d="M110 122 H290 M110 130 H290" stroke="#7fe0e0" stroke-opacity=".4"/>
      <circle cx="200" cy="108" r="10" fill="#050e17" stroke="var(--lv,#e39a4f)" stroke-width="1.6"/><path d="M200 108 V101 M200 108 L205 111" stroke="var(--lv,#e39a4f)" stroke-width="1.4"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${126 + i * 34}" y="136" width="14" height="94" fill="var(--lv,#e39a4f)" opacity="${[0.18, 0.55, 0.18, 0.4, 0.18][i]}" filter="url(#cm-glow)"/>`).join('')}
      ${[118, 152, 186, 220, 254, 288].map((x) => `<rect x="${x}" y="134" width="8" height="98" fill="#0b1c2b" ${RIM}/>`).join('')}
      <path d="M92 234 H308 M84 242 H316" stroke="#7fe0e0" stroke-opacity=".4" stroke-width="2"/><rect y="244" width="400" height="16" fill="#050e17"/>
      <ellipse cx="200" cy="248" rx="70" ry="6" fill="url(#cm-lamp)"/>`),
    noBuyer: () => svg(`<rect width="400" height="260" fill="#071420"/><rect width="400" height="260" fill="url(#cm-scr)" opacity=".4"/>
      <rect x="150" y="40" width="100" height="174" fill="url(#cm-core)" opacity=".7"/><rect x="150" y="40" width="100" height="174" fill="none" stroke="#7fe0e0" stroke-opacity=".7"/>
      <path d="M150 214 L60 260 H340 L250 214Z" fill="#7fe0e0" opacity=".08"/><path d="M190 214 L176 260 H224 L210 214Z" fill="#020609" opacity=".8"/>
      ${man(200, 212, 0.95)}
      <rect x="0" y="214" width="400" height="46" fill="#050e17" opacity=".6"/><path d="M0 214 H150 M250 214 H400" stroke="#7fe0e0" stroke-opacity=".35"/>`),
    tower: () => svg(`<rect width="800" height="260" fill="#0a1019"/>${rays(400, 10, 'rgba(255,90,71,.08)', 34)}<rect width="800" height="260" fill="url(#cm-scr)" opacity=".4"/>
      <g transform="translate(400 120)" opacity=".5"><circle r="150" fill="none" stroke="#7fe0e0" stroke-opacity=".3" stroke-width="1.5"/><circle r="118" fill="none" stroke="#7fe0e0" stroke-opacity=".12"/>${['XII', 'III', 'IX'].map((n, i) => `<text x="${[0, 132, -132][i]}" y="${[-126, 8, 8][i]}" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="300" font-size="20" fill="#bff4f2">${n}</text>`).join('')}</g>
      ${[[20, 120, 34, 140], [60, 160, 30, 100], [96, 100, 40, 160], [142, 150, 30, 110], [180, 130, 36, 130], [586, 140, 36, 120], [628, 110, 40, 150], [674, 160, 30, 100], [710, 120, 38, 140], [754, 150, 34, 110]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#07131e" ${RIM}/>${Array.from({ length: Math.floor(h / 18) }, (_, j) => `<rect x="${x + 6}" y="${y + 10 + j * 18}" width="${w - 12}" height="2" fill="#7fe0e0" opacity=".25"/>`).join('')}`).join('')}
      <ellipse cx="400" cy="254" rx="220" ry="34" fill="url(#cm-redglow)"/>
      <g transform="rotate(9 400 260)"><path d="M400 14 V44" stroke="#ff5a47" stroke-width="4"/><rect x="350" y="44" width="100" height="216" fill="#3a0f0e" stroke="#ff5a47" stroke-width="2.2"/>
        ${Array.from({ length: 8 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${360 + c * 22}" y="${84 + r * 20}" width="14" height="9" fill="#ff9a80" opacity="${(r + c) % 3 ? 0.12 : 0.7}"/>`).join('')).join('')}
        <rect x="346" y="54" width="108" height="20" fill="#050e17" stroke="#ff5a47"/><text x="400" y="69" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="12" fill="#ff5a47">NGÂN HÀNG D</text>
        <path d="M404 74 L390 116 L414 150 L394 196 L416 260" fill="none" stroke="#ff5a47" stroke-width="8" opacity=".45" filter="url(#cm-soft)"/><path d="M404 74 L390 116 L414 150 L394 196 L416 260" fill="none" stroke="#fff" stroke-width="2.2"/></g>
      <rect y="248" width="800" height="12" fill="#050e17"/>`, 'slice', 800),
    board1: (g, t) => svg(rows([['CHỈ SỐ', arrow(move(g, 'spx', t))], ['NGÂN HÀNG A', arrow(move(g, 'jpm', t))], ['NH ĐẦU TƯ B', arrow(move(g, 'gs', t))], ['BẢO HIỂM C', arrow(move(g, 'aig', t))], ['VÀNG', arrow(move(g, 'gold', t)), (move(g, 'gold', t) || 0) >= 0 ? GREEN : RED]]), 'meet'),
    rating: () => svg(`<rect width="400" height="260" fill="#0c1520"/><ellipse cx="200" cy="120" rx="190" ry="120" fill="url(#cm-lamp)"/>
      <g transform="rotate(-3 200 120)"><rect x="96" y="14" width="208" height="214" fill="#eaf6f4"/><rect x="96" y="14" width="208" height="214" fill="url(#cm-scr)" opacity=".6"/>
        <text x="200" y="44" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="13" fill="#172a3a">XẾP HẠNG TÍN NHIỆM · C</text>
        ${[62, 74, 86].map((y) => `<path d="M116 ${y} H284" stroke="#9fb6c3" stroke-width="3"/>`).join('')}
        <text x="200" y="150" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="200" font-size="54" fill="#172a3a">AA−</text><path d="M140 120 L262 152" stroke="#ff5a47" stroke-width="5"/></g>
      <g transform="rotate(-12 300 210)"><rect x="236" y="188" width="128" height="40" fill="rgba(255,90,71,.08)" stroke="#ff5a47" stroke-width="3"/><text x="300" y="215" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="18" fill="#ff5a47">HẠ BẬC</text></g>`, 'meet'),

    /* ---- màn II ---- */
    tv: () => svg(`<rect width="400" height="260" fill="#050c14"/><ellipse cx="200" cy="110" rx="170" ry="100" fill="var(--lv,#5ee0a0)" opacity=".08" filter="url(#cm-soft)"/>
      <rect x="92" y="34" width="216" height="134" rx="8" fill="#081521" stroke="var(--lv,#5ee0a0)" stroke-opacity=".7"/><rect x="104" y="44" width="192" height="108" fill="#10283a"/>
      <circle cx="200" cy="88" r="22" fill="none" stroke="#ff5a47" stroke-width="2" filter="url(#cm-glow)"/>${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return `<path d="M${(200 + Math.cos(a) * 22).toFixed(1)} ${(88 + Math.sin(a) * 22).toFixed(1)} L${(200 + Math.cos(a) * 30).toFixed(1)} ${(88 + Math.sin(a) * 30).toFixed(1)}" stroke="#ff5a47" stroke-width="2"/><circle cx="${(200 + Math.cos(a) * 31).toFixed(1)}" cy="${(88 + Math.sin(a) * 31).toFixed(1)}" r="2.4" fill="#ff5a47"/>`; }).join('')}
      <rect x="104" y="126" width="192" height="26" fill="#ff5a47"/><text x="200" y="144" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="13" fill="#fff">CA NHIỄM MỚI</text>
      <path d="M176 168 V180 H224 V168" fill="none" stroke="var(--lv,#5ee0a0)" stroke-opacity=".45" stroke-width="2"/>
      <rect x="70" y="222" width="260" height="40" rx="10" fill="#0a1a28" stroke="var(--lv,#5ee0a0)" stroke-opacity=".25"/>
      ${[[158, 1], [246, 0.92]].map(([x, k]) => `<g transform="translate(${x} 262) scale(${k})">${rim('<path d="M-38 0 C-38 -30 -26 -44 -10 -46 V-52 C-18 -56 -18 -80 0 -82 C18 -80 18 -56 10 -52 V-46 C26 -44 38 -30 38 0Z"/>', '#5ee0a0', 2.4)}</g>`).join('')}`, 'meet'),
    board2: () => svg(rows([['CHỈ SỐ', '▼ HƠN 6%'], ['DU LỊCH', '▼▼▼'], ['THÉP', '▼▼▼'], ['BÁN LẺ', '▼▼▼'], ['NGÂN HÀNG', '▼▼']]), 'meet'),
    globe: () => svg(`${sky()}<circle cx="200" cy="140" r="96" fill="#081a28" stroke="#7fe0e0" stroke-opacity=".6" stroke-width="1.5"/>
      ${[-60, -30, 0, 30, 60].map((d) => `<ellipse cx="200" cy="140" rx="${(96 * Math.cos((d * Math.PI) / 180)).toFixed(0)}" ry="96" fill="none" stroke="#7fe0e0" stroke-opacity=".18"/><path d="M${(200 - 96 * Math.cos((d * Math.PI) / 180)).toFixed(0)} ${(140 + 96 * Math.sin((d * Math.PI) / 180)).toFixed(0)} H${(200 + 96 * Math.cos((d * Math.PI) / 180)).toFixed(0)}" stroke="#7fe0e0" stroke-opacity=".18"/>`).join('')}
      ${[[160, 100, 8], [236, 112, 11], [210, 160, 7], [150, 170, 6], [262, 158, 9], [190, 76, 5], [130, 132, 5], [240, 196, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="url(#cm-redglow)"/><circle cx="${x}" cy="${y}" r="${r / 2.4}" fill="#ff5a47"/>`).join('')}`, 'meet'),
    dial: () => svg(`<rect width="400" height="260" fill="#071420"/><rect width="400" height="260" fill="url(#cm-scr)" opacity=".4"/>
      <path d="M80 200 A120 120 0 0 1 320 200" fill="none" stroke="#163246" stroke-width="12"/><path d="M80 200 A120 120 0 0 1 116 116" fill="none" stroke="var(--lv,#5ee0a0)" stroke-width="12" filter="url(#cm-glow)"/>
      ${Array.from({ length: 11 }, (_, i) => { const a = Math.PI + (i / 10) * Math.PI; return `<path d="M${(200 + Math.cos(a) * 104).toFixed(1)} ${(200 + Math.sin(a) * 104).toFixed(1)} L${(200 + Math.cos(a) * 94).toFixed(1)} ${(200 + Math.sin(a) * 94).toFixed(1)}" stroke="#7fe0e0" stroke-opacity=".6" stroke-width="2"/>`; }).join('')}
      <path d="M200 200 L100 176" stroke="#eaf6f4" stroke-width="5" stroke-linecap="round"/><circle cx="200" cy="200" r="11" fill="#050e17" stroke="var(--lv,#5ee0a0)" stroke-width="2"/>
      <text x="200" y="244" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="22" fill="#eaf6f4" letter-spacing="3">LÃI SUẤT ↓</text>`, 'meet'),
    street: () => svg(`${sky(800)}<circle cx="150" cy="52" r="16" fill="#dff6f4" filter="url(#cm-glow)"/><circle cx="150" cy="52" r="46" fill="url(#cm-core)" opacity=".18"/>
      <path d="M700 220 V34 H590 M700 52 L664 34 M604 34 V66 M598 66 h12 l-6 8z" fill="none" stroke="var(--lv,#5ee0a0)" stroke-opacity=".7" stroke-width="2"/>
      ${Array.from({ length: 10 }, (_, i) => { const x = 14 + i * 78, h = [132, 156, 124, 150, 168, 140, 128, 160, 136, 150][i], lit = i === 2 || i === 7; return `<rect x="${x}" y="${220 - h}" width="72" height="${h}" fill="#081521" ${RIM}/><rect x="${x + 12}" y="${234 - h}" width="22" height="16" fill="var(--lv,#5ee0a0)" opacity="${lit ? 0.7 : 0.1}" filter="url(#cm-glow)"/><rect x="${x + 40}" y="${234 - h}" width="20" height="16" fill="var(--lv,#5ee0a0)" opacity=".08"/><rect x="${x + 8}" y="150" width="56" height="${i === 5 ? 46 : 70}" fill="#0f2232" stroke="#7fe0e0" stroke-opacity=".35"/>${Array.from({ length: i === 5 ? 7 : 11 }, (_, j) => `<path d="M${x + 10} ${155 + j * 6} H${x + 62}" stroke="#7fe0e0" stroke-opacity=".22"/>`).join('')}`; }).join('')}
      <rect x="402" y="214" width="60" height="5" fill="var(--lv,#5ee0a0)" opacity=".8" filter="url(#cm-glow)"/><path d="M380 260 L404 220 H460 L484 260Z" fill="var(--lv,#5ee0a0)" opacity=".1"/>
      <path d="M340 118 V130 M370 118 V130" stroke="#7fe0e0" stroke-opacity=".5"/><g transform="rotate(-4 355 140)"><rect x="318" y="130" width="76" height="20" fill="#eaf6f4"/><text x="356" y="144" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="9.5" fill="#172a3a">TẠM ĐÓNG CỬA</text></g>
      <path d="M0 220 H800" stroke="#7fe0e0" stroke-opacity=".5"/><rect y="221" width="800" height="39" fill="#050e17"/>`, 'slice', 800),

    /* ---- màn III ---- */
    tariff: () => svg(`<rect width="400" height="260" fill="#0c1520"/><ellipse cx="200" cy="120" rx="190" ry="120" fill="var(--lv,#4fb0e0)" opacity=".1" filter="url(#cm-soft)"/>
      <g transform="rotate(-2 200 120)"><rect x="66" y="16" width="268" height="220" fill="#eaf6f4"/><rect x="66" y="16" width="268" height="220" fill="url(#cm-scr)" opacity=".6"/>
        <text x="200" y="46" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="15" fill="#172a3a" letter-spacing="2">THUẾ ĐỐI ỨNG</text><path d="M86 58 H314" stroke="#172a3a" stroke-width="2"/>
        ${[['MỌI NƯỚC', 34, '#829daa'], ['NƯỚC A', 78, '#829daa'], ['NƯỚC B', 104, '#829daa'], ['NƯỚC C', 122, '#829daa'], ['VIỆT NAM', 152, RED]].map(([n, w, c], i) => `<text x="86" y="${90 + i * 32}" font-family="IBM Plex Mono" font-weight="700" font-size="11" fill="#172a3a">${n}</text><rect x="160" y="${78 + i * 32}" width="${w}" height="16" fill="${c}"/>`).join('')}
        <text x="${160 + 34 + 6}" y="90" font-family="IBM Plex Mono" font-weight="700" font-size="10" fill="#4a5f6d">10%</text></g>`, 'meet'),
    board3: () => svg(rows([['CHỈ SỐ', '▼ GẦN 7%'], ['KHU CÔNG NGHIỆP', '▼▼▼'], ['XUẤT KHẨU', '▼▼▼'], ['THÉP', '▼▼'], ['NGÂN HÀNG', '▼▼']]), 'meet'),
    call: () => svg(`${sky()}<circle cx="200" cy="168" r="104" fill="#081a28" stroke="#7fe0e0" stroke-opacity=".6" stroke-width="1.5"/>
      ${[-50, -20, 10, 40].map((d) => `<ellipse cx="200" cy="168" rx="${(104 * Math.cos((d * Math.PI) / 180)).toFixed(0)}" ry="104" fill="none" stroke="#7fe0e0" stroke-opacity=".16"/>`).join('')}
      <path d="M118 140 C150 20 262 20 284 150" fill="none" stroke="var(--lv,#4fb0e0)" stroke-width="7" opacity=".35" filter="url(#cm-soft)"/>
      <path d="M118 140 C150 20 262 20 284 150" fill="none" stroke="var(--lv,#4fb0e0)" stroke-width="2.2" stroke-dasharray="6 6" filter="url(#cm-glow)"/>
      ${[[118, 140], [284, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="var(--lv,#4fb0e0)" stroke-opacity=".4"/><circle cx="${x}" cy="${y}" r="26" fill="none" stroke="var(--lv,#4fb0e0)" stroke-opacity=".18"/><circle cx="${x}" cy="${y}" r="5" fill="#eaf6f4" filter="url(#cm-glow)"/>`).join('')}
      <text x="200" y="250" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="13" fill="#eaf6f4" letter-spacing="3" opacity=".8">ĐANG KẾT NỐI…</text>`, 'meet'),
    usBoard: () => svg(rows([['MỸ · NGÀY 3', '▼ 4,8%'], ['MỸ · NGÀY 4', '▼ 6,0%'], ['MỸ · HAI PHIÊN', '▼ 10,5%']], 40, 52), 'meet'),
    storm: () => svg(`<rect width="800" height="260" fill="#060d16"/><rect width="800" height="260" fill="url(#cm-rain)"/>
      ${[[90, 30, 150, 34], [270, 18, 170, 40], [470, 26, 160, 36], [660, 16, 170, 42], [180, 56, 130, 26], [560, 58, 150, 28]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0d1824" stroke="#7fe0e0" stroke-opacity=".18"/>`).join('')}
      <path d="M520 30 L494 104 L518 106 L480 190" fill="none" stroke="var(--lv,#4fb0e0)" stroke-width="10" opacity=".45" filter="url(#cm-soft)"/><path d="M520 30 L494 104 L518 106 L480 190" fill="none" stroke="#f2fbff" stroke-width="2.6" filter="url(#cm-glow)"/>
      <path d="M150 196 H520 L500 226 H172Z" fill="#081521" ${RIM}/>
      ${Array.from({ length: 2 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${176 + c * 32}" y="${176 - r * 20}" width="30" height="18" fill="${(r + c) % 4 ? '#0b1c2b' : 'rgba(108,196,240,.28)'}" stroke="var(--lv,#4fb0e0)" stroke-opacity=".55"/>`).join('')).join('')}
      <rect x="470" y="150" width="34" height="46" fill="#0b1c2b" ${RIM}/><rect x="476" y="158" width="8" height="6" fill="var(--lv,#4fb0e0)" opacity=".7"/><rect x="490" y="158" width="8" height="6" fill="var(--lv,#4fb0e0)" opacity=".25"/>
      ${[600, 700].map((x) => `<path d="M${x} 226 V78 M${x + 36} 226 V78 M${x - 12} 78 H${x + 110} M${x} 100 H${x + 36} M${x} 140 L${x + 36} 100 M${x} 180 L${x + 36} 140 M${x + 70} 78 V112" fill="none" ${RIM} stroke-width="2"/><circle cx="${x + 18}" cy="72" r="3.5" fill="#ff5a47" filter="url(#cm-glow)"/>`).join('')}
      <rect y="226" width="800" height="34" fill="#050e17"/>${Array.from({ length: 3 }, (_, i) => `<path d="M0 ${236 + i * 8} ${Array.from({ length: 20 }, (_, k) => `q10 -5 20 0 t20 0`).join(' ')}" fill="none" stroke="#7fe0e0" stroke-opacity="${0.25 - i * 0.06}"/>`).join('')}`, 'slice', 800),
  };

  /* ---------- Kịch bản cut scene. at: số phiên vừa tới (w.t) khi phiên trước đóng cửa. ----------
   * k và cap viết bằng ngày thật d/m/yyyy rồi đi qua timemask, nên luôn khớp với cách giấu ngày của màn. */
  const CUTS = {
    wall: { at: 5, title: 'Biến cố · Ngân hàng D sụp đổ',
      frames: [
        { w: 3, art: 'bankNight', k: 'Cuối tuần 13–14 · 9/2008', cap: 'Lãnh đạo các ngân hàng lớn họp suốt cuối tuần ở ngân hàng trung ương để tìm người mua D.' },
        { w: 3, art: 'noBuyer', k: 'Chủ nhật, nửa đêm', cap: 'Hai bên mua tiềm năng lần lượt rút lui. Một ngân hàng thương mại lớn quay sang mua ngân hàng đầu tư khác.' },
        { w: 6, splash: 1, art: 'tower', k: 'Sáng thứ Hai · 15/9/2008', cap: 'Không có bảo lãnh của nhà nước, Ngân hàng đầu tư D nộp đơn phá sản.', sfx: ['SẬP!', RED, '220px', '52px'] },
        { w: 3, art: 'board1', k: 'Giờ mở cửa', cap: 'Bảng điện đỏ rực.', sfx: ['RẦM!', RED, '120px', '26px', 'right:2%;left:auto;top:2%;bottom:auto'] },
        { w: 3, art: 'rating', k: 'Tối 15/9/2008', cap: 'Tập đoàn bảo hiểm C bị hạ bậc tín nhiệm.' },
      ],
      what: 'Ngân hàng đầu tư D phá sản với khoảng 639 tỷ USD tài sản, vụ phá sản lớn nhất lịch sử nước này. Nhà nước không bơm tiền để cứu.',
      you: ['Ai còn giữ cổ phiếu D gần như mất trắng khoản đó.', 'Thị trường hoảng hơn: lệnh lớn làm giá lệch mạnh hơn bình thường.'],
      watch: 'C phải ký quỹ thêm hàng chục tỷ USD cho các hợp đồng bảo hiểm rủi ro tín dụng đã bán. Tin về C ở phiên tới đáng để ý.' },
    trip: { at: 5, title: 'Biến cố · Tháng cửa đóng',
      frames: [
        { w: 2, art: 'tv', k: '6/3/2020', cap: 'Thủ đô ghi nhận ca nhiễm mới, sau nhiều tuần không có ca nào.' },
        { w: 4, art: 'board2', k: '9/3/2020', cap: 'Chỉ số mất hơn 6% trong một phiên, sát biên độ sàn 7%.', sfx: ['RẦM!', RED, '120px', '26px', 'right:2%;left:auto;top:2%;bottom:auto'] },
        { w: 3, art: 'globe', k: '11/3/2020', cap: 'Dịch bệnh được tuyên bố là đại dịch toàn cầu.' },
        { w: 3, art: 'dial', k: 'Giữa 3/2020', cap: 'Ngân hàng trung ương các nước lần lượt hạ lãi suất. Trong nước giảm lãi suất điều hành 1 điểm phần trăm.' },
        { w: 6, splash: 1, art: 'street', k: '31/3/2020', cap: 'Lệnh cách ly toàn xã hội từ ngày đầu tháng sau. Cửa cuốn kéo xuống khắp phố.', sfx: ['ĐÓNG CỬA!', 'var(--lv)', '230px', '36px'] },
      ],
      what: 'Dịch quay lại trong nước rồi được tuyên bố là đại dịch toàn cầu. Lãi suất giảm khắp nơi, và cả nước chuẩn bị cách ly.',
      you: ['Các rổ phụ thuộc vào khách đến tận nơi chịu đòn nặng nhất.', 'Lãi suất giảm: tin này mở ra lời đồn mới ở phiên tới.'],
      watch: 'Cửa hàng đóng cửa từ đầu tháng tới. Hãy xem rổ nào sống được khi mọi người ở nhà.' },
    tar: { at: 5, title: 'Biến cố · Ngày công bố thuế',
      frames: [
        { w: 2, art: 'tariff', k: '2/4/2025', cap: 'Mỹ công bố thuế đối ứng: tối thiểu 10% với mọi nước, hàng Việt Nam thuộc nhóm chịu thuế cao nhất.' },
        { w: 4, art: 'board3', k: '3/4/2025', cap: 'Chỉ số mất gần 7% trong một phiên, nhiều cổ phiếu giảm sàn.', sfx: ['RẦM!', RED, '120px', '26px', 'right:2%;left:auto;top:2%;bottom:auto'] },
        { w: 3, art: 'call', k: '4/4/2025', cap: 'Lãnh đạo Việt Nam điện đàm với Tổng thống Mỹ, đề nghị đưa thuế với hàng Mỹ về 0%.' },
        { w: 3, art: 'usBoard', k: 'Cùng ngày', cap: 'Bên kia đại dương, chứng khoán Mỹ mất hơn 10% sau hai phiên.' },
        { w: 6, splash: 1, art: 'storm', k: 'Cuối tuần', cap: 'Trung Quốc trả đũa bằng thuế 34%. Cuộc chiến thuế quan leo thang, những cảng đầy hàng chờ tin.', sfx: ['ẦM ẦM!', 'var(--lv)', '220px', '36px', 'left:4%;right:auto;top:30%'] },
      ],
      what: 'Mỹ áp thuế đối ứng lên hàng nhập khẩu từ mọi nước, hàng Việt Nam thuộc nhóm cao nhất. Thị trường trong nước rơi mạnh, nhóm xuất khẩu và khu công nghiệp chịu đòn nặng nhất.',
      you: ['Doanh nghiệp bán nhiều sang Mỹ chịu ảnh hưởng trực tiếp nhất.', 'Biến động lớn theo cả hai chiều: tin về thuế có thể đảo chiều giá rất nhanh.'],
      watch: 'Hai bên đang đàm phán. Mỗi tin mới về thuế ở phiên tới đều có thể làm bảng điện đổi màu.' },
  };

  /* ---------- Khung chứa: đặt ngoài #app vì #app được vẽ lại mỗi lần thao tác ---------- */
  function ensure() {
    if ($('#cm-cut')) return;
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="cm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2536"/><stop offset=".7" stop-color="#0b1622"/><stop offset="1" stop-color="#081320"/></linearGradient>
      <radialGradient id="cm-horizon" cx=".5" cy=".62" r=".55"><stop offset="0" stop-color="#2f6f80" stop-opacity=".75"/><stop offset=".5" stop-color="#173a4d" stop-opacity=".35"/><stop offset="1" stop-color="#0b1622" stop-opacity="0"/></radialGradient>
      <radialGradient id="cm-core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bff4f2"/><stop offset="1" stop-color="#7fe0e0" stop-opacity="0"/></radialGradient>
      <radialGradient id="cm-lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e39a4f" stop-opacity=".55"/><stop offset="1" stop-color="#e39a4f" stop-opacity="0"/></radialGradient>
      <radialGradient id="cm-redglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff5a47" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a47" stop-opacity="0"/></radialGradient>
      <pattern id="cm-scr" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".9" fill="#7fe0e0" opacity=".16"/></pattern>
      <pattern id="cm-rain" width="16" height="26" patternUnits="userSpaceOnUse"><path d="M12 0 L6 26" stroke="#7fe0e0" stroke-width=".8" opacity=".22"/></pattern>
      <filter id="cm-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="cm-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs></svg>
      <div id="cm-pops" aria-live="assertive"></div>
      <div id="cm-cut" role="dialog" aria-modal="true" aria-labelledby="cm-cut-t" tabindex="-1">
        <div class="cm-cutbar"><span class="cm-k" id="cm-cut-t">Biến cố</span><span class="cm-dots" id="cm-dots" aria-hidden="true"></span>
          <span class="cm-cuta"><button class="btn small" type="button" id="cm-next">Khung tiếp ›</button><button class="btn small ghost" type="button" id="cm-skip">Bỏ qua, xem tóm tắt</button></span></div>
        <div class="cm-grid" id="cm-frames"></div>
        <div class="cm-sum" id="cm-sum"></div>
      </div>`);
    $('#cm-next').onclick = advance;
    $('#cm-skip').onclick = () => { clearTimeout(auto); showAll(); $('#cm-sum').scrollIntoView({ block: 'start' }); focusCont(); };
    $('#cm-cut').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCut(); else if (e.key === 'ArrowRight') advance(); });
  }

  /* ---------- Popup ---------- */
  let popTimer = 0, shownAt = 0;
  function flash(rgb) { if (reduced()) return; const f = document.createElement('div'); f.className = 'cm-flash'; f.style.setProperty('--fc', rgb); document.body.append(f); setTimeout(() => f.remove(), 450); }
  // o: { w: chữ hiệu ứng, tone: 'red'|'green'|'', cap: nhãn, big: số lớn, bigCls, text: câu giải thích, ms }
  function pop(o) {
    ensure();
    // khung kết quả phiên chờ khung đang hiện (ví dụ “Hết giờ”) được đọc ít nhất 1,5 giây
    const wait = 1500 - (Date.now() - shownAt);
    if (o.queue && $('#cm-pops .cm-pop:not(.out)') && wait > 0) { setTimeout(() => pop(Object.assign({}, o, { queue: false })), wait); return; }
    shownAt = Date.now();
    clearTimeout(popTimer);
    const col = o.tone === 'red' ? RED : o.tone === 'green' ? GREEN : TEAL;
    if (o.tone === 'red' && o.flash !== false) flash('255,90,71'); else if (o.tone === 'green') flash('60,207,122');
    const box = $('#cm-pops');
    box.innerHTML = `<div class="cm-pnl cm-pop ${o.tone || ''}" role="status">${burst(o.w, col)}<span class="cm-plab">${esc(o.cap)}</span>${o.big ? `<span class="cm-big ${o.bigCls || ''}">${esc(o.big)}</span>` : ''}${o.text ? `<p>${esc(o.text)}</p>` : ''}<p class="cm-hint">Bấm để đóng</p></div>`;
    box.querySelector('.cm-pop').addEventListener('click', closePop);
    popTimer = setTimeout(closePop, o.ms || 3400);
  }
  const popQ = (o) => pop(Object.assign({ queue: true }, o));
  function closePop() { const el = $('#cm-pops .cm-pop'); if (!el) return; el.classList.add('out'); setTimeout(() => { if (el.isConnected) el.remove(); }, 300); }

  /* ---------- Cut scene ---------- */
  let cur = null, step = 0, auto = 0, lastFocus = null;
  function openCut(lv, ctx) {
    const C = CUTS[lv], g = ctx.game; if (!C || !g) return false;
    ensure(); closePop();
    const t = ctx.t, TM = G.timemask ? G.timemask(g.DATES[0]) : { mask: (s) => s };
    const fix = (s) => { const m = TM.mask(s); return G.anon ? G.anon(lv, m) : m; };
    cur = { lv, C, ctx }; step = 0; lastFocus = document.activeElement;
    const box = $('#cm-cut');
    $('#cm-cut-t').textContent = fix(C.title);
    $('#cm-dots').innerHTML = C.frames.map(() => '<i></i>').join('') + '<i></i>';
    $('#cm-frames').innerHTML = C.frames.map((f) => `<figure class="cm-fr${f.splash ? ' splash' : ''}" style="--w:${f.w}">${ART[f.art](g, t)}<figcaption class="cm-cap"><i>${esc(fix(f.k))}</i>${esc(fix(f.cap))}</figcaption>${f.sfx ? burst(...f.sfx) : ''}</figure>`).join('');
    // biến động thật của mọi tài sản trong màn, từ phiên trước tới phiên này
    const mv = (g.ASSETS || []).map((a) => [a.name, move(g, a.id, t)]).filter((x) => x[1] != null).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).sort((a, b) => a[1] - b[1]);
    const you = [];
    if (ctx.M && ctx.M.after && isFinite(ctx.M.after.rel)) you.push(`Tài sản của bạn sau phiên: ${ctx.M.equity || ''}, ${pc(ctx.M.after.rel)} so với lúc đặt lệnh.`);
    const k = `Phiên ${t} → phiên ${t + 1} · ${g.DATES[t - 1]} → ${g.DATES[t]}`;
    $('#cm-sum').innerHTML = `<div class="cm-pnl acc"><span class="cm-k">${esc(fix(k))}</span><h2>Chuyện gì vừa xảy ra?</h2><div class="cm-sgrid">
      <div class="cm-sc"><h3 class="cm-h3">Đã xảy ra</h3><p>${esc(fix(C.what))}</p></div>
      <div class="cm-sc"><h3 class="cm-h3">Thị trường phản ứng</h3><p class="cm-sub">Sáu biến động lớn nhất trong màn</p><div class="cm-mv">${mv.map(([n, c]) => `<div><span>${esc(fix(n))}</span><b class="${c >= 0 ? 'up' : 'down'}">${pc(c)}</b><span class="cm-bar"><i style="width:${Math.min(100, Math.abs(c) * 100).toFixed(1)}%;background:${c >= 0 ? 'var(--up)' : 'var(--down)'}"></i></span></div>`).join('')}</div></div>
      <div class="cm-sc"><h3 class="cm-h3">Ảnh hưởng tới bạn</h3><ul>${you.concat(C.you).map((x) => `<li>${esc(fix(x))}</li>`).join('')}</ul></div>
      <div class="cm-sc"><h3 class="cm-h3">Cần để ý</h3><p>${esc(fix(C.watch))}</p></div></div>
      <p class="cm-note">Tên thật của các tổ chức và thời điểm xảy ra sẽ lộ ra ở màn kết quả.</p>
      <div class="cm-go"><button class="btn ghost" type="button" id="cm-replay">↺ Xem lại</button><button class="btn primary" type="button" id="cm-cont">Xem kết quả phiên →</button></div></div>`;
    $('#cm-sum').classList.remove('on');
    $('#cm-next').hidden = false;
    box.classList.add('on'); box.scrollTop = 0; document.documentElement.classList.add('cm-lock');
    $('#cm-replay').onclick = () => openCut(lv, ctx);
    $('#cm-cont').onclick = closeCut;
    box.focus({ preventScroll: true });
    if (reduced()) { showAll(); } else advance();
    return true;
  }
  function focusCont() { const b = $('#cm-cont'); if (b) b.focus({ preventScroll: true }); }
  function showAll() { document.querySelectorAll('#cm-frames .cm-fr').forEach((f) => f.classList.add('on')); document.querySelectorAll('#cm-dots i').forEach((d) => d.classList.add('on')); $('#cm-sum').classList.add('on'); $('#cm-next').hidden = true; }
  function advance() {
    clearTimeout(auto);
    if (!cur) return;
    const fr = document.querySelectorAll('#cm-frames .cm-fr'), dots = document.querySelectorAll('#cm-dots i');
    if (step < fr.length) {
      fr[step].classList.add('on'); dots[step].classList.add('on');
      if (fr[step].classList.contains('splash')) flash(cur.lv === 'wall' ? '255,90,71' : getComputedStyle(document.documentElement).getPropertyValue('--lv-rgb').trim() || '127,224,224');
      if (innerWidth < 900) fr[step].scrollIntoView({ behavior: 'smooth', block: 'center' });
      step++;
      auto = setTimeout(advance, fr[step - 1].classList.contains('splash') ? 2600 : 1900);
    } else { showAll(); $('#cm-sum').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); focusCont(); }
  }
  function closeCut() {
    clearTimeout(auto); cur = null;
    const box = $('#cm-cut'); if (!box) return;
    box.classList.remove('on'); document.documentElement.classList.remove('cm-lock');
    const tgt = document.getElementById('h') || lastFocus;
    if (tgt && tgt.focus) tgt.focus({ preventScroll: true });
  }

  /* ---------- Sau khi một phiên đóng cửa ---------- */
  const stepOf = (M) => String(M && M.key || '').split(':');
  function tOf(M) { const p = stepOf(M); return p[p.length - 2] === 'after' ? +p[p.length - 1] : -1; }
  function hasCut(lv, M) { const C = CUTS[lv]; return !!(C && M && M.after && tOf(M) === C.at); }
  function after(lv, M, game) {
    if (!M || !M.after) return;
    if (hasCut(lv, M) && openCut(lv, { game, t: tOf(M), M })) return;
    const ev = M.after.ev || [], rel = M.after.rel || 0;
    const sess = M.sess ? `${M.sess} đóng cửa` : 'Phiên đóng cửa';
    const pop = (o) => popQ(o);
    if (ev.includes('bust')) pop({ w: 'PHÁ SẢN!', tone: 'red', cap: sess, big: pc(rel), bigCls: 'down', text: 'Vốn của quỹ đã cạn. Bên cho vay đóng mọi vị thế.' });
    else if (ev.includes('mc')) pop({ w: 'GỌI KÝ QUỸ!', tone: 'red', cap: sess, big: pc(rel), bigCls: 'down', text: 'Vốn tụt dưới mức ký quỹ: bên cho vay buộc bán bớt ở giá xấu.' });
    else if (ev.includes('cut')) pop({ w: 'CẮT LỖ!', tone: 'red', cap: sess, big: pc(rel), bigCls: rel < 0 ? 'down' : '', text: 'Một vị thế chạm hạn mức và bị bán bắt buộc.' });
    else if (rel <= -0.08) pop({ w: 'RẦM!', tone: 'red', cap: sess, big: pc(rel), bigCls: 'down', text: `Tài sản còn ${M.equity}.` });
    else if (rel < -0.002) pop({ w: 'ỐI!', tone: 'red', flash: false, cap: sess, big: pc(rel), bigCls: 'down', text: `Tài sản còn ${M.equity}.` });
    else if (rel > 0.002) pop({ w: 'TING!', tone: 'green', cap: sess, big: pc(rel), bigCls: 'up', text: `Tài sản lên ${M.equity}.` });
    else pop({ w: 'KHỚP!', cap: sess, big: 'Đi ngang', text: `Tài sản giữ ở ${M.equity}.` });
  }
  function replay(lv, M, game) { if (hasCut(lv, M)) openCut(lv, { game, t: tOf(M), M }); }

  G.comic = { pop, closePop, after, replay, hasCut, burst, openCut, closeCut, art: ART, cuts: CUTS };
})();
