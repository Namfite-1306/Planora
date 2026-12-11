/* Planora · ui.js
 * Dựng 15 màn theo mục 4 tài liệu thiết kế. Một hàm v*() cho mỗi màn, trả về HTML.
 * Thao tác dùng data-act, xử lý tập trung trong ACT. Sau mỗi thao tác: lưu → vẽ lại.
 */
(function () {
  const G = window.PLANORA, E = G.engine, SP = G.sprites;
  const fmt = E.fmt, pct = E.pct;
  const app = document.getElementById('app');
  const live = document.getElementById('live');
  let store = E.load();
  const ui = { screen: 'lobby', draft: null, sel: [], nodeSel: null, predNode: null, predDir: -1, why: false, sheet: null, toast: null, focusKey: '', confirmReset: false, quizPick: null };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const run = () => (store.current ? store.runs[store.current] : null);
  const ch = (r) => G.CH[(r || run()).chapterId];
  const sign = (x) => (x > 0.04 ? 'pos' : x < -0.04 ? 'neg' : '');
  const PH = () => ({ esc, fmt, reduced: !!store.settings.reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) });
  const money = (x, signed) => `<span class="num ${signed ? sign(x) : ''}">${signed && x > 0.04 ? '+' : ''}${fmt(x)}</span>`;
  function persist() { if (!E.save(store)) ui.saveWarn = true; }
  function say(text) { if (live) { live.textContent = ''; setTimeout(() => (live.textContent = text), 30); } }
  function toast(text) { ui.toast = text; setTimeout(() => { ui.toast = null; render(); }, 2600); }
  function term(word, shown) { return `<button class="term" data-act="term" data-term="${esc(word)}">${esc(shown || word)}</button>`; }

  /* ---------- Âm thanh: ba hiệu ứng ngắn, mặc định tắt ---------- */
  let actx = null;
  function sfx(kind) {
    if (!store.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = { open: [523, 659], commit: [392, 523, 659], reveal: [523, 659, 784, 1046] }[kind] || [440];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square'; o.frequency.value = f; g.gain.value = 0.04;
        o.connect(g); g.connect(actx.destination);
        const t0 = actx.currentTime + i * 0.08; o.start(t0); o.stop(t0 + 0.07);
      });
    } catch (e) { /* trình duyệt chặn âm thanh */ }
  }

  /* ================= 01 · Sảnh ================= */
  function vLobby() {
    const r = run();
    const cont = r && !r.done && r.phase !== 'card' ? r : null;
    return `<div class="lobby">
      <div class="scene" role="img" aria-label="Nora đứng cạnh cỗ máy thời gian trên bãi cỏ khối vuông, hai bạn đồng hành đứng bên">
        <div class="cloud" style="top:110px"></div><div class="cloud" style="top:150px;animation-delay:-14s"></div>
        <div class="sign"><h1 id="h" tabindex="-1">Planora</h1><p>Cỗ máy thời gian thị trường</p></div>
        <div class="actors">${SP.char('student', 3)}${SP.char('nora', 5, 'bob')}${SP.block('machine', 6)}${SP.char('cfo_textile', 3)}</div>
        <div class="ground" style="background-image:url(${SP.blockURL('grass', 3)})"></div>
      </div>
      <div class="paper stack">
        <div class="nora">${SP.char('nora', 3)}<div class="bubble">Chào bạn, mình là Nora. Ở <b>Du hành</b>, cỗ máy đưa bạn sống lại đúng những lần thị trường biến động trong lịch sử. Ở <b>Giả định</b>, bạn nhập vai người trong cuộc và quyết định của bạn có thể viết lại diễn biến.</div></div>
        <div class="stack">
          <button class="btn primary block" data-act="start">Du hành · Chọn nhân vật để chơi</button>
          ${G.scenario ? `<button class="btn block lessonbtn scbtn" data-act="scenario"><span>Giả định · ${esc(G.scenario.title)}<small>${esc(G.scenario.sub)} · ${esc(G.scenario.status(store))}</small></span></button>` : ''}
          ${cont ? `<button class="btn block" data-act="continue">Tiếp tục lượt ${cont.turn} · ${esc(ch(cont).code)}</button>` : ''}
          ${store.profile ? `<button class="btn block" data-act="go" data-to="journey">Hành trình của ${esc(store.profile.type === 'cfo' ? 'CFO' : 'nhà đầu tư')}</button>` : ''}
          <div class="row"><button class="btn ghost" style="flex:1" data-act="go" data-to="welcome">Giới thiệu</button><button class="btn ghost" style="flex:1" data-act="go" data-to="settings">Cài đặt</button></div>
        </div>
        <p class="small muted">${G.REAL ? 'Bản thử nghiệm. Du hành 07 và Phố Wall 2008 dùng giá lịch sử thật, Du hành 10 vẫn là số mô phỏng.' : 'Bản thử nghiệm. Giá cổ phiếu trong game là số mô phỏng, chưa phải dữ liệu thật.'}</p>
      </div>
    </div>`;
  }


  /* Nhân vật dựng sẵn: chọn là vào chương ngay */
  const QUICK = [
    { id: 'lan', tpl: 'inv_office', type: 'investor', char: 'office', name: 'Lan', role: 'Nhân viên văn phòng', ch: 'pandemic', chLabel: 'Du hành 07 · Khi thu nhập dừng lại',
      story: 'Lương 12 triệu mỗi tháng, có 40 triệu tiết kiệm, đang để dành mua nhà. Lan cần giữ đủ tiền khi mọi thứ bất ổn.' },
    { id: 'tuan', tpl: 'inv_tour', type: 'investor', char: 'tour', name: 'Tuấn', role: 'Hướng dẫn viên du lịch', ch: 'pandemic', chLabel: 'Du hành 07 · Khi thu nhập dừng lại',
      story: 'Thu nhập theo từng chuyến, có 40 triệu và đang trả góp. Khi khách huỷ tour, thu nhập của Tuấn có thể về 0.' },
    { id: 'hoa', tpl: 'cfo_textile', type: 'cfo', char: 'cfo_textile', name: 'Chị Hoa', role: 'Giám đốc tài chính xưởng may', ch: 'tariff', chLabel: 'Du hành 10 · Đơn hàng xuất khẩu đổi chiều',
      story: 'Xưởng may bán hàng cho một thị trường nước ngoài, khách trả tiền sau 2 tháng, tiền dự phòng mỏng.' },
  ];

  /* ================= Hướng dẫn lượt đầu ================= */
  function guideBox(r) {
    const g = store.guide;
    if (!g || g.run !== r.id || r.turn !== 1) return '';
    const inv = r.s.kind === 'investor';
    let step = '', text = '', btn = '';
    if (r.phase === 'open') { step = 'Bắt đầu'; text = inv ? 'Đây là những điều cần nhớ về nhân vật của bạn. Mình đã chọn sẵn 3 ngành để theo dõi, bạn đổi được. Xong thì bấm “Bắt đầu lượt 1”.' : 'Đây là két tiền và các khoản khách còn nợ của xưởng. Xem qua rồi bấm “Bắt đầu lượt 1”.'; }
    else if (r.phase === 'play' && G.phone && G.phone.showing(r)) { step = 'Đầu tháng'; text = 'Ví tiền cho bạn thấy tiền lương chảy vào và tiền chi tiêu chảy ra mỗi đầu tháng. Điện thoại là nơi người thân, đồng nghiệp và các nhóm chat nhắn cho bạn. Tin có thanh đỏ cần trả lời gấp, chậm quá thì game tự chọn thay bạn.'; }
    else if (r.phase === 'play' && (r.tab || 'news') === 'news') { step = 'Đọc tin'; text = 'Lướt các tiêu đề. Muốn biết sâu hơn thì mở báo cáo, tốn điểm thời gian (ô vàng trên cùng). Xong bấm nút xanh ở dưới.'; }
    else if (r.phase === 'play' && r.tab === 'chain') { step = 'Xem ảnh hưởng lan'; text = 'Ô đỏ là ngành đang bị ảnh hưởng, ô viền đứt là ngành có thể bị lan tới. Bấm vào một ô để xem lý do.'; }
    else if (r.phase === 'play') { step = 'Quyết định'; text = inv ? 'Dùng nút +5 và −5 để chia tiền. Nhớ giữ đủ tiền mặt cho các khoản phải chi. Xong bấm nút xanh ở dưới.' : 'Chọn mức nhập hàng. Mỗi lựa chọn ghi sẵn tiền còn lại, hàng tồn và lúc nào thu được tiền. Xong thì bấm “Tiếp tục” ở dưới cùng.'; }
    else if (r.phase === 'event') { step = 'Chuyện bất ngờ'; text = 'Một biến cố vừa xảy ra với nhân vật của bạn. Chọn một cách xử lý, cách nào cũng có cái giá riêng.'; }
    else if (r.phase === 'confirm') { step = 'Kiểm tra lại'; text = 'Dòng đỏ là lỗi phải sửa trước khi chốt, khung xanh là lưu ý. Ổn rồi thì bấm “Chốt lượt”.'; }
    else if (r.phase === 'result') { step = 'Xong lượt đầu!'; text = 'Bấm “Vì sao?” để xem vì sao ra kết quả này, hoặc “Thử lại lượt này” để thử cách khác. Từ lượt 2 bạn tự chơi nhé.'; btn = '<button class="btn small primary" data-act="guideOff">Đã hiểu</button>'; }
    else return '';
    return `<div class="guide" role="note"><div class="gwho">${SP.char('nora', 2)}</div><div><b>${esc(step)}</b><p>${esc(text)}</p>
      ${btn || r.phase !== 'result' ? `<div class="row">${btn}${r.phase !== 'result' ? '<button class="lnk" data-act="guideOff">Tắt hướng dẫn</button>' : ''}</div>` : ''}</div></div>`;
  }

  /* ================= 00 · Màn chào người dùng thử ================= */
  function vWelcome() {
    return `<div class="paper welcome">
      <div class="nora">${SP.char('nora', 4, 'bob')}<div class="bubble">Chào bạn, mình là Nora! Cảm ơn bạn đã thử Planora.</div></div>
      <h2 id="h" tabindex="-1" style="margin-top:14px">Planora là gì?</h2>
      <p>Một trò chơi giúp bạn hiểu tài chính bằng cách tự trải qua những lần kinh tế biến động. Bạn vào vai một người đi làm hoặc giám đốc tài chính, đọc tin, xem ảnh hưởng lan tới đâu và tự quyết định chuyện tiền nong. Không cần biết trước về kinh tế.</p>
      <h3>Bạn nên bắt đầu từ đâu?</h3>
      <div class="cards">
        <div class="cc"><b>Du hành · khoảng 15 phút</b><p class="small">Bám đúng lịch sử. Chọn Lan, Tuấn hoặc chị Hoa và sống qua 6 tháng biến động. Nora sẽ chỉ bạn từng bước ở lượt đầu.</p>
          <button class="btn primary small" data-act="welcomeGo" data-to="type">Chọn nhân vật</button></div>
        <div class="cc"><b>Giả định · khoảng 15 phút</b><p class="small">Phố Wall 2008: bạn điều hành một quỹ 2 tỷ USD qua cú sụp của Lehman và AIG. Mua, bán, bán khống, và xem lệnh của bạn làm giá lệch ra sao.</p>
          <button class="btn small" data-act="welcomeGo" data-to="scenario">Vào màn 2008</button></div>
      </div>
      <h3 style="margin-top:14px">Cần biết trước khi chơi</h3>
      <ul class="small"><li>${G.REAL ? 'Đây là bản thử nghiệm. Du hành 07 và Phố Wall 2008 dùng <b>giá lịch sử thật</b> (có ghi nguồn); số liệu doanh nghiệp và Du hành 10 vẫn là <b>mô phỏng</b>. Không phải lời khuyên đầu tư.' : 'Đây là bản thử nghiệm. Giá cổ phiếu và số liệu doanh nghiệp là <b>mô phỏng</b>, không phải dữ liệu thật, không phải lời khuyên đầu tư.'}</li>
        <li>Tiến trình lưu trên trình duyệt này. Bạn thoát ra lúc nào cũng được.</li>
        <li>Chơi xong, bạn chia sẻ giúp: chỗ nào khó hiểu, chỗ nào thú vị, bạn có muốn chơi tiếp không.</li></ul>
      <div class="row end"><button class="btn ghost" data-act="welcomeGo" data-to="lobby">Vào sảnh</button></div>
    </div>`;
  }

  /* ================= 02 · Chọn loại hồ sơ ================= */
  function vType() {
    const card = (type, title, D, desc) => `<div class="paper">
      <h2>${title}</h2><p class="muted">${desc}</p>
      ${D.templates.map((t) => `<div class="pick field"><div class="who">${SP.char(t.char, 2, '', '')}</div>
        <div><b>${esc(t.name)}</b><div class="row" style="margin-top:6px">
          <button class="btn small primary" data-act="useTpl" data-type="${type}" data-id="${t.id}">Dùng mẫu</button>
          <button class="btn small" data-act="editTpl" data-type="${type}" data-id="${t.id}">Tuỳ chỉnh từ mẫu</button></div></div></div>`).join('')}
    </div>`;
    return `<h2 id="h" tabindex="-1">Chọn một nhân vật để bắt đầu</h2>
      <p>Bấm một nhân vật là vào chơi ngay. Nora sẽ chỉ bạn từng bước ở lượt đầu.</p>
      <div class="cards quick">${QUICK.map((q) => `<button class="paper qc" data-act="quick" data-id="${q.id}">
        <span class="who">${SP.char(q.char, 4, 'bob')}</span>
        <span class="qt"><b>${esc(q.name)}</b><span class="role">${esc(q.role)}</span>
        <span class="small">${esc(q.story)}</span>
        <span class="small qch">Vào ${esc(q.chLabel)}</span></span></button>`).join('')}</div>
      <details class="adv"><summary>Tuỳ chỉnh nhân vật nâng cao</summary>
        <p class="small">Tự chọn thu nhập, vốn, nợ, khẩu vị rủi ro hoặc các thông số doanh nghiệp. Phù hợp với người đã quen game hoặc học tài chính.</p>
        <div class="cards">
        ${card('investor', 'Nhà đầu tư cá nhân', G.INV, 'Chia tiền vào cổ phiếu, vàng, tiết kiệm, nhưng nhớ chừa tiền cho các khoản phải chi.')}
        ${card('cfo', 'CFO', G.CFO, 'Lo tiền cho doanh nghiệp: nhập hàng, thu tiền khách, trả lương, trả nợ.')}
      </div></details>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button></div>`;
  }

  /* ================= 02b · Tuỳ chỉnh đặc điểm ================= */
  function vEdit() {
    const d = ui.draft, D = d.type === 'cfo' ? G.CFO : G.INV;
    const invalid = d.type === 'cfo' && !E.cfoComboValid(d.v);
    const fields = D.fields.map((f) => {
      const opts = Object.keys(D[f.key]).map((k) => {
        const o = D[f.key][k];
        let dis = o.locked ? 'Sẽ có ở bản cập nhật sau' : null;
        if (!dis && d.type === 'cfo' && f.key === 'market' && !(G.CFO.valid[d.v.industry] || []).includes(k)) dis = G.CFO.invalidReason[d.v.industry + ':' + k];
        return `<button class="chip" aria-pressed="${d.v[f.key] === k}" ${dis ? `aria-disabled="true" title="${esc(dis)}"` : ''} data-act="setTrait" data-key="${f.key}" data-val="${k}">${esc(o.label)}</button>`;
      }).join('');
      const cur = D[f.key][d.v[f.key]];
      let warn = '';
      if (invalid && f.key === 'market') warn = `<div class="lockline">${esc(G.CFO.invalidReason[d.v.industry + ':' + d.v.market] || 'Lựa chọn này chưa có trong bản thử nghiệm.')}</div>`;
      return `<div class="field"><h3>${f.label}</h3><div class="chips" role="group" aria-label="${f.label}">${opts}</div>
        <div class="effect">${esc(cur ? cur.effect : '')}</div>${warn}</div>`;
    }).join('');
    return `<div class="paper">
      <div class="pick"><div class="who">${SP.char(E.profileChar(d), 3)}</div><div><h2 id="h" tabindex="-1">Tạo hồ sơ ${d.type === 'cfo' ? 'CFO' : 'nhà đầu tư cá nhân'}</h2><p class="muted small">Dưới mỗi mục có ghi chú lựa chọn đó ảnh hưởng thế nào.</p></div></div>
      ${fields}
      ${invalid ? '<div class="issue">Bạn chọn lại thị trường bán hàng rồi mới xem hồ sơ được.</div>' : ''}
      <div class="row end"><button class="btn ghost" data-act="go" data-to="type">Quay lại</button>
      <button class="btn primary" data-act="preview" ${invalid ? 'disabled' : ''}>Xem trước hồ sơ</button></div>
    </div>`;
  }

  /* ================= 03 · Xem trước hồ sơ ================= */
  function exampleFor(p) {
    const v = p.v;
    if (p.type === 'investor') {
      if (v.income === 'tour') return 'Ở Du hành 07, khi các đoàn khách huỷ tour, thu nhập theo chuyến có thể về 0 trong một lượt, trong khi khoản trả góp vẫn đến hạn.';
      if (v.income === 'factory') return 'Ở Du hành 10, lịch tăng ca đổi theo đơn hàng xuất khẩu: có lượt thu nhập tăng, có lượt giảm.';
      if (v.debt === 'tuition') return 'Một khoản học phí kỳ mới có thể đến hạn đúng lúc danh mục đang giảm. Tiền bán cổ phiếu chỉ về ở lượt sau.';
      if (v.horizon === 'in') return 'Bạn cần một khoản cho mục tiêu ở đầu lượt 4. Game sẽ nhắc nếu tài sản của bạn không bán kịp.';
      return 'Lương cố định giúp thu nhập ổn định. Thử thách là đoán ngành nào sẽ bị ảnh hưởng để chọn cổ phiếu.';
    }
    if (v.industry === 'textile') return 'Ở Du hành 10, đơn giao sớm cần ứng nguyên liệu trước. Nếu ít tiền dự phòng, bạn có thể chỉ nhận được một phần đơn.';
    return 'Ở Du hành 07, sức mua tại cửa hàng giảm khi giãn cách. Bạn sẽ chọn giữ hàng, nhập ít lại hay bán xả hàng tồn?';
  }
  function vPreview() {
    const d = ui.draft, eff = E.profileEffects(d);
    return `<div class="paper">
      <div class="pick"><div class="who">${SP.char(E.profileChar(d), 4, 'bob')}</div>
        <div><h2 id="h" tabindex="-1">${esc(d.name || 'Hồ sơ tuỳ chỉnh')}</h2><p class="muted">${d.type === 'cfo' ? 'CFO' : 'Nhà đầu tư cá nhân'}</p></div></div>
      <table class="openlog"><tbody>${eff.map((e) => `<tr><td><b>${esc(e.label)}</b><br><span class="small muted">${esc(e.effect)}</span></td><td>${esc(e.value)}</td></tr>`).join('')}</tbody></table>
      <h3 style="margin-top:16px">Điều cần lưu ý</h3>
      <ul>${E.topConstraints(d).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <div class="note"><b>Ví dụ:</b> ${esc(exampleFor(d))}</div>
      <div class="row end"><button class="btn" data-act="go" data-to="edit">Sửa đặc điểm</button>
        <button class="btn primary" data-act="confirmProfile">Xác nhận hồ sơ</button></div>
    </div>`;
  }

  /* ================= 04 · Hành trình ================= */
  const CHAPTERS = [
    [1, 'Du hành 01'], [2, 'Du hành 02'], [3, 'Du hành 03'], [4, 'Du hành 04'], [5, 'Du hành 05'], [6, 'Du hành 06'],
    [7, 'pandemic'], [8, 'Du hành 08'], [9, 'Du hành 09'], [10, 'tariff'],
  ];
  // Tên chương theo tình huống và nội dung học, không lộ giai đoạn lịch sử trước khi công bố
  const TOPIC = {
    pandemic: { name: 'Khi thu nhập dừng lại', learn: 'Dự phòng, thanh khoản, tồn kho' },
    tariff: { name: 'Đơn hàng xuất khẩu đổi chiều', learn: 'Mức tiếp xúc, vốn lưu động, khoản phải thu' },
  };
  function runsFor(chId) {
    return Object.values(store.runs).filter((r) => r.chapterId === chId && r.profile.type === store.profile.type).sort((a, b) => b.createdAt - a.createdAt);
  }
  function vJourney() {
    const p = store.profile;
    const items = CHAPTERS.map(([n, key]) => {
      const c = G.CH[key];
      if (!c) return `<div class="paper chapter locked"><div class="head">${SP.icon('clock', 4)}<div><b>${key}</b><div class="status">Chưa mở</div>
        <button class="btn small ghost" data-act="lockInfo" data-n="${n}">Khi nào mở?</button></div></div></div>`;
      const rs = runsFor(key), active = rs.find((r) => !r.done), done = rs.find((r) => r.done);
      const status = active ? 'Đang chơi' : done ? 'Đã hoàn thành' : 'Chưa chơi';
      const tp = TOPIC[key];
      const title = done ? `${c.code} · ${c.realName}` : tp ? `${c.code} · ${tp.name}` : c.code;
      return `<div class="paper chapter"><div class="head">${SP.icon(done ? c.icon : 'clock', 4)}<div>
        <h3 style="margin:0">${esc(title)}</h3><div class="status">${status}${done ? ' · ' + esc(c.realSub) : ''}</div>
        ${tp ? `<div class="small"><b>Bạn học:</b> ${esc(tp.learn)}</div>` : ''}<p class="small muted" style="margin:4px 0 0">${esc(c.teaser)}</p></div></div>
        <div class="row" style="margin-top:10px">
          ${active ? `<button class="btn primary small" data-act="resume" data-id="${active.id}">Tiếp tục lượt ${active.turn}</button>` : `<button class="btn primary small" data-act="enter" data-ch="${key}">Vào chương</button>`}
          ${done ? `<button class="btn small" data-act="summary" data-id="${done.id}">Xem tổng kết</button><button class="btn small" data-act="enter" data-ch="${key}">Chơi lại</button>` : ''}
        </div></div>`;
    }).join('');
    return `<div class="paper"><div class="pick"><div class="who">${SP.char(E.profileChar(p), 2)}</div><div>
      <h2 id="h" tabindex="-1">Hành trình</h2><p class="muted" style="margin:0">${esc(p.name || 'Hồ sơ tuỳ chỉnh')} · ${p.type === 'cfo' ? 'CFO' : 'Nhà đầu tư cá nhân'}</p>
      <div class="row" style="margin-top:8px"><button class="btn small" data-act="newProfile">Đổi hồ sơ</button><button class="btn small ghost" data-act="go" data-to="lobby">Về sảnh</button></div></div></div>
      <p class="small muted" style="margin-top:10px">Bản thử nghiệm mở hai chương. Mỗi lần chơi lại là một lần chơi mới, kết quả cũ vẫn được giữ.</p></div>
      <div class="cards">${items}${G.scenario ? `<div class="paper chapter"><div class="head">${SP.icon('stock', 4)}<div><h3 style="margin:0">Giả định · ${esc(G.scenario.title)}</h3>
        <div class="status">${esc(G.scenario.status(store))}</div><div class="small"><b>Bạn học:</b> ${esc(G.scenario.learn || '')}</div>
        <p class="small muted" style="margin:4px 0 0">Tin tức có thật, còn lệnh của bạn làm giá lệch khỏi lịch sử. Bạn điều hành một quỹ qua 8 phiên từ 9/2008 đến 3/2009.</p></div></div>
        <div class="row" style="margin-top:10px"><button class="btn primary small" data-act="scenario">${G.scenario.started && G.scenario.started(store) ? 'Chơi tiếp' : 'Vào màn'}</button></div></div>` : ''}
        <div class="paper chapter locked"><div class="head">${SP.block('machine', 3)}<div><b>Tương lai</b><div class="status">Sắp có</div>
        <p class="small muted" style="margin:4px 0 0">Các kịch bản giả định về tương lai: thị trường sập trong vài phút vì AI, nước biển dâng, thuế carbon, lộ dữ liệu ngân hàng, AI làm thay nhiều việc.</p></div></div></div>
      </div>`;
  }

  /* ================= 05 · Nora mở chương ================= */
  function vOpen() {
    const r = run(), c = ch(r), s = r.s;
    let body;
    if (s.kind === 'investor') {
      body = `<h3>Chọn 2–4 rổ để theo dõi</h3><p class="small muted">Tiết kiệm và vàng lúc nào cũng có. Bạn sẽ nhận tin và mua bán được cổ phiếu ở các ngành đã chọn.</p>
        <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${c.baskets.map((b) => `<button class="chip" style="display:flex;gap:10px;align-items:center;justify-content:flex-start;padding:10px" aria-pressed="${ui.sel.includes(b.id)}" data-act="toggleBasket" data-id="${b.id}">${SP.icon(b.icon, 4)}<span>${esc(b.name)}<br><small class="muted">${esc(b.code)}</small></span></button>`).join('')}</div>
        <p class="small" style="margin-top:8px">Đã chọn ${ui.sel.length}/4</p>`;
    } else {
      const v = r.profile.v, C = G.CFO, k = C.scale[v.scale].k, ind = C.industry[v.industry];
      body = `<h3>Dòng tiền đầu chương</h3><dl class="kv">
        <dt>Tiền mặt</dt><dd>${money(s.cash)}</dd>
        <dt>Lương và chi phí cố định mỗi lượt</dt><dd>${money(ind.fixed * k)}</dd>
        <dt>Nhập hàng theo kế hoạch</dt><dd>${money(ind.baseCost * k)}</dd>
        <dt>Nợ gốc</dt><dd>${s.debt.turn ? `${fmt(s.debt.amount)} · đầu lượt ${s.debt.turn}` : 'Sau chương'}</dd></dl>
        <h3 style="margin-top:12px">Khoản phải thu đã biết</h3>
        <div class="timeline-rec">${s.receivables.length ? s.receivables.map((x) => `<span>Lượt ${x.turn}: +${fmt(x.amount)}</span>`).join('') : '<span>Không có, bán là thu tiền ngay</span>'}</div>
        <p class="small muted" style="margin-top:10px">Các ngành có liên quan: ${c.chain.nodes.filter((n) => n.id !== 'shock').map((n) => esc(n.label)).join(', ')}.</p>`;
    }
    const can = s.kind === 'cfo' || (ui.sel.length >= 2 && ui.sel.length <= 4);
    return `${guideBox(r)}<div class="paper">
      <div class="nora">${SP.char('nora', 4, 'bob')}<div class="bubble"><b>${esc(c.code)}</b><br>“${esc(c.noraOpen)}”</div></div>
      <h2 id="h" tabindex="-1" style="margin-top:16px">Ba điều bạn cần nhớ</h2>
      <ul>${E.topConstraints(r.profile).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${body}
      <div class="row end"><button class="btn ghost" data-act="toJourney">Về hành trình</button>
      <button class="btn primary" data-act="beginChapter" ${can ? '' : 'disabled'}>Bắt đầu lượt 1</button></div>
    </div>`;
  }

  /* ================= Khung chơi ================= */
  function hud(r) {
    const c = ch(r), s = r.s, pts = s.cur ? s.cur.points : 0;
    let urgent;
    if (s.kind === 'investor') {
      const m = E.monthly(r), months = m ? s.cash / m : 0;
      urgent = `Tiền khả dụng ${fmt(s.cash)} · đủ ${months.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng chi`;
      if (r.profile.v.horizon === 'in' && r.turn <= 4) urgent += ` · cần ${fmt(E.goalDepositAmt(r.profile.v))} đầu lượt 4`;
      if (s.pending > 0) urgent += ` · ${fmt(s.pending)} tiền chờ`;
    } else {
      const v = r.profile.v, fixed = G.CFO.industry[v.industry].fixed * G.CFO.scale[v.scale].k;
      urgent = `Tiền mặt ${fmt(s.cash)} · đủ ${(s.cash / fixed).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng lương`;
      if (s.debt.turn && s.debt.turn >= r.turn) urgent += ` · nợ ${fmt(s.debt.amount)} đầu lượt ${s.debt.turn}`;
    }
    return `<div class="hud"><span class="ttl">${esc(c.code)} · Tháng ${r.turn}/${c.turns}</span>
      <span aria-label="Còn ${pts} trên 3 điểm thời gian"><span class="pips">${[0, 1, 2].map((i) => `<i class="pip ${i < pts ? 'on' : ''}"></i>`).join('')}</span> <span class="small">${pts}/3 điểm</span></span>
      <span class="row" style="gap:6px"><button class="btn small ghost" data-act="toJourney" title="Tiến trình được lưu, quay lại chơi tiếp bất cứ lúc nào">← Về hành trình</button><button class="btn small ghost" data-act="sheet" data-s="log">Nhật ký</button><button class="btn small ghost" data-act="go" data-to="settings">Cài đặt</button></span>
      <span class="urgent">${esc(urgent)}</span></div>${guideBox(r)}`;
  }

  function vPlay() {
    const r = run(), tab = r.tab || 'news';
    if (G.phone && G.phone.showing(r)) return hud(r) + G.phone.intro(r, PH());
    const STEPS = [['news', 'Chuyện gì đang xảy ra?', 'Tin'], ['chain', 'Ngành nào bị ảnh hưởng?', 'Ảnh hưởng'], ['decide', r.s.kind === 'investor' ? 'Bạn chia tiền thế nào?' : 'Bạn điều hành ra sao?', 'Quyết định']];
    const i = STEPS.findIndex((x) => x[0] === tab);
    const body = tab === 'news' ? vNews(r) : tab === 'chain' ? vChain(r) : r.s.kind === 'investor' ? vAlloc(r) : vDesk(r);
    const next = i < 2 ? `<button class="btn primary" data-act="tab" data-tab="${STEPS[i + 1][0]}">Tiếp: ${STEPS[i + 1][2].toLowerCase()} →</button>` : '<button class="btn primary" data-act="review">Xong, kiểm tra lại →</button>';
    return `${hud(r)}<div class="stage">
      <nav class="stepper" aria-label="Các bước trong tháng">${STEPS.map(([k, q, l], j) => `<button data-act="tab" data-tab="${k}" class="${j < i ? 'done' : ''}" ${j === i ? 'aria-current="step"' : ''}><span>${j < i ? '✓' : j + 1}</span>${esc(l)}</button>`).join('<i aria-hidden="true"></i>')}</nav>
      <h2 class="ask" id="h" tabindex="-1">${esc(STEPS[i][1])}</h2>
      ${body}</div>
    <nav class="tabbar" aria-label="Chuyển bước">${i > 0 ? `<button class="btn ghost" data-act="tab" data-tab="${STEPS[i - 1][0]}">← ${esc(STEPS[i - 1][2])}</button>` : '<span></span>'}<div class="phase">${next}</div></nav>`;
  }

  /* ---------- 06 · Tin lượt ---------- */
  function newsItem(r, n, current) {
    const o = r.opened, cur = r.s.cur;
    const has = (k) => o[n.id + ':' + k];
    const btn = (k, label, cost) => {
      if (has(k)) return '';
      const lack = cur.points < cost;
      return `<button class="lnk" data-act="inv" data-id="${n.id}" data-k="${k}" ${lack || !current ? 'aria-disabled="true"' : ''}>${label} <small>${cost} điểm</small></button>`;
    };
    const vlabel = has('verify') ? `<span class="tag ${n.verify === 'Có xác nhận' ? 'ok' : 'rumor'}">${esc(n.verify)}</span>` : n.rumor ? '<span class="tag rumor">Chưa kiểm tra</span>' : '';
    return `<div class="item"><span class="tag">${esc(n.type)}</span>${vlabel}
      <span class="title">${esc(n.title)}</span><p class="small">${esc(n.summary)}</p>
      ${has('report') ? `<div class="deep"><b>Báo cáo.</b> ${esc(n.report)}</div>` : ''}
      ${has('expert') ? `<div class="deep"><b>Ý kiến chuyên gia.</b> ${esc(n.expert)}</div>` : ''}
      ${has('verify') ? `<div class="deep rumor"><b>Kiểm chứng.</b> ${esc(n.verifyNote)}</div>` : ''}
      ${current ? `<div class="row lnks">${n.report ? btn('report', 'Đọc báo cáo', 1) : ''}${n.expert ? btn('expert', 'Hỏi chuyên gia', 2) : ''}${n.rumor ? btn('verify', 'Kiểm chứng', 1) : ''}</div>` : ''}
    </div>`;
  }
  function vNews(r) {
    const c = ch(r), t = r.turn, cur = r.s.cur;
    const past = c.news.slice(0, t - 1);
    return `<div class="paper news"><h2 class="sr">Tin tháng ${t}</h2>
      ${cur.points === 0 ? '<p class="small muted">Bạn đã dùng hết điểm lượt này.</p>' : ''}
      ${E.newsFor(r).map((n) => newsItem(r, n, true)).join('')}
      <details class="more" ${r.s.kind === 'cfo' ? 'open' : ''}><summary>Tiền đầu tháng</summary><table class="openlog"><tbody>${(cur.openLog || []).map((x) => `<tr><td>${esc(x[0])}${x[2] === 'info' ? ' <span class="small muted">(chỉ ghi sổ, chưa rút)</span>' : ''}</td><td>${money(x[1], true)}</td></tr>`).join('')}</tbody></table></details>
      <details class="more"><summary>Điểm thời gian là gì?</summary><p class="small">Đọc tiêu đề thì miễn phí. Mỗi tháng bạn có 3 ${term('điểm thời gian', 'điểm thời gian')} để tìm hiểu sâu hơn: đọc báo cáo hoặc kiểm chứng tin mất 1 điểm, hỏi chuyên gia mất 2. Điểm không dùng sẽ mất khi hết tháng.</p></details>
      ${past.length ? `<details class="more"><summary>Tin các tháng trước (${past.flat().length})</summary>${past.map((arr, i) => `<h3 style="margin-top:10px">Lượt ${i + 1}</h3>${arr.map((n) => newsItem(r, n, false)).join('')}`).join('')}</details>` : ''}
    </div>`;
  }

  /* ---------- 07 · Chuỗi giá trị ---------- */
  const STATE_TXT = { hit: 'Bị tác động', seen: 'Đã quan sát', maybe: 'Có thể lan' };
  function wrap(label, n) {
    const words = label.split(' '), lines = [''];
    words.forEach((w) => { if ((lines[lines.length - 1] + ' ' + w).trim().length > n) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim(); });
    return lines.slice(0, 3);
  }
  function chainSVG(r) {
    // Bản đồ theo tầng: trực tiếp → gián tiếp, đọc được ở mọi bề rộng
    const c = ch(r), st = c.chain.status[r.turn - 1];
    const cols = [...new Set(c.chain.nodes.map((n) => n.col))].sort((a, b) => a - b);
    const tile = (n) => {
      const s = st[n.id], sel = ui.nodeSel === n.id;
      const cls = !s ? '' : s[0] === 'maybe' ? 'maybe' : s[1] > 0 ? 'up' : 'down';
      const badge = s ? `${s[1] > 0 ? '▲' : '▼'} ${STATE_TXT[s[0]]}` : 'Chưa có tín hiệu';
      return `<button class="node ${cls} ${sel ? 'sel' : ''}" data-act="node" data-id="${n.id}" aria-pressed="${sel}">${SP.icon(n.icon, 3)}<span><b>${esc(n.label)}</b><small>${esc(badge)}</small></span></button>`;
    };
    return `<div class="tiers" role="group" aria-label="Bản đồ chuỗi giá trị lượt ${r.turn}">${cols.map((col, i) => `
      ${i ? `<div class="tier-arrow" aria-hidden="true">↓ ${i === 1 ? 'tác động trực tiếp' : 'ảnh hưởng tiếp, có thể chậm hơn'}</div>` : ''}
      <div class="tier">${c.chain.nodes.filter((n) => n.col === col).map(tile).join('')}</div>`).join('')}</div>`;
  }
  const iconCache = {};
  function SPicon(id) { if (!iconCache[id]) { const m = SP.icon(id, 3).match(/src="([^"]+)"/); iconCache[id] = m ? m[1] : ''; } return iconCache[id]; }
  function vChain(r) {
    const c = ch(r), st = c.chain.status[r.turn - 1], t = r.turn;
    const node = ui.nodeSel && c.chain.nodes.find((n) => n.id === ui.nodeSel);
    let detail = '';
    if (node) {
      const s = st[node.id], ins = c.chain.edges.filter((e) => e.to === node.id), outs = c.chain.edges.filter((e) => e.from === node.id);
      detail = `<div class="note"><b>${esc(node.label)}</b> · ${s ? `${s[1] > 0 ? 'tăng' : 'giảm'} · ${STATE_TXT[s[0]]}` : 'chưa có tác động quan sát được'}
        ${ins.map((e) => `<div class="small">← ${esc(E.nodeLabel(r, e.from))}: ${esc(e.label)} · ${e.lag ? `thường trễ khoảng ${e.lag} tháng` : 'tác động ngay'}, có điều kiện (mô phỏng)</div>`).join('')}
        ${outs.map((e) => `<div class="small">→ ${esc(E.nodeLabel(r, e.to))}: ${esc(e.label)}</div>`).join('')}
        ${c.chain.twoWay[node.id] ? `<div class="small"><b>Có hai tác động ngược nhau.</b> ${esc(c.chain.twoWay[node.id])}</div>` : ''}
        ${!s || s[0] === 'maybe' ? '<div class="small"><b>Chưa rõ.</b> Lượt này chưa có tin nào xác nhận ngành này bị ảnh hưởng.</div>' : ''}
        ${node.basket && r.s.kind === 'investor' && r.s.baskets.includes(node.basket) ? '<div class="small">Bạn đang theo dõi rổ này.</div>' : ''}</div>`;
    }
    const pq = c.predictions.find((p) => p.turn === t), mine = r.s.cur.prediction;
    const pred = pq ? `<div class="paper" style="margin-top:12px;box-shadow:none"><h3>Thử đoán trước (không bắt buộc)</h3><p>${esc(pq.q)}</p>
      ${mine ? `<div class="note">Đã ghi: ${esc(E.nodeLabel(r, mine.node))} ${mine.dir > 0 ? 'tăng' : 'giảm'}. Game sẽ chấm khi có kết quả.</div>` : `
      <div class="chips">${pq.options.map((id) => `<button class="chip" aria-pressed="${ui.predNode === id}" data-act="predNode" data-id="${id}">${esc(E.nodeLabel(r, id))}</button>`).join('')}</div>
      <div class="chips" style="margin-top:8px"><button class="chip" aria-pressed="${ui.predDir === 1}" data-act="predDir" data-d="1">Tăng</button><button class="chip" aria-pressed="${ui.predDir === -1}" data-act="predDir" data-d="-1">Giảm</button></div>
      <div class="row" style="margin-top:8px"><button class="btn small primary" data-act="predict" ${ui.predNode ? '' : 'disabled'}>Ghi dự đoán</button></div>`}</div>` : '';
    const scored = r.predictions.filter((p) => p.result !== null);
    return `<div class="paper chain"><h2 class="sr">Chuỗi giá trị</h2>
      <div class="legend"><span><i style="background:#f8e0d8"></i>Giảm</span><span><i style="background:#dff3e4"></i>Tăng</span><span><i style="background:#f3efe3;border-style:dashed"></i>Có thể lan · nét đứt</span></div><p class="small muted" style="margin:0 0 8px">Bấm vào một ô để xem vì sao ngành đó bị ảnh hưởng.</p>
      ${chainSVG(r)}${detail}
      <details class="more"><summary>Ảnh hưởng lan từ đâu đến đâu</summary>${relList(r, c, st, t)}
        <p class="small muted">Mũi tên chỉ <b>khả năng ảnh hưởng</b>, không phải chắc chắn xảy ra. Biến động càng lớn và kéo dài thì càng dễ lan. Quan hệ trong chương là mô phỏng.</p></details>
      ${pred}
      ${scored.length ? `<p class="small" style="margin-top:8px">Dự đoán đã chấm: ${scored.map((p) => `lượt ${p.turn} ${p.result ? 'đúng' : 'chưa đúng'}`).join(', ')}.</p>` : ''}
    </div>`;
  }

  // Chỉ nêu các mối nối mới đổi trạng thái tháng này; phần còn lại gói trong "Xem tất cả"
  function relList(r, c, st, t) {
    const prev = t > 1 ? c.chain.status[t - 2] : {};
    const key = (x) => (x ? x[0] + x[1] : '');
    const line = (e, isNew) => { const s = st[e.to]; return `<div class="rel">${isNew ? '<span class="tag rumor">Mới</span> ' : ''}${esc(E.nodeLabel(r, e.from))} → <b>${esc(E.nodeLabel(r, e.to))}</b> · ${esc(e.label)} · ${e.lag ? `thường trễ ~${e.lag} tháng` : 'tác động ngay'} · ${s ? STATE_TXT[s[0]] + (s[1] > 0 ? ' ▲' : ' ▼') : 'chưa có tín hiệu'}</div>`; };
    const changed = c.chain.edges.filter((e) => key(st[e.to]) !== key(prev[e.to]));
    const same = c.chain.edges.filter((e) => key(st[e.to]) === key(prev[e.to]));
    return `${changed.length ? changed.map((e) => line(e, t > 1)).join('') : '<p class="small muted">Tháng này không có mối nối nào đổi trạng thái.</p>'}
      ${same.length ? `<details style="margin-top:6px"><summary class="small">Xem ${same.length} mối nối không đổi</summary>${same.map((e) => line(e, false)).join('')}</details>` : ''}`;
  }

  /* ---------- 08A · Phân bổ cá nhân ---------- */
  function vAlloc(r) {
    const s = r.s, c = ch(r), idx = r.turn - 1, cp = E.currentPct(c, s, idx), T = E.investable(c, s, idx);
    const keys = ['cash', 'savings', 'gold', ...s.baskets];
    const sum = keys.reduce((a, k) => a + s.targets[k], 0);
    const nm = (k) => k === 'cash' ? 'Tiền khả dụng' : k === 'savings' ? 'Tiết kiệm có kỳ hạn' : k === 'gold' ? 'Vàng' : E.basketName(c, k);
    const ic = (k) => k === 'cash' ? 'cash' : k === 'savings' ? 'savings' : k === 'gold' ? 'gold' : c.baskets.find((b) => b.id === k).icon;
    const rows = keys.map((k) => {
      const chg = k !== 'cash' && k !== 'savings' && idx > 0 ? (E.price(c, k, idx) / E.price(c, k, idx - 1) - 1) * 100 : null;
      let lbl = '';
      if (k === 'savings' && s.targets.savings < Math.round(cp.savings) - 0.5) lbl = `<span class="tag rumor">${term('rút trước hạn', 'Rút trước hạn')}</span>`;
      if (k === 'cash') lbl = `<span class="small muted">gồm ${term('dự phòng')}</span>`;
      return `<tr><td><div class="name">${SP.icon(ic(k), 3)}<span>${esc(nm(k))}${chg !== null ? ` <span class="small ${chg >= 0 ? 'pos' : 'neg'}">${chg >= 0 ? '▲' : '▼'}${Math.abs(chg).toFixed(0)}%</span>` : ''}<br>${lbl}${lbl ? ' · ' : ''}<span class="small muted num">${Math.round(cp[k] || 0)}% → ${fmt((T * s.targets[k]) / 100)}</span></span></div></td>
        <td class="tgt num">${s.targets[k]}%</td>
        <td><div class="ctl"><button class="btn" aria-label="Giảm ${esc(nm(k))} 5%" data-act="tgt" data-k="${k}" data-d="-5" ${s.targets[k] <= 0 ? 'disabled' : ''}>−5</button><button class="btn" aria-label="Tăng ${esc(nm(k))} 5%" data-act="tgt" data-k="${k}" data-d="5">+5</button></div></td></tr>`;
    }).join('');
    const risky = E.RISKY(s).reduce((a, k) => a + s.targets[k], 0), rmax = G.INV.risk[r.profile.v.risk].max;
    return `<div class="paper"><h2 class="sr">Phân bổ danh mục</h2>
      <div class="sumline"><span>Tổng tài sản <b>${fmt(E.wealth(c, s, idx))}</b></span><span>Tiền mặt <b>${fmt(s.cash)}</b></span>${s.pending > 0.05 ? `<span>${term('tiền chờ', 'Tiền chờ')} <b>${fmt(s.pending)}</b></span>` : ''}${E.savingsValue(s) > 0.05 ? `<span>Tiết kiệm <b>${fmt(E.savingsValue(s))}</b></span>` : ''}</div>
      <div class="resrow"><span>Giữ ${term('dự phòng')} <b>${s.reserveMonths.toLocaleString('vi-VN')} tháng chi</b> = ${fmt(E.reserveAmt(r))}</span>
        <span class="ctl"><button class="btn small" aria-label="Giảm dự phòng 0,5 tháng" data-act="reserve" data-d="-0.5" ${s.reserveMonths <= 0 ? 'disabled' : ''}>− 0,5</button><button class="btn small" aria-label="Tăng dự phòng 0,5 tháng" data-act="reserve" data-d="0.5">+ 0,5</button></span></div>
      <table class="alloc"><tbody>${rows}</tbody></table>
      <div class="sumbar"><span>Tổng mục tiêu</span><span class="num ${sum === 100 ? 'pos' : 'neg'}">${sum}%${sum !== 100 ? (sum < 100 ? ` · thiếu ${100 - sum}%` : ` · vượt ${sum - 100}%`) : ''}</span></div>
      <div class="small">Tài sản rủi ro ${risky}% · khẩu vị ${rmax}%</div>
      <div class="meter" role="img" aria-label="Tài sản rủi ro ${risky}%, ngưỡng nhắc ${rmax}%"><span style="width:${Math.min(100, risky)}%;${risky > rmax ? 'background:#8e341d' : ''}"></span><b style="left:${rmax}%"></b></div>
      <div class="row" style="margin-top:12px"><button class="btn small ghost" data-act="keepAlloc">Đặt lại như đầu tháng</button></div>
      <details class="more"><summary>Quy tắc chia tiền và phí</summary><p class="small">${term('tỷ trọng', 'Tỷ trọng')} tăng giảm mỗi lần 5%, tính cả tiền mặt, cộng lại phải đủ 100%. Lệnh mua bán khớp theo giá cuối tháng, tiền bán về đầu tháng sau. Phí cổ phiếu 0,15% (bán thêm thuế 0,1%), vàng 0,5%. <span class="tag sim">Giá mô phỏng</span></p></details>
    </div>`;
  }

  /* ---------- 08B · Bàn CFO ---------- */
  function vDesk(r) {
    const s = r.s, v = r.profile.v, C = G.CFO, k = C.scale[v.scale].k, ind = C.industry[v.industry], cur = s.cur;
    const cap = E.cfoCap(r), lag = C.collection[v.collection].lag;
    const base = ind.baseCost * k * s.costMult;
    const otherOut = cur.special.reduce((a, o) => a + o.cost - (o.depositIn || 0), 0) + cur.oneOff.reduce((a, o) => a + o.amount, 0);
    const levels = [0, 50, 75, 100, 125].map((lv) => {
      const cost = (base * lv) / 100, over = lv > cap, lack = cost + otherOut > s.cash + 0.05;
      const why = over ? 'vượt công suất' : lack ? `thiếu ${fmt(cost + otherOut - s.cash)}` : '';
      const pj = E.cfoProject(r, lv);
      return `<button class="chip opt" aria-pressed="${cur.purchase === lv}" ${why ? `aria-disabled="true" title="${esc(why)}"` : ''} data-act="purchase" data-lv="${lv}"><span>Nhập ${lv}% · ${fmt(cost)}</span>
        <small>${why ? `<span class="neg">${esc(why)}</span>` : `còn ${fmt(pj.after)} · tồn kho dự kiến ${fmt(pj.inv)} · thu tiền ${pj.lag ? 'lượt ' + pj.collectTurn : 'ngay'}`}</small></button>`;
    }).join('');
    const pj = E.cfoProject(r, cur.purchase);
    const flow = `<div class="flow mini" role="img" aria-label="Dòng tiền của mức nhập đang chọn">
        <div class="fl-box f-cash"><b>Tiền sau khi nhập</b><span class="num">${fmt(pj.after)}</span></div><div class="fl-arr" aria-hidden="true"><i></i><small>nhập ${cur.purchase}%</small></div>
        <div class="fl-box f-inv"><b>Hàng có để bán</b><span class="num">${fmt(s.inventory + pj.units)}</span><small>tồn cuối ≈ ${fmt(pj.inv)}</small></div><div class="fl-arr" aria-hidden="true"><i></i><small>bán ≈ ${fmt(pj.sold)}</small></div>
        <div class="fl-box f-rev"><b>Doanh thu</b><span class="num">${fmt(pj.rev)}</span></div><div class="fl-arr" aria-hidden="true"><i></i><small>${pj.lag ? 'khách nợ ' + pj.lag + ' tháng' : 'thu ngay'}</small></div>
        <div class="fl-box f-cash2"><b>${pj.lag ? 'Về két lượt ' + pj.collectTurn : 'Về két ngay'}</b><span class="num">${fmt(pj.rev)}</span></div></div>
      <div class="small" style="margin-top:6px"><b>Tiền mặt dự kiến:</b> cuối lượt ${r.turn} ${money(pj.cashEnd)}${pj.path.map((x) => ` → lượt ${x.turn} <span class="num ${x.cash < 0 ? 'neg' : ''}">${fmt(x.cash)}</span>`).join('')}</div>
      <p class="small muted">Đây là ước tính theo đơn hàng hiện tại, chưa tính các biến cố sắp tới.</p>`;
    const prio = C.priority[v.priority].label;
    const after = E.cfoCashAfterPlan(r);
    return `<div class="paper"><h2>Bàn CFO · ${esc(ind.label)}</h2>
      <dl class="kv"><dt>Tiền mặt</dt><dd>${money(s.cash)}</dd>
        <dt>${term('khoản phải thu', 'Khoản phải thu')}</dt><dd>${money(s.receivables.reduce((a, x) => a + x.amount, 0))}</dd>
        <dt>Tồn kho (${esc(ind.inv)})</dt><dd>${money(s.inventory)}</dd>
        <dt>Đơn hàng dự kiến lượt này</dt><dd>${money(E.cfoDemand(r))}</dd>
        <dt>${term('công suất', 'Công suất')}</dt><dd>${cap}% kế hoạch</dd>
        <dt>KPI ưu tiên</dt><dd>${esc(prio)}</dd></dl>
      <div class="timeline-rec" style="margin-top:8px">${s.receivables.map((x) => `<span>Lượt ${x.turn}: +${fmt(x.amount)}</span>`).join('') || '<span>Chưa có khoản phải thu</span>'}</div>
      <div class="lq" style="margin-top:12px"><span class="small">Câu hỏi của lượt</span><b>Nhập bao nhiêu để đủ hàng bán mà két vẫn trả được lương tới khi tiền khách về?</b></div>
      <div class="field"><h3>Điều chỉnh nhập hàng</h3><div class="opts">${levels}</div>
        <h3 style="margin-top:12px">Tác động dự kiến của mức đang chọn</h3>${flow}</div>
      <div class="field"><h3>Nhân sự</h3><div class="chips">
        <button class="chip" aria-pressed="${cur.staff === 'keep'}" data-act="staff" data-v="keep">Giữ nguyên ca</button>
        <button class="chip" aria-pressed="${cur.staff === 'cut'}" data-act="staff" data-v="cut">Giảm ca · −20% chi phí cố định từ lượt sau</button></div>
        <div class="effect">Giảm ca thì ít người có việc hơn và xưởng chỉ chạy được 80% công suất.</div></div>
      ${lag > 0 ? `<div class="field"><h3>Đàm phán lịch thu tiền</h3><button class="chip" aria-pressed="${cur.negotiate}" data-act="negotiate">Thu sớm 1 lượt · chiết khấu 3%</button></div>` : ''}
      ${cur.special.length || cur.oneOff.length ? `<div class="field"><h3>Khoản đã nhận trong lượt</h3>${cur.special.map((o) => `<div class="small">${esc(o.label)}: ứng ${fmt(o.cost)}${o.depositIn ? `, cọc ${fmt(o.depositIn)}` : ''}, thu ${fmt(o.revenue)} sau ${o.lag} lượt</div>`).join('')}${cur.oneOff.map((o) => `<div class="small">${esc(o.label)}: ${fmt(o.amount)}</div>`).join('')}</div>` : ''}
      <div class="sumbar"><span>Tiền sau kế hoạch</span><span class="num ${after < 0 ? 'neg' : ''}">${fmt(after)}</span></div>
      ${after < 0 ? `<div class="issue">Thiếu ${fmt(-after)} trước ngày nhập nguyên liệu. Giảm mức nhập hoặc bỏ bớt cam kết.</div>` : ''}
      <div class="row" style="margin-top:12px"><button class="btn small primary" data-act="review">Tiếp tục</button></div>
    </div>`;
  }

  /* ================= 09 · Biến cố ================= */
  function evPhone(r) { const ev = (ch(r).events || []).find((e) => e.id === r.s.cur.event); return ev && ev.phone; }
  function vEvent() {
    const r = run(), card = E.eventCard(r), cur = r.s.cur;
    if (!card) { r.phase = 'confirm'; return vConfirm(); }
    const chosen = cur.eventChoice;
    return `${hud(r)}<div class="paper event flip">
      <span class="stamp">Biến cố · lượt ${r.turn}</span>
      <h2 id="h" tabindex="-1" style="margin-top:10px">${esc(card.title)}</h2>
      <p class="small muted">Xảy ra vì: ${esc(card.trigger)}</p>
      ${evPhone(r) && G.phone ? G.phone.eventChat(PH(), evPhone(r), card) : `<p>${esc(card.body)}</p>`}
      ${card.amount ? `<dl class="kv"><dt>Số tiền</dt><dd>${money(card.amount)}</dd>${card.deadline ? `<dt>Hạn xử lý</dt><dd>${esc(card.deadline)}</dd>` : ''}</dl>` : ''}
      ${chosen ? `<div class="note">Bạn đã chọn: <b>${esc(cur.eventChoiceLabel)}</b></div>
        <div class="row end"><button class="btn" data-act="editPlan">Sửa phương án</button><button class="btn primary" data-act="keepPlan">Tiếp tục</button></div>`
        : `<div class="row" style="margin-top:6px"><button class="btn small ghost" data-act="editPlan">← Quay lại sửa phương án</button></div><div class="opts">${card.options.map((o) => `<button class="btn" data-act="choose" data-id="${o.id}" ${o.disabled ? 'aria-disabled="true"' : ''}>${esc(o.label)}${o.desc ? `<span class="small muted" style="display:block;font-weight:400">${esc(o.desc)}</span>` : ''}${o.disabled ? `<span class="why">${esc(o.disabled)}</span>` : ''}</button>`).join('')}</div>`}
    </div>`;
  }

  /* ================= 09b · Xem lại và chốt ================= */
  function vConfirm() {
    const r = run(), s = r.s, c = ch(r);
    let body;
    if (s.kind === 'investor') {
      const rv = E.reviewInvestor(r);
      body = `${rv.issues.map((x) => `<div class="issue">${esc(x)}</div>`).join('')}${rv.notes.map((x) => `<div class="note">${esc(x)}</div>`).join('')}
        <h3>Các lệnh sẽ đặt (tính theo giá hiện tại)</h3>
        ${rv.orders.length ? `<table class="fills"><thead><tr><th>Tài sản</th><th>Lệnh</th><th class="r">Giá trị</th></tr></thead><tbody>${rv.orders.map((o) => `<tr><td>${esc(o.name)}</td><td>${o.k === 'savings' ? (o.d > 0 ? 'Gửi' : 'Rút trước hạn') : o.d > 0 ? 'Mua' : 'Bán'}</td><td class="r num">${fmt(Math.abs(o.d))}</td></tr>`).join('')}</tbody></table>` : '<p>Bạn giữ nguyên danh mục, không mua bán gì.</p>'}
        <p class="small muted">Khớp theo giá đóng lượt. Tiền bán về đầu lượt ${r.turn + 1}.</p>`;
    } else {
      const rv = E.reviewCFO(r), cur = s.cur;
      body = `${rv.issues.map((x) => `<div class="issue">${esc(x)}</div>`).join('')}${rv.notes.map((x) => `<div class="note">${esc(x)}</div>`).join('')}
        <dl class="kv"><dt>Tiền mặt hiện tại</dt><dd>${money(s.cash)}</dd>
        <dt>Nhập hàng ${cur.purchase}%</dt><dd>${money(-E.purchaseCost(r), true)}</dd>
        ${cur.special.map((o) => `<dt>${esc(o.label)}</dt><dd>${money(-(o.cost - (o.depositIn || 0)), true)}</dd>`).join('')}
        ${cur.oneOff.map((o) => `<dt>${esc(o.label)}</dt><dd>${money(-o.amount, true)}</dd>`).join('')}
        <dt><b>Tiền sau chi</b></dt><dd>${money(rv.after)}</dd>
        <dt>Đơn hàng dự kiến</dt><dd>${money(rv.dem)}</dd>
        <dt>Nhân sự</dt><dd>${cur.staff === 'cut' ? 'Giảm ca' : 'Giữ nguyên'}</dd></dl>`;
    }
    const ev = s.cur.event ? E.eventCard(r) : null;
    const ok = s.kind === 'investor' ? E.reviewInvestor(r).ok : E.reviewCFO(r).ok;
    return `${hud(r)}<div class="paper" style="max-width:720px;margin:0 auto">
      <h2 id="h" tabindex="-1">Xem lại trước khi chốt · lượt ${r.turn}</h2>
      ${ev ? `<div class="note"><b>Có biến cố mới.</b> Biến cố “${esc(ev.title)}” · bạn chọn: ${esc(s.cur.eventChoiceLabel || '')}</div>` : '<p class="small muted">Lượt này không có biến cố.</p>'}
      ${body}
      <div class="row end" style="margin-top:12px"><button class="btn" data-act="editPlan">Sửa phương án</button>
      <button class="btn primary" data-act="commit" ${ok ? '' : 'disabled'}>Chốt lượt</button></div>
    </div>`;
  }

  /* ================= 10 · Kết quả lượt ================= */
  function vResult() {
    const r = run(), res = r.hist[r.turn - 1], c = ch(r), last = r.turn >= c.turns;
    let body;
    if (res.kind === 'investor') {
      body = `<div class="compare">
        <div class="stat"><span class="small">Tổng tài sản đầu lượt</span><b class="num">${fmt(res.before.wealthOpen)}</b></div>
        <div class="stat"><span class="small">Tổng tài sản cuối lượt</span><b class="num ${sign(res.wealth - res.before.wealthOpen)}">${fmt(res.wealth)}</b></div>
        <div class="stat"><span class="small">Tiền khả dụng</span><b class="num">${fmt(res.cash)}</b>${res.resOK ? '' : '<span class="small neg">dưới mức dự phòng</span>'}</div>
        <div class="stat"><span class="small">Tiền chờ về lượt sau</span><b class="num">${fmt(res.pending)}</b></div></div>
        ${mktStrip(r)}
        <h3 style="margin-top:14px">Lệnh đã khớp</h3>
        ${res.fills.length ? `<table class="fills"><thead><tr><th>Tài sản</th><th>Lệnh</th><th class="r">Giá trị</th><th class="r">Phí</th></tr></thead><tbody>${res.fills.map((f) => `<tr><td>${esc(f.name)}${f.partial ? ` <span class="tag rumor">khớp một phần · thiếu ${fmt(f.partial)}</span>` : ''}${f.note ? `<br><span class="small muted">${esc(f.note)}</span>` : ''}</td><td>${f.side}</td><td class="r num">${fmt(f.value)}</td><td class="r num">${fmt(f.fee)}</td></tr>`).join('')}</tbody></table>` : `<p>Bạn không mua bán gì. ${Math.abs(res.wealth - res.before.wealthOpen) > 0.05 ? `Tài sản vẫn thay đổi ${money(res.wealth - res.before.wealthOpen, true)} vì giá các tài sản bạn đang giữ thay đổi.` : (E.RISKY(r.s).some((k) => (r.s.units[k] || 0) > 0) || r.s.units.gold > 0 ? 'Danh mục giữ nguyên.' : 'Bạn đang giữ toàn tiền mặt nên giá lên hay xuống đều chưa chạm tới bạn.')}</p>`}`;
    } else {
      const ch0 = res.choice || {};
      const cashLines = res.lines.filter((x) => x[2] !== 'info'), pend = res.lines.filter((x) => x[2] === 'info');
      body = `<div class="ccr">
        <div class="ccr-col"><span class="ccr-n">1</span><h3>Bạn chọn</h3><ul class="small">
          <li>Nhập ${res.purchase}% kế hoạch</li><li>${ch0.staff === 'cut' ? 'Giảm ca' : 'Giữ nguyên ca'}</li>
          ${ch0.negotiate ? '<li>Thu sớm 1 lượt, chiết khấu 3%</li>' : ''}
          ${res.eventChoice ? `<li>Biến cố: ${esc(res.eventChoice)}</li>` : ''}</ul></div>
        <div class="ccr-col"><span class="ccr-n">2</span><h3>Phép tính tiền mặt</h3>
          <table class="openlog calc"><tbody><tr><td>Tiền sau các khoản đầu lượt</td><td>${money(res.before.cash)}</td></tr>
          ${cashLines.map((x) => `<tr><td>${x[1] >= 0 ? '+' : '−'} ${esc(x[0])}</td><td>${money(x[1], true)}</td></tr>`).join('')}
          <tr class="tot"><td><b>= Tiền mặt cuối lượt</b></td><td><b>${money(res.cash)}</b></td></tr></tbody></table>
          ${pend.length ? `<p class="small muted" style="margin:6px 0 0">Đã ghi nhận nhưng chưa thành tiền: ${pend.map((x) => `${esc(x[0])}: ${fmt(x[1])}`).join('; ')}.</p>` : ''}</div>
        <div class="ccr-col"><span class="ccr-n">3</span><h3>Hệ quả</h3>
          ${res.profit != null ? `<dl class="kv"><dt>Lợi nhuận lượt (sổ sách)</dt><dd>${money(res.profit, true)}</dd><dt>Tiền mặt thay đổi trong lượt</dt><dd>${money(res.cash - res.before.cash, true)}</dd></dl>
          <p class="small">${Math.abs(res.profit - (res.cash - res.before.cash)) > 1 ? 'Lợi nhuận và tiền mặt lệch nhau vì doanh thu, tồn kho và thời điểm thu tiền không trùng nhau.' : 'Lợi nhuận và tiền mặt gần bằng nhau vì bán được thu tiền ngay.'}</p>` : ''}
        </div></div>
        <div class="compare" style="margin-top:10px">
        <div class="stat"><span class="small">Tiền mặt đầu lượt</span><b class="num">${fmt(res.before.cash)}</b></div>
        <div class="stat"><span class="small">Tiền mặt cuối lượt</span><b class="num ${sign(res.cash - res.before.cash)}">${fmt(res.cash)}</b></div>
        <div class="stat"><span class="small">Khoản phải thu</span><b class="num">${fmt(res.receivables)}</b></div>
        <div class="stat"><span class="small">Tồn kho</span><b class="num">${fmt(res.inventory)}</b></div>
        <div class="stat"><span class="small">Số người có việc</span><b class="num">${res.jobs}</b></div></div>
`;
    }
    const tries = (r.tries && r.tries[r.turn]) || [];
    const cmp = tries.length ? compareTries(res, tries) : '';
    return `${hud(r)}<div class="paper" style="max-width:${res.kind === 'cfo' ? 1000 : 760}px;margin:0 auto">
      <h2 id="h" tabindex="-1">Kết quả lượt ${r.turn}</h2>
      ${res.eventTitle ? `<p class="small muted">Biến cố: ${esc(res.eventTitle)} · ${esc(res.eventChoice || '')}</p>` : ''}
      ${body}
      ${ui.why ? `<div class="note"><b>Vì sao thay đổi?</b><ul>${res.explain.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <b>Đầu lượt</b><ul>${(res.openLog || []).map((x) => `<li>${esc(x[0])}: ${fmt(x[1])}</li>`).join('')}</ul>
        ${whyModel(res)}</div>` : ''}
      ${cmp}
      <div class="row end" style="margin-top:12px">
        <button class="btn ${ui.why ? 'primary' : ''}" data-act="why" aria-expanded="${!!ui.why}">${ui.why ? 'Ẩn giải thích' : 'Vì sao?'}</button>
        ${E.canRetry(r) ? '<button class="btn" data-act="retry">Thử lại lượt này</button>' : ''}
        <button class="btn" data-act="sheet" data-s="log">Xem nhật ký</button>
        <button class="btn primary" data-act="next">${last ? 'Xem chuyện đã xảy ra thật' : 'Sang lượt kế tiếp'}</button></div>
    </div>`;
  }

  // Giá các nhóm tài sản thay đổi thế nào trong tháng vừa qua (khung viền vàng: bạn đang giữ)
  function mktStrip(r) {
    const c = ch(r), P = c.prices, t = r.turn, s = r.s;
    const keys = [...c.baskets.map((b) => b.id), 'gold', 'vnindex'];
    const name = (k) => k === 'gold' ? 'Vàng' : k === 'vnindex' ? 'Cả thị trường' : E.basketName(c, k);
    const held = (k) => (k === 'gold' ? s.units.gold > 0 : (s.units[k] || 0) > 0);
    const cells = keys.map((k) => { const d = (P[k][t] / P[k][t - 1] - 1) * 100; return `<div class="${d < -0.5 ? 'dn' : d > 0.5 ? 'up' : ''} ${held(k) ? 'mine' : ''}"><small>${esc(name(k))}</small><b>${d > 0 ? '+' : ''}${d.toLocaleString('vi-VN', { maximumFractionDigits: 0 })}%</b></div>`; });
    const worst = Math.min(...keys.map((k) => P[k][t] / P[k][t - 1] - 1));
    return `<h3 style="margin-top:14px">Thị trường tháng này</h3><div class="mkt">${cells.join('')}</div>
      <p class="small muted" style="margin:0">${worst < -0.15 ? '<b class="neg">Một tháng hoảng loạn.</b> ' : ''}Khung viền vàng là tài sản bạn đang giữ. ${c.real ? 'Giá là chỉ số thật của các rổ cổ phiếu đại diện, tên mã được công bố ở cuối chương.' : 'Giá trong chương là số mô phỏng.'}</p>`;
  }

  // Công thức, giả định và giới hạn của mô hình: đặt sau nút "Vì sao?" để người mới không quá tải
  function whyModel(res) {
    if (res.kind === 'cfo') return `<b>Công thức</b><ul class="small">
      <li>Tiền cuối lượt = Tiền đầu lượt + Tiền thu từ khách − Tiền nhập hàng − Lương, chi phí cố định − Nợ đến hạn.</li>
      <li>Doanh thu = Hàng bán được × (giá vốn × hệ số biên). Hàng bán được = min(hàng sẵn có, nhu cầu).</li>
      <li>Lợi nhuận lượt = Doanh thu − Giá vốn hàng đã bán − Chi phí cố định. Không phụ thuộc lúc nào thu tiền.</li></ul>
      <b>Giả định và giới hạn</b><p class="small">1 lượt = 1 tháng. Nhu cầu theo chuỗi mô phỏng của chương, khách trả đúng hạn trừ khi có biến cố. Chưa tính thuế, khấu hao, nợ xấu. Số liệu không phải dữ liệu lịch sử.</p>`;
    return `<b>Công thức</b><ul class="small">
      <li>Tổng tài sản = Tiền khả dụng + Tiền chờ + Tiết kiệm (gốc + lãi) + Σ (số đơn vị × giá đóng lượt).</li>
      <li>Thay đổi giá trị một rổ = số đơn vị × (giá cuối lượt − giá đầu lượt). Phí và thuế bán trừ thẳng vào tiền.</li></ul>
      <b>Giả định và giới hạn</b><p class="small">1 lượt = 1 tháng. ${(run() && ch(run()).real) ? 'Giá theo <b>chỉ số lịch sử thật</b> của rổ cổ phiếu đại diện, đóng cửa cuối tháng.' : 'Giá theo <b>chuỗi mô phỏng</b> theo xu hướng, chưa phải dữ liệu lịch sử.'} Lệnh khớp hết theo giá đóng lượt, không tính trượt giá.</p>`;
  }
  // So sánh các lần thử của cùng một lượt (cùng điều kiện mở lượt)
  function compareTries(res, tries) {
    const now = Object.assign({ now: true }, res.kind === 'cfo'
      ? { purchase: res.purchase, staff: res.choice && res.choice.staff, eventChoice: res.eventChoice, cash: res.cash, receivables: res.receivables, inventory: res.inventory, profit: res.profit }
      : { wealth: res.wealth, cash: res.cash, pending: res.pending, riskShare: res.riskShare, fees: res.fees, eventChoice: res.eventChoice });
    const all = tries.concat([now]);
    const head = res.kind === 'cfo'
      ? '<th>Lần</th><th>Phương án</th><th class="r">Tiền mặt</th><th class="r">Phải thu</th><th class="r">Tồn kho</th><th class="r">Lợi nhuận</th>'
      : '<th>Lần</th><th>Biến cố</th><th class="r">Tổng tài sản</th><th class="r">Tiền khả dụng</th><th class="r">Rủi ro</th><th class="r">Phí</th>';
    const row = (x, i) => res.kind === 'cfo'
      ? `<tr ${x.now ? 'class="cur"' : ''}><td>${i + 1}${x.now ? ' · lần này' : ''}</td><td class="small">Nhập ${x.purchase}%${x.staff === 'cut' ? ', giảm ca' : ''}${x.eventChoice ? ' · ' + esc(x.eventChoice) : ''}</td><td class="r num">${fmt(x.cash)}</td><td class="r num">${fmt(x.receivables)}</td><td class="r num">${fmt(x.inventory)}</td><td class="r num">${x.profit != null ? fmt(x.profit) : '–'}</td></tr>`
      : `<tr ${x.now ? 'class="cur"' : ''}><td>${i + 1}${x.now ? ' · lần này' : ''}</td><td class="small">${esc(x.eventChoice || '–')}</td><td class="r num">${fmt(x.wealth)}</td><td class="r num">${fmt(x.cash)}</td><td class="r num">${Math.round(x.riskShare)}%</td><td class="r num">${fmt(x.fees || 0)}</td></tr>`;
    return `<h3 style="margin-top:14px">So sánh các lần thử lượt này</h3>
      <div class="scroll"><table class="fills"><thead><tr>${head}</tr></thead><tbody>${all.map(row).join('')}</tbody></table></div>
      <p class="small muted">Các lần thử đều bắt đầu với cùng số tiền, cùng tin tức và cùng biến cố.</p>`;
  }

  /* ================= 11 · Công bố lịch sử ================= */
  function lineChart(series, labels, unit) {
    const W = 600, H = 250, L = 56, R = 12, T = 14, B = 34;
    const all = series.flatMap((s) => s.data).filter((x) => x != null);
    let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < 1) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.1; lo -= pad; hi += pad;
    const X = (i) => L + (i * (W - L - R)) / (labels.length - 1), Y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
    const ticks = [lo, (lo + hi) / 2, hi];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ ${esc(series.map((s) => s.name).join(', '))}">
      ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#cfc6b0"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="#4f5d6a">${Math.round(v)}</text>`).join('')}
      ${labels.map((l, i) => `<text x="${X(i)}" y="${H - 12}" font-size="11" text-anchor="middle" fill="#4f5d6a">${esc(l)}</text>`).join('')}
      ${series.map((s) => `<polyline fill="none" stroke="${s.color}" stroke-width="${s.main ? 4 : 2.5}" ${s.dash ? 'stroke-dasharray="6 5"' : ''} points="${s.data.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>
        <circle cx="${X(s.data.length - 1)}" cy="${Y(s.data[s.data.length - 1])}" r="4" fill="${s.color}"/>`).join('')}
      <text x="${L}" y="11" font-size="11" fill="#4f5d6a">${esc(unit)}</text></svg>`;
  }
  function vReveal() {
    const r = run(), c = ch(r), H = r.hist;
    const labels = ['Đầu', ...c.reveal.months.map((m, i) => 'L' + (i + 1))];
    let chart, table, revealIntro = '';
    if (r.s.kind === 'investor') {
      const start = r.s.startCapital;
      const me = [start, ...H.map((h) => h.wealth)];
      const dep = [start, ...H.map((h) => h.bench.deposit)], gold = [start, ...H.map((h) => h.bench.gold)], vn = [start, ...H.map((h) => h.bench.vnindex)];
      const S = [
        { name: 'Danh mục của bạn', data: me, color: '#14675d', main: true },
        { name: 'Tiền gửi', data: dep, color: '#6b4fa0' },
        { name: 'Vàng', data: gold, color: '#b8860b' },
        { name: c.real ? 'VN-Index · chỉ số giá thật' : 'VN-Index · chỉ số giá · mô phỏng', data: vn, color: '#a3321d', dash: true },
      ];
      const hasNet = H.every((h) => h.extNet != null);
      let cum = 0; const cumNet = [0, ...H.map((h) => (cum += h.extNet || 0))];
      const plS = S.map((x) => Object.assign({}, x, { data: x.data.map((v, i) => v - start - cumNet[i]) }));
      chart = lineChart(hasNet ? plS : S, labels, hasNet ? 'triệu ₫ lãi (+) hoặc lỗ (−) nhờ đầu tư' : 'triệu ₫');
      const spent = -cumNet[cumNet.length - 1], myPL = plS[0].data[plS[0].data.length - 1];
      revealIntro = hasNet ? `<p>Tổng tài sản của bạn đi từ <b>${fmt(start)}</b> còn <b>${fmt(me[me.length - 1])}</b>. ${spent > 0.05 ? `Trong đó <b>${fmt(spent)}</b> là phần thu nhập không đủ bù chi tiêu trong 6 tháng, ` : `Thu nhập 6 tháng nhiều hơn chi tiêu <b>${fmt(-spent)}</b>, `}${Math.abs(myPL) < 0.05 ? 'còn phần đầu tư gần như không đổi vì bạn giữ toàn tiền mặt.' : `còn việc đầu tư làm bạn ${myPL > 0 ? 'có thêm' : 'mất'} <b class="${myPL > 0 ? 'pos' : 'neg'}">${fmt(Math.abs(myPL))}</b>.`} Biểu đồ dưới chỉ so phần đầu tư, đã bỏ thu nhập và chi tiêu ra.</p>` : '';
      table = `<div class="scroll"><table class="fills"><thead><tr><th>Lượt</th>${S.map((s) => `<th class="r">${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${labels.map((l, i) => `<tr><td>${l === 'Đầu' ? 'Đầu chương' : esc(c.reveal.months[i - 1])}</td>${S.map((s) => `<td class="r num">${fmt(s.data[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="small muted">Cùng vốn đầu ${fmt(start)} và cùng dòng tiền bên ngoài (thu nhập, chi tiêu, biến cố) của lượt chạy. Chưa có chuỗi tổng lợi nhuận: VN-Index dùng chỉ số giá, không gồm cổ tức.</p>`;
      S.forEach((s, i) => (S[i].legend = true));
      chart = `<div class="legend">${S.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` + chart;
    } else {
      const base = E.cfoBaseline(r.chapterId, r.profile);
      const start = H[0] ? H[0].before.cash : 0;
      const me = [r.s.metrics ? H[0].before.cash : 0, ...H.map((h) => h.cash)];
      const S = [{ name: 'Tiền mặt của bạn', data: me, color: '#14675d', main: true }, { name: 'Giữ kế hoạch ban đầu · mô phỏng', data: [start, ...base], color: '#a3321d', dash: true }];
      chart = `<div class="legend">${S.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` + lineChart(S, labels, 'triệu ₫ tiền mặt cuối lượt');
      table = `<div class="scroll"><table class="fills"><thead><tr><th>Lượt</th><th class="r">Tiền mặt</th><th class="r">Kế hoạch ban đầu</th><th class="r">Bán được</th><th class="r">Phải thu</th></tr></thead><tbody>
        ${H.map((h, i) => `<tr><td>${esc(c.reveal.months[i])}</td><td class="r num">${fmt(h.cash)}</td><td class="r num">${fmt(base[i])}</td><td class="r num">${fmt(h.sold)}</td><td class="r num">${fmt(h.receivables)}</td></tr>`).join('')}</tbody></table></div>
        <p class="small muted">Đường so sánh: cùng hồ sơ, cùng biến động, nhưng lượt nào cũng nhập đủ 100% và không nhận đơn mới.</p>`;
    }
    return `<div class="paper flip">
      <span class="tag hist">Đã công bố</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">Hồ sơ lịch sử · ${esc(c.realName)}</h2><p class="muted">${esc(c.realSub)} · ${esc(c.code)} được mở khoá</p>
      <h3>Trục thời gian</h3>
      <ul class="tl">${c.reveal.timeline.map((x) => `<li><span class="when">Lượt ${x.turn}<br><span class="small">${esc(c.reveal.months[x.turn - 1])}</span></span>
        <span>${esc(x.text)}<br><span class="tag hist">Dữ liệu lịch sử</span>${x.url ? `<a class="small" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source)}</a>` : `<span class="small muted">${esc(x.source)}</span>`}</span></li>`).join('')}</ul>
      ${epilogue(r)}
      <h3 style="margin-top:14px">Giá trị cuối chương <span class="tag sim">${c.real ? 'Giá thật, quyết định của bạn' : 'Mô phỏng'}</span></h3>
      ${revealIntro}<div class="fig">${chart}</div>${r.s.kind === 'investor' ? `<details><summary class="small">Xem bảng tổng tài sản theo tháng</summary>${table}</details>` : table}
      ${c.real ? `<div class="note"><span class="tag ok">Số liệu thật</span> ${esc(c.real.note)}<ul class="small">${(c.baskets || []).filter((b) => c.real.tickers[b.id]).map((b) => `<li><b>${esc(b.name)}:</b> ${esc(c.real.tickers[b.id].join(', '))}</li>`).join('')}${c.real.vnindexClose ? `<li><b>VN-Index:</b> ${c.real.vnindexClose.map((v) => fmt(v)).join(' → ')} điểm</li>` : ''}</ul><p class="small muted" style="margin:0">Nguồn: ${c.real.sources.map((x) => esc(x.name)).join('; ')}. Giá trị tài sản của bạn vẫn là kết quả từ quyết định của bạn trên chuỗi giá này.</p></div>` : `<div class="note"><span class="tag">Chưa có số liệu thật</span> Giá thật và tên doanh nghiệp thật sẽ được thêm sau khi kiểm tra nguồn. Hiện các nhóm cổ phiếu trong chương là mô phỏng.</div>`}
      <div class="note"><b>Bài học của chương.</b> ${esc(c.reveal.lesson)}</div>
      <div class="row end"><button class="btn primary" data-act="toNora">Gặp Nora</button></div>
    </div>`;
  }

  // Kết cục của nhân vật sau chương (chỉ nhà đầu tư cá nhân)
  function epilogue(r) {
    if (r.s.kind !== 'investor') return '';
    const s = r.s, m = E.monthly(r), last = r.hist[r.hist.length - 1]; if (!last) return '';
    const months = m ? s.cash / m : 0, who = (r.profile.name || 'Nhân vật của bạn').split(' · ')[0];
    const W = last.wealth, start = s.startCapital;
    const tone = months < 1 ? `${who} chạm đáy: tiền trong ví chưa đủ một tháng chi. Nếu thu nhập chưa quay lại, tháng sau phải bán tài sản hoặc đi vay.`
      : months < 2 ? `${who} qua được 6 tháng nhưng rất sát: tiền trong ví chỉ đủ khoảng ${months.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng chi.`
      : `${who} đi qua 6 tháng mà vẫn còn đệm tiền đủ khoảng ${months.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng chi.`;
    return `<div class="epi">${SP.char(r.profile.char || E.profileChar(r.profile), 3)}<div><b>Sau 6 tháng</b><p style="margin:2px 0 0">${esc(tone)} Tổng tài sản: ${fmt(start)} → ${fmt(W)}.</p></div></div>`;
  }

  /* ================= 12 · Nora và hồ sơ hành vi ================= */
  function vNora() {
    const r = run(), c = ch(r), moms = E.topMoments(r);
    const unread = c.news.slice(0, r.hist.length).flat().filter((n) => n.rumor && !r.opened[n.id + ':verify']);
    const pointsLeft = r.hist.reduce((a, h) => a + (h.pointsLeft || 0), 0);
    let axes;
    if (r.s.kind === 'investor') {
      axes = E.investorAxes(r).map((a) => `<div class="axis"><div class="lbl"><span>${esc(a.label)}</span><span class="num">${a.value === null ? 'Chưa đủ dữ liệu' : Math.round(a.value) + '/100'}</span></div>
        <div class="meter"><span style="width:${a.value || 0}%"></span></div><div class="small muted">${esc(a.text)}</div></div>`).join('');
    } else {
      const k = E.cfoCard(r), pr = k.priority;
      const hl = (key) => (pr === key ? 'style="border-color:#14675d;border-width:4px"' : '');
      axes = `<div class="compare">
        <div class="stat" ${hl('liquidity')}><span class="small">Số dư thấp nhất</span><b class="num">${fmt(k.minCash)}</b></div>
        <div class="stat" ${hl('liquidity')}><span class="small">Lượt trả đúng hạn</span><b class="num">${k.onTime}/${k.onTime + k.late}</b></div>
        <div class="stat" ${hl('jobs')}><span class="small">Số người có việc thấp nhất</span><b class="num">${k.jobs}</b></div>
        <div class="stat" ${hl('growth')}><span class="small">Hoàn thành kế hoạch đơn hàng</span><b class="num">${Math.round(k.growth)}%</b></div>
        <div class="stat"><span class="small">Tiền khách nợ cao nhất</span><b class="num">${fmt(k.committed)}</b></div></div>
        <p class="small muted">Ô viền đậm là chỉ số bạn chọn làm ưu tiên.</p>`;
    }
    const q = c.quiz;
    return `<div class="paper">
      <div class="nora">${SP.char('nora', 4, 'bob')}<div class="bubble">Mình nhặt ra ${moms.length || 'vài'} lúc đáng chú ý trong lần chơi của bạn. Bấm vào từng mục để xem lại lượt đó.</div></div>
      <h2 id="h" tabindex="-1" style="margin-top:14px">Những lúc đáng xem lại</h2>
      ${moms.length ? moms.map((m) => `<div class="note"><b>Lượt ${m.turn}.</b> ${esc(m.text)}<div class="row" style="margin-top:6px"><button class="btn small" data-act="sheet" data-s="log" data-turn="${m.turn}">Xem lại lượt ${m.turn}</button></div></div>`).join('') : '<p>Lần này chưa có gì nổi bật để nhận xét. Lần sau bạn thử đổi phương án hoặc đoán trước tác động nhé.</p>'}
      <h3 style="margin-top:12px">Tin chưa kiểm chứng và điểm còn thừa</h3>
      <p>${unread.length ? `${unread.length} tin đồn bạn chưa kiểm chứng: ${unread.map((n) => '“' + esc(n.title) + '”').join('; ')}.` : 'Bạn đã kiểm chứng mọi tin đồn đã xuất hiện.'} ${pointsLeft ? `Bạn còn bỏ phí ${pointsLeft} điểm thời gian.` : 'Bạn đã dùng hết điểm ở mọi lượt.'}</p>
      <h3>Câu hỏi sau chương</h3><p>${esc(q.q)}</p>
      <div class="opts">${q.options.map((o, i) => `<button class="btn" data-act="quiz" data-i="${i}" ${r.quizAnswer !== null ? 'aria-disabled="true"' : ''} ${r.quizAnswer === i ? 'style="background:' + (o.ok ? '#dff3e4' : '#f8e0d8') + '"' : ''}>${esc(o.t)}</button>`).join('')}</div>
      ${r.quizAnswer !== null ? `<div class="note">${q.options[r.quizAnswer].ok ? '<b>Đúng.</b> ' : '<b>Chưa đúng.</b> '}${esc(q.explain)}</div>` : ''}
      <h3 style="margin-top:12px">Nghĩ lại một chút</h3><p>${esc(c.reflection[r.s.kind])}</p>
      ${r.reflection ? `<div class="note">Bạn đã trả lời: ${esc(r.reflection)}</div>` : `<label class="sr" for="refl">Câu trả lời của bạn</label><textarea id="refl" placeholder="Một hai câu là đủ"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn small primary" data-act="reflect">Trả lời</button><button class="btn small ghost" data-act="skipReflect">Bỏ qua</button></div>`}
      <h3 style="margin-top:14px">${r.s.kind === 'investor' ? 'Phong cách đầu tư của bạn' : 'Kết quả điều hành'}</h3>${axes}
      <div class="row end" style="margin-top:12px"><button class="btn primary" data-act="toCard">Xem thẻ hồ sơ</button></div>
    </div>`;
  }

  /* ================= 13 · Thẻ kết quả ================= */
  function cardData(r) {
    const c = ch(r);
    if (r.s.kind === 'investor') {
      const p = E.persona(r), m = E.topMoments(r)[0];
      return { title: p ? p.name : 'Hồ sơ đang hình thành', strength: p ? p.strength : 'Cần chơi thêm vài lượt có quyết định thì mới nhận xét được.', trade: p ? p.trade : '', example: m ? `Lượt ${m.turn}: ${m.text}` : '', chapter: `${c.realName} · ${c.realSub}` };
    }
    const k = E.cfoCard(r);
    const title = k.late === 0 ? 'Người giữ nhịp dòng tiền' : k.growth >= 90 ? 'Người giữ đơn hàng' : 'Người đã qua lúc hụt tiền';
    const strength = k.late === 0 ? `Trả đúng hạn ${k.onTime}/${k.onTime} lượt.` : `Hoàn thành ${Math.round(k.growth)}% kế hoạch đơn hàng.`;
    const trade = k.late ? `${k.late} lượt thiếu tiền cho nghĩa vụ đến hạn.` : `Số dư thấp nhất trong chương: ${fmt(k.minCash)}.`;
    const m = E.topMoments(r)[0];
    return { title, strength, trade, example: m ? `Lượt ${m.turn}: ${m.text}` : '', chapter: `${c.realName} · ${c.realSub}` };
  }
  function vCard() {
    const r = run(), d = cardData(r);
    return `<div class="rcard" id="rcard">
      <div class="small">Planora · ${esc(d.chapter)}</div>
      <div class="who">${SP.char(E.profileChar(r.profile), 5, 'bob')}</div>
      <h2 id="h" tabindex="-1" style="color:#fff">${esc(d.title)}</h2>
      <p><b>Điểm mạnh.</b> ${esc(d.strength)}</p>${d.trade ? `<p><b>Đánh đổi.</b> ${esc(d.trade)}</p>` : ''}
      ${d.example ? `<p class="small">${esc(d.example)}</p>` : ''}
      <span class="badge">Kết quả trong game</span></div>
      ${ui.copyText ? `<div class="paper" style="max-width:420px;margin:16px auto"><p class="small">Không tải được ảnh ở đây. Nội dung thẻ để sao chép:</p><textarea readonly>${esc(ui.copyText)}</textarea></div>` : ''}
      <div class="row" style="justify-content:center;margin-top:16px">
        <button class="btn" data-act="download">Tải thẻ</button><button class="btn" data-act="copyCard">Sao chép nội dung</button>
        <button class="btn" data-act="replay">Chơi lại</button><button class="btn primary" data-act="toJourney">Về hành trình</button></div>`;
  }
  function cardText(r) { const d = cardData(r); return `Planora · ${d.chapter}\n${d.title}\nĐiểm mạnh: ${d.strength}${d.trade ? '\nĐánh đổi: ' + d.trade : ''}\nKết quả trong game`; }
  function downloadCard(r) {
    const d = cardData(r), cv = document.createElement('canvas'); cv.width = 600; cv.height = 800;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    x.fillStyle = '#142638'; x.fillRect(0, 0, 600, 800); x.strokeStyle = '#000'; x.lineWidth = 8; x.strokeRect(4, 4, 592, 792);
    const img = new Image();
    img.onload = () => {
      x.drawImage(img, 300 - 80, 80, 160, 260);
      x.fillStyle = '#f7f4ec'; x.textAlign = 'center'; x.font = '600 22px "Be Vietnam Pro", sans-serif';
      x.fillText('Planora · ' + d.chapter, 300, 50);
      x.font = '700 36px "Be Vietnam Pro", sans-serif'; x.fillText(d.title, 300, 400);
      x.font = '20px "Be Vietnam Pro", sans-serif';
      const wrapT = (t, y) => { const w = t.split(' '); let line = ''; for (const s of w) { if (x.measureText(line + s).width > 520) { x.fillText(line, 300, y); y += 28; line = ''; } line += s + ' '; } x.fillText(line, 300, y); return y + 40; };
      let y = wrapT('Điểm mạnh: ' + d.strength, 460); if (d.trade) y = wrapT('Đánh đổi: ' + d.trade, y);
      x.strokeStyle = '#e9b949'; x.lineWidth = 4; x.strokeRect(190, 720, 220, 44); x.fillStyle = '#e9b949'; x.font = '700 20px "Be Vietnam Pro", sans-serif'; x.fillText('Kết quả trong game', 300, 750);
      try {
        const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'planora-the-ket-qua.png';
        document.body.appendChild(a); a.click(); a.remove();
        ui.copyText = cardText(r); toast('Nếu ảnh không tải về, nội dung thẻ hiện bên dưới để sao chép.'); render();
      } catch (e) { ui.copyText = cardText(r); render(); }
    };
    img.src = SP.char(E.profileChar(r.profile), 10).match(/src="([^"]+)"/)[1];
  }

  /* ================= 15 · Cài đặt và khôi phục ================= */
  function vSettings() {
    const st = store.settings, r = run();
    return `<div class="paper" style="max-width:640px;margin:0 auto"><h2 id="h" tabindex="-1">Cài đặt</h2>
      <div class="field"><h3>Âm thanh hiệu ứng</h3><button class="chip" aria-pressed="${st.sound}" data-act="setting" data-k="sound">${st.sound ? 'Đang bật' : 'Đang tắt'}</button><div class="effect">Phát tiếng ngắn khi mở hồ sơ, chốt lượt và xem kết quả.</div></div>
      <div class="field"><h3>Giảm chuyển động</h3><button class="chip" aria-pressed="${st.reduced}" data-act="setting" data-k="reduced">${st.reduced ? 'Đang bật' : 'Đang tắt'}</button></div>
      <div class="field"><h3>Chú giải thuật ngữ</h3><div class="chips">${Object.keys(G.GLOSSARY).map((k) => term(k)).join(' · ')}</div></div>
      <div class="field"><h3>Trạng thái lưu</h3><p>${ui.saveWarn ? 'Trình duyệt này không cho lưu. Đóng trang là mất tiến trình.' : 'Đã lưu trên thiết bị này.'} ${r ? `Lần chơi gần nhất: ${esc(ch(r).code)}, lượt ${r.turn}.` : ''}</p>
        <div class="row"><button class="btn small" data-act="reload">Thử tải lại</button>${r ? '<button class="btn small" data-act="continue">Tiếp tục từ bản lưu</button>' : ''}
        <button class="btn small warn" data-act="reset">${ui.confirmReset ? 'Bấm lần nữa để xoá mọi dữ liệu' : 'Xoá dữ liệu game'}</button></div></div>
      <div class="row end"><button class="btn primary" data-act="back">Quay lại</button></div></div>`;
  }

  /* ================= Bảng trượt: nhật ký, thuật ngữ, điều kiện mở ================= */
  function vSheet() {
    if (!ui.sheet) return '';
    let inner = '';
    if (ui.sheet.kind === 'log') {
      const r = run(), only = ui.sheet.turn;
      const turns = [...new Set(r.log.map((l) => l.turn))].filter((t) => !only || t === only);
      inner = `<h2>Nhật ký quyết định${only ? ' · lượt ' + only : ''}</h2>${turns.map((t) => `<h3 style="margin-top:10px">Lượt ${t}</h3><ul>${r.log.filter((l) => l.turn === t).map((l) => l.kind === 'open' ? `<li>Mở lượt: ${l.lines.map((x) => esc(x[0]) + ' ' + fmt(x[1])).join('; ')}</li>` : `<li>${esc(l.text)}${l.cost ? ` · ${l.cost} điểm` : ''}</li>`).join('')}</ul>`).join('')}`;
    } else if (ui.sheet.kind === 'term') {
      inner = `<h2>${esc(ui.sheet.term)}</h2><p>${esc(G.GLOSSARY[ui.sheet.term] || 'Mỗi lượt có 3 điểm để tìm hiểu tin sâu hơn. Điểm không dùng sẽ mất khi hết lượt.')}</p>`;
    } else if (ui.sheet.kind === 'lock') {
      inner = `<h2>Du hành ${String(ui.sheet.n).padStart(2, '0')}</h2><p>Đây là bản thử nghiệm, các chương khác sẽ được mở ở các lần cập nhật sau.</p>`;
    }
    return `<div class="sheet-back" data-act="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="Chi tiết" data-stop="1">${inner}
      <div class="row end" style="margin-top:12px"><button class="btn primary" data-act="closeSheet" id="sheetClose">Đóng</button></div></div></div>`;
  }

  /* ================= Chương học mẫu ================= */
  function vScenario() {
    if (!G.scenario) { ui.screen = 'lobby'; return vLobby(); }
    return G.scenario.view(store, { esc, fmt, SP });
  }

  /* ================= Vẽ ================= */
  function render() {
    document.documentElement.classList.toggle('reduced', !!store.settings.reduced);
    const r = run();
    let html, key;
    if (ui.screen === 'run' && r) {
      key = r.id + r.phase + r.turn;
      html = { open: vOpen, play: vPlay, event: vEvent, confirm: vConfirm, result: vResult, reveal: vReveal, nora: vNora, card: vCard }[r.phase]();
    } else {
      if (ui.screen === 'run') ui.screen = 'lobby';
      key = ui.screen;
      if (ui.screen === 'lesson') ui.screen = key = 'scenario';
      if (ui.screen === 'scenario') key = 'sc-' + (G.scenario.key ? G.scenario.key(store) : '');
      html = { lobby: vLobby, type: vType, edit: vEdit, preview: vPreview, journey: vJourney, settings: vSettings, scenario: vScenario, welcome: vWelcome }[ui.screen]();
    }
    const y = window.scrollY;
    app.innerHTML = html + vSheet() + (ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '');
    if (key !== ui.focusKey) {
      ui.focusKey = key; window.scrollTo(0, 0);
      const h = document.getElementById('h'); if (h) h.focus({ preventScroll: true });
    } else window.scrollTo(0, y);
    if (ui.sheet) { const b = document.getElementById('sheetClose'); if (b) b.focus(); }
    if (G.phone) {
      if (ui.screen === 'run' && r && G.phone.showing(r)) G.phone.arm(r, PH().reduced, (m) => { persist(); render(); say(`Hết giờ. Bạn chưa kịp trả lời ${m.from}.`); });
      else G.phone.stop();
    }
  }

  /* ================= Thao tác ================= */
  const ACT = {
    go: (d) => { ui.prev = ui.screen; ui.screen = d.to; ui.confirmReset = false; },
    back: () => { ui.screen = ui.prev && ui.prev !== 'settings' ? ui.prev : 'lobby'; },
    start: () => { ui.screen = 'type'; },
    continue: () => { if (run()) { ui.screen = 'run'; const r = run(); if (r.phase === 'play' || r.phase === 'open') ui.sel = r.s.baskets ? r.s.baskets.slice() : []; } },
    newProfile: () => { ui.screen = 'type'; },
    useTpl: (d) => { const D = d.type === 'cfo' ? G.CFO : G.INV; ui.draft = E.profileFromTemplate(d.type, D.templates.find((t) => t.id === d.id)); ui.screen = 'preview'; },
    editTpl: (d) => { const D = d.type === 'cfo' ? G.CFO : G.INV; ui.draft = E.profileFromTemplate(d.type, D.templates.find((t) => t.id === d.id)); ui.draft.name = 'Hồ sơ tuỳ chỉnh từ mẫu'; ui.screen = 'edit'; },
    setTrait: (d, el) => {
      if (el.getAttribute('aria-disabled') === 'true') { toast(el.title || 'Chưa khả dụng'); return; }
      ui.draft.v[d.key] = d.val; ui.draft.name = 'Hồ sơ tuỳ chỉnh';
    },
    preview: () => { ui.screen = 'preview'; },
    confirmProfile: () => { store.profile = JSON.parse(JSON.stringify(ui.draft)); store.current = null; ui.screen = 'journey'; sfx('open'); say('Đã lưu hồ sơ cho hành trình.'); },
    lockInfo: (d) => { ui.sheet = { kind: 'lock', n: +d.n }; },
    enter: (d) => { const r = E.newRun(store, d.ch, store.profile); ui.sel = []; ui.screen = 'run'; sfx('open'); return r; },
    resume: (d) => { store.current = d.id; ui.screen = 'run'; },
    summary: (d) => { store.current = d.id; store.runs[d.id].phase = 'nora'; ui.screen = 'run'; },
    toJourney: () => { ui.screen = store.profile ? 'journey' : 'lobby'; if (run() && !run().done) toast('Đã lưu. Bấm “Tiếp tục lượt” để chơi tiếp.'); },
    toggleBasket: (d) => { const i = ui.sel.indexOf(d.id); if (i >= 0) ui.sel.splice(i, 1); else if (ui.sel.length < 4) ui.sel.push(d.id); else toast('Tối đa 4 rổ.'); },
    beginChapter: () => { const r = run(); if (r.s.kind === 'investor' && (ui.sel.length < 2 || ui.sel.length > 4)) return; E.startChapter(r, ui.sel); r.tab = 'news'; },
    tab: (d) => { run().tab = d.tab; ui.focusKey += '-'; window.scrollTo(0, 0); },
    inv: (d, el) => {
      if (el.getAttribute('aria-disabled') === 'true') { toast(`Không đủ điểm. Còn ${run().s.cur.points} điểm.`); return; }
      const res = E.investigate(run(), d.id, d.k);
      if (!res.ok) toast(res.reason); else if (!res.free) { say(`Đã trừ ${res.cost} điểm. Còn ${run().s.cur.points} điểm.`); sfx('open'); }
    },
    node: (d) => { ui.nodeSel = ui.nodeSel === d.id ? null : d.id; },
    predNode: (d) => { ui.predNode = d.id; },
    predDir: (d) => { ui.predDir = +d.d; },
    predict: () => { if (ui.predNode && E.recordPrediction(run(), ui.predNode, ui.predDir)) { say('Đã ghi dự đoán.'); ui.predNode = null; } },
    tgt: (d) => {
      const s = run().s, k = d.k, dd = +d.d;
      if (k === 'cash') s.targets.cash = Math.max(0, s.targets.cash + dd);
      else if (dd > 0) { s.targets[k] += 5; if (s.targets.cash >= 5) s.targets.cash -= 5; }
      else if (s.targets[k] >= 5) { s.targets[k] -= 5; s.targets.cash += 5; }
    },
    keepAlloc: () => { const s = run().s; s.targets = Object.assign({}, s.cur.startTargets); },
    reserve: (d) => { const s = run().s; s.reserveMonths = Math.max(0, s.reserveMonths + +d.d); },
    purchase: (d, el) => { if (el.getAttribute('aria-disabled') === 'true') { toast('Mức này đang ' + el.title + '.'); return; } run().s.cur.purchase = +d.lv; },
    holdCash: () => { const r = run(); if (50 <= E.cfoCap(r)) r.s.cur.purchase = 50; },
    staff: (d) => { const r = run(); r.s.cur.staff = d.v; if (r.s.cur.purchase > E.cfoCap(r)) r.s.cur.purchase = Math.floor(E.cfoCap(r) / 25) * 25; },
    negotiate: () => { const c = run().s.cur; c.negotiate = !c.negotiate; },
    review: () => {
      const r = run(), ev = E.checkEvent(r);
      if (ev && !r.s.cur.eventChoice) { r.phase = 'event'; say('Có biến cố mới trong lượt.'); } else r.phase = 'confirm';
    },
    choose: (d, el) => {
      if (el.getAttribute('aria-disabled') === 'true') { toast(el.querySelector('.why')?.textContent || 'Chưa khả dụng'); return; }
      if (E.chooseEvent(run(), d.id)) say('Đã ghi lựa chọn cho biến cố.');
    },
    keepPlan: () => { run().phase = 'confirm'; },
    phReply: (d, el) => {
      if (el.getAttribute('aria-disabled') === 'true') { toast(el.title || 'Chưa chọn được'); return; }
      if (G.phone.reply(run(), d.m, d.r)) { sfx('open'); say('Đã trả lời tin nhắn.'); }
    },
    introDone: (d, el) => { const r = run(); if (el.disabled || G.phone.pending(r).length) return; r.s.cur.introDone = true; r.tab = 'news'; G.phone.stop(); ui.focusKey += '-'; window.scrollTo(0, 0); },
    editPlan: () => { const r = run(); r.phase = 'play'; r.tab = 'decide'; },
    commit: (d, el) => { if (el.disabled) return; const r = run(); E.commit(r); ui.why = false; sfx('commit'); say(`Đã chốt lượt ${r.turn}.`); },
    why: () => { ui.why = !ui.why; },
    retry: () => { const r = run(); if (G.phone) G.phone.forget(r); if (E.retryTurn(r)) { ui.why = false; say(`Thử lại lượt ${r.turn} với cùng điều kiện.`); } },
    scenario: () => { ui.prev = ui.screen; ui.screen = 'scenario'; },
    quick: (d) => {
      const q = QUICK.find((x) => x.id === d.id); if (!q) return;
      const D = q.type === 'cfo' ? G.CFO : G.INV, tpl = D.templates.find((t) => t.id === q.tpl);
      const p = E.profileFromTemplate(q.type, tpl); p.name = `${q.name} · ${q.role}`; p.char = q.char;
      store.profile = p;
      const r = E.newRun(store, q.ch, p);
      ui.sel = q.type === 'investor' ? ch(r).baskets.slice(0, 3).map((b) => b.id) : [];
      store.guide = { run: r.id };
      ui.screen = 'run'; sfx('open');
    },
    guideTab: (d) => { run().tab = d.tab; ui.focusKey += '-'; window.scrollTo(0, 0); },
    guideOff: () => { store.guide = null; },
    welcomeGo: (d) => { store.welcomed = true; ui.screen = d.to; },
    Lexit: () => { ui.screen = 'lobby'; },
    next: () => { const r = run(); E.nextTurn(r); ui.nodeSel = null; ui.predNode = null; if (r.phase === 'reveal') sfx('reveal'); },
    toNora: () => { run().phase = 'nora'; },
    quiz: (d, el) => { const r = run(); if (r.quizAnswer === null) { r.quizAnswer = +d.i; r.log.push({ turn: r.turn, kind: 'quiz', text: 'Trả lời câu hỏi sau chương: ' + (ch(r).quiz.options[+d.i].ok ? 'đúng' : 'chưa đúng') }); } },
    reflect: () => { const r = run(), v = (document.getElementById('refl') || {}).value || ''; if (v.trim()) { r.reflection = v.trim().slice(0, 600); } },
    skipReflect: () => { run().reflection = '(bỏ qua)'; },
    toCard: () => { run().phase = 'card'; ui.copyText = null; },
    download: () => downloadCard(run()),
    copyCard: () => { const t = cardText(run()); try { navigator.clipboard.writeText(t).then(() => toast('Đã sao chép nội dung thẻ.'), () => { ui.copyText = t; render(); }); } catch (e) { ui.copyText = t; } },
    replay: () => { const r = run(); E.newRun(store, r.chapterId, r.profile); ui.sel = []; },
    sheet: (d) => { ui.sheet = { kind: d.s, turn: d.turn ? +d.turn : null }; },
    term: (d) => { ui.sheet = { kind: 'term', term: d.term }; },
    closeSheet: (d, el, ev) => { if (ev && ev.target.closest('[data-stop]') && !el.id) return; ui.sheet = null; },
    setting: (d) => { store.settings[d.k] = !store.settings[d.k]; if (d.k === 'sound' && store.settings.sound) sfx('open'); },
    reload: () => { store = E.load(); toast('Đã tải lại từ bản lưu.'); },
    reset: () => { if (!ui.confirmReset) { ui.confirmReset = true; return; } store = E.blankStore(); E.save(store); ui.confirmReset = false; ui.screen = 'lobby'; toast('Đã xoá dữ liệu game.'); },
  };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    // không đóng bảng khi bấm vào bên trong nội dung
    if (el.dataset.act === 'closeSheet' && el.classList.contains('sheet-back') && ev.target.closest('.sheet')) return;
    const name = el.dataset.act;
    const lfn = !ACT[name] && G.scenario && G.scenario.act[name];
    const fn = ACT[name] || (lfn ? (d) => lfn(store, d) : null);
    if (!fn) return;
    if (el.disabled) return;
    ev.preventDefault();
    fn(el.dataset, el, ev);
    persist();
    render();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ui.sheet) { ui.sheet = null; render(); }
  });

  // Nút quay lại của trình duyệt và điện thoại: lùi một bước trong game thay vì rời trang
  function goBack() {
    const r = run();
    if (ui.sheet) { ui.sheet = null; return; }
    if (ui.screen === 'run' && r) {
      if (r.phase === 'event' || r.phase === 'confirm') { r.phase = 'play'; r.tab = 'decide'; return; }
      if (r.phase === 'play' && r.tab && r.tab !== 'news') { r.tab = r.tab === 'decide' ? 'chain' : 'news'; return; }
      ui.screen = store.profile ? 'journey' : 'lobby'; return;
    }
    if (ui.screen === 'scenario') { ui.screen = 'lobby'; return; }
    if (ui.screen === 'settings') { ACT.back(); return; }
    if (ui.screen === 'edit') { ui.screen = 'type'; return; }
    if (ui.screen === 'preview') { ui.screen = ui.draft && ui.draft.name === 'Hồ sơ tuỳ chỉnh' ? 'edit' : 'type'; return; }
    ui.screen = 'lobby';
  }
  try {
    history.replaceState({ planora: 0 }, '');
    history.pushState({ planora: 1 }, '');
    window.addEventListener('popstate', () => {
      if (ui.screen === 'lobby') { history.back(); return; } // ở sảnh thì cho rời trang như bình thường
      goBack(); persist(); render();
      try { history.pushState({ planora: 1 }, ''); } catch (e) { /* bỏ qua */ }
    });
  } catch (e) { /* khung nhúng không cho dùng lịch sử: vẫn có nút quay lại trên màn */ }

  // Mở lại giữa hai pha: đưa về đúng pha đã lưu
  const r0 = run();
  if (r0 && !r0.done && r0.phase !== 'open') ui.screen = 'lobby';
  if (!store.welcomed) ui.screen = 'welcome'; // cả người đã chơi bản cũ cũng thấy màn chào một lần
  render();
  G.ui = { render, state: ui, get store() { return store; } };
})();
