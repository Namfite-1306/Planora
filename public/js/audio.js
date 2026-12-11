/* Planora · audio.js · âm thanh và nhạc nền tự sinh bằng Web Audio (v1.3)
 * Không dùng tệp nhạc nào: mọi âm thanh được tổng hợp ngay trong trình duyệt, nên không có vấn đề bản quyền.
 * Nhạc nền: vòng hợp âm La thứ (Am – F – Dm – E). Mức hoảng loạn (0–1, từ dữ liệu thật) quyết định
 * nhịp (72 → 138 BPM), độ mở bộ lọc, trống nhịp tim → trống dồn, hi-hat, lớp dây căng.
 * Còi hú thêm quãng hai thứ nghịch tai; 10 giây cuối của phiên thêm nhịp dồn và tiếng ngân cao.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const AC = window.AudioContext || window.webkitAudioContext;
  const st = { mode: 'home', panic: 0.2, siren: false, hurry: false, paused: false, lv: '', shock: false };
  // Nhạc có sẵn (tệp audio/bgm.mp3 do người chơi đặt vào thư mục game). Không có tệp thì quay về nhạc tự sinh.
  const TRACK = { src: 'audio/bgm.mp3', credit: 'Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release] · bản bỏ lời', el: null, ok: null };
  let ctx = null, master, music, fx, comp, noiseBuf, timer = null, nextT = 0, step = 0, levels = { music: 0.6, sfx: 0.8, musicOn: true, sfxOn: true, muted: false };
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]; // Am F Dm E
  const ROOT = [45, 41, 38, 40];

  function init() {
    if (ctx || !AC) return !!ctx;
    try {
      ctx = new AC();
      comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(ctx.destination);
      master = ctx.createGain(); master.connect(comp);
      music = ctx.createGain(); music.connect(master);
      fx = ctx.createGain(); fx.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      apply();
      return true;
    } catch (e) { ctx = null; return false; }
  }
  function trackEl() {
    if (!TRACK.src) TRACK.ok = false;
    if (TRACK.el || TRACK.ok === false) return TRACK.el;
    try {
      const a = new Audio(); a.src = TRACK.src; a.loop = true; a.preload = 'auto'; a.volume = 0;
      a.addEventListener('canplaythrough', () => { TRACK.ok = true; apply(); if (G.ui) G.ui.render(); }, { once: true });
      a.addEventListener('error', () => { TRACK.ok = false; TRACK.el = null; apply(); if (G.ui) G.ui.render(); }, { once: true });
      TRACK.el = a;
    } catch (e) { TRACK.ok = false; }
    return TRACK.el;
  }
  const useTrack = () => levels.src !== 'synth' && TRACK.ok !== false;
  function trackApply() {
    const a = useTrack() ? trackEl() : TRACK.el;
    if (!a) return;
    const on = useTrack() && levels.musicOn && !levels.muted && TRACK.ok;
    // nhạc nhỏ: tối đa khoảng 35% âm lượng; trong phiên to dần một chút theo mức hoảng loạn, 10 giây cuối hơi nhanh hơn
    const lift = st.mode === 'home' ? 0.7 : 0.8 + 0.35 * st.panic;
    a.volume = on ? Math.max(0, Math.min(1, levels.music * 0.35 * lift)) : 0;
    try { a.playbackRate = st.mode !== 'home' && st.hurry ? 1.06 : 1; } catch (e) { /* bỏ qua */ }
    if (on && a.paused && !document.hidden) { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
    if (!on && !a.paused) a.pause();
  }
  function apply() {
    trackApply();
    if (!ctx) return;
    const t = ctx.currentTime, m = levels.muted ? 0 : 1;
    music.gain.setTargetAtTime(levels.musicOn ? levels.music * 0.55 * m : 0, t, 0.3);
    fx.gain.setTargetAtTime(levels.sfxOn ? levels.sfx * m : 0, t, 0.05);
    const want = levels.musicOn && !levels.muted && !(useTrack() && TRACK.ok !== false);
    if (want && !timer) { nextT = ctx.currentTime + 0.1; step = 0; timer = setInterval(sched, 25); }
    if (!want && timer) { clearInterval(timer); timer = null; }
  }

  /* ---------- Nhạc cụ ---------- */
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function osc(type, f, t, dur, peak, out, a = 0.01, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
    let node = o;
    if (cutoff) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = 6; o.connect(lp); node = lp; }
    node.connect(g); g.connect(out); env(g, t, a, peak, dur); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function noise(t, dur, peak, hp, out) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); g.connect(out);
    env(g, t, 0.002, peak, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function kick(t, peak) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
    o.connect(g); g.connect(music); env(g, t, 0.003, peak, 0.32); o.start(t); o.stop(t + 0.4);
  }
  function pad(chord, t, dur, p) {
    chord.forEach((m) => [-7, 7].forEach((det) => {
      const o = osc('sawtooth', mf(m), t, dur, 0.035 + p * 0.02, music, dur * 0.35, 380 + p * 1500); o.detune.value = det;
    }));
  }

  /* ---------- Bộ hẹn giờ nhạc: 16 bước mỗi ô nhịp, 4 ô nhịp mỗi vòng ---------- */
  function bpm() {
    if (st.mode === 'home') return 72;
    return 84 + 54 * st.panic + (st.hurry ? 16 : 0) - (st.paused ? 20 : 0);
  }
  function sched() {
    if (!ctx || ctx.state !== 'running') return;
    while (nextT < ctx.currentTime + 0.12) { play(step, nextT); nextT += 60 / bpm() / 4; step = (step + 1) % 64; }
  }
  function play(s, t) {
    const bar = Math.floor(s / 16), b = s % 16, p = st.mode === 'home' ? 0.12 : st.panic, home = st.mode === 'home';
    const ch = CH[bar], root = ROOT[bar], sb = 60 / bpm() / 4;
    if (b === 0) pad(ch, t, sb * 16 * 1.02, p);
    // bass: nhà thì chỉ phách 1 và 9, trong phiên là móc đơn, hoảng loạn cao là móc kép
    const every = home ? 8 : p > 0.62 || st.hurry ? 1 : 2;
    if (b % every === 0) { const up = !home && b % 4 === 2; osc('sawtooth', mf(root + (up ? 12 : 0)), t, sb * (every > 1 ? 1.6 : 0.9), home ? 0.12 : 0.1 + p * 0.06, music, 0.005, 300 + p * 900); }
    // trống: nhịp tim khi còn bình tĩnh, dồn bốn phách khi hoảng
    if (!home) {
      if (p < 0.5) { if (b === 0 || b === 3) kick(t, 0.5 + p * 0.3); }
      else if (b % 4 === 0 || (st.hurry && b % 2 === 0)) kick(t, 0.55 + p * 0.25);
      if (p > 0.32 && b % 2 === 0) noise(t, 0.04, 0.05 + p * 0.05, 7000, music);
      if ((st.hurry || p > 0.8) && b % 2 === 1) noise(t, 0.025, 0.04, 9000, music);
      if (p > 0.45 && b === 8) noise(t, 0.12, 0.08 + p * 0.06, 1800, music); // tiếng gõ như snare
    }
    // dây căng: rung ở nốt cao của hợp âm; còi hú thì thêm quãng hai thứ nghịch tai
    if (!home && b % 4 === 0 && (p > 0.4 || st.siren)) {
      const top = ch[2] + 12;
      osc('triangle', mf(top), t, sb * 3.6, 0.02 + p * 0.03, music, 0.02);
      if (st.siren) osc('triangle', mf(top + 1), t, sb * 3.6, 0.025, music, 0.02);
    }
    // 10 giây cuối: tiếng ngân cao đều như đồng hồ
    if (st.hurry && b % 4 === 2) osc('square', mf(88), t, 0.05, 0.03, music, 0.002);
    // trang chính: tiếng chuông xa thưa thớt
    if (home && b === 12 && bar % 2 === 1) osc('sine', mf(ch[1] + 24), t, 2.2, 0.05, music, 0.01);
  }

  /* ---------- Hiệu ứng ---------- */
  const SFX = {
    click: (t) => osc('square', 1200, t, 0.03, 0.04, fx, 0.001),
    buy: (t) => { osc('triangle', mf(76), t, 0.08, 0.12, fx); osc('triangle', mf(83), t + 0.05, 0.1, 0.1, fx); },
    sell: (t) => { osc('triangle', mf(76), t, 0.08, 0.12, fx); osc('triangle', mf(69), t + 0.05, 0.12, 0.1, fx); },
    bell: (t) => { [988, 1976].forEach((f, i) => osc('sine', f, t, 1.4, i ? 0.05 : 0.16, fx, 0.003)); osc('sine', 740, t + 0.2, 1.2, 0.12, fx, 0.003); },
    close: (t) => { [784, 659, 523].forEach((f, i) => osc('sine', f, t + i * 0.15, 0.9, 0.14, fx, 0.003)); },
    tick: (t) => { osc('square', 1500, t, 0.03, 0.05, fx, 0.001); noise(t, 0.02, 0.05, 6000, fx); },
    siren: (t) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 700; l.frequency.value = 1.6; lg.gain.value = 220; l.connect(lg); lg.connect(o.frequency);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      o.connect(lp); lp.connect(g); g.connect(fx); env(g, t, 0.15, 0.09, 2.4); o.start(t); l.start(t); o.stop(t + 2.5); l.stop(t + 2.5);
    },
    gain: (t) => { [69, 73, 76, 81].forEach((m, i) => osc('triangle', mf(m), t + i * 0.07, 0.5, 0.1, fx)); },
    loss: (t) => { [64, 60, 57, 52].forEach((m, i) => osc('sawtooth', mf(m), t + i * 0.1, 0.45, 0.06, fx, 0.01, 1200)); },
    alarm: (t) => { for (let i = 0; i < 6; i++) osc('square', i % 2 ? 620 : 880, t + i * 0.16, 0.14, 0.07, fx, 0.003); },
    timeup: (t) => { osc('sawtooth', 110, t, 0.9, 0.18, fx, 0.005, 800); osc('sawtooth', 116, t, 0.9, 0.14, fx, 0.005, 800); noise(t, 0.5, 0.12, 300, fx); },
    win: (t) => { [57, 64, 69, 72, 76, 81].forEach((m, i) => osc('triangle', mf(m), t + i * 0.09, 1.2, 0.09, fx)); },
    lose: (t) => { [57, 56, 55, 50].forEach((m, i) => osc('sawtooth', mf(m), t + i * 0.22, 0.8, 0.07, fx, 0.02, 900)); kick(t + 0.9, 0.6); },
    bigdrop: (t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(60, t + 1.1); o.connect(g); g.connect(fx); env(g, t, 0.02, 0.1, 1.2); o.start(t); o.stop(t + 1.3); kick(t + 1.05, 0.8); },
  };
  function sfx(kind) {
    if (!init() || !levels.sfxOn || levels.muted || !SFX[kind]) return;
    if (ctx.state !== 'running') ctx.resume();
    try { SFX[kind](ctx.currentTime + 0.01); } catch (e) { /* bỏ qua */ }
  }


  /* ---------- v1.8 · âm thanh nền riêng của từng màn, tự sinh (không dùng tệp ghi âm) ----------
   * I   sàn giao dịch: tiếng rì rầm đám đông, máy báo giá lách cách, thỉnh thoảng chuông xa
   * II  đường phố: tiếng xe chạy trầm, còi xe máy; khi có cú sốc phố vắng dần, còi im
   * III bến cảng: tiếng sóng lên xuống, còi tàu trầm; khi có cú sốc thêm gió rít
   * Đi theo âm lượng "Hiệu ứng âm thanh", tắt cùng nút tắt tiếng. */
  let ambBed = null, ambTimer = null, ambLv = '';
  function ambStop() {
    if (ambTimer) { clearInterval(ambTimer); ambTimer = null; }
    if (ambBed) { const b = ambBed; ambBed = null; try { b.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => { try { b.src.stop(); b.lfo && b.lfo.stop(); } catch (e) { /* bỏ qua */ } }, 1500); } catch (e) { /* bỏ qua */ } }
    ambLv = '';
  }
  function ambStart(lv) {
    if (!init()) return; ambStop(); ambLv = lv;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noiseBuf; src.loop = true;
    f.type = lv === 'wall' ? 'bandpass' : 'lowpass'; f.frequency.value = lv === 'wall' ? 650 : lv === 'trip' ? 380 : 700; f.Q.value = lv === 'wall' ? 0.6 : 0.4;
    src.connect(f); f.connect(g); g.connect(fx); g.gain.value = 0.0001; src.start();
    let lfo = null;
    if (lv === 'tar') { lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
    ambBed = { src, f, g, lfo };
    ambTimer = setInterval(ambTick, 250);
  }
  function ambTick() {
    if (!ctx || ctx.state !== 'running' || !ambBed) return;
    const t = ctx.currentTime + 0.02, sh = st.shock, lv = ambLv, r = Math.random();
    const bed = lv === 'wall' ? 0.03 + st.panic * 0.03 : lv === 'trip' ? (sh ? 0.012 : 0.035) : 0.03;
    ambBed.g.gain.setTargetAtTime(st.paused ? bed * 0.4 : bed, t, 0.8);
    if (lv === 'wall') {
      if (r < 0.35 + (sh ? 0.35 : 0)) osc('square', 2200 + Math.random() * 600, t + Math.random() * 0.2, 0.012, 0.012, fx, 0.001); // máy báo giá
      if (r > 0.995) osc('sine', 1318, t, 1.8, 0.02, fx, 0.003); // chuông xa
    } else if (lv === 'trip') {
      if (!sh && r < 0.025) { const f0 = 380 + Math.random() * 140; osc('square', f0, t, 0.12, 0.012, fx, 0.005, 1400); osc('square', f0 * 1.26, t + 0.16, 0.14, 0.012, fx, 0.005, 1400); } // còi xe máy
      if (!sh && r > 0.97) osc('sawtooth', 70 + Math.random() * 30, t, 1.6, 0.012, fx, 0.4, 260); // xe chạy ngang
    } else if (lv === 'tar') {
      if (r < 0.006) { osc('sawtooth', 82, t, 2.6, 0.03, fx, 0.3, 380); osc('sawtooth', 110, t, 2.6, 0.022, fx, 0.3, 380); } // còi tàu
      if (sh && r > 0.8) noise(t, 1.2, 0.012, 2500, fx); // gió rít
    }
  }
  function ambApply() {
    const want = st.mode === 'game' && st.lv && levels.sfxOn && !levels.muted;
    if (want && st.lv !== ambLv) ambStart(st.lv);
    else if (!want && ambLv) ambStop();
  }
  G.audio = {
    // gọi trong mỗi lần người dùng bấm: trình duyệt chỉ cho phát âm thanh sau thao tác của người dùng
    unlock() { if (init() && ctx.state !== 'running') ctx.resume(); trackEl(); apply(); ambApply(); },
    setLevels(s) { levels = { music: s.musicVol ?? 0.6, sfx: s.sfxVol ?? 0.8, musicOn: s.music !== false, sfxOn: s.sound !== false, muted: !!s.muted, src: s.musicSrc === 'synth' ? 'synth' : 'track' }; if (levels.src === 'track') trackEl(); apply(); if (ctx) ambApply(); },
    setState(o) { const ch = o.mode !== undefined && o.mode !== st.mode || o.hurry !== undefined && o.hurry !== st.hurry || o.panic !== undefined && Math.abs(o.panic - st.panic) > 0.01; Object.assign(st, o); if (ch) trackApply(); if (ctx) ambApply(); },
    get track() { return { ok: TRACK.ok, credit: TRACK.credit, active: useTrack() && TRACK.ok === true, playing: !!(TRACK.el && !TRACK.el.paused), vol: TRACK.el ? +TRACK.el.volume.toFixed(2) : 0, t: TRACK.el ? +TRACK.el.currentTime.toFixed(1) : 0 }; },
    sfx,
    get running() { return !!(ctx && ctx.state === 'running'); },
  };
  document.addEventListener('visibilitychange', () => { if (TRACK.el) { if (document.hidden) TRACK.el.pause(); else trackApply(); } if (!ctx) return; if (document.hidden) ctx.suspend(); else if (levels.musicOn || levels.sfxOn) ctx.resume(); });
})();
