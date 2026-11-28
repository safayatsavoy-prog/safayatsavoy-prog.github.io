/* Admin Panel: manage every part of the website from here. */
(function () {
  'use strict';
  const C = window.Core;
  const { esc, icon, imgUrl, imgFallback, fmtDate, list, SECTIONS } = C;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const TOK_KEY = 'sh_admin_token';
  let TOKEN = null, DATA = null;

  /* ───────── API ───────── */
  async function api(body) {
    const r = await C.apiPost(Object.assign({ token: TOKEN }, body));
    if (r && r.error === 'AUTH') { logout(true); throw new Error('Session expired. Please log in again.'); }
    if (!r || !r.ok) throw new Error((r && r.error) || 'Something went wrong');
    return r;
  }
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms || 3000); }
  async function busy(btn, fn) {
    const old = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span>'; }
    try { return await fn(); } catch (e) { toast(e.message || String(e), 4500); throw e; }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
  }


  /* In-page confirm / prompt (browser dialogs are blocked in some viewers) */
  function ask(msg, withInput) {
    return new Promise((resolve) => {
      const d = document.createElement('div');
      d.className = 'modal open'; d.style.zIndex = 400; d.style.alignItems = 'center';
      d.innerHTML = '<div class="modal-box" style="max-width:420px"><div class="modal-body"><p style="font-size:16px;margin-bottom:14px">' + esc(msg) + '</p>' +
        (withInput ? '<div class="field"><input type="text" id="askIn" placeholder="https://..."></div>' : '') +
        '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button class="btn btn-line btn-sm" data-no>না</button><button class="btn btn-gold btn-sm" data-yes>হ্যাঁ</button></div></div></div>';
      document.body.appendChild(d);
      const inp = $('#askIn', d); if (inp) inp.focus();
      const done = (v) => { d.remove(); resolve(v); };
      d.addEventListener('click', (e) => {
        if (e.target.closest('[data-yes]')) done(withInput ? (inp.value.trim() || null) : true);
        else if (e.target.closest('[data-no]') || e.target === d) done(withInput ? null : false);
      });
    });
  }

  /* ───────── Login ───────── */
  function getSavedToken() {
    try { const t = JSON.parse(localStorage.getItem(TOK_KEY) || 'null'); if (t && t.exp > Date.now()) return t.t; } catch (e) {}
    return null;
  }
  function showLogin(msg) {
    $('#app').innerHTML = '<div class="login-wrap"><form class="login-card" id="loginForm"><span class="logo-mark">SH</span><h1>Admin Panel</h1>' +
      '<p>ওয়েবসাইটের সব কিছু এখান থেকে নিয়ন্ত্রণ করুন</p>' + (msg ? '<p style="color:#ffb4c0">' + esc(msg) + '</p>' : '') +
      '<input type="password" id="pw" placeholder="Admin password" autocomplete="current-password" required>' +
      '<button class="btn btn-gold" type="submit">' + icon('shield') + ' Log in</button>' +
      '<div class="note">' + (C.DEMO ? 'Demo mode: password <b>demo</b>. Real data is not connected yet (see Help after login).' : '<a href="index.html">← Back to website</a>') + '</div></form></div>';
    $('#pw').focus();
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('#loginForm button');
      try {
        const r = await busy(b, () => C.apiPost({ action: 'login', password: $('#pw').value }));
        if (!r.ok) return toast(r.error || 'Wrong password', 4000);
        TOKEN = r.token;
        try { localStorage.setItem(TOK_KEY, JSON.stringify({ t: TOKEN, exp: Date.now() + (r.hours || 6) * 3600e3 - 60e3 })); } catch (e2) {}
        await loadAll();
      } catch (err) { toast('Could not connect. Check internet / API URL.', 4500); }
    });
  }
  function logout(expired) {
    if (TOKEN && !expired) C.apiPost({ action: 'logout', token: TOKEN }).catch(() => {});
    TOKEN = null; try { localStorage.removeItem(TOK_KEY); } catch (e) {}
    showLogin(expired ? 'Session expired. Please log in again.' : '');
  }
  async function loadAll() {
    $('#app').innerHTML = '<div class="loader-screen"><div class="spinner"></div></div>';
    const r = await api({ action: 'getAll' });
    DATA = r.data;
    const kv = C.kvToObj(DATA.settings, 'Setting');
    C.applyTheme(kv);
    renderShell();
    go();
  }

  /* ───────── Layout ───────── */
  const MENU = [
    ['Overview', [['dashboard', 'Dashboard', 'grid']]],
    ['Content', [['personal', 'Personal Info', 'user'], ['sec/education', 'Education', 'grad'], ['sec/experience', 'Experience', 'briefcase'],
      ['sec/training', 'Training & Skills', 'award'], ['sec/career', 'Career & Job', 'rocket'], ['sec/blog', 'Blog & Writing', 'pen'],
      ['sec/gallery', 'Gallery', 'image'], ['sec/travel', 'Travel & Memories', 'plane']]],
    ['Activities', [['sec/professional', 'Professional', 'users'], ['sec/market', 'Market', 'store'], ['sec/sales', 'Sales', 'trend']]],
    ['Website', [['sec/social', 'Social Links', 'globe'], ['settings', 'Design & Settings', 'settings'], ['messages', 'Messages', 'inbox']]],
    ['Tools', [['backup', 'Backup', 'db'], ['password', 'Password', 'shield'], ['help', 'Help / গাইড', 'help']]]
  ];
  const unread = () => (DATA.messages || []).filter(m => String(m.Read).toLowerCase() !== 'yes').length;
  function renderShell() {
    const u = unread();
    $('#app').innerHTML = '<div class="shell"><aside class="side" id="side"><a class="brand" href="index.html" target="_blank"><span class="logo-mark">SH</span><span class="brand-text"><b>Admin Panel</b><small>My Website</small></span></a>' +
      MENU.map(([g, items]) => '<div class="grp">' + g + '</div>' + items.map(([h, l, i]) =>
        '<a href="#' + h + '" data-v="' + h + '">' + icon(i) + l + (h === 'messages' && u ? '<span class="badge">' + u + '</span>' : '') + '</a>').join('')).join('') +
      '<div class="grp">—</div><a href="index.html" target="_blank">' + icon('eye') + 'View Website</a><a href="#" id="logoutBtn">' + icon('logout') + 'Log out</a></aside>' +
      '<div class="main"><div class="topbar"><button class="icon-btn menu-btn" id="sideBtn" aria-label="Menu">' + icon('menu') + '</button><h2 id="vTitle"></h2>' +
      '<a class="icon-btn" href="index.html" target="_blank" title="View website">' + icon('eye') + '</a>' +
      '<button class="icon-btn" id="themeBtn" title="Dark / Light">' + icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon') + '</button></div>' +
      '<div class="content" id="view"></div></div></div>';
    $('#logoutBtn').addEventListener('click', (e) => { e.preventDefault(); logout(); });
    $('#sideBtn').addEventListener('click', () => toggleSide(true));
    $('#themeBtn').addEventListener('click', () => {
      const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = t; try { localStorage.setItem('sh_theme', t); } catch (e) {}
      $('#themeBtn').innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
    });
  }
  function toggleSide(open) {
    $('#side').classList.toggle('open', open);
    let s = $('.scrim');
    if (open && !s) { s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => toggleSide(false); document.body.appendChild(s); }
    if (!open && s) s.remove();
  }
  function go() {
    if (!DATA) return;
    const h = location.hash.replace(/^#/, '') || 'dashboard';
    toggleSide(false);
    $$('#side a[data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === h));
    const [v, k] = h.split('/');
    const view = $('#view');
    view.innerHTML = C.DEMO ? '<div class="demo-note">' + icon('help') + ' <b>Demo mode:</b> পরিবর্তনগুলো শুধু এই ব্রাউজারে থাকছে। আসল Google Sheet-এ যুক্ত করতে <a href="#help" style="color:var(--gold)">Help</a> দেখুন।</div>' : '';
    const holder = document.createElement('div'); view.appendChild(holder);
    const fn = { dashboard, personal, settings, messages, backup, password, help }[v];
    if (v === 'sec' && SECTIONS[k]) sectionView(k, holder);
    else if (fn) fn(holder);
    else dashboard(holder);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', go);
  const setTitle = (t) => { $('#vTitle').textContent = t; document.title = t + ' – Admin'; };

  /* ───────── Dashboard ───────── */
  function dashboard(el) {
    setTitle('Dashboard');
    const P = C.kvToObj(DATA.personal, 'Field');
    const kpi = Object.keys(SECTIONS).map(k => {
      const rows = DATA[k] || [];
      const pub = rows.filter(C.pub).length;
      return '<a class="card kpi" href="#sec/' + k + '">' + icon(SECTIONS[k].icon) + '<b>' + pub + '<small style="font-size:14px;color:var(--muted);font-weight:500"> / ' + rows.length + '</small></b><span>' + esc(SECTIONS[k].title) + '</span></a>';
    }).join('');
    const drafts = Object.keys(SECTIONS).reduce((n, k) => n + (DATA[k] || []).filter(r => !C.pub(r)).length, 0);
    el.innerHTML = '<h2 style="margin-bottom:4px">স্বাগতম, ' + esc((P['Full Name'] || '').split(' ').slice(-1)[0] || '') + ' 👋</h2><p style="color:var(--muted)">এখান থেকে আপনার ওয়েবসাইটের সব তথ্য, ছবি, লেখা ও ডিজাইন নিয়ন্ত্রণ করতে পারবেন।</p>' +
      '<div class="quick-actions">' +
      '<a class="btn btn-gold btn-sm" href="#sec/blog" data-new="blog">' + icon('plus') + ' নতুন ব্লগ</a>' +
      '<a class="btn btn-line btn-sm" href="#sec/gallery" data-bulk="1">' + icon('upload') + ' ছবি আপলোড</a>' +
      '<a class="btn btn-line btn-sm" href="#sec/professional" data-new="professional">' + icon('plus') + ' নতুন কার্যক্রম</a>' +
      '<a class="btn btn-line btn-sm" href="#personal">' + icon('user') + ' প্রোফাইল এডিট</a></div>' +
      (unread() ? '<a class="card card-pad" href="#messages" style="display:flex;gap:12px;align-items:center;margin-bottom:18px;border-color:rgba(var(--gold-rgb),.5)">' + icon('inbox') + '<b>' + unread() + ' টি নতুন মেসেজ</b> এসেছে <span class="link-more" style="margin-left:auto">দেখুন ' + icon('arrow') + '</span></a>' : '') +
      (drafts ? '<p style="color:var(--muted)">' + icon('eyeoff') + ' ' + drafts + ' টি আইটেম Draft অবস্থায় আছে (ওয়েবসাইটে দেখা যাচ্ছে না)।</p>' : '') +
      '<div class="h-row"><h3>কনটেন্ট (Published / মোট)</h3></div><div class="kpis">' + kpi + '</div>' +
      '<div class="h-row" style="margin-top:28px"><h3>আপনার নিজের ফাইল ও ডেটা</h3></div><div class="grid g3">' +
      linkCard('index.html', 'eye', 'Live Website', 'ভিজিটররা যা দেখে') +
      linkCard(DATA.sheetUrl || C.CFG.SHEET_URL, 'db', 'Master Google Sheet', 'সব তথ্যের মূল ডেটাবেস') +
      linkCard(DATA.rootUrl || C.CFG.DRIVE_URL, 'file', 'Google Drive: My Website', 'সব ছবি ও ডকুমেন্ট') + '</div>';
    $$('[data-new]', el).forEach(a => a.addEventListener('click', () => setTimeout(() => openEditor(a.dataset.new, null), 50)));
    $$('[data-bulk]', el).forEach(a => a.addEventListener('click', () => setTimeout(() => bulkUpload(), 50)));
  }
  const linkCard = (href, ic, t, s) => '<a class="card card-pad" target="_blank" rel="noopener" href="' + esc(href) + '" style="display:flex;gap:14px;align-items:center">' +
    '<span class="ic-wrap" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--gold-soft);color:var(--gold)">' + icon(ic) + '</span><span><b style="display:block;color:var(--heading)">' + t + '</b><small style="color:var(--muted)">' + s + '</small></span>' + icon('ext', '') + '</a>';

  /* ───────── Section list ───────── */
  const listState = {};
  function rowTitle(k, r) {
    const s = SECTIONS[k];
    return r[s.titleField] || r.Title || r.Place || r.Degree || '(untitled)';
  }
  function rowThumb(k, r) {
    const u = r['Cover Image'] || r.Image || r['Company Logo'] || list(r.Images || r.Photos)[0] || (/\.(jpe?g|png|webp)/i.test(r.Certificate || '') ? r.Certificate : '');
    if (u) return '<img src="' + esc(imgUrl(u, 200)) + '" data-fb="' + esc(imgFallback(u, 200)) + '" alt="" loading="lazy">';
    return k === 'social' ? C.socialIcon(r.Platform) : icon(SECTIONS[k].icon);
  }
  function sectionView(k, el) {
    const s = SECTIONS[k];
    setTitle(s.title);
    const st = listState[k] = listState[k] || { q: '', f: 'all' };
    el.innerHTML = '<div class="h-row"><div><h3>' + esc(s.title) + '</h3><small style="color:var(--muted)">' + esc(s.bn) + ' — Master Sheet-এর “' + esc(s.sheet) + '” ট্যাব</small></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (k === 'gallery' ? '<button class="btn btn-line btn-sm" id="bulkBtn">' + icon('upload') + ' একসাথে অনেক ছবি</button>' : '') +
      '<button class="btn btn-gold btn-sm" id="addBtn">' + icon('plus') + ' নতুন যোগ করুন</button></div></div>' +
      '<div class="list-tools"><label class="search">' + icon('search') + '<input id="lq" type="search" placeholder="খুঁজুন..." value="' + esc(st.q) + '"></label>' +
      '<select id="lf"><option value="all">সব</option><option value="pub">Published</option><option value="draft">Draft</option></select></div><div class="rows" id="rows"></div>';
    $('#lf').value = st.f;
    const draw = () => {
      const q = st.q.toLowerCase();
      const rows = C.sortRows(DATA[k] || [], s.dateField || 'Date').filter(r =>
        (st.f === 'all' || (st.f === 'pub' ? C.pub(r) : !C.pub(r))) && (!q || Object.values(r).join(' ').toLowerCase().includes(q)));
      $('#rows').innerHTML = rows.length ? rows.map(r => {
        const sub = [r[s.subField], r[s.dateField] ? fmtDate(r[s.dateField]) : ''].filter(Boolean).join(' · ');
        return '<div class="card row" data-id="' + esc(r.ID) + '"><div class="th">' + rowThumb(k, r) + '</div><div class="tx"><b>' + esc(rowTitle(k, r)) + '</b><small>' + esc(sub) + '</small></div>' +
          '<span class="status ' + (C.pub(r) ? 'pub' : 'draft') + '">' + (C.pub(r) ? 'Published' : 'Draft') + '</span>' +
          '<div class="acts"><button class="abtn" data-a="toggle" title="' + (C.pub(r) ? 'Unpublish (লুকান)' : 'Publish (দেখান)') + '">' + icon(C.pub(r) ? 'eyeoff' : 'eye') + '</button>' +
          '<button class="abtn" data-a="edit" title="Edit">' + icon('edit') + '</button><button class="abtn danger" data-a="del" title="Delete">' + icon('trash') + '</button></div></div>';
      }).join('') : '<div class="empty card">' + icon(s.icon) + '<h3>কিছু নেই</h3><p>“নতুন যোগ করুন” বাটনে চাপ দিয়ে শুরু করুন।</p></div>';
    };
    draw();
    $('#lq').addEventListener('input', e => { st.q = e.target.value; draw(); });
    $('#lf').addEventListener('change', e => { st.f = e.target.value; draw(); });
    $('#addBtn').addEventListener('click', () => openEditor(k, null, draw));
    if ($('#bulkBtn')) $('#bulkBtn').addEventListener('click', () => bulkUpload(draw));
    $('#rows').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const id = b.closest('.row').dataset.id;
      const r = (DATA[k] || []).find(x => x.ID === id); if (!r) return;
      if (b.dataset.a === 'edit') openEditor(k, r, draw);
      if (b.dataset.a === 'toggle') {
        await busy(b, async () => { const res = await api({ action: 'saveRow', tab: k, row: { ID: r.ID, Status: C.pub(r) ? 'Draft' : 'Published' } }); Object.assign(r, res.row); });
        toast(C.pub(r) ? 'Published — ওয়েবসাইটে দেখা যাবে' : 'Draft — ওয়েবসাইট থেকে লুকানো হয়েছে'); draw();
      }
      if (b.dataset.a === 'del') {
        if (!(await ask('“' + rowTitle(k, r) + '” মুছে ফেলবেন? (Drive-এর ছবি/ফাইল থেকে যাবে)'))) return;
        await busy(b, () => api({ action: 'deleteRow', tab: k, id: r.ID }));
        DATA[k] = DATA[k].filter(x => x.ID !== r.ID); toast('মুছে ফেলা হয়েছে'); draw();
      }
    });
  }

  /* ───────── Field components ───────── */
  function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fieldEl(f, value, ctx) {
    const wrap = document.createElement('div');
    wrap.className = 'field' + (f.half ? ' half' : '');
    const lab = '<label>' + esc(f.label) + (f.req ? ' <span class="req">*</span>' : '') + '</label>';
    const v = value == null ? '' : String(value);
    const t = f.type || 'text';
    let get;
    if (t === 'textarea') {
      wrap.innerHTML = lab + '<textarea>' + esc(v) + '</textarea>'; const ta = $('textarea', wrap); get = () => ta.value;
    } else if (t === 'richtext') {
      wrap.innerHTML = lab + '<div class="rt-bar">' +
        '<button type="button" data-m="b" title="Bold"><b>B</b></button><button type="button" data-m="i" title="Italic"><i>I</i></button>' +
        '<button type="button" data-m="h" title="Heading">H</button><button type="button" data-m="ul" title="List">• List</button>' +
        '<button type="button" data-m="q" title="Quote">❝</button><button type="button" data-m="a" title="Link">' + icon('ext') + '</button>' +
        '<button type="button" data-m="img" title="Insert photo" class="upl-btn">' + icon('image') + ' ছবি<input type="file" accept="image/*"></button>' +
        '<button type="button" data-m="pv" title="Preview" style="margin-left:auto">' + icon('eye') + ' Preview</button></div>' +
        '<textarea class="long">' + esc(v) + '</textarea><div class="rt-preview prose" hidden></div>' +
        '<span class="hint">টিপস: খালি লাইন দিলে নতুন অনুচ্ছেদ। **মোটা লেখা**, *বাঁকা লেখা*, # শিরোনাম, - তালিকা।</span>';
      const ta = $('textarea', wrap), pv = $('.rt-preview', wrap);
      const wrapSel = (a, b, ph) => { const s = ta.selectionStart, e = ta.selectionEnd, sel = ta.value.slice(s, e) || ph; ta.setRangeText(a + sel + b, s, e, 'select'); ta.focus(); };
      const linePrefix = (p) => { const s = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1; ta.setRangeText(p, s, s, 'end'); ta.focus(); };
      $('.rt-bar', wrap).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const m = b.dataset.m;
        if (m === 'b') wrapSel('**', '**', 'লেখা'); if (m === 'i') wrapSel('*', '*', 'লেখা');
        if (m === 'h') linePrefix('## '); if (m === 'ul') linePrefix('- '); if (m === 'q') linePrefix('> ');
        if (m === 'a') { const s0 = ta.selectionStart, e0 = ta.selectionEnd; ask('লিংক দিন', true).then(u => { if (u) { ta.setSelectionRange(s0, e0); wrapSel('[', '](' + u + ')', 'লিংকের লেখা'); } }); }
        if (m === 'pv') { const show = pv.hidden; pv.hidden = !show; ta.hidden = show; if (show) pv.innerHTML = C.md(ta.value) || '<i>কিছু লেখা নেই</i>'; }
      });
      $('input[type=file]', wrap).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        toast('ছবি আপলোড হচ্ছে...', 20000);
        try { const r = await uploadFile(file, ctx.folder, true); ta.setRangeText('\n\n![' + file.name.replace(/\.[^.]+$/, '') + '](' + r.url + ')\n\n', ta.selectionStart, ta.selectionStart, 'end'); toast('ছবি যুক্ত হয়েছে'); }
        catch (err) { toast(err.message, 4500); }
        e.target.value = '';
      });
      get = () => ta.value;
    } else if (t === 'select') {
      const opts = f.options.slice(); if (v && !opts.includes(v)) opts.unshift(v);
      wrap.innerHTML = lab + '<select>' + (f.req ? '' : '<option value=""></option>') + opts.map(o => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
      const se = $('select', wrap); if (!v && f.req) se.value = opts[0]; get = () => se.value;
    } else if (t === 'yesno') {
      wrap.innerHTML = '<label class="toggle"><input type="checkbox"' + (v.toLowerCase() === 'yes' ? ' checked' : '') + '><span class="sw"></span>' + esc(f.label) + '</label>';
      const cb = $('input', wrap); get = () => cb.checked ? 'Yes' : 'No';
    } else if (t === 'color') {
      const val = /^#[\da-f]{6}$/i.test(v) ? v : (f.def || '#000000');
      wrap.innerHTML = lab + '<div class="color-row"><input type="color" value="' + esc(val) + '"><input type="text" value="' + esc(val) + '" style="max-width:140px"></div>';
      const [c1, c2] = $$('input', wrap);
      c1.addEventListener('input', () => { c2.value = c1.value; ctx.onColor && ctx.onColor(); });
      c2.addEventListener('input', () => { if (/^#[\da-f]{6}$/i.test(c2.value)) { c1.value = c2.value; ctx.onColor && ctx.onColor(); } });
      get = () => c2.value;
    } else if (t === 'sections') {
      const opts = C.NAV.filter(n => n.route && n.route !== 'contact' && n.route !== 'about');
      const cur = new Set(list(v).map(x => x.toLowerCase()));
      wrap.innerHTML = lab + '<div class="checks">' + opts.map(o => '<label><input type="checkbox" value="' + o.route + '"' + (cur.has(o.route) ? ' checked' : '') + '>' + esc(o.label) + '</label>').join('') + '</div><span class="hint">টিক দেওয়া বিভাগগুলো ওয়েবসাইট থেকে লুকানো থাকবে।</span>';
      get = () => $$('input:checked', wrap).map(i => i.value).join(', ');
    } else if (t === 'image') {
      wrap.innerHTML = lab + '<div class="uploader"><div class="prev"></div><div class="col">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="btn btn-gold btn-sm upl-btn">' + icon('upload') + ' ছবি বাছাই করুন<input type="file" accept="image/*"></span>' +
        '<button type="button" class="btn btn-line btn-sm" data-rm>' + icon('trash') + ' সরান</button></div>' +
        '<input type="text" placeholder="অথবা Google Drive লিংক পেস্ট করুন" value="' + esc(v.startsWith('data:') ? '(uploaded in demo)' : v) + '"><div class="progress" hidden><i></i></div></div></div>';
      let val = v;
      const prev = $('.prev', wrap), inp = $('input[type=text]', wrap), fi = $('input[type=file]', wrap), pr = $('.progress', wrap);
      const show = () => { prev.innerHTML = val ? '<img src="' + esc(imgUrl(val, 300)) + '" data-fb="' + esc(imgFallback(val, 300)) + '" alt="">' : icon('image'); };
      show();
      inp.addEventListener('change', () => { val = inp.value.trim(); show(); });
      $('[data-rm]', wrap).addEventListener('click', () => { val = ''; inp.value = ''; show(); });
      fi.addEventListener('change', async () => {
        const file = fi.files[0]; if (!file) return;
        pr.hidden = false; $('i', pr).style.width = '35%';
        try { const r = await uploadFile(file, f.folder || ctx.folder, true); val = r.url; inp.value = r.url.startsWith('data:') ? '(uploaded in demo)' : r.url; $('i', pr).style.width = '100%'; show(); toast('ছবি আপলোড হয়েছে'); }
        catch (err) { toast(err.message, 4500); }
        setTimeout(() => { pr.hidden = true; $('i', pr).style.width = 0; }, 600); fi.value = '';
      });
      get = () => val;
    } else if (t === 'images') {
      let vals = list(v);
      wrap.innerHTML = lab + '<div class="multi"></div><span class="hint">একসাথে অনেকগুলো ছবি বাছাই করতে পারবেন। প্রথম ছবিটি কভার হিসেবে দেখাবে।</span>';
      const box = $('.multi', wrap);
      const draw = (pending) => {
        box.innerHTML = vals.map((u, i) => '<div class="m"><img src="' + esc(imgUrl(u, 300)) + '" data-fb="' + esc(imgFallback(u, 300)) + '" alt=""><button type="button" class="x" data-x="' + i + '">' + icon('x') + '</button>' +
          '<div class="mv">' + (i ? '<button type="button" data-l="' + i + '">' + icon('left') + '</button>' : '') + (i < vals.length - 1 ? '<button type="button" data-r="' + i + '">' + icon('right') + '</button>' : '') + '</div></div>').join('') +
          (pending ? '<div class="m add"><span class="spinner" style="width:22px;height:22px;border-width:2px"></span><br>' + pending + '</div>' : '') +
          '<label class="m add">' + icon('plus') + '<br>ছবি যোগ<input type="file" accept="image/*" multiple></label>';
      };
      draw();
      box.addEventListener('click', (e) => {
        const x = e.target.closest('[data-x]'), l = e.target.closest('[data-l]'), r = e.target.closest('[data-r]');
        if (x) { vals.splice(+x.dataset.x, 1); draw(); }
        if (l) { const i = +l.dataset.l; [vals[i - 1], vals[i]] = [vals[i], vals[i - 1]]; draw(); }
        if (r) { const i = +r.dataset.r; [vals[i + 1], vals[i]] = [vals[i], vals[i + 1]]; draw(); }
      });
      box.addEventListener('change', async (e) => {
        if (e.target.type !== 'file') return;
        const files = Array.from(e.target.files);
        for (let i = 0; i < files.length; i++) {
          draw((i + 1) + '/' + files.length);
          try { const r = await uploadFile(files[i], f.folder || ctx.folder, true); vals.push(r.url); }
          catch (err) { toast(err.message, 4500); }
        }
        draw(); toast(files.length + ' টি ছবি যোগ হয়েছে');
      });
      get = () => vals.join('\n');
    } else if (t === 'file') {
      const pubVal = f.publicField ? String(ctx.row[f.publicField] || 'No') : 'Yes';
      wrap.innerHTML = lab + '<div class="uploader"><div class="prev">' + icon('file') + '</div><div class="col">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="btn btn-gold btn-sm upl-btn">' + icon('upload') + ' ফাইল বাছাই (PDF/ছবি)<input type="file" accept="application/pdf,image/*"></span>' +
        '<a class="btn btn-line btn-sm" target="_blank" rel="noopener" data-open>' + icon('ext') + ' খুলুন</a></div>' +
        '<input type="text" placeholder="অথবা Google Drive লিংক" value="' + esc(v) + '">' +
        (f.publicField ? '<label class="toggle"><input type="checkbox" data-pub' + (pubVal.toLowerCase() === 'yes' ? ' checked' : '') + '><span class="sw"></span>ওয়েবসাইটে সবাই দেখতে পারবে</label>' +
          '<span class="hint">বন্ধ রাখলে ফাইলটি Drive-এ Private থাকবে, শুধু আপনি দেখতে পারবেন।</span>' : '<span class="hint">এই ফাইলটি ওয়েবসাইটে ডাউনলোডের জন্য পাবলিক থাকবে।</span>') +
        '<div class="progress" hidden><i></i></div></div></div>';
      let val = v;
      const inp = $('input[type=text]', wrap), fi = $('input[type=file]', wrap), pr = $('.progress', wrap), op = $('[data-open]', wrap), pb = $('[data-pub]', wrap);
      const upd = () => { op.href = val ? C.fileUrl(val) : '#'; op.style.display = val ? '' : 'none'; };
      upd();
      inp.addEventListener('change', () => { val = inp.value.trim(); upd(); });
      fi.addEventListener('change', async () => {
        const file = fi.files[0]; if (!file) return;
        const isPublic = f.forcePublic || (pb ? pb.checked : false);
        pr.hidden = false; $('i', pr).style.width = '35%';
        try { const r = await uploadFile(file, f.folder || ctx.folder, isPublic); val = r.url; inp.value = r.url.startsWith('data:') ? '(uploaded in demo)' : r.url; $('i', pr).style.width = '100%'; upd(); toast('ফাইল আপলোড হয়েছে'); }
        catch (err) { toast(err.message, 4500); }
        setTimeout(() => { pr.hidden = true; }, 600); fi.value = '';
      });
      if (pb) pb.addEventListener('change', async () => {
        if (!val || C.DEMO) return;
        try { await api({ action: 'setFilePublic', fileId: val, isPublic: pb.checked }); toast(pb.checked ? 'ফাইলটি এখন পাবলিক' : 'ফাইলটি এখন Private'); }
        catch (err) { toast('Drive sharing পরিবর্তন করা যায়নি: ' + err.message, 5000); }
      });
      get = () => val;
      if (f.publicField) ctx.extra[f.publicField] = () => (pb && pb.checked ? 'Yes' : 'No');
    } else {
      let it = t;
      if ((t === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) || (t === 'month' && v && !/^\d{4}-\d{2}$/.test(v))) it = 'text';
      const dv = !v && f.def === 'today' ? today() : (!v && f.def ? f.def : v);
      wrap.innerHTML = lab + '<input type="' + (it === 'number' ? 'number' : it) + '" value="' + esc(dv) + '"' + (t === 'number' ? ' min="0" max="100"' : '') + '>' + (t === 'month' ? '<span class="hint">মাস ও বছর</span>' : '');
      const inp = $('input', wrap); get = () => inp.value.trim();
    }
    return { el: wrap, get, f };
  }

  /* ───────── Upload ───────── */
  async function uploadFile(file, folder, isPublic) {
    const isImg = /^image\//.test(file.type);
    const c = isImg ? await C.compressImage(file, C.DEMO ? 900 : 2000, C.DEMO ? .7 : .85) : { dataUrl: await C.readFile(file), type: file.type, name: file.name };
    if (!isImg && file.size > 40 * 1024 * 1024) throw new Error('ফাইল খুব বড় (40MB-এর বেশি)। বড় ভিডিও সরাসরি Drive/YouTube-এ রেখে লিংক দিন।');
    const r = await api({ action: 'upload', folder: folder || 'assets', name: c.name, mimeType: c.type || 'application/octet-stream', data: c.dataUrl.split(',')[1], dataUrl: C.DEMO ? c.dataUrl : undefined, isPublic: isPublic !== false });
    return r;
  }

  /* ───────── Editor modal ───────── */
  function openModal(html) {
    const m = $('#modal'); m.classList.add('open', 'editor'); m.innerHTML = html; document.body.style.overflow = 'hidden';
    return m;
  }
  function closeModal() { const m = $('#modal'); m.classList.remove('open', 'editor'); m.innerHTML = ''; document.body.style.overflow = ''; }

  function openEditor(k, row, after) {
    const s = SECTIONS[k];
    const isNew = !row;
    row = row || {};
    const m = openModal('<div class="modal-box"><div class="ed-head"><h3>' + (isNew ? 'নতুন: ' : 'এডিট: ') + esc(s.title) + '</h3><button class="icon-btn" data-close style="background:var(--surface-2);color:var(--text)">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="fgrid" id="fg"></div>' +
      '<div class="fgrid" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border)">' +
      '<div class="field half"><label class="toggle"><input type="checkbox" id="pubCb"' + (isNew || C.pub(row) ? ' checked' : '') + '><span class="sw"></span><b>Publish — ওয়েবসাইটে দেখাবে</b></label></div>' +
      '<div class="field half"><label>ক্রম (Order) — ছোট সংখ্যা আগে দেখাবে</label><input type="number" id="ordIn" value="' + esc(row.Order || '') + '" placeholder="খালি = তারিখ অনুযায়ী"></div></div></div>' +
      '<div class="ed-foot">' + (!isNew ? '<button class="btn btn-line btn-sm" data-del style="color:#ff5c7a">' + icon('trash') + ' Delete</button>' : '') +
      '<span class="sp"></span><button class="btn btn-line btn-sm" data-close>বাতিল</button><button class="btn btn-gold btn-sm" data-save>' + icon('save') + ' সেভ করুন</button></div></div>');
    const ctx = { folder: s.folder, row, extra: {} };
    const comps = s.fields.map(f => fieldEl(f, row[f.k], ctx));
    comps.forEach(c => $('#fg').appendChild(c.el));
    m.onclick = async (e) => {
      if (e.target === m || e.target.closest('[data-close]')) { if (await ask('সেভ না করে বন্ধ করবেন?')) closeModal(); return; }
      if (e.target.closest('[data-del]')) {
        if (!(await ask('এটি মুছে ফেলবেন?'))) return;
        await busy(e.target.closest('[data-del]'), () => api({ action: 'deleteRow', tab: k, id: row.ID }));
        DATA[k] = DATA[k].filter(x => x.ID !== row.ID); closeModal(); toast('মুছে ফেলা হয়েছে'); after ? after() : go(); return;
      }
      const sb = e.target.closest('[data-save]');
      if (sb) {
        const out = { ID: row.ID || '' };
        for (const c of comps) {
          const val = c.get();
          if (c.f.req && !String(val).trim()) { toast('“' + c.f.label + '” পূরণ করুন'); c.el.scrollIntoView({ block: 'center' }); return; }
          out[c.f.k] = val;
        }
        Object.keys(ctx.extra).forEach(key => { out[key] = ctx.extra[key](); });
        out.Status = $('#pubCb').checked ? 'Published' : 'Draft';
        out.Order = $('#ordIn').value;
        const res = await busy(sb, () => api({ action: 'saveRow', tab: k, row: out }));
        DATA[k] = DATA[k] || [];
        const i = DATA[k].findIndex(x => x.ID === res.row.ID);
        if (i > -1) DATA[k][i] = res.row; else DATA[k].push(res.row);
        closeModal(); toast(out.Status === 'Published' ? 'সেভ হয়েছে — ওয়েবসাইটে দেখা যাবে ✓' : 'Draft হিসেবে সেভ হয়েছে');
        after ? after() : go();
      }
    };
  }

  /* Bulk gallery upload */
  function bulkUpload(after) {
    const m = openModal('<div class="modal-box"><div class="ed-head"><h3>একসাথে অনেক ছবি আপলোড</h3><button class="icon-btn" data-close style="background:var(--surface-2);color:var(--text)">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="fgrid"><div class="field half"><label>অ্যালবাম</label><input type="text" id="bAlbum" placeholder="যেমন: Family, Office"></div>' +
      '<div class="field half"><label>তারিখ</label><input type="date" id="bDate" value="' + today() + '"></div>' +
      '<div class="field"><label class="toggle"><input type="checkbox" id="bPub" checked><span class="sw"></span>সাথে সাথে Publish করুন</label></div>' +
      '<div class="field"><span class="btn btn-gold upl-btn">' + icon('upload') + ' ছবিগুলো বাছাই করুন<input type="file" id="bFiles" accept="image/*" multiple></span></div>' +
      '<div class="field"><div class="progress"><i id="bBar"></i></div><span class="hint" id="bInfo">ছবি স্বয়ংক্রিয়ভাবে ছোট (compress) করে Drive-এর “02. Gallery” ফোল্ডারে রাখা হবে।</span></div></div></div></div>');
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) { closeModal(); after ? after() : go(); } };
    $('#bFiles').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files); let ok = 0;
      for (let i = 0; i < files.length; i++) {
        $('#bInfo').textContent = (i + 1) + ' / ' + files.length + ' আপলোড হচ্ছে: ' + files[i].name;
        try {
          const up = await uploadFile(files[i], 'gallery', true);
          const res = await api({ action: 'saveRow', tab: 'gallery', row: { Image: up.url, Title: '', Album: $('#bAlbum').value, Date: $('#bDate').value, Status: $('#bPub').checked ? 'Published' : 'Draft' } });
          (DATA.gallery = DATA.gallery || []).push(res.row); ok++;
        } catch (err) { toast(files[i].name + ': ' + err.message, 4000); }
        $('#bBar').style.width = Math.round((i + 1) / files.length * 100) + '%';
      }
      $('#bInfo').textContent = '✓ ' + ok + ' টি ছবি যোগ হয়েছে। প্রয়োজনে প্রতিটি ছবিতে শিরোনাম/ক্যাপশন দিতে পারবেন।';
    });
  }

  /* ───────── Personal info & Settings (key/value) ───────── */
  function kvView(el, tab, fields, title, intro) {
    setTitle(title);
    const keyCol = tab === 'personal' ? 'Field' : 'Setting';
    const rows = DATA[tab] || [];
    const find = (k) => rows.find(r => r[keyCol] === k) || {};
    const hasStatus = tab === 'personal';
    el.innerHTML = '<p style="color:var(--muted)">' + intro + '</p><div class="card card-pad" id="kvBox"></div>' +
      '<div class="save-fab"><button class="btn btn-gold" id="kvSave">' + icon('save') + ' সব সেভ করুন</button></div>';
    const ctx = { folder: tab === 'personal' ? 'profile' : 'assets', row: {}, extra: {}, onColor: () => {
      const o = {}; comps.forEach(c => { if (c.f.type === 'color') o[c.f.k] = c.get(); }); C.applyTheme(o);
    } };
    const comps = fields.map(f => {
      const r = find(f.k);
      const c = fieldEl(f, r.Value != null ? r.Value : (f.def || ''), ctx);
      const line = document.createElement('div'); line.className = 'kv-row';
      line.appendChild(c.el);
      if (hasStatus) {
        const t = document.createElement('label'); t.className = 'toggle'; t.title = 'ওয়েবসাইটে দেখাবে কি না';
        t.innerHTML = '<input type="checkbox"' + (!r.Status || C.pub(r) ? ' checked' : '') + '><span class="sw"></span><small>দেখাবে</small>';
        line.appendChild(t); c.pub = () => $('input', t).checked ? 'Published' : 'Draft';
      } else line.style.gridTemplateColumns = '1fr';
      $('#kvBox').appendChild(line);
      return c;
    });
    $('#kvSave').addEventListener('click', async (e) => {
      const items = comps.map(c => ({ key: c.f.k, value: c.get(), status: c.pub ? c.pub() : undefined }));
      const res = await busy(e.currentTarget, () => api({ action: 'saveKV', tab, items }));
      DATA[tab] = res.data; toast('সেভ হয়েছে ✓ ওয়েবসাইটে আপডেট হয়ে যাবে');
    });
  }
  function personal(el) {
    kvView(el, 'personal', C.PERSONAL_FIELDS, 'Personal Info',
      'আপনার নাম, পরিচয়, ছবি, CV ও যোগাযোগের তথ্য। ডান পাশের সুইচ বন্ধ করলে সেই তথ্য ওয়েবসাইটে দেখাবে না (যেমন ফোন নম্বর)।');
  }
  function settings(el) {
    kvView(el, 'settings', C.SETTINGS_FIELDS, 'Design & Settings',
      'ওয়েবসাইটের রং, লোগো, শিরোনাম, SEO এবং কোন বিভাগ দেখাবে তা এখান থেকে পরিবর্তন করুন। রং বদলালে এই প্যানেলেই সাথে সাথে দেখতে পাবেন।');
  }

  /* ───────── Messages ───────── */
  function messages(el) {
    setTitle('Messages');
    const draw = () => {
      const ms = C.byDateDesc(DATA.messages || [], 'Date');
      el.innerHTML = '<p style="color:var(--muted)">ওয়েবসাইটের Contact ফর্ম থেকে আসা মেসেজ। এগুলো কখনো পাবলিক হয় না, শুধু Master Sheet-এর “Messages” ট্যাবে থাকে।</p>' +
        (ms.length ? '<div class="rows">' + ms.map(m => {
          const un = String(m.Read).toLowerCase() !== 'yes';
          return '<div class="card msg' + (un ? ' unread' : '') + '" data-id="' + esc(m.ID) + '"><div class="top"><b style="color:var(--heading)">' + esc(m.Name) + (m.Subject ? ' — ' + esc(m.Subject) : '') + '</b><small style="color:var(--muted)">' + esc(m.Date) + '</small></div>' +
            '<div class="meta-row">' + (m.Email ? '<span>' + icon('mail') + esc(m.Email) + '</span>' : '') + (m.Phone ? '<span>' + icon('phone') + esc(m.Phone) + '</span>' : '') + '</div>' +
            '<p>' + esc(m.Message) + '</p><div style="display:flex;gap:8px;flex-wrap:wrap">' +
            (m.Email ? '<a class="btn btn-gold btn-sm" href="mailto:' + esc(m.Email) + '?subject=' + encodeURIComponent('Re: ' + (m.Subject || 'Your message')) + '">' + icon('send') + ' Reply</a>' : '') +
            (un ? '<button class="btn btn-line btn-sm" data-a="read">' + icon('check') + ' পড়া হয়েছে</button>' : '') +
            '<button class="btn btn-line btn-sm" data-a="del">' + icon('trash') + ' মুছুন</button></div></div>';
        }).join('') + '</div>' : '<div class="empty card">' + icon('inbox') + '<h3>কোনো মেসেজ নেই</h3></div>');
    };
    draw();
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const id = b.closest('[data-id]').dataset.id;
      if (b.dataset.a === 'read') { await busy(b, () => api({ action: 'saveRow', tab: 'messages', row: { ID: id, Read: 'Yes' } })); DATA.messages.find(x => x.ID === id).Read = 'Yes'; }
      if (b.dataset.a === 'del') { if (!(await ask('মেসেজটি মুছবেন?'))) return; await busy(b, () => api({ action: 'deleteRow', tab: 'messages', id })); DATA.messages = DATA.messages.filter(x => x.ID !== id); }
      draw(); renderBadge();
    });
  }
  function renderBadge() { const a = $('#side a[data-v="messages"]'); if (!a) return; const b = $('.badge', a); const u = unread(); if (b) { if (u) b.textContent = u; else b.remove(); } }

  /* ───────── Backup ───────── */
  function backup(el) {
    setTitle('Backup');
    el.innerHTML = '<div class="grid g2"><article class="card card-pad"><div class="card-head"><h3>' + icon('db') + 'Google Drive-এ Backup</h3></div>' +
      '<p>Master Sheet-এর একটি পূর্ণ কপি আপনার Drive-এর “12. Website Assets / Backups” ফোল্ডারে তৈরি হবে।</p><button class="btn btn-gold" id="bkBtn">' + icon('db') + ' এখনই Backup নিন</button><p id="bkOut" style="margin-top:14px"></p></article>' +
      '<article class="card card-pad"><div class="card-head"><h3>' + icon('download') + 'ফোনে/কম্পিউটারে Backup</h3></div>' +
      '<p>সব তথ্য একটি JSON ফাইলে ডাউনলোড হবে (ছবিগুলো Drive-এই থাকবে)।</p><button class="btn btn-line" id="jsonBtn">' + icon('download') + ' Download data (.json)</button></article></div>' +
      '<article class="card card-pad" style="margin-top:22px"><div class="card-head"><h3>' + icon('help') + 'Backup-এর নিয়ম</h3></div><ul class="bullets">' +
      '<li>মাসে অন্তত একবার “এখনই Backup নিন” চাপুন।</li><li>ভুল করে কিছু মুছে গেলে Master Sheet খুলে File → Version history থেকে আগের অবস্থা ফিরিয়ে আনতে পারবেন।</li>' +
      '<li>ওয়েবসাইটের কোডের Backup: GitHub-এ আপনার repository-তেই সব সময় থাকে; চাইলে “Code → Download ZIP”।</li><li>পুরো Drive ফোল্ডারের Backup: Google Drive-এ “My Website” ফোল্ডারে ডান-ক্লিক → Download।</li></ul></article>';
    $('#bkBtn').addEventListener('click', async (e) => {
      const r = await busy(e.currentTarget, () => api({ action: 'backup' }));
      $('#bkOut').innerHTML = '✓ তৈরি হয়েছে: <a class="link-more" target="_blank" rel="noopener" href="' + esc(r.url) + '">' + esc(r.name) + '</a>';
    });
    $('#jsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-website-backup-' + today() + '.json'; a.click();
    });
  }

  /* ───────── Password ───────── */
  function password(el) {
    setTitle('Password');
    el.innerHTML = '<article class="card card-pad" style="max-width:520px"><div class="card-head"><h3>' + icon('shield') + 'Admin পাসওয়ার্ড পরিবর্তন</h3></div>' +
      '<div class="fgrid"><div class="field"><label>বর্তমান পাসওয়ার্ড</label><input type="password" id="op" autocomplete="current-password"></div>' +
      '<div class="field"><label>নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)</label><input type="password" id="np" autocomplete="new-password"></div>' +
      '<div class="field"><label>নতুন পাসওয়ার্ড আবার</label><input type="password" id="np2" autocomplete="new-password"></div></div>' +
      '<p style="margin-top:16px"><button class="btn btn-gold" id="pwBtn">' + icon('save') + ' পরিবর্তন করুন</button></p>' +
      '<p class="hint" style="color:var(--muted);font-size:13.5px">এটি আপনার Google পাসওয়ার্ড নয় — শুধু এই Admin Panel-এর পাসওয়ার্ড। ভুলে গেলে Help দেখুন।</p></article>';
    $('#pwBtn').addEventListener('click', async (e) => {
      if ($('#np').value !== $('#np2').value) return toast('নতুন পাসওয়ার্ড দুটো মিলছে না');
      await busy(e.currentTarget, () => api({ action: 'changePassword', oldPassword: $('#op').value, newPassword: $('#np').value }));
      toast('পাসওয়ার্ড পরিবর্তন হয়েছে ✓'); $$('input', el).forEach(i => i.value = '');
    });
  }

  /* ───────── Help ───────── */
  function help(el) {
    setTitle('Help / ব্যবহার গাইড');
    el.innerHTML = '<article class="card card-pad help prose">' +
      '<p>এই প্যানেল থেকে ওয়েবসাইটের সব কিছু নিয়ন্ত্রণ করা যায়। এখানে যা সেভ করবেন তা আপনার Google Sheet ও Drive-এ জমা হয় এবং ওয়েবসাইটে কয়েক সেকেন্ডের মধ্যে দেখায় (পেজ রিফ্রেশ করুন)।</p>' +
      (C.DEMO ? '<div class="demo-note"><b>এখন Demo mode চলছে।</b> আসল ডেটার সাথে যুক্ত করতে নিচের “প্রথমবার সেটআপ” অংশটি একবার করুন।</div>' : '') +
      '<h3>' + icon('settings') + 'প্রথমবার সেটআপ (একবারই করতে হবে)</h3><ol>' +
      '<li>কম্পিউটারে <a target="_blank" rel="noopener" href="' + esc(C.CFG.SHEET_URL) + '">Master Sheet</a> খুলুন → <b>Extensions → Apps Script</b>।</li>' +
      '<li>সেখানে যা লেখা আছে মুছে, ZIP-এর <code>apps-script/Code.gs</code> ফাইলের পুরো লেখা পেস্ট করুন।</li>' +
      '<li>উপরে <code>FIRST_PASSWORD</code>-এর জায়গায় নিজের পাসওয়ার্ড লিখুন → Save (💾)।</li>' +
      '<li>উপরের তালিকা থেকে <b>setup</b> বেছে ▶ <b>Run</b> চাপুন → আপনার Google অ্যাকাউন্ট দিয়ে অনুমতি দিন (Advanced → Go to … → Allow)।</li>' +
      '<li><b>Deploy → New deployment</b> → টাইপ <b>Web app</b> → Execute as: <b>Me</b>, Who has access: <b>Anyone</b> → Deploy। যে <b>Web app URL</b> পাবেন সেটি কপি করুন।</li>' +
      '<li>ওয়েবসাইটের <code>config.js</code> ফাইলে <code>API_URL: ""</code>-এর ভেতরে URL-টি বসান।</li>' +
      '<li>GitHub-এ ফাইলগুলো আপলোড করুন (README দেখুন) — ওয়েবসাইট লাইভ।</li></ol>' +
      '<h3>' + icon('image') + 'নতুন ছবি আপলোড</h3><ul><li><b>Gallery → একসাথে অনেক ছবি</b> চাপুন, অ্যালবাম দিন, ছবি বাছাই করুন। ছবি স্বয়ংক্রিয়ভাবে ছোট হয়ে Drive-এ যাবে।</li><li>প্রোফাইল ছবি: <b>Personal Info → প্রধান প্রোফাইল ছবি</b>।</li><li>ভ্রমণ/কার্যক্রমের ছবি সেই আইটেম এডিট করে “ছবি যোগ” থেকে দিন।</li></ul>' +
      '<h3>' + icon('pen') + 'নতুন ব্লগ লেখা</h3><ul><li><b>Blog & Writing → নতুন যোগ করুন</b>। শিরোনাম, ক্যাটাগরি, সারাংশ, পুরো লেখা ও কভার ছবি দিন।</li><li>লেখার মাঝে ছবি দিতে টুলবারের “ছবি” বাটন ব্যবহার করুন। “Preview” দিয়ে দেখে নিন।</li><li>অসম্পূর্ণ লেখা Draft রাখুন; শেষ হলে Publish করুন।</li></ul>' +
      '<h3>' + icon('briefcase') + 'নতুন চাকরির অভিজ্ঞতা</h3><ul><li><b>Experience → নতুন যোগ করুন</b>। পদবি, কোম্পানি, যোগদানের মাস, দায়িত্ব ও অর্জন (প্রতিটি নতুন লাইনে) লিখুন।</li><li>বর্তমান চাকরি হলে “বর্তমানে এখানে কাজ করছি” চালু করুন। হোম পেজের “Years Experience” এখান থেকেই হিসাব হয়।</li></ul>' +
      '<h3>' + icon('award') + 'ট্রেনিং ও সার্টিফিকেট</h3><ul><li><b>Training & Skills → নতুন যোগ করুন</b> → ধরন “Training” বা “Certificate”।</li><li>সার্টিফিকেট আপলোড করার সময় “ওয়েবসাইটে সবাই দেখতে পারবে” বন্ধ রাখলে ফাইলটি Private থাকবে।</li><li>দক্ষতা যোগ করতে ধরন “Professional Skill” বা “Personal Skill” দিন, সাথে % দিন।</li></ul>' +
      '<h3>' + icon('store') + 'Market ও Sales Activities</h3><ul><li>সাইডবারের <b>Activities</b> অংশ থেকে Professional / Market / Sales বেছে নতুন যোগ করুন — তারিখ, এলাকা, বিবরণ ও ছবি দিন।</li><li>ওয়েবসাইটে এগুলো Activities পেজে ফিল্টারসহ দেখাবে।</li></ul>' +
      '<h3>' + icon('eye') + 'Publish / Unpublish</h3><ul><li>যেকোনো তালিকায় 👁 বাটন চাপলে সাথে সাথে দেখানো/লুকানো হয়।</li><li>Personal Info-তে প্রতিটি তথ্যের পাশের সুইচ দিয়ে আলাদাভাবে লুকানো যায় (যেমন ফোন নম্বর)।</li><li>পুরো একটি বিভাগ লুকাতে: <b>Design & Settings → যে বিভাগগুলো লুকিয়ে রাখবেন</b>।</li></ul>' +
      '<h3>' + icon('settings') + 'ডিজাইন পরিবর্তন</h3><ul><li>রং, লোগো, ব্যাকগ্রাউন্ড ছবি, ডিফল্ট Dark/Light মোড: <b>Design & Settings</b>।</li><li>বড় পরিবর্তন (লেআউট) করতে চাইলে <code>assets/css/style.css</code> ফাইল এডিট করুন বা যেকোনো ডেভেলপারকে দিন — সব কোড আপনার GitHub-এ।</li></ul>' +
      '<h3>' + icon('db') + 'Backup</h3><ul><li><b>Backup</b> পেজ থেকে এক ক্লিকে Drive-এ কপি রাখুন।</li></ul>' +
      '<h3>' + icon('shield') + 'নিরাপত্তা</h3><ul><li>Admin পাসওয়ার্ড কাউকে দেবেন না। ভুলে গেলে Apps Script-এ <code>FIRST_PASSWORD</code> নতুন করে লিখে <b>resetPasswordToFirstPassword</b> Run করুন।</li><li>Drive-এর মূল ফোল্ডার Private থাকে; শুধু ওয়েবসাইটে দেখানো ছবিগুলো “Anyone with the link – Viewer” হয়।</li><li>Contact মেসেজ কখনো পাবলিক হয় না।</li></ul>' +
      '</article>';
  }

  /* ───────── Start ───────── */
  document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset.fb && t.src !== t.dataset.fb) { t.src = t.dataset.fb; t.removeAttribute('data-fb'); } }, true);
  TOKEN = getSavedToken();
  if (TOKEN) loadAll().catch(() => showLogin()); else showLogin();
})();
