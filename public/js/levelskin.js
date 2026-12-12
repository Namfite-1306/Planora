/* Planora · levelskin.js · bản sắc riêng của từng màn (v1.8)
 * Nền navy/teal của trang chính giữ nguyên; mỗi màn chỉ thêm MỘT màu nhấn, một hoa văn mảnh,
 * một biểu tượng và một cảnh minh hoạ nét mảnh cùng họ với nét khắc trên ảnh bìa.
 *   I   Mùa hè tiền rẻ      đồng đỏ #D08A5A · cột đá, băng giấy báo giá, chuông khai sàn
 *   II  Nhịp bảy phần trăm  ngọc bích #4FC79A · phố, cần cẩu, xe máy, bảng điện chứng khoán
 *   III Trời quang mây tạnh xanh trời #6CC4F0 · cảng, container, tàu hàng, cẩu bờ
 * Khi có cú sốc (chỉ báo rủi ro: TĂNG), mỗi màn đổi không khí theo cách riêng: giấy bay / phố vắng / mây đen.
 * Không nhắc năm thật ở bất cứ đâu.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const LV = {
    wall: { n: 'I', c: '#d08a5a', rgb: '208,138,90' },
    trip: { n: 'II', c: '#4fc79a', rgb: '79,199,154' },
    tar: { n: 'III', c: '#6cc4f0', rgb: '108,196,240' },
  };
  const svgUri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

  /* ---------- biểu tượng 24×24, nét mảnh, theo màu chữ ---------- */
  const ICO = {
    // v1.9: đền ngân hàng thay cho chuông (chuông nhỏ trên thanh trên cùng dễ bị đọc nhầm thành biểu tượng thông báo)
    wall: '<path d="M3 9l9-5 9 5z"/><path d="M4 10.5h16"/><path d="M6.5 12v6M10 12v6M14 12v6M17.5 12v6"/><path d="M3 20h18"/>',
    // v1.9: cần cẩu và dãy nhà phố thay cho xe máy
    trip: '<path d="M5 21V4"/><path d="M3 4h13"/><path d="M5 4l3-2 8 2"/><path d="M14 4v4"/><path d="M13 8h2v2h-2z"/><path d="M10 21v-6h4v6"/><path d="M14 21v-9h5v9"/><path d="M2 21h20"/>',
    tar: '<path d="M3 15h18l-2.5 4h-13z"/><path d="M6 15v-4h12v4"/><path d="M9 11V8h6v3"/><path d="M12 8V5"/><path d="M2 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>',
  };
  const ico = (m) => (ICO[m] ? `<svg class="lv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[m]}</svg>` : '');

  /* ---------- hoa văn chạy ngang (dùng cho thanh trên cùng, cảnh mở đầu) ---------- */
  function pattern(m, shock) {
    const c = LV[m].c;
    if (m === 'wall') return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" fill="none" stroke="${c}" stroke-width="1.2"><path d="M8 12h36L26 5z"/><path d="M8 12v2h36v-2"/>${[12, 20, 28, 36].map((x) => `<path d="M${x} 14v18"/>`).join('')}<path d="M6 32h40M4 35h44"/><path d="M52 24c10-10 20 8 30-2s20 8 36-4" stroke-dasharray="3 3"/><path d="M52 27c10-10 20 8 30-2s20 8 36-4" opacity=".6"/></svg>`);
    if (m === 'trip') return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40" fill="none" stroke="${c}" stroke-width="1.2"><path d="M20 38V6M10 8h46M20 6l-10 2M20 12l30-4M48 8v10"/><path d="M46 18h4v4h-4z"/><path d="M64 38V22h14v16M82 38V16h12v22M98 38V26h18v12M120 38V20h10v18"/>${[66, 72, 84, 90, 100, 108, 122].map((x) => `<path d="M${x} 28h3" opacity=".7"/>`).join('')}<path d="M136 38V30h20v8" /><path d="M0 38h160" opacity=".6"/></svg>`);
    const X = shock ? '#ff5a47' : c;
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="140" height="40" fill="none" stroke="${c}" stroke-width="1.2"><path d="M8 38V4M8 6h34M8 10l28-4M30 6v10"/><path d="M27 16h6v3h-6z"/>${[[48, 22], [66, 22], [84, 22], [57, 12], [75, 12]].map(([x, y]) => `<rect x="${x}" y="${y}" width="17" height="9"/><path d="M${x + 4} ${y + 2}v5M${x + 8} ${y + 2}v5M${x + 12} ${y + 2}v5" opacity=".5"/>`).join('')}${shock ? [[48, 22], [75, 12]].map(([x, y]) => `<path d="M${x + 2} ${y + 1}l13 7M${x + 15} ${y + 1}l-13 7" stroke="${X}" stroke-width="1.8"/>`).join('') : ''}<path d="M44 31h62l-4 6H48z"/><path d="M0 39c6 0 6-2 12-2s6 2 12 2 6-2 12-2 6 2 12 2 6-2 12-2 6 2 12 2 6-2 12-2 6 2 12 2 6-2 12-2 6 2 12 2" opacity=".7"/></svg>`);
  }

  /* ---------- cảnh minh hoạ 320×140 (cảnh mở đầu, ô "Bạn vừa đi qua") ---------- */
  function scene(m, shock) {
    const c = LV[m].c, s = `fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
    let b = '';
    if (m === 'wall') {
      b = `<path d="M90 44h140L160 18z"/><path d="M90 44v6h140v-6"/>${[104, 128, 152, 176, 200, 216].map((x) => `<path d="M${x} 50v52"/><path d="M${x - 4} 50h8M${x - 4} 102h8"/>`).join('')}
        <path d="M84 102h152M78 110h164M72 118h176"/><circle cx="160" cy="34" r="5"/>
        <path d="M20 70c30-30 50 20 80-6s40 24 70-4 50 18 70-8 40 20 80-10" stroke-dasharray="4 4"/><path d="M20 75c30-30 50 20 80-6s40 24 70-4 50 18 70-8 40 20 80-10" opacity=".55"/>
        <g transform="translate(36 14)"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></g>`;
    } else if (m === 'trip') {
      b = `<path d="M40 126V22M24 26h96M40 22l-16 4M40 32l64-8M100 24v26"/><path d="M95 50h10v8H95z"/>
        <path d="M130 126V74h34v52M172 126V60h26v66M206 126V84h40v42"/>${[138, 148, 180, 188, 214, 230].map((x, i) => `<path d="M${x} ${86 + (i % 2) * 14}h5"/>`).join('')}
        <rect x="252" y="40" width="56" height="40" rx="3"/><path d="M260 70v-10M268 70v-18M276 70v-6M284 70v-14M292 70v-22M300 70v-12" stroke="${shock ? '#ff5a47' : '#3ccf7a'}"/><path d="M280 80v46"/>
        <g transform="translate(60 98)"><circle cx="8" cy="20" r="8"/><circle cx="42" cy="20" r="8"/><path d="M8 20l12-14h14l8 14M20 6l-3-6h-5M34 6l5-6h5"/></g>
        <path d="M0 128h320" opacity=".6"/>`;
    } else {
      const crates = [[120, 70], [150, 70], [180, 70], [210, 70], [135, 54], [165, 54], [195, 54]];
      b = `<path d="M40 112V14M30 16h80M40 22l60-8M92 14v30"/><path d="M86 44h12v6H86z"/>
        ${crates.map(([x, y]) => `<rect x="${x}" y="${y}" width="28" height="15"/>`).join('')}
        ${shock ? [[150, 70], [195, 54]].map(([x, y]) => `<path d="M${x + 4} ${y + 3}l20 9M${x + 24} ${y + 3}l-20 9" stroke="#ff5a47" stroke-width="2.4"/>`).join('') : ''}
        <path d="M108 86h150l-14 20H122z"/><path d="M236 86V62h14v24"/><path d="M243 62v-8"/>
        <path d="M0 118c14 0 14-5 28-5s14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5"/>
        <path d="M10 130c14 0 14-5 28-5s14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5 14-5 28-5 14 5 28 5" opacity=".5"/>`;
    }
    return `<svg class="lv-scene" viewBox="0 0 320 140" ${s} aria-hidden="true">${b}</svg>`;
  }

  /* ---------- lớp hiệu ứng khi có cú sốc ---------- */
  function fx(m, shock, reduced) {
    let el = document.getElementById('lvfx');
    const want = shock && !reduced && (m === 'wall' || m === 'tar');
    if (!want) { if (el) el.remove(); return; }
    if (el && el.dataset.m === m) return;
    if (el) el.remove();
    el = document.createElement('div'); el.id = 'lvfx'; el.dataset.m = m; el.className = 'lvfx lvfx-' + m; el.setAttribute('aria-hidden', 'true');
    if (m === 'wall') { let h = ''; for (let i = 0; i < 12; i++) h += `<i style="--x:${(i * 83) % 100}vw;--d:${(i * 0.7) % 6}s;--t:${7 + (i % 4)}s;--r:${(i % 2 ? 1 : -1) * (180 + i * 30)}deg"></i>`; el.innerHTML = h; }
    else el.innerHTML = '<i></i><i></i><i></i>';
    document.body.appendChild(el);
  }

  /* ---------- cảnh mở đầu ~3 giây khi vào màn ---------- */
  function intro(m, title) {
    const L = LV[m]; if (!L) return;
    const old = document.getElementById('lvintro'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'lvintro'; el.className = 'lvintro'; el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--lv', L.c); el.style.setProperty('--lv-pat', pattern(m, false));
    el.innerHTML = `<div class="lvi-in">${scene(m, false)}<small>Chuyến đi ${L.n}</small><b>${title.replace(/[<>&]/g, '')}</b><span class="lvi-pat"></span></div>`;
    document.body.appendChild(el);
    // v1.9: cảnh mở đầu ngắn hơn (khoảng 1,8 giây), nền đặc và chạm để bỏ qua, không để trang phía sau lộ ra mờ mờ
    el.addEventListener('click', () => el.remove());
    setTimeout(() => el.remove(), 1900);
  }

  /* ---------- áp cho cả trang ---------- */
  function apply(root, m, shock, reduced) {
    const L = LV[m];
    if (!L) { delete root.dataset.lv; ['--lv', '--lv-rgb', '--lv-pat', '--lv-art'].forEach((k) => root.style.removeProperty(k)); fx('', false, reduced); return; }
    if (root.dataset.lv !== m || root.dataset.lvShock !== String(!!shock)) {
      root.dataset.lv = m; root.dataset.lvShock = String(!!shock);
      root.style.setProperty('--lv', L.c); root.style.setProperty('--lv-rgb', L.rgb);
      root.style.setProperty('--lv-pat', pattern(m, shock));
      root.style.setProperty('--lv-art', svgUri(scene(m, shock).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')));
    }
    fx(m, shock, reduced);
  }

  G.lvskin = { LV, ico, scene, pattern, intro, apply };
})();
