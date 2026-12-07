/* Planora · sprites.js
 * Đồ hoạ pixel khối vuông (voxel 2D) cho nhân vật, icon ngành và khối trang trí.
 * Mọi hình được sinh bằng code: không dùng ảnh ngoài, không dùng tài sản của trò chơi khác.
 * Nhân vật: lưới 16 × 26 điểm, đầu to 12 × 12 kiểu "chibi khối".
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const cache = {};

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
    return '#' + [f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('');
  }

  /* ---------- Bộ sinh nhân vật ---------- */
  function buildCharacter(o) {
    const W = 16, H = 26, HY = 2;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const P = {
      s: o.skin, S: shade(o.skin, -0.14), h: o.hair, H: shade(o.hair, -0.25),
      e: o.eye || '#2a1c14', w: '#ffffff', b: '#f59aa8', m: shade(o.skin, -0.38),
      t: o.shirt, T: shade(o.shirt, -0.2), p: o.pants, P: shade(o.pants, -0.22),
      o: o.shoes || '#3b2b22', a: o.accent || '#e9b949', A: shade(o.accent || '#e9b949', -0.25),
      g: o.glassColor || '#2a2f3a', c: o.coat || '#ffffff', C: shade(o.coat || '#ffffff', -0.12),
    };
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
    const st = o.hairStyle || 'short';

    // Tóc phía sau (dài, bob)
    if (st === 'long') rect(1, HY + 3, 14, HY + 15, 'H');
    if (st === 'bob') rect(1, HY + 3, 14, HY + 10, 'H');

    // Đầu
    rect(2, HY, 13, HY + 11, 's');
    rect(13, HY + 1, 13, HY + 11, 'S');
    rect(2, HY + 11, 13, HY + 11, 'S');

    // Tóc
    if (st === 'cap') {
      rect(2, HY, 13, HY + 2, 'a'); rect(2, HY + 2, 13, HY + 2, 'A');
      rect(1, HY + 3, 15, HY + 3, 'A');
      rect(2, HY + 4, 2, HY + 6, 'h'); rect(13, HY + 4, 13, HY + 6, 'H');
    } else {
      rect(2, HY, 13, HY + 2, 'h');
      rect(13, HY, 13, HY + 2, 'H');
      // mái
      if (st === 'bob' || st === 'long') {
        rect(2, HY + 3, 13, HY + 3, 'h'); set(8, HY + 3, 's');
        rect(2, HY + 4, 2, HY + (st === 'long' ? 13 : 9), 'h');
        rect(13, HY + 4, 13, HY + (st === 'long' ? 13 : 9), 'H');
        set(3, HY + 4, 'h'); set(12, HY + 4, 'H');
      } else {
        rect(2, HY + 3, 5, HY + 3, 'h'); rect(10, HY + 3, 13, HY + 3, 'H');
        set(6, HY + 3, 'h');
        rect(2, HY + 4, 2, HY + 6, 'h'); rect(13, HY + 4, 13, HY + 6, 'H');
      }
      if (st === 'bun') rect(6, HY - 2, 9, HY - 1, 'h');
      if (st === 'spiky') { [3, 6, 9, 12].forEach((x) => set(x, HY - 1, 'h')); }
      if (st === 'ahoge') { set(7, HY - 1, 'h'); set(8, HY - 2, 'h'); }
    }

    // Kính bảo hộ thời gian (Nora)
    if (o.goggles) {
      rect(2, HY + 2, 13, HY + 2, 'A');
      rect(4, HY + 1, 6, HY + 2, 'a'); rect(9, HY + 1, 11, HY + 2, 'a');
      set(4, HY + 1, 'w'); set(9, HY + 1, 'w');
    }

    // Mắt 2×2 có điểm sáng
    const eye = (x) => { set(x, HY + 6, 'w'); set(x + 1, HY + 6, 'e'); set(x, HY + 7, 'e'); set(x + 1, HY + 7, 'e'); };
    eye(4); eye(10);
    if (o.glasses) {
      rect(3, HY + 5, 6, HY + 5, 'g'); rect(9, HY + 5, 12, HY + 5, 'g');
      set(3, HY + 6, 'g'); set(3, HY + 7, 'g'); set(12, HY + 6, 'g'); set(12, HY + 7, 'g');
      rect(7, HY + 6, 8, HY + 6, 'g');
    }
    // Má hồng, miệng
    set(3, HY + 8, 'b'); set(12, HY + 8, 'b');
    set(7, HY + 9, 'm'); set(8, HY + 9, 'm');

    // Thân
    const BY = HY + 12;
    const torso = o.coat ? 'c' : 't';
    rect(4, BY, 11, BY + 6, torso);
    rect(11, BY, 11, BY + 6, o.coat ? 'C' : 'T');
    // Tay
    rect(2, BY, 3, BY + 3, torso); rect(12, BY, 13, BY + 3, torso);
    rect(13, BY, 13, BY + 3, o.coat ? 'C' : 'T');
    rect(2, BY + 4, 3, BY + 5, 's'); rect(12, BY + 4, 13, BY + 5, 'S');
    if (o.coat) rect(7, BY, 8, BY + 6, 't');

    // Phụ kiện thân
    const acc = o.acc || '';
    if (acc === 'tie') { rect(7, BY, 8, BY, 'A'); rect(7, BY + 1, 8, BY + 4, 'a'); set(7, BY + 5, 'a'); }
    if (acc === 'lanyard') { set(5, BY, 'a'); set(10, BY, 'a'); set(6, BY + 1, 'a'); set(9, BY + 1, 'a'); rect(7, BY + 2, 8, BY + 3, 'w'); }
    if (acc === 'apron') { rect(5, BY + 1, 10, BY + 6, 'a'); rect(5, BY + 1, 10, BY + 1, 'A'); set(7, BY + 3, 'A'); set(8, BY + 3, 'A'); }
    if (acc === 'backpack') { rect(5, BY, 5, BY + 4, 'A'); rect(10, BY, 10, BY + 4, 'A'); }
    if (acc === 'scarf') { rect(4, BY, 11, BY + 1, 'a'); rect(9, BY + 2, 10, BY + 3, 'A'); }
    if (acc === 'vest') { rect(4, BY, 5, BY + 6, 'a'); rect(10, BY, 11, BY + 6, 'A'); }
    if (acc === 'clock') { rect(6, BY + 2, 9, BY + 5, 'a'); rect(7, BY + 3, 8, BY + 4, 'w'); set(8, BY + 3, 'e'); }

    // Chân, giày
    const LY = BY + 7;
    rect(4, LY, 7, LY + 3, 'p'); rect(8, LY, 11, LY + 3, 'P');
    rect(4, LY + 4, 7, LY + 4, 'o'); rect(8, LY + 4, 11, LY + 4, 'o');

    return { grid: g.map((r) => r.join('')), pal: P };
  }

  /* ---------- Dàn nhân vật (thiết kế gốc của Planora) ---------- */
  const CHARS = {
    nora: { skin: '#f6d3b3', hair: '#2bb3a3', hairStyle: 'bob', goggles: true, accent: '#f0a73a', coat: '#f4f1e8', shirt: '#14675d', pants: '#24425e', shoes: '#5b3a29', acc: 'clock' },
    student: { skin: '#f3cfae', hair: '#3a2a22', hairStyle: 'ahoge', shirt: '#6fa8dc', pants: '#2f4a6b', accent: '#e46a4f', acc: 'backpack', glasses: true },
    office: { skin: '#eec39d', hair: '#1f1a17', hairStyle: 'short', shirt: '#f4f4f4', pants: '#2e3440', accent: '#c0392b', acc: 'tie' },
    tour: { skin: '#e9b98e', hair: '#5b3a24', hairStyle: 'cap', accent: '#f39c12', shirt: '#e67e22', pants: '#3d5a40', acc: 'lanyard' },
    factory: { skin: '#e8b48b', hair: '#2b2b2b', hairStyle: 'spiky', shirt: '#3b6ea5', pants: '#2c3e50', accent: '#f1c40f', acc: 'vest' },
    household: { skin: '#f1c9a5', hair: '#4a2c1d', hairStyle: 'bun', shirt: '#d35d6e', pants: '#3f3a5a', accent: '#f7e1a0', acc: 'apron' },
    cfo_textile: { skin: '#f0c7a1', hair: '#2c1e17', hairStyle: 'long', shirt: '#8e44ad', pants: '#2d2d3a', accent: '#e8d36b', acc: 'scarf' },
    cfo_retail: { skin: '#e6b48c', hair: '#1c1c1c', hairStyle: 'short', shirt: '#2a9d8f', pants: '#264653', accent: '#e9c46a', acc: 'tie', glasses: true },
    neighbor: { skin: '#edc19c', hair: '#7a4b2a', hairStyle: 'spiky', shirt: '#9b59b6', pants: '#34495e', accent: '#ecf0f1' },
  };

  /* ---------- Icon 8×8 ---------- */
  const ICONS = {
    travel: { pal: { w: '#eaf2fb', b: '#7fb3e6', d: '#3d6e9e' }, grid: [
      '...b....', '...bb...', 'b..bbw..', 'bbbbbbbw', 'dddddddd', 'b..bbd..', '...bb...', '...b....'] },
    steel: { pal: { l: '#d9e1e8', m: '#9aa8b5', d: '#5f6c78' }, grid: [
      '........', '..llll..', '.lmmmml.', 'lmmmmmmd', 'mmmmmmdd', 'ddddddd.', '........', '........'] },
    tech: { pal: { g: '#b8c4c9', k: '#25323d', c: '#3fd0b6', C: '#1f8f7c' }, grid: [
      '.g.g.g..', 'gkkkkkg.', '.kcCCk..', 'gkCccCkg', '.kCccCk.', 'gkcCCck.', '.kkkkkkg', '..g.g.g.'] },
    health: { pal: { w: '#ffffff', r: '#e74c3c', R: '#b03a2e' }, grid: [
      'wwwwwwww', 'www rwww'.replace(' ', 'r'), 'wwwrrwww', 'wrrrrrrw', 'wRRrrRRw', 'wwwrrwww', 'wwwRRwww', 'wwwwwwww'] },
    retail: { pal: { r: '#e67e22', d: '#6d4c41', k: '#37474f', g: '#8bc34a' }, grid: [
      'd.......', '.d......', '.rrrrrr.', '.rggrrr.', '.rrrrrr.', '..kkkkk.', '..k...k.', '..d...d.'] },
    textile: { pal: { s: '#9b59b6', S: '#6c3483', w: '#f5eef8' }, grid: [
      '.ss..ss.', 'ssswwsss', 'sssSSsss', '.ssssss.', '.ssssss.', '.ssssss.', '.SSSSSS.', '........'] },
    wood: { pal: { b: '#8d5a33', d: '#5d3a1f', r: '#d9b382', R: '#b68b5a' }, grid: [
      '........', '.dbbbbd.', 'dbbbbbbr', 'bbbbbbrR', 'bbbbbbRr', 'dbbbbbbr', '.dbbbbd.', '........'] },
    fish: { pal: { f: '#5dade2', F: '#2e86c1', e: '#1b2631', w: '#ffffff' }, grid: [
      '........', '.ffff..F', 'ffwffffF', 'fefffFFF', 'fffffffF', '.FFFF..F', '........', '........'] },
    park: { pal: { g: '#7f8c8d', d: '#566573', y: '#f4d03f', k: '#2c3e50' }, grid: [
      '......k.', '......k.', '.g...gg.', 'gggggggg', 'gyggyggd', 'gggggggd', 'gyggyggd', 'dddddddd'] },
    port: { pal: { r: '#c0392b', b: '#2980b9', B: '#1f618d', y: '#f1c40f', k: '#34495e' }, grid: [
      '..k.....', '..kkkkk.', '..k...y.', '.rryybb.', 'kkkkkkkk', '.kkkkkk.', 'bBbBbBbB', 'BBBBBBBB'] },
    gold: { pal: { y: '#f7dc6f', Y: '#d4ac0d', w: '#fef9e7', d: '#9a7d0a' }, grid: [
      '........', '........', '..yyyy..', '.ywyyyY.', 'yyyyyyYY', 'dddddddd', '........', '........'] },
    savings: { pal: { p: '#f5b7b1', P: '#e6837a', k: '#2c3e50', y: '#f4d03f' }, grid: [
      '...yy...', '..pkkp..', '.pppppp.', 'ppkpppPp', 'Ppppppp.', '.pppppp.', '.P.PP.P.', '........'] },
    cash: { pal: { g: '#82e0aa', G: '#28b463', d: '#1d8348' }, grid: [
      '........', 'GGGGGGGG', 'GggggggG', 'GgdGGdgG', 'GgdGGdgG', 'GggggggG', 'GGGGGGGG', '........'] },
    stock: { pal: { k: '#2c3e50', g: '#27ae60', r: '#e74c3c' }, grid: [
      'k.......', 'k.....g.', 'k....g..', 'k.r.g...', 'k.rgg...', 'k.rr....', 'k.......', 'kkkkkkkk'] },
    news: { pal: { w: '#fdfefe', k: '#566573', d: '#2c3e50' }, grid: [
      'wwwwwww.', 'wddddwkw', 'wddddwkw', 'wwwwwwkw', 'wkkkkwkw', 'wkkkkwkw', 'wwwwwwww', '........'] },
    clock: { pal: { b: '#b9770e', w: '#fdf2e9', k: '#2c3e50' }, grid: [
      '..bbbb..', '.bwwwwb.', 'bwwkwwwb', 'bwwkwwwb', 'bwwkkkwb', 'bwwwwwwb', '.bwwwwb.', '..bbbb..'] },
    factory: { pal: { g: '#95a5a6', d: '#5d6d7e', k: '#2c3e50', s: '#d5dbdb' }, grid: [
      '.s....s.', '.k....k.', '.k.g..k.', 'gkggg.kg', 'gggggggg', 'gdgdgdgg', 'gggggggg', 'dddddddd'] },
    people: { pal: { s: '#f0c7a1', h: '#3a2a22', t: '#3498db', T: '#e67e22' }, grid: [
      '.hh..hh.', '.ss..ss.', '.ss..ss.', 'tttTTTT.', 'tttTTTT.', '.t...T..', '.t...T..', '........'] },
    money_out: { pal: { r: '#e74c3c', y: '#f4d03f', d: '#9a7d0a' }, grid: [
      '..yyyy..', '.yddddy.', '.ydyyyy.', '.yyddyy.', '.yyyydy.', '.ydddy..', '..yyy.r.', '.....rrr'] },
  };

  function drawGrid(grid, pal, scale) {
    const h = grid.length, w = grid[0].length;
    const cv = document.createElement('canvas');
    cv.width = w * scale; cv.height = h * scale;
    const cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = grid[y][x];
      if (k === '.' || !pal[k]) continue;
      cx.fillStyle = pal[k];
      cx.fillRect(x * scale, y * scale, scale, scale);
    }
    return cv.toDataURL('image/png');
  }

  function src(kind, id, scale) {
    const key = kind + ':' + id + ':' + scale;
    if (cache[key]) return cache[key];
    let url;
    if (kind === 'char') { const c = buildCharacter(CHARS[id] || CHARS.nora); url = drawGrid(c.grid, c.pal, scale); }
    else if (kind === 'icon') { const ic = ICONS[id] || ICONS.news; url = drawGrid(ic.grid, ic.pal, scale); }
    else if (kind === 'block') url = drawGrid(blockGrid(id).grid, blockGrid(id).pal, scale);
    cache[key] = url;
    return url;
  }

  /* ---------- Khối trang trí 16×16 ---------- */
  function seeded(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  const blockCache = {};
  function blockGrid(id) {
    if (blockCache[id]) return blockCache[id];
    const r = seeded(id.length * 97 + 13);
    const g = Array.from({ length: 16 }, () => Array(16).fill('.'));
    let pal;
    if (id === 'grass') {
      pal = { g: '#6fbf4a', G: '#4f9a33', d: '#8b5e3c', D: '#6d462a', s: '#a27250' };
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const drip = 3 + (r() < 0.45 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
        g[y][x] = y < drip ? (r() < 0.25 ? 'G' : 'g') : r() < 0.15 ? 'D' : r() < 0.12 ? 's' : 'd';
      }
    } else if (id === 'stone') {
      pal = { a: '#9aa3ab', b: '#808a93', c: '#b5bcc2' };
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g[y][x] = r() < 0.2 ? 'b' : r() < 0.15 ? 'c' : 'a';
    } else if (id === 'machine') {
      pal = { B: '#7a5418', b: '#c58f2c', y: '#f2c45a', t: '#155e57', T: '#1f8f80', w: '#fbf6e9', k: '#172a3a', l: '#67e8d6' };
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const edge = x < 2 || y < 2 || x > 13 || y > 13;
        g[y][x] = edge ? ((x + y) % 4 === 0 ? 'y' : x > 13 || y > 13 ? 'B' : 'b') : r() < 0.2 ? 'T' : 't';
      }
      // mặt đồng hồ
      for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) {
        const dx = x - 7.5, dy = y - 7.5;
        if (dx * dx + dy * dy <= 13) g[y][x] = 'w';
      }
      [[7, 5], [7, 6], [7, 7], [8, 7], [9, 7]].forEach(([x, y]) => (g[y][x] = 'k'));
      [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => (g[y][x] = 'l'));
    }
    blockCache[id] = { grid: g.map((row) => row.join('')), pal };
    return blockCache[id];
  }

  G.sprites = {
    CHARS, ICONS,
    char(id, scale = 4, cls = '', alt = '') {
      return `<img class="px-img char ${cls}" src="${src('char', id, scale)}" width="${16 * scale}" height="${26 * scale}" alt="${alt}" draggable="false">`;
    },
    icon(id, scale = 3, alt = '') {
      return `<img class="px-img icon" src="${src('icon', id, scale)}" width="${8 * scale}" height="${8 * scale}" alt="${alt}" ${alt ? '' : 'aria-hidden="true"'} draggable="false">`;
    },
    block(id, scale = 3) {
      return `<img class="px-img block" src="${src('block', id, scale)}" width="${16 * scale}" height="${16 * scale}" alt="" aria-hidden="true" draggable="false">`;
    },
    blockURL(id, scale = 3) { return src('block', id, scale); },
  };
})();
