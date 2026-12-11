/* Planora · app.js · vỏ game v1.1
 * Hai phần: Giả định (Phố Wall 2008, js/scenario-2008.js) và Hành trình thời gian (Việt Nam 2019–2020, js/trip-2020.js).
 * Vỏ lo: trang chính, thanh khủng hoảng (phiên, ngày, tài sản, mức hoảng loạn, đồng hồ phiên), màn mở phiên, cài đặt, lưu.
 * Mỗi phần cung cấp view(store,h), act{}, meta(store). Thao tác Z… thuộc 2008, T… thuộc 2020.
 */
(function () {
  const G = window.PLANORA, KEY = 'planora.v02';
  const app = document.getElementById('app'), live = document.getElementById('live');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ---------- Lưu ---------- */
  function load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    s.settings = Object.assign({ sound: true, music: true, musicVol: 0.6, sfxVol: 0.8, muted: false, reduced: false, pace: 90, diff: 'normal' }, s.settings || {});
    if (s.settings.audioV !== 3) { s.settings.sound = true; s.settings.music = true; s.settings.audioV = 3; } // v1.3: bật âm thanh và nhạc mặc định
    if (s.settings.pace === undefined || ![0, 60, 90].includes(+s.settings.pace)) s.settings.pace = 90;
    return s;
  }
  let store = load(), saveWarn = false;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { saveWarn = true; } }
  const ui = { screen: 'home', focusKey: '', toast: null, confirmReset: false, fresh: false, overlay: null };
  const GAME = { wall: G.scenario, trip: G.trip };
  const game = () => GAME[ui.screen] || null;
  const reduced = () => !!store.settings.reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Âm thanh: js/audio.js (nhạc nền tự sinh + hiệu ứng) ---------- */
  const AU = G.audio || { sfx() {}, unlock() {}, setLevels() {}, setState() {} };
  function sfx(kind) { AU.sfx(kind); }
  function say(t) { if (live) { live.textContent = ''; setTimeout(() => (live.textContent = t), 30); } }
  function toast(t, ms = 2800) { ui.toast = t; setTimeout(() => { if (ui.toast === t) { ui.toast = null; render(); } }, ms); }

  /* ---------- Đồng hồ phiên ---------- */
  const clock = { key: '', left: 0, wait: 0, paused: false, warned: false };
  function clockText() {
    const pace = +store.settings.pace;
    if (!pace) return '<span class="clk off" id="clk" title="Đồng hồ phiên đang tắt">∞</span>';
    const m = Math.floor(clock.left / 60), s = clock.left % 60;
    return `<span class="clk${clock.left <= 10 ? ' hot' : ''}${clock.paused ? ' paused' : ''}" id="clk" role="timer" aria-label="Thời gian còn lại của phiên">${m}:${String(s).padStart(2, '0')}</span>`;
  }
  function tick() {
    const g = game(); if (!g || !+store.settings.pace || clock.paused || document.hidden) return;
    const M = g.meta(store); if (!M.live || M.key !== clock.key) return;
    if (clock.wait > 0) { clock.wait--; return; }
    clock.left = Math.max(0, clock.left - 1);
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
    sfx('timeup'); toast(msg, 3600); persist(); render();
  }
  setInterval(tick, 1000);

  /* ---------- Trang chính ---------- */
  function vHome() {
    const S = G.scenario, T = G.trip;
    const drop = (s) => Math.min(...s) / s[0] - 1;
    const card = (o) => `<article class="mode ${o.cls}">
      <div class="mk">${o.kicker}</div>
      <h2>${o.title}</h2>
      <p class="md">${o.dates}</p>
      <div class="msp">${o.spark}<span class="mdrop">${o.drop}</span></div>
      <p class="mh">${o.hook}</p>
      <div class="mfoot"><small>${esc(o.status)}</small><button class="btn primary" data-act="play" data-m="${o.m}">${o.started ? '▶ Tiếp tục' : o.btn}</button></div>
    </article>`;
    return `<div class="home">
      <header class="hm-top"><div class="brand" id="h" tabindex="-1">PLANORA<span class="cur" aria-hidden="true">▍</span></div>
        <span class="row" style="gap:6px">${muteBtn()}<button class="btn ghost small" data-act="go" data-to="settings">Cài đặt</button></span></header>
      <p class="hm-tag">Hai cơn bão thị trường. Giá thật, tiền ảo, và đồng hồ không chờ ai.</p>
      <div class="modes">
        ${S ? card({ cls: 'm08', m: 'wall', kicker: 'Giả định', title: 'Phố Wall 2008', dates: '12/9/2008 → 31/12/2009 · 8 phiên', spark: S.spark(), drop: `S&P 500 ${nf(drop(S.PX.spx) * 100, 0)}% tới đáy`,
          hook: 'Lehman còn ba ngày. Cầm quỹ, ra lệnh, sống sót qua cơn bán tháo.', status: S.status(store), started: S.started(store), btn: 'Vào sàn' }) : ''}
        ${T ? card({ cls: 'm20', m: 'trip', kicker: 'Hành trình thời gian', title: 'Việt Nam 2019–2020', dates: '31/12/2019 → 30/6/2020 · 6 phiên', spark: T.spark(), drop: `VN-Index ${nf(drop(T.PX.vni) * 100, 0)}% trong ba tháng`,
          hook: 'Quay về đêm giao thừa 2019. Một tỷ đồng, và không ai biết điều gì sắp đến.', status: T.status(store), started: T.started(store), btn: 'Lên đường' }) : ''}
      </div>
      <p class="hm-foot">Giá lịch sử từ FRED, Yahoo Finance, HOSE · tiến trình lưu trên trình duyệt này${AU.track && AU.track.active ? `<br>Nhạc: ${esc(AU.track.credit)}` : ''}</p>
    </div>`;
  }

  function vSettings() {
    const st = store.settings;
    const opt = (k, v, t) => `<button class="chip" aria-pressed="${String(st[k]) === String(v)}" data-act="setting" data-k="${k}" data-v="${v}">${t}</button>`;
    return `<div class="paper set"><h2 id="h" tabindex="-1">Cài đặt</h2>
      <div class="field"><h3>Đồng hồ phiên</h3><div class="chips">${opt('pace', 60, 'Gấp · 60 giây')}${opt('pace', 90, 'Vừa · 90 giây')}${opt('pace', 0, 'Tắt')}</div>
        <p class="small muted">Hết giờ, phiên đóng cửa với những lệnh bạn đã đặt. Độ khó Khủng hoảng luôn dùng 45 giây.</p></div>
      <div class="field"><h3>Độ khó</h3><div class="chips">${opt('diff', 'normal', 'Thường')}${opt('diff', 'crisis', 'Khủng hoảng')}</div>
        <p class="small muted">${esc(G.siren ? G.siren.DIFF[st.diff === 'crisis' ? 'crisis' : 'normal'].desc : '')} Áp dụng từ lượt chơi mới.</p></div>
      <div class="field"><h3>Nhạc nền</h3><div class="chips">${opt('music', true, 'Bật')}${opt('music', false, 'Tắt')}</div>
        <div class="chips" style="margin-top:8px">${opt('musicSrc', 'track', 'Why Do I (bản bỏ lời)')}${opt('musicSrc', 'synth', 'Nhạc tự sinh')}</div>
        ${st.musicSrc !== 'synth' && AU.track && AU.track.ok === false ? '<p class="small muted">Chưa thấy tệp audio/bgm.mp3 trong thư mục game, đang dùng nhạc tự sinh.</p>' : ''}
        <label class="vol">Âm lượng <input type="range" min="0" max="100" value="${Math.round((st.musicVol ?? 0.6) * 100)}" data-vol="musicVol" aria-label="Âm lượng nhạc nền"></label>
        <p class="small muted">${st.musicSrc === 'synth' ? 'Nhạc tự sinh trong trình duyệt, nhịp nhanh và căng dần theo mức hoảng loạn của thị trường.' : 'Nhạc: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], đã bỏ lời. Nhạc to dần khi thị trường hoảng.'}</p></div>
      <div class="field"><h3>Hiệu ứng âm thanh</h3><div class="chips">${opt('sound', true, 'Bật')}${opt('sound', false, 'Tắt')}</div>
        <label class="vol">Âm lượng <input type="range" min="0" max="100" value="${Math.round((st.sfxVol ?? 0.8) * 100)}" data-vol="sfxVol" aria-label="Âm lượng hiệu ứng"></label></div>
      <div class="field"><h3>Giảm chuyển động</h3><div class="chips">${opt('reduced', true, 'Bật')}${opt('reduced', false, 'Tắt')}</div></div>
      <div class="field"><h3>Dữ liệu</h3><p class="small">${saveWarn ? 'Trình duyệt này không cho lưu. Đóng trang là mất tiến trình.' : 'Tiến trình được lưu trên thiết bị này.'}</p>
        <button class="btn small warn" data-act="reset">${ui.confirmReset ? 'Bấm lần nữa để xoá hết' : 'Xoá dữ liệu game'}</button></div>
      <div class="row end"><button class="btn primary" data-act="go" data-to="home">Xong</button></div></div>`;
  }

  /* ---------- Thanh khủng hoảng + màn mở phiên ---------- */
  function bar(M) {
    const p = Math.round(M.panic * 100);
    const lvl = p >= 75 ? 'Hoảng loạn' : p >= 50 ? 'Sợ hãi' : p >= 30 ? 'Bất an' : 'Bình lặng';
    return `<header class="cbar">
      <button class="btn small ghost" data-act="go" data-to="home" aria-label="Thoát về trang chính, tiến trình được lưu">← Thoát</button>
      <div class="cb-t"><b>${esc(M.label)}</b><small>${esc([M.sess, M.date].filter(Boolean).join(' · '))}</small></div>
      ${M.equity ? `<div class="cb-e"><small>Tài sản</small><b>${esc(M.equity)}</b></div>` : ''}
      <div class="cb-p" title="Mức hoảng loạn của thị trường, tính từ dữ liệu thật"><small>${lvl}</small><span class="pm" role="meter" aria-label="Mức hoảng loạn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></span></div>
      ${muteBtn()}
      ${M.live ? `<div class="cb-c">${clockText()}${+store.settings.pace ? `<button class="btn small ghost" data-act="pause" aria-label="${clock.paused ? 'Chạy tiếp đồng hồ' : 'Tạm dừng đồng hồ'}">${clock.paused ? '▶' : '❚❚'}</button>` : ''}</div>` : ''}
    </header>`;
  }
  function overlay(o) {
    return `<div class="sopen${o.up ? ' up' : ' dn'}" aria-hidden="true"><div><small>${esc(o.kicker)}</small><b>${esc(o.title)}</b><span>${esc(o.move)}</span>${o.siren ? `<em class="so-s s-${o.siren}">${o.siren === 'up' ? 'Còi báo động: rủi ro đang tăng' : o.siren === 'down' ? 'Còi tắt: rủi ro có vẻ dịu' : 'Còi ngập ngừng'}</em>` : ''}</div></div>`;
  }

  function muteBtn() { const m = store.settings.muted; return `<button class="btn small ghost mute" data-act="mute" aria-label="${m ? 'Bật tiếng' : 'Tắt tiếng'}" title="${m ? 'Bật tiếng' : 'Tắt tiếng'}">${m ? '🔇' : '🔊'}</button>`; }

  /* ---------- Vẽ ---------- */
  function render() {
    const root = document.documentElement;
    root.classList.toggle('reduced', reduced());
    const g = game();
    let html = '', key = ui.screen, fresh = false, M = null;
    if (g) {
      M = g.meta(store);
      if (M.live && M.key !== clock.key) {
        clock.key = M.key; clock.left = +store.settings.pace ? (M.diff === 'crisis' ? 45 : +store.settings.pace) : 0; clock.wait = reduced() ? 0 : 2; clock.paused = false;
        fresh = true; sfx(M.siren === 'up' ? 'siren' : 'bell');
      }
      root.style.setProperty('--panic', M.panic.toFixed(2)); root.classList.toggle('siren-up', M.siren === 'up');
      AU.setState({ mode: 'game', panic: M.panic, siren: M.siren === 'up', hurry: M.live && +store.settings.pace > 0 && clock.left <= 10 && clock.key === M.key && !fresh, paused: M.live && clock.paused });
      if (M.key !== ui.audioKey) {
        const prevKey = ui.audioKey; ui.audioKey = M.key;
        if (prevKey && M.after) { const k = M.after.ev.some((e) => e === 'mc' || e === 'cut' || e === 'bust') ? 'alarm' : M.after.rel <= -0.08 ? 'bigdrop' : M.after.rel < -0.002 ? 'loss' : M.after.rel > 0.002 ? 'gain' : null; if (k) setTimeout(() => sfx(k), 650); }
        if (prevKey && M.end) setTimeout(() => sfx(M.end.win ? 'win' : 'lose'), 300);
      }
      key = M.key;
      html = bar(M) + `<div class="gview">${g.view(store, { esc })}</div>` + (fresh && M.open && !reduced() ? overlay(Object.assign({ siren: M.siren }, M.open)) : '');
    } else {
      root.style.setProperty('--panic', ui.screen === 'home' ? '0.25' : '0'); root.classList.remove('siren-up');
      AU.setState({ mode: 'home', siren: false, hurry: false, paused: false }); ui.audioKey = '';
      html = ui.screen === 'settings' ? vSettings() : vHome();
    }
    root.classList.toggle('in-game', !!g);
    const y = window.scrollY;
    app.classList.toggle('fresh', fresh);
    app.innerHTML = html + (ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '');
    if (key !== ui.focusKey) {
      ui.focusKey = key; window.scrollTo(0, 0);
      const h = document.getElementById('h'); if (h) h.focus({ preventScroll: true });
      if (fresh && M && M.open) say(`${M.open.kicker}. ${M.open.title}. ${M.open.move}.`);
    } else window.scrollTo(0, y);
  }

  /* ---------- Thao tác ---------- */
  const ACT = {
    go: (d) => { ui.screen = d.to === 'journey' ? 'home' : d.to; ui.confirmReset = false; },
    play: (d) => { if (GAME[d.m]) ui.screen = d.m; },
    setting: (d) => { const k = d.k; store.settings[k] = k === 'pace' ? +d.v : k === 'diff' ? (d.v === 'crisis' ? 'crisis' : 'normal') : k === 'musicSrc' ? (d.v === 'synth' ? 'synth' : 'track') : d.v === 'true'; AU.setLevels(store.settings); if (k === 'sound' && store.settings.sound) sfx('bell'); },
    mute: () => { store.settings.muted = !store.settings.muted; AU.setLevels(store.settings); say(store.settings.muted ? 'Đã tắt tiếng.' : 'Đã bật tiếng.'); },
    pause: () => { clock.paused = !clock.paused; say(clock.paused ? 'Đã tạm dừng đồng hồ.' : 'Đồng hồ chạy tiếp.'); },
    reset: () => { if (!ui.confirmReset) { ui.confirmReset = true; return; } const st = store.settings; store = { settings: st }; ui.confirmReset = false; ui.screen = 'home'; toast('Đã xoá dữ liệu game.'); },
  };
  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act;
    AU.unlock();
    if (a === 'Zord' || a === 'Tord') sfx(Number(el.dataset.v) > 0 ? 'buy' : 'sell'); else if (a === 'Zclose' || a === 'Tall') sfx('sell'); else if (!/commit|start/i.test(a)) sfx('click');
    if (a[0] === 'Z' && G.scenario && G.scenario.act[a]) G.scenario.act[a](store, el.dataset);
    else if (a[0] === 'T' && G.trip && G.trip.act[a]) G.trip.act[a](store, el.dataset);
    else if (ACT[a]) ACT[a](el.dataset);
    else return;
    if (a === 'Zcommit' || a === 'Tcommit') { const M = game() && game().meta(store); if (M && !M.live) sfx('close'); }
    persist(); render();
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
