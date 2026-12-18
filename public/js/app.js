/* Planora · app.js · vỏ game v1.1 (v1.9: lượt chơi gọn trên điện thoại (thẻ Tin tức/Danh mục/Đặt lệnh, nút đóng phiên ghim đáy, kết quả phiên dạng cửa sổ trượt lên, màn giới thiệu chia trang), thêm mức đồng hồ; v1.7: ảnh bìa trang chính, tên màn mới, tài khoản quản trị (v1.8); v1.5: ba màn; v1.6: đồng hồ lưu theo phiên, thanh khớp lệnh trên điện thoại, làm sạch và tự sửa bản lưu)
 * Giả định (Phố Wall 2007–2009, js/scenario-2008.js) và Hành trình thời gian (Việt Nam 2019, Việt Nam 2024: js/trip-engine.js + js/trip-vn2019.js, js/trip-vn2024.js).
 * Vỏ lo: trang chính, thanh khủng hoảng (phiên, ngày, tài sản, mức hoảng loạn, đồng hồ phiên), màn mở phiên, cài đặt, lưu.
 * Mỗi phần cung cấp view(store,h), act{}, meta(store). Thao tác Z… thuộc 2008, T… thuộc Việt Nam 2019, V… thuộc Việt Nam 2024.
 */
(function () {
  const G = window.PLANORA, KEY = 'planora.v02';
  // v1.9: thêm mức đồng hồ phiên (0 = không giới hạn)
  const PACES = [30, 60, 90, 120, 0];
  const PACE_NAME = { 30: '30 giây', 60: '60 giây', 90: '90 giây', 120: '2 phút', 0: 'Không giới hạn' };
  const app = document.getElementById('app'), live = document.getElementById('live');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ---------- Lưu ---------- */
  // v1.6: bản lưu là dữ liệu không tin cậy. Bỏ ký tự HTML khỏi mọi chuỗi để không thể chèn thẻ vào trang qua localStorage.
  function clean(x, d = 0) {
    if (d > 12) return null;
    if (typeof x === 'string') return x.replace(/[<>"`]/g, '');
    if (Array.isArray(x)) return x.map((v) => clean(v, d + 1));
    if (x && typeof x === 'object') { const o = {}; for (const [k, v] of Object.entries(x)) if (!/[<>"`]/.test(k) && k !== '__proto__') o[k] = clean(v, d + 1); return o; }
    return typeof x === 'number' && !isFinite(x) ? 0 : x;
  }
  function load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    s = clean(s);
    if (!s.settings || typeof s.settings !== 'object') s.settings = {};
    s.settings = Object.assign({ sound: true, music: true, musicVol: 0.6, sfxVol: 0.8, muted: false, reduced: false, pace: 90, diff: 'normal' }, s.settings || {});
    if (s.settings.audioV !== 3) { s.settings.sound = true; s.settings.music = true; s.settings.audioV = 3; } // v1.3: bật âm thanh và nhạc mặc định
    if (s.settings.bgmV !== 10) { s.settings.musicSrc = 'synth'; s.settings.bgmV = 10; } // v1.10: quay lại nhạc tự sinh (v1.3) làm nhạc nền mặc định; vẫn chọn được Why Do I trong Cài đặt
    if (s.settings.pace === undefined || !PACES.includes(+s.settings.pace)) s.settings.pace = 90;
    // v1.8: quyền quản trị chỉ bật được bằng cách đăng nhập tài khoản quản trị (Cài đặt › Giới thiệu, chạm 5 lần vào dòng phiên bản)
    s.settings.admin = s.settings.admin === true;
    return s;
  }
  let store = load(), saveWarn = false;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { saveWarn = true; } }
  const ui = { screen: 'home', focusKey: '', toast: null, confirmReset: false, fresh: false, overlay: null, tab: 'news', big: false, folds: {}, nopen: {}, ipg: 1 };
  const narrow = () => !!(window.matchMedia && matchMedia('(max-width: 900px)').matches);
  const GAME = { wall: G.scenario, trip: G.trip, tar: G.tar };
  const BYP = {}; for (const g of Object.values(GAME)) if (g) BYP[g.prefix || (g === G.scenario ? 'Z' : 'T')] = g;
  const game = () => GAME[ui.screen] || null;
  const reduced = () => !!store.settings.reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Âm thanh: js/audio.js (nhạc nền tự sinh + hiệu ứng) ---------- */
  const AU = G.audio || { sfx() {}, unlock() {}, setLevels() {}, setState() {} };
  function sfx(kind) { AU.sfx(kind); }
  function say(t) { if (live) { live.textContent = ''; setTimeout(() => (live.textContent = t), 30); } }
  function toast(t, ms = 2800) { ui.toast = t; setTimeout(() => { if (ui.toast === t) { ui.toast = null; render(); } }, ms); }

  /* ---------- Đồng hồ phiên ---------- */
  // v1.6: thời gian còn lại được lưu theo phiên, nên tải lại trang hay thoát ra rồi vào lại không làm đầy đồng hồ. Mỗi phiên tạm dừng tối đa 2 lần, khi dừng bảng lệnh bị che.
  const clock = { key: '', left: 0, total: 90, wait: 0, paused: false, warned: false, pauses: 0 }, MAX_PAUSE = 2;
  // v1.9: mặt đồng hồ nhỏ, vòng sáng cạn dần theo thời gian còn lại
  const CIRC = 2 * Math.PI * 24;
  const DIAL = `<circle cx="32" cy="32" r="30" fill="rgba(5,14,23,.9)" stroke="rgba(127,224,224,.35)"/>${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832; return `<path d="M${(32 + Math.sin(a) * 27).toFixed(1)} ${(32 - Math.cos(a) * 27).toFixed(1)} L${(32 + Math.sin(a) * 30).toFixed(1)} ${(32 - Math.cos(a) * 30).toFixed(1)}" stroke="#7fe0e0" stroke-opacity=".6" stroke-width="${i % 3 ? 1 : 2}"/>`; }).join('')}<circle cx="32" cy="32" r="24" fill="none" stroke="rgba(127,224,224,.12)" stroke-width="3"/>`;
  function saveClock() { store.clk = { key: clock.key, left: clock.left, p: clock.pauses }; persist(); }
  function clockText() {
    const pace = +store.settings.pace;
    if (!pace) return '<span class="clk off" id="clk" title="Đồng hồ phiên đang tắt">∞</span>';
    const m = Math.floor(clock.left / 60), s = clock.left % 60;
    const f = Math.max(0, Math.min(1, clock.left / Math.max(1, clock.total)));
    return `<span class="clk ring${clock.left <= 10 ? ' hot' : ''}${clock.paused ? ' paused' : ''}" id="clk" role="timer" aria-label="Thời gian còn lại của phiên: ${m} phút ${s} giây"><svg viewBox="0 0 64 64" aria-hidden="true">${DIAL}<circle class="arc" cx="32" cy="32" r="24" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${(CIRC * (1 - f)).toFixed(1)}"/></svg><b aria-hidden="true">${m}:${String(s).padStart(2, '0')}</b></span>`;
  }
  function tick() {
    const g = game(); if (!g || !+store.settings.pace || clock.paused || document.hidden) return;
    let M; try { M = g.meta(store); } catch (e) { return; }
    if (!M.live || M.key !== clock.key) return;
    if (clock.wait > 0) { clock.wait--; return; }
    clock.left = Math.max(0, clock.left - 1);
    saveClock();
    const el = document.getElementById('clk');
    if (el) { el.outerHTML = clockText(); }
    if (clock.left <= 10 && clock.left > 0) sfx('tick');
    AU.setState({ hurry: clock.left <= 10 && clock.left > 0 });
    if (clock.left === 10) say('Còn 10 giây trước khi phiên đóng cửa.');
    if (clock.left === 0) timeUp(g, M);
  }
  function timeUp(g, M) {
    g.act[M.commit](store);
    let msg = 'Hết giờ! Phiên đóng cửa với các lệnh bạn đã đặt.';
    if (g.meta(store).key === M.key) { g.act[M.clear](store); g.act[M.commit](store); msg = 'Hết giờ! Lệnh chưa hợp lệ bị huỷ, phiên đóng cửa.'; }
    sfx('timeup');
    if (G.comic) G.comic.pop({ w: 'RENG!', tone: 'red', flash: false, cap: 'Hết giờ', text: msg.replace(/^Hết giờ! /, '') }); else toast(msg, 3600);
    persist(); render();
  }
  setInterval(tick, 1000);

  /* ---------- Trang chính ---------- */
  let HERO = '';
  // v1.7g: ảnh dự phòng (máy không có WebGL) theo chủ đề sa mạc thời gian: trời hoàng hôn, thiên bàn tài chính khắc vạch,
  // cổng vòng đồng giữa đồi cát, cột đá hình nến hai bên, lữ khách trên đỉnh đồi. Vẽ bằng SVG, không dùng ảnh ngoài.
  // v1.8 · chữ PLANORA: kim loại bạc viền teal, vệt sáng lướt qua, chữ O là mặt đồng hồ có kim quay
  let WM = '';
  function wordmark() {
    if (WM) return WM;
    const L = ['P', 'L', 'A', 'N', 'O', 'R', 'A'], X = (i) => 80 + i * 140, cx = X(4), cy = 100, r = 58;
    const txt = (fill) => `<g font-family="'Be Vietnam Pro',system-ui,sans-serif" font-weight="500" font-size="150" text-anchor="middle" ${fill}>${L.map((c, i) => (i === 4 ? '' : `<text x="${X(i)}" y="154">${c}</text>`)).join('')}</g>`;
    let ticks = '';
    for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, r1 = k % 5 ? r - 7 : r - 15; ticks += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * (r - 2)).toFixed(1)}" y2="${(cy + Math.sin(a) * (r - 2)).toFixed(1)}" stroke="${k % 5 ? 'rgba(191,247,240,.55)' : '#bff7f0'}" stroke-width="${k % 5 ? 1.4 : 3}"/>`; }
    return (WM = `<svg class="wm" viewBox="0 0 1000 200" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="wm-st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d9f3f1"/><stop offset=".55" stop-color="#8fbfc8"/><stop offset="1" stop-color="#e6fbff"/></linearGradient>
      <linearGradient id="wm-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="wm-gl" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/><feFlood flood-color="#7fe0e0" flood-opacity=".55"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <mask id="wm-tm">${txt('fill="#fff"')}</mask></defs>
      <g filter="url(#wm-gl)">${txt('fill="url(#wm-st)" stroke="#7fe0e0" stroke-width="1.2"')}</g>
      <g mask="url(#wm-tm)"><rect class="wm-shine" x="0" y="0" width="160" height="200" fill="url(#wm-sh)" transform="skewX(-20)"/></g>
      <g filter="url(#wm-gl)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(6,18,28,.55)" stroke="url(#wm-st)" stroke-width="9"/><circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="none" stroke="#7fe0e0" stroke-width="1.5" opacity=".7"/></g>${ticks}
      <g class="wm-h" style="transform-origin:${cx}px ${cy}px"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r * 0.55}" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
      <g class="wm-m" style="transform-origin:${cx}px ${cy}px"><line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${cy - r * 0.8}" stroke="#7fe0e0" stroke-width="3.5" stroke-linecap="round"/></g>
      <circle cx="${cx}" cy="${cy}" r="6" fill="#d9a441"/></svg>`);
  }
  function heroSvg() {
    if (HERO) return HERO;
    const W = 1440, H = 620, CX = 720;
    let eng = '';
    [[300, 0.35], [292, 0.2], [236, 0.35], [226, 0.2], [156, 0.4], [70, 0.35]].forEach(([r, o]) => { eng += `<circle cx="${CX}" cy="150" r="${r}" fill="none" stroke="#9fe0d8" stroke-width="1" opacity="${o}"/>`; });
    for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, r1 = i % 10 ? 288 : 280; eng += `<line x1="${(CX + Math.cos(a) * r1).toFixed(1)}" y1="${(150 + Math.sin(a) * r1).toFixed(1)}" x2="${(CX + Math.cos(a) * 292).toFixed(1)}" y2="${(150 + Math.sin(a) * 292).toFixed(1)}" stroke="#9fe0d8" opacity=".35"/>`; }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; eng += `<text x="${(CX + Math.cos(a) * 262).toFixed(1)}" y="${(150 + Math.sin(a) * 262 + 5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="300" fill="#9fe0d8" opacity=".55" font-family="Be Vietnam Pro, system-ui, sans-serif">${i * 5}%</text>`; }
    let rings = '';
    for (let k = 5; k >= 0; k--) { const r = 120 - k * 12; rings += `<ellipse cx="${CX}" cy="${430 - k * 3}" rx="${r}" ry="${r}" fill="none" stroke="${k ? '#4a5866' : '#8aa0b0'}" stroke-width="${14 - k}" opacity="${1 - k * 0.1}"/>`; }
    const candle = (x, base, w, h, up) => `<line x1="${x + w / 2}" x2="${x + w / 2}" y1="${base - h - h * 0.3}" y2="${base}" stroke="#2a3a48" stroke-width="3"/><rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${up ? '#2fae6a' : '#c2453a'}"/>`;
    return (HERO = `<svg class="hero-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="hsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1622"/><stop offset=".45" stop-color="#173a52"/><stop offset=".72" stop-color="#2f6f80"/><stop offset="1" stop-color="#1b3a4c"/></linearGradient>
        <radialGradient id="hsn" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e6fbff"/><stop offset=".4" stop-color="#7fe0e0" stop-opacity=".6"/><stop offset="1" stop-color="#4fb8c0" stop-opacity="0"/></radialGradient>
        <linearGradient id="hfd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0e12" stop-opacity="0"/><stop offset="1" stop-color="#0b0e12"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#hsk)"/>${eng}
      <circle cx="${CX}" cy="430" r="200" fill="url(#hsn)"/>
      <g fill="#1a2a38" stroke="#7fe0e0" stroke-opacity=".35"><path d="M300 400 L420 372 L540 400 Z"/><rect x="306" y="400" width="228" height="10"/>${[0,1,2,3,4,5].map((i) => `<rect x="${318 + i * 38}" y="410" width="12" height="52"/>`).join('')}<rect x="296" y="462" width="248" height="10"/></g>
      <g fill="#122230">${[[1000,250,46],[1060,300,40],[1110,280,52]].map(([x,y,w]) => `<rect x="${x}" y="${y}" width="${w}" height="${470 - y}"/>`).join('')}</g>
      <g fill="#7fe0e0" opacity=".45">${[[1000,250,46],[1060,300,40],[1110,280,52]].map(([x,y,w]) => Array.from({ length: Math.floor((460 - y) / 14) }, (_, k) => `<rect x="${x + 6}" y="${y + 10 + k * 14}" width="${w - 12}" height="2"/>`).join('')).join('')}</g>
      ${candle(120, 470, 46, 260, true)}${candle(250, 450, 34, 160, false)}${candle(1240, 470, 50, 280, false)}${candle(1120, 455, 36, 170, true)}
      ${rings}
      <path d="M0 470 C 200 430 380 470 560 455 S 900 440 1060 462 S 1320 440 1440 455 L1440 ${H} L0 ${H} Z" fill="#2c3c4c"/>
      <path d="M0 520 C 260 480 520 500 720 470 S 1180 505 1440 490 L1440 ${H} L0 ${H} Z" fill="#1c2834"/>
      <g transform="translate(${CX} 474)" fill="#08121c"><rect x="-6" y="-24" width="4" height="24"/><rect x="2" y="-24" width="4" height="24"/><path d="M-9 -52 L9 -52 L12 -20 L-12 -20 Z"/><circle cy="-58" r="5"/><rect x="-9" y="-66" width="18" height="2"/><rect x="-5" y="-72" width="10" height="7"/></g>
      <rect y="${H - 120}" width="${W}" height="120" fill="url(#hfd)"/>
    </svg>`);
  }
  // thị sai: các lớp gần dịch nhiều hơn lớp xa khi rê chuột, tạo cảm giác chiều sâu
  let parRaf = 0;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || parRaf) return;
    if (document.querySelector('.reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    parRaf = requestAnimationFrame(() => {
      parRaf = 0;
      const art = document.querySelector('.hero-art'); if (!art) return;
      const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
      art.querySelectorAll('[data-d]').forEach((g) => { const d = +g.dataset.d; g.style.transform = `translate(${(-dx * 26 * d).toFixed(1)}px, ${(-dy * 10 * d).toFixed(1)}px)`; });
    });
  }, { passive: true });
  // v1.13: gợi ý "bấm vào đây" cho người lần đầu vào game (chưa chơi màn nào và chưa tắt gợi ý)
  const firstVisit = () => !store.settings.hintHome && !store.wall && !store.wallRes && !store.trip && !store.tar && !Object.keys(store).some((k) => /Res$/.test(k));
  // The foreground, traveler and atmosphere are independent layers, not a zoomed screenshot.
  function homeBackdrop() {
    const sprite = {"w":1082,"h":1454,"type":6,"depth":8,"bounds":{"x":179,"y":154,"w":692,"h":1159},"visible":400875,"transparent":1172353};
    const layers = (mobile) => {
      const suffix = mobile ? 'mobile' : 'desktop', W = mobile ? 852 : 1672, H = mobile ? 1846 : 941;
      const figure = mobile ? { x:409, y:832, w:72, h:120 } : { x:868, y:501, w:56, h:94 };
      const waist = figure.y + figure.h * .46, hem = figure.y + figure.h * .83;
      const cx = mobile ? 440 : 856, cy = mobile ? 862 : 539;
      const outer = mobile ? 'M186 952 A260 260 0 0 1 694 952' : 'M620 596 A240 240 0 0 1 1080 596';
      const inner = mobile ? 'M239 952 A210 210 0 0 1 641 952' : 'M663 596 A195 195 0 0 1 1037 596';
      const image = '<svg x="' + figure.x + '" y="' + figure.y + '" width="' + figure.w + '" height="' + figure.h + '" viewBox="' + [sprite.bounds.x,sprite.bounds.y,sprite.bounds.w,sprite.bounds.h].join(' ') + '" preserveAspectRatio="xMidYMax meet"><image href="assets/home/world-traveler-v2.png" width="' + sprite.w + '" height="' + sprite.h + '"/></svg>';
      const character = '<svg class="home-world-character home-world-layer home-world-' + suffix + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><clipPath id="home-upper-' + suffix + '"><rect width="' + W + '" height="' + waist + '"/></clipPath><clipPath id="home-coat-' + suffix + '"><rect y="' + waist + '" width="' + W + '" height="' + (hem-waist) + '"/></clipPath><clipPath id="home-legs-' + suffix + '"><rect y="' + hem + '" width="' + W + '" height="' + H + '"/></clipPath></defs><ellipse cx="' + (figure.x+figure.w/2) + '" cy="' + (figure.y+figure.h) + '" rx="' + figure.w*.28 + '" ry="3" fill="#06131e" opacity=".5"/><g class="home-traveler-sprite"><g class="home-idle-upper" style="transform-origin:' + (figure.x+figure.w/2) + 'px ' + waist + 'px" clip-path="url(#home-upper-' + suffix + ')">' + image + '</g><g class="home-idle-coat" style="transform-origin:' + (figure.x+figure.w/2) + 'px ' + waist + 'px" clip-path="url(#home-coat-' + suffix + ')">' + image + '</g><g clip-path="url(#home-legs-' + suffix + ')">' + image + '</g></g></svg>';
      const energy = '<svg class="home-energy home-world-layer home-world-' + suffix + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><radialGradient id="home-depth-glow-' + suffix + '"><stop offset="0" stop-color="#c6fff1" stop-opacity=".8"/><stop offset="1" stop-color="#72e4d2" stop-opacity="0"/></radialGradient></defs><ellipse class="home-portal-breath" cx="' + cx + '" cy="' + cy + '" rx="120" ry="105" fill="url(#home-depth-glow-' + suffix + ')"/><path class="home-portal-flow" d="' + outer + '" pathLength="100"/><path class="home-portal-flow home-portal-flow-inner" d="' + inner + '" pathLength="100"/></svg>';
      return energy + character;
    };
    return '<div class="home-backdrop home-world" aria-hidden="true"><picture class="home-world-far home-world-layer"><source media="(max-width:759px)" srcset="assets/home/world-mobile-v2.png"><img src="assets/home/world-desktop-v2.png" alt="" fetchpriority="high" decoding="async"></picture><canvas class="home-world-atmosphere home-world-layer"></canvas>' + layers(false) + layers(true) + '<img class="home-world-near home-world-layer" src="assets/home/world-foreground-v2.png" alt="" decoding="async"></div>';
  }
  function homeLevels() {
    const levels = [['wall', G.scenario, 'Mùa hè tiền rẻ'], ['trip', G.trip, 'Nhịp bảy phần trăm'], ['tar', G.tar, 'Trời quang mây tạnh']]
      .filter((x) => x[1]).map(([m, g, d]) => {
        const started = !!g.started(store), state = store[m];
        const total = g.N || (g.DATES && g.DATES.length - 1) || 12;
        const current = state ? Math.min(total, Math.max(1, state.t + (state.step === 'after' ? 0 : 1))) : 1;
        return { m, title: g.name || d, started, progress: started ? 'Đang ở phiên ' + current + '/' + total : '' };
      });
    const recommended = levels.find((level) => level.started) || levels[0];
    return levels.map((level) => ({ ...level, recommended: level === recommended, firstVisit: firstVisit(), layeredWorld: true }));
  }
  function vHome() {
    const S = G.scenario, T = G.trip, V = G.tar;
    // v1.7b: theo yêu cầu, thẻ màn chỉ còn tên. Không mô tả, không thị trường, không số phiên hay mục tiêu,
    // để người chơi không đoán được màn đó nói về giai đoạn nào.
    const lv = (o) => `<button class="lvl" data-act="play" data-m="${o.m}" aria-label="${esc(o.title)}${o.started ? ', đang chơi dở' : ''}"><span>${esc(o.title)}</span>${o.started ? '<small>▶ Tiếp tục</small>' : ''}</button>`;
    return `<div class="home home-artwork${firstVisit() ? ' home-first-visit' : ''}">
      <section class="hero">
        ${homeBackdrop()}
        <span class="row hero-tools" style="gap:6px">${store.settings.admin ? '<span class="tag sim">Quản trị</span>' : ''}${muteBtn()}<button class="btn ghost small" data-act="go" data-to="settings">Cài đặt</button></span>
        ${heroSvg()}
        <h1 id="h" tabindex="-1" class="hero-title" aria-label="Planora"><span class="sr">Planora</span>${wordmark()}</h1>
      </section>
      <nav class="lvls" aria-label="Chọn màn chơi">
        ${S ? lv({ m: 'wall', title: S.name || 'Mùa hè tiền rẻ', started: S.started(store) }) : ''}
        ${T ? lv({ m: 'trip', title: T.name || 'Nhịp bảy phần trăm', started: T.started(store) }) : ''}
        ${V ? lv({ m: 'tar', title: V.name || 'Trời quang mây tạnh', started: V.started(store) }) : ''}
      </nav>
      ${firstVisit() && S ? `<div class="hhint" role="note"><span class="hh-ic" aria-hidden="true">👇</span><p><b>Lần đầu chơi?</b> Bấm <b>Khởi hành</b> dưới tên một chuyến đi. Nên bắt đầu với Chuyến đi I.</p><div class="row"><button class="btn primary small" data-act="play" data-m="wall">Khởi hành Chuyến đi I</button><button class="btn ghost small" data-act="hintX" aria-label="Ẩn gợi ý">Ẩn</button></div></div>` : ''}
    </div>`;
  }

  /* ---------- v1.8 · Tài khoản quản trị ----------
   * Người chơi không cần đăng nhập. Quản trị viên mở ô đăng nhập bằng cách chạm 5 lần vào dòng phiên bản trong Cài đặt › Giới thiệu.
   * Mật khẩu không lưu dạng chữ: chỉ so khớp mã băm SHA-256 của "planora|tài khoản|mật khẩu".
   * Lưu ý: game chạy hoàn toàn trên trình duyệt, nên đây là cổng chặn người chơi thường, không phải bảo mật máy chủ. */
  const ADMIN_HASH = 'c144d357dbd8f7e44f311c18ecfd94feffbcb878c611f2ba6303559cafe9a6bc';
  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    if (window.crypto && crypto.subtle && crypto.subtle.digest) return crypto.subtle.digest('SHA-256', bytes).then((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''));
    // dự phòng khi trình duyệt không có crypto.subtle (ví dụ mở tệp trực tiếp ở một số trình duyệt cũ)
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const l = bytes.length, n = (((l + 9) >> 6) + 1) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
    const w = new Uint32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return Promise.resolve(H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join(''));
  }
  function vAdmin() {
    const st = store.settings;
    if (st.admin) return `<div class="field adm"><h3>Quản trị</h3><p class="small">Đang đăng nhập quản trị: mọi vai ở “Mùa hè tiền rẻ” đều mở, không cần đạt điều kiện mở vai.</p>
      <button class="btn small" data-act="adminOut">Đăng xuất quản trị</button></div>`;
    if (!ui.adminOpen) return '';
    const locked = ui.adminLock && Date.now() < ui.adminLock;
    return `<form class="field adm" data-form="admin" autocomplete="off"><h3>Đăng nhập quản trị</h3>
      <label class="admf">Tài khoản <input name="u" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
      <label class="admf">Mật khẩu <input name="p" type="password" autocomplete="current-password" required></label>
      ${ui.adminMsg ? `<p class="small adm-msg" role="alert">${esc(ui.adminMsg)}</p>` : ''}
      <div class="row"><button class="btn primary small" type="submit" ${locked ? 'disabled' : ''}>Đăng nhập</button><button class="btn ghost small" type="button" data-act="adminClose">Đóng</button></div></form>`;
  }
  function vSettings() {
    const st = store.settings;
    const opt = (k, v, t) => `<button class="chip" aria-pressed="${String(st[k]) === String(v)}" data-act="setting" data-k="${k}" data-v="${v}">${t}</button>`;
    return `<div class="paper set"><h2 id="h" tabindex="-1">Cài đặt</h2>
      <div class="field"><h3>Đồng hồ phiên</h3><div class="chips">${PACES.map((v) => opt('pace', v, PACE_NAME[v])).join('')}</div>
        <p class="small muted">Thời gian cho mỗi phiên. Hết giờ, phiên đóng cửa với những lệnh bạn đã đặt. Độ khó Khủng hoảng dùng tối đa 45 giây.</p></div>
      <div class="field"><h3>Độ khó</h3><div class="chips">${opt('diff', 'normal', 'Thường')}${opt('diff', 'crisis', 'Khủng hoảng')}</div>
        <p class="small muted">${esc(G.siren ? G.siren.DIFF[st.diff === 'crisis' ? 'crisis' : 'normal'].desc : '')} Áp dụng từ lượt chơi mới.</p></div>
      <div class="field"><h3>Nhạc nền</h3><div class="chips">${opt('music', true, 'Bật')}${opt('music', false, 'Tắt')}</div>
        <div class="chips" style="margin-top:8px">${opt('musicSrc', 'synth', 'Nhạc tự sinh')}${opt('musicSrc', 'track', 'Why Do I (bản bỏ lời)')}</div>
        ${st.musicSrc !== 'synth' && AU.track && AU.track.ok === false ? '<p class="small muted">Chưa thấy tệp audio/bgm.mp3 trong thư mục game, đang dùng nhạc tự sinh.</p>' : ''}
        <label class="vol">Âm lượng <input type="range" min="0" max="100" value="${Math.round((st.musicVol ?? 0.6) * 100)}" data-vol="musicVol" aria-label="Âm lượng nhạc nền"></label>
        <p class="small muted">${st.musicSrc === 'synth' ? 'Nhạc tự sinh trong trình duyệt, nhịp nhanh và căng dần theo mức hoảng loạn của thị trường.' : 'Nhạc: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], đã bỏ lời. Nhạc to dần khi thị trường hoảng.'}</p></div>
      <div class="field"><h3>Hiệu ứng âm thanh</h3><div class="chips">${opt('sound', true, 'Bật')}${opt('sound', false, 'Tắt')}</div>
        <label class="vol">Âm lượng <input type="range" min="0" max="100" value="${Math.round((st.sfxVol ?? 0.8) * 100)}" data-vol="sfxVol" aria-label="Âm lượng hiệu ứng"></label></div>
      <div class="field"><h3>Giảm chuyển động</h3><div class="chips">${opt('reduced', true, 'Bật')}${opt('reduced', false, 'Tắt')}</div></div>
      <div class="field"><h3>Dữ liệu</h3><p class="small">${saveWarn ? 'Trình duyệt này không cho lưu. Đóng trang là mất tiến trình.' : 'Tiến trình được lưu trên thiết bị này.'}</p>
        <button class="btn small warn" data-act="reset">${ui.confirmReset ? 'Bấm lần nữa để xoá hết' : 'Xoá dữ liệu game'}</button></div>
      <div class="field about"><h3>Giới thiệu</h3><p class="small"><button type="button" class="vtap" data-act="adminTap" aria-label="Phiên bản Planora 1.14.0">Planora v1.14.0</button>. Giá lịch sử lấy từ FRED, Yahoo Finance và HOSE. Tiến trình lưu trên trình duyệt này.</p>
        <p class="small muted">Nhạc nền mặc định tự sinh ngay trong trình duyệt. Nhạc tuỳ chọn: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], bản đã bỏ lời. Nhạc được cung cấp bởi NoCopyrightSounds.</p></div>
      ${vAdmin()}
      <div class="row end"><button class="btn primary" data-act="go" data-to="home">Xong</button></div></div>`;
  }

  /* ---------- v1.9 · mảnh giao diện dùng chung cho các màn ---------- */
  // Chọn đồng hồ phiên ngay ở màn giới thiệu
  G.pacePick = (st, h) => { const cur = +store.settings.pace; return `<div class="dpick ppick"><h3>Đồng hồ mỗi phiên</h3><div class="chips">${PACES.map((v) => `<button class="chip" aria-pressed="${cur === v}" data-act="setting" data-k="pace" data-v="${v}">${PACE_NAME[v]}</button>`).join('')}</div><p class="small muted">${cur ? `Mỗi phiên có ${PACE_NAME[cur]} để ra quyết định, hết giờ phiên tự đóng.` : 'Không đếm giờ, bạn tự đóng phiên khi sẵn sàng.'} Đổi lại bất cứ lúc nào trong Cài đặt.</p></div>`; };
  // Cỡ lệnh trên điện thoại: mỗi dòng chỉ còn một nút Bán và một nút Mua theo cỡ đang chọn
  G.stepSel = (s1, s2, unit, h, fmt) => { const f = fmt || ((v) => nf(v)); return `<div class="stepsel" data-pane="ord" role="group" aria-label="Cỡ lệnh mỗi lần bấm"><span>Mỗi lần bấm</span><button class="chip" aria-pressed="${!ui.big}" data-act="big" data-v="0">${esc(f(s1))} ${esc(unit)}</button><button class="chip" aria-pressed="${ui.big}" data-act="big" data-v="1">${esc(f(s2))} ${esc(unit)}</button></div>`; };
  // Khối thu gọn: trên máy tính luôn mở, trên điện thoại bấm tiêu đề để mở
  G.fold = (k, t, body) => `<div class="fold${ui.folds[k] ? ' open' : ''}"><button type="button" class="fold-h" data-act="fold" data-k="${esc(k)}" aria-expanded="${!!ui.folds[k]}">${esc(t)}</button><div class="fold-b">${body}</div></div>`;

  /* ---------- Thanh khủng hoảng + màn mở phiên ---------- */
  function bar(M) {
    const p = Math.round(M.panic * 100);
    const lvl = p >= 75 ? 'Hoảng loạn' : p >= 50 ? 'Sợ hãi' : p >= 30 ? 'Bất an' : 'Bình lặng';
    return `<header class="cbar">
      <button class="btn small ghost cb-x" data-act="go" data-to="home" aria-label="Thoát về trang chính, tiến trình được lưu">←<span class="xl"> Thoát</span></button>
      ${G.lvskin ? G.lvskin.ico(ui.screen) : ''}<div class="cb-t"><b>${esc(M.label)}</b><small>${M.sess ? `<span class="cs">${esc(M.sess)}</span>` : ''}${M.sess && M.date ? '<span class="cd"> · </span>' : ''}${M.date ? `<span class="cd">${esc(M.date)}</span>` : ''}</small></div>
      ${M.equity ? `<div class="cb-e"><small>Tài sản</small><b>${esc(M.equity)}</b></div>` : ''}
      <div class="cb-p" data-lvl="${lvl}" title="Mức hoảng loạn của thị trường, tính từ dữ liệu thật"><small>${lvl}</small><span class="pm" role="meter" aria-label="Mức hoảng loạn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></span></div>
      ${muteBtn()}
      ${M.live ? `<div class="cb-c">${clockText()}${+store.settings.pace ? (() => { const left = MAX_PAUSE - clock.pauses, off = !clock.paused && left <= 0; return `<button class="btn small ghost" data-act="pause" ${off ? 'disabled' : ''} aria-label="${clock.paused ? 'Chạy tiếp đồng hồ' : off ? 'Đã hết lượt tạm dừng của phiên này' : `Tạm dừng đồng hồ, còn ${left} lần`}" title="${clock.paused ? 'Chạy tiếp' : off ? 'Hết lượt tạm dừng phiên này' : `Tạm dừng (còn ${left} lần trong phiên)`}">${clock.paused ? '▶' : '❚❚'}</button>`; })() : ''}</div>` : ''}
      ${M.strip ? M.strip : ''}
      ${M.live ? tabs() : ''}
    </header>`;
  }
  // v1.9: trên điện thoại, một phiên chia thành ba thẻ thay vì một trang dài
  function tabs() {
    const T = [['news', 'Tin tức'], ['board', 'Bảng giá'], ['port', 'Danh mục'], ['ord', 'Đặt lệnh']];
    // v1.13: lần đầu, thẻ Đặt lệnh có gợi ý "bấm vào đây" cho tới khi người chơi mở nó
    const coach = !store.settings.hintOrd && ui.tab !== 'ord';
    return `<nav class="mtabs" role="tablist" aria-label="Phần của phiên">${T.map(([k, t]) => `<button role="tab" class="mtab${k === 'ord' && coach ? ' coach' : ''}" data-act="tab" data-t="${k}" aria-selected="${ui.tab === k}">${t}${k === 'ord' ? '<i class="mt-n" hidden></i>' : ''}${k === 'ord' && coach ? '<span class="coach-b" aria-hidden="true">Bấm vào đây để mua bán</span>' : ''}</button>`).join('')}</nav>`;
  }
  function overlay(o) {
    const fx = G.comic ? (o.siren === 'up' ? G.comic.burst('Ò E Ò E!', '#ff7866') : Math.abs(o.chg || 0) >= 0.05 ? G.comic.burst(o.up ? 'VÚT!' : 'RẦM!', o.up ? '#3ccf7a' : '#ff7866') : '') : '';
    return `<div class="sopen${o.up ? ' up' : ' dn'}" aria-hidden="true"><div>${fx}<small>${esc(o.kicker)}</small><b>${/^[+−-]/.test(String(o.title)) ? `<i class="so-ar">${/^\+/.test(String(o.title)) ? '▲' : '▼'}</i> ` : ''}${esc(o.title)}</b><span>${esc(o.move)}</span>${o.shock ? '<em class="so-s s-up">⚡ Phiên sốc thanh khoản</em>' : ''}${o.siren ? `<em class="so-s s-${o.siren}">${o.siren === 'up' ? 'Chỉ báo rủi ro: tăng' : o.siren === 'down' ? 'Chỉ báo rủi ro: giảm' : 'Chỉ báo rủi ro: trung tính'}</em>` : ''}</div></div>`;
  }

  function muteBtn() { const m = store.settings.muted; return `<button class="btn small ghost mute" data-act="mute" aria-label="${m ? 'Bật tiếng' : 'Tắt tiếng'}" title="${m ? 'Bật tiếng' : 'Tắt tiếng'}">${m ? '🔇' : '🔊'}</button>`; }

  /* ---------- Vẽ ---------- */
  let repairing = false;
  function render() {
    try { draw(); } catch (e) {
      // v1.6: một màn không vẽ được (bản lưu hỏng hoặc của bản cũ) thì bắt đầu lại màn đó, không để game kẹt
      if (window.console) console.error('[Planora] lỗi khi vẽ màn', ui.screen, e);
      const g = game();
      if (repairing || !g || !g.repair) { ui.screen = 'home'; repairing = false; try { draw(); } catch (e2) { /* bỏ qua */ } return; }
      repairing = true; g.repair(store); delete store.clk; persist();
      toast('Bản lưu của màn này bị hỏng nên đã được bắt đầu lại.', 4200);
      render(); repairing = false;
    }
  }
  function draw() {
    const root = document.documentElement;
    root.classList.toggle('reduced', reduced());
    const g = game();
    let html = '', key = ui.screen, fresh = false, M = null;
    if (g) {
      M = g.meta(store);
      if (M.live && M.key !== clock.key) {
        const sv = store.clk && store.clk.key === M.key && Number.isFinite(store.clk.left) ? store.clk : null;
        clock.key = M.key; clock.paused = false;
        if (sv) { clock.left = Math.max(0, Math.round(sv.left)); clock.wait = 0; clock.pauses = Math.max(0, Math.min(MAX_PAUSE, Math.round(sv.p) || 0)); }
        else { clock.left = +store.settings.pace ? (M.diff === 'crisis' ? Math.min(30, +store.settings.pace) : +store.settings.pace) : 0; clock.wait = reduced() ? 0 : 2; clock.pauses = 0; }
        clock.total = +store.settings.pace ? (M.diff === 'crisis' ? Math.min(30, +store.settings.pace) : +store.settings.pace) : 90;
        fresh = !sv; if (!sv) sfx(M.siren === 'up' ? 'siren' : 'bell');
        if (fresh && G.comic) G.comic.closePop();
        if (+store.settings.pace) saveClock();
      }
      root.style.setProperty('--panic', M.panic.toFixed(2)); root.classList.toggle('siren-up', M.siren === 'up');
      AU.setState({ lv: ui.screen, shock: M.siren === 'up', mode: 'game', panic: M.panic, siren: M.siren === 'up', hurry: M.live && +store.settings.pace > 0 && clock.left <= 10 && clock.key === M.key && !fresh, paused: M.live && clock.paused });
      if (M.key !== ui.audioKey) {
        const prevKey = ui.audioKey; ui.audioKey = M.key;
        if (prevKey && M.after && G.comic) { const lv = ui.screen; setTimeout(() => { try { G.comic.after(lv, game() && game().meta(store), game()); } catch (e) { /* bỏ qua */ } }, 350); }
        if (prevKey && M.after) { const k = M.after.ev.some((e) => e === 'mc' || e === 'cut' || e === 'bust') ? 'alarm' : M.after.rel <= -0.08 ? 'bigdrop' : M.after.rel < -0.002 ? 'loss' : M.after.rel > 0.002 ? 'gain' : null; if (k) setTimeout(() => sfx(k), 650); }
        if (prevKey && M.end) setTimeout(() => sfx(M.end.win ? 'win' : 'lose'), 300);
      }
      key = M.key;
      const pausedBox = M.live && clock.paused && +store.settings.pace ? '<div class="pausebox" role="status"><b>Đồng hồ đang dừng</b><span>Bảng lệnh được che khi dừng. Bấm ▶ để chạy tiếp.</span></div>' : '';
      if (M.key !== ui.tabKey) { ui.tabKey = M.key; ui.tab = 'news'; ui.folds = {}; ui.nopen = {}; }
      html = bar(M) + pausedBox + `<div class="gview${ui.big ? ' big' : ''}" data-tab="${ui.tab}" data-ipg="${ui.ipg}">${g.view(store, { esc })}</div>` + (fresh && M.open && !reduced() ? overlay(Object.assign({ siren: M.siren }, M.open)) : '');
      // v1.13: thẻ thuật ngữ minh họa (tuỳ chọn), mở khi bấm từ gạch chân hoặc chip "Từ khó"
      if (ui.gloss && G.learn) html += G.learn.card(ui.gloss);
      // v1.8: giấu tên riêng trong lúc chơi; màn kết quả giữ tên thật vì đó là lúc lộ thời kỳ
      if (!M.end && G.anon) html = G.anon(ui.screen, html);
    } else {
      root.style.setProperty('--panic', ui.screen === 'home' ? '0.25' : '0'); root.classList.remove('siren-up');
      AU.setState({ lv: '', shock: false, mode: 'home', siren: false, hurry: false, paused: false }); ui.audioKey = '';
      html = ui.screen === 'settings' ? vSettings() : vHome();
    }
    root.classList.toggle('in-game', !!g);
    // v1.8: bản sắc riêng của từng màn (màu nhấn, hoa văn, hiệu ứng khi có cú sốc)
    if (G.lvskin) { try { G.lvskin.apply(root, g ? ui.screen : '', !!(M && M.siren === 'up'), reduced()); } catch (e) { /* bỏ qua */ } }
    if (g && ui.intro === ui.screen && G.lvskin && !reduced()) { const lv = homeLevels().find((x) => x.m === ui.screen); try { G.lvskin.intro(ui.screen, lv ? lv.title : ''); } catch (e) { /* bỏ qua */ } }
    ui.intro = null;
    root.classList.toggle('live', !!(M && M.live));
    root.classList.toggle('clock-paused', !!(M && M.live && clock.paused && +store.settings.pace));
    // v1.12b: đổi số tiền / chiều lệnh trong bảng chi tiết chỉ thay ruột bảng đó, không vẽ lại cả màn (hết nháy)
    if (ui.tkOnly) {
      ui.tkOnly = false;
      const old = app.querySelector('.tkt');
      if (old && g) {
        const tp = document.createElement('template'); tp.innerHTML = html; const nw = tp.content.querySelector('.tkt');
        if (nw) {
          const fs = () => [...old.querySelectorAll('button, input')], f = document.activeElement, fi = fs().indexOf(f);
          old.innerHTML = nw.innerHTML;
          const nf2 = fi >= 0 ? fs()[fi] : null; if (nf2 && !nf2.disabled) nf2.focus({ preventScroll: true }); else if (fi >= 0) old.focus({ preventScroll: true });
          return;
        }
      }
    }
    const y = window.scrollY;
    app.classList.toggle('fresh', fresh);
    const sameK = key === ui.focusKey, sideY = [...app.querySelectorAll('.gview .lside > .lnews, .gview .lside > .ldesk')].map((e) => e.scrollTop); // v1.13.1: giữ vị trí cuộn tin khi vẽ lại cùng phiên
    app.innerHTML = html + (ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '');
    // v1.7e: ảnh bìa 3D (three.js); không có WebGL thì giữ ảnh SVG
    if (!g && ui.screen !== 'settings' && G.hero3d) { try { G.hero3d.mount(app.querySelector('.hero'), homeLevels()); } catch (e) { /* giữ ảnh SVG */ } }
    if (G.homeMotion) G.homeMotion.mount(app.querySelector('.home-world'));
    // v1.9: màn kết quả của phiên có biến cố lớn được thêm nút xem lại cut scene
    if (g && M && M.after && G.comic && G.comic.hasCut(ui.screen, M)) { const r = app.querySelector('.gview .row.end'); if (r) r.insertAdjacentHTML('afterbegin', '<button class="btn ghost cm-replay" data-act="comicReplay">↺ Xem lại biến cố</button>'); }
    // v1.6: trên điện thoại, thanh dưới cùng luôn có nút đóng phiên và nút nhảy tới bảng lệnh
    // v1.9: thanh này là nút "Xác nhận lượt" ghim ở đáy; có lệnh thì thêm nút xoá lệnh, thẻ Đặt lệnh hiện số lệnh
    if (M && M.live) {
      const cb = app.querySelector(`.gview [data-act="${M.commit}"]`), nOrd = app.querySelectorAll('.gview .wo.has').length;
      if (cb) app.insertAdjacentHTML('beforeend', `<div class="mbar" role="region" aria-label="Thao tác nhanh"><button class="btn ghost small mb-j" data-act="jump">Bảng lệnh ↓</button>${nOrd ? `<button class="btn ghost small mb-c" data-act="${esc(M.clear)}">Xoá lệnh</button>` : ''}<button class="btn primary" data-act="${esc(M.commit)}">${esc(cb.textContent.trim())}</button></div>`);
      const n = app.querySelector('.mt-n'); if (n && nOrd) { n.hidden = false; n.textContent = nOrd; }
    }
    if (g) postGame(M); else document.documentElement.classList.remove('aft');
    if (g && G.learn && !(M && M.end)) { try { G.learn.mark(app.querySelector('.gview')); } catch (e) { /* bỏ qua */ } }
    document.documentElement.classList.toggle('gl-open', !!app.querySelector('.glc'));
    if (ui.glossF) { ui.glossF = false; const c = app.querySelector('.glc'); if (c) c.focus({ preventScroll: true }); }
    if (key !== ui.focusKey) {
      ui.focusKey = key; window.scrollTo(0, 0);
      const h = document.getElementById('h'); if (h) h.focus({ preventScroll: true });
      if (fresh && M && M.open) { const t = `${M.open.kicker}. ${M.open.title}. ${M.open.move}.`; say(G.anon ? G.anon(ui.screen, t) : t); }
    } else if (ui.tabScroll) window.scrollTo(0, 0);
    else window.scrollTo(0, y);
    ui.tabScroll = false;
    // v1.13.1: máy tính, cột tin cao bằng cột lệnh và cuộn bên trong; còn chữ bên dưới thì hiện dòng "cuộn để đọc tiếp"
    app.querySelectorAll('.gview .lside > .lnews, .gview .lside > .ldesk').forEach((e, i) => {
      if (sameK && sideY[i]) e.scrollTop = sideY[i];
      const f = () => e.classList.toggle('more', e.scrollHeight - e.clientHeight - e.scrollTop > 24);
      f(); e.addEventListener('scroll', f, { passive: true });
    });
    // v1.12: mở bảng chi tiết thì đưa tiêu điểm vào bảng; đóng thì trả về mã vừa mở
    { const t = app.querySelector('.gview .tkt'), o = app.querySelector('.gview .tk-ov'); if (o) app.appendChild(o); if (t) app.appendChild(t); } // ra ngoài .gview để nằm trên thanh trên/dưới
    document.documentElement.classList.toggle('tk-open', !!app.querySelector('.tkt'));
    if (ui.tkF) { ui.tkF = false; const t = app.querySelector('.tkt'); if (t) t.focus({ preventScroll: true }); }
    if (ui.tkBack) { ui.tkBack = false; const b = ui.tkLast && app.querySelector(`button.wn[data-a="${ui.tkLast}"]`) || app.querySelector(`.pb-r[data-a="${ui.tkLast}"]`); if (b) b.focus({ preventScroll: true }); }
    if (ui.tk) ui.tkLast = ui.tk.a; else if (!app.querySelector('.tkt')) ui.tk = null;
    if (ui.jump) {
      ui.jump = false;
      const cb = app.querySelector(M ? `.gview [data-act="${M.commit}"]` : 'x'), sec = cb && (cb.closest('section') || cb.closest('.paper'));
      if (sec) { const top = sec.getBoundingClientRect().top + window.scrollY - (document.querySelector('.cbar') ? document.querySelector('.cbar').offsetHeight + 8 : 8); window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' }); }
    }
  }

  /* ---------- v1.9 · lớp điện thoại cho màn chơi ---------- */
  function postGame(M) {
    const gv = app.querySelector('.gview'); if (!gv) return;
    const small = narrow();
    // Màn giới thiệu chia trang
    const pgs = [...gv.querySelectorAll('[data-pg]')].map((e) => +e.dataset.pg), n = pgs.length ? Math.max(...pgs) : 0;
    if (!n) ui.ipg = 1;
    else {
      if (ui.ipg > n) ui.ipg = n;
      gv.dataset.ipg = ui.ipg;
      const p = gv.querySelector('.paper');
      if (p) p.insertAdjacentHTML('beforeend', `<div class="ipager" role="group" aria-label="Trang giới thiệu"><button class="btn ghost" data-act="ipg" data-d="-1" ${ui.ipg <= 1 ? 'hidden' : ''}>← Trước</button><span class="ipdots" aria-label="Trang ${ui.ipg}/${n}">${Array.from({ length: n }, (_, i) => `<i class="${i + 1 === ui.ipg ? 'on' : ''}"></i>`).join('')}</span><button class="btn primary" data-act="ipg" data-d="1" ${ui.ipg >= n ? 'hidden' : ''}>Tiếp →</button></div>`);
    }
    // Tin tức thu gọn thành một dòng, chạm để mở
    if (small && M && M.live) gv.querySelectorAll('.wnews li').forEach((li, i) => { li.dataset.act = 'nx'; li.dataset.i = i; li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-expanded', String(!!ui.nopen[i])); if (ui.nopen[i]) li.classList.add('open'); });
    // Kết quả phiên: cửa sổ trượt lên, vuốt xuống để sang phiên sau
    const nx = gv.querySelector('.nrow [data-act$="next"]');
    document.documentElement.classList.toggle('aft', !!nx);
    if (nx) {
      gv.classList.add('aft');
      gv.insertAdjacentHTML('afterbegin', `<div class="shgrab" aria-hidden="true"><i></i><span>Vuốt xuống để ${esc(nx.textContent.trim().replace(/^./, (c) => c.toLowerCase()))}</span></div>`);
      if (small) sheetSwipe(gv, nx);
    }
  }
  function sheetSwipe(gv, nx) {
    let y0 = null, dy = 0;
    gv.addEventListener('touchstart', (e) => { y0 = gv.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    gv.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { gv.style.transform = `translateY(${dy}px)`; gv.style.transition = 'none'; } }, { passive: true });
    gv.addEventListener('touchend', () => { if (y0 == null) return; gv.style.transition = ''; if (dy > 110) { gv.style.transform = 'translateY(100%)'; setTimeout(() => nx.click(), 160); } else gv.style.transform = ''; y0 = null; });
  }
  if (window.matchMedia) { const mq = matchMedia('(max-width: 900px)'); (mq.addEventListener ? mq.addEventListener('change', () => render()) : mq.addListener(() => render())); }

  /* ---------- Thao tác ---------- */
  const ACT = {
    go: (d) => { ui.screen = d.to === 'journey' ? 'home' : d.to; ui.confirmReset = false; ui.tk = null; ui.gloss = null; },
    // v1.12: bảng chi tiết một mã (biểu đồ + đặt lệnh)
    tkOpen: (d) => { ui.tk = { a: d.a, side: d.s === 'sell' ? 'sell' : 'buy', amt: null }; ui.tkF = true; },
    tkClose: () => { ui.tk = null; ui.tkBack = true; },
    gloss: (d) => { if (G.learn && G.learn.T[d.g]) { ui.gloss = d.g; ui.glossF = true; } },
    glossX: () => { ui.gloss = null; },
    hintX: () => { store.settings.hintHome = true; },
    tkSide: (d) => { if (ui.tk) { ui.tk.side = d.s === 'sell' ? 'sell' : 'buy'; ui.tk.amt = null; ui.tkOnly = true; } },
    tkAmt: (d) => { if (ui.tk) { ui.tk.amt = Math.max(0, Number(d.v) || 0); ui.tkOnly = true; } },
    play: (d) => { if (GAME[d.m]) { ui.screen = d.m; ui.intro = d.m; ui.ipg = 1; ui.gloss = null; store.settings.hintHome = true; } },
    setting: (d) => { const k = d.k; if (k === 'admin') return; store.settings[k] = k === 'pace' ? +d.v : k === 'diff' ? (d.v === 'crisis' ? 'crisis' : 'normal') : k === 'musicSrc' ? (d.v === 'synth' ? 'synth' : 'track') : d.v === 'true'; AU.setLevels(store.settings); if (k === 'sound' && store.settings.sound) sfx('bell'); },
    mute: () => { store.settings.muted = !store.settings.muted; AU.setLevels(store.settings); say(store.settings.muted ? 'Đã tắt tiếng.' : 'Đã bật tiếng.'); },
    pause: () => { if (!clock.paused && clock.pauses >= MAX_PAUSE) return; if (!clock.paused) clock.pauses++; clock.paused = !clock.paused; saveClock(); say(clock.paused ? `Đã tạm dừng đồng hồ. Còn ${MAX_PAUSE - clock.pauses} lần tạm dừng trong phiên này.` : 'Đồng hồ chạy tiếp.'); },
    jump: () => { ui.jump = true; },
    tab: (d) => { if (['news', 'board', 'port', 'ord'].includes(d.t)) { ui.tab = d.t; ui.tabScroll = true; if (d.t === 'ord') store.settings.hintOrd = true; } },
    big: (d) => { ui.big = d.v === '1'; },
    fold: (d) => { ui.folds[d.k] = !ui.folds[d.k]; },
    nx: (d) => { ui.nopen[d.i] = !ui.nopen[d.i]; },
    ipg: (d) => { ui.ipg = Math.max(1, ui.ipg + (+d.d || 0)); ui.tabScroll = true; },
    comicReplay: () => { const g = game(); if (g && G.comic) G.comic.replay(ui.screen, g.meta(store), g); },
    adminTap: () => { const now = Date.now(); ui.taps = (ui.tapT && now - ui.tapT < 1500 ? (ui.taps || 0) : 0) + 1; ui.tapT = now; if (ui.taps >= 5) { ui.taps = 0; ui.adminOpen = true; ui.adminMsg = ''; } },
    adminClose: () => { ui.adminOpen = false; ui.adminMsg = ''; },
    adminOut: () => { store.settings.admin = false; ui.adminOpen = false; toast('Đã đăng xuất quản trị.'); },
    reset: () => { if (!ui.confirmReset) { ui.confirmReset = true; return; } const st = store.settings; store = { settings: st }; clock.key = ''; ui.confirmReset = false; ui.screen = 'home'; toast('Đã xoá dữ liệu game.'); },
  };
  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act;
    AU.unlock();
    if (/^[ZTV](ord|set)$/.test(a) && Number(el.dataset.v)) sfx(Number(el.dataset.v) > 0 ? 'buy' : 'sell'); else if (a === 'Zclose' || /^[TV]all$/.test(a)) sfx('sell'); else if (!/commit|start/i.test(a)) sfx('click');
    if (BYP[a[0]] && BYP[a[0]].act[a]) BYP[a[0]].act[a](store, el.dataset);
    else if (ACT[a]) ACT[a](el.dataset);
    else return;
    if (/^[ZTV]commit$/.test(a)) { const M = game() && game().meta(store); if (M && !M.live) sfx('close'); }
    persist(); render();
  });

  // v1.12: ô nhập số tiền trong bảng chi tiết; Esc đóng bảng; Enter mở mã trên bảng giá
  // Không vẽ lại khi gõ (vẽ lại lúc rời ô sẽ nuốt mất cú bấm "Đặt lệnh"): chỉ cập nhật nút đặt lệnh tại chỗ
  const tkVal = (i) => Math.max(0, Math.min(Number(i.dataset.max) || 0, (Number(String(i.value).replace(',', '.')) || 0) / (Number(i.dataset.k) || 1)));
  const tkIn = (ev) => {
    const i = ev.target.closest && ev.target.closest('[data-tkin]'); if (!i || !ui.tk) return;
    const v = tkVal(i), go = app.querySelector('.tk-go .btn.primary'); ui.tk.amt = v;
    if (go) { go.dataset.v = String(ui.tk.side === 'sell' ? -v : v); go.disabled = !(v > 0); const t = go.querySelector('.tk-v'); if (t) t.textContent = ''; }
    if (ev.type === 'change') i.value = String(Math.round(v * (Number(i.dataset.k) || 1) * 1e6) / 1e6);
    app.querySelectorAll('.tk-q .chip').forEach((c) => c.setAttribute('aria-pressed', String(Math.abs(Number(c.dataset.v) - v) < 1e-9)));
    // v1.13: cảnh báo hạn mức cập nhật theo số tiền đang gõ
    const wb = app.querySelector('.tk-warn[data-lim]');
    if (wb && G.mandate) { try { const wn = G.mandate.warnFor(JSON.parse(wb.dataset.lim), ui.tk.side === 'sell' ? -v : v); wb.hidden = !wn; wb.className = 'tk-warn' + (wn ? ' ' + wn.lvl : ''); wb.textContent = wn ? wn.t : ''; } catch (e) { /* bỏ qua */ } }
  };
  app.addEventListener('input', tkIn); app.addEventListener('change', tkIn);
  app.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ui.gloss) { ev.preventDefault(); ui.gloss = null; render(); return; }
    if (ev.key === 'Escape' && ui.tk) { ev.preventDefault(); ui.tk = null; ui.tkBack = true; render(); return; }
    if (ev.key === 'Enter' && ev.target.closest && ev.target.closest('[data-tkin]')) { ev.preventDefault(); ev.target.blur(); return; }
    const r = ev.target.closest && ev.target.closest('[data-act=tkOpen]'); if (r && r.tagName !== 'BUTTON' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); r.click(); }
  });
  // v1.9: thẻ tin thu gọn mở được bằng bàn phím
  app.addEventListener('keydown', (ev) => { const li = ev.target.closest && ev.target.closest('li[data-act=nx]'); if (li && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); li.click(); } });
  app.addEventListener('submit', (ev) => {
    const f = ev.target.closest('form[data-form=admin]'); if (!f) return;
    ev.preventDefault();
    if (ui.adminLock && Date.now() < ui.adminLock) return;
    const u = String(f.elements.u.value || '').trim(), pw = String(f.elements.p.value || '');
    sha256Hex(`planora|${u}|${pw}`).then((h) => {
      if (h === ADMIN_HASH) { store.settings.admin = true; ui.adminOpen = false; ui.adminMsg = ''; ui.adminFails = 0; persist(); toast('Đã đăng nhập quản trị.'); }
      else { ui.adminFails = (ui.adminFails || 0) + 1; ui.adminMsg = 'Sai tài khoản hoặc mật khẩu.'; if (ui.adminFails >= 5) { ui.adminFails = 0; ui.adminLock = Date.now() + 30000; ui.adminMsg = 'Sai quá 5 lần. Thử lại sau 30 giây.'; setTimeout(() => { if (ui.screen === 'settings') render(); }, 30200); } }
      render(); const nf = app.querySelector('form[data-form=admin] input[name=u]'); if (nf && ui.adminMsg) nf.focus();
    }).catch(() => { ui.adminMsg = 'Trình duyệt này không hỗ trợ đăng nhập.'; render(); });
  });
  app.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-vol]'); if (!el) return;
    store.settings[el.dataset.vol] = Math.max(0, Math.min(1, +el.value / 100)); AU.unlock(); AU.setLevels(store.settings); persist();
  });
  app.addEventListener('change', (ev) => { const el = ev.target.closest('[data-vol]'); if (el && el.dataset.vol === 'sfxVol') sfx('buy'); });
  // Trình duyệt chỉ cho phát âm thanh sau thao tác đầu tiên của người dùng
  ['pointerdown', 'keydown'].forEach((e) => window.addEventListener(e, () => AU.unlock(), { once: true }));

  // Nút quay lại của trình duyệt: về trang chính thay vì rời trang
  try {
    history.replaceState({ planora: 0 }, ''); history.pushState({ planora: 1 }, '');
    window.addEventListener('popstate', () => {
      if (ui.screen === 'home') { history.back(); return; }
      ui.screen = 'home'; render();
      try { history.pushState({ planora: 1 }, ''); } catch (e) { /* bỏ qua */ }
    });
  } catch (e) { /* khung nhúng không cho dùng lịch sử */ }

  AU.setLevels(store.settings);
  render();
  G.ui = { render, state: ui, clock, get store() { return store; } };
})();
