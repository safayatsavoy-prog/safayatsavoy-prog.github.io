/* Public website v2: reads published content and renders every page. */
(function () {
  'use strict';
  const C = window.Core;
  const { esc, icon, imgUrl, imgFallback, fmtDate, md, plain, list, lines, sortRows, byDateDesc } = C;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const CACHE_KEY = 'sh_public_cache_v2';
  const UNLOCK_KEY = 'sh_unlocked_v1';
  const store = {
    get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  };

  let DATA = null, P = {}, S = {};
  let LANG = store.get('sh_lang') || '';
  const t = (k) => (C.I18N[LANG] || C.I18N.en)[k] || C.I18N.en[k] || k;

  /* ───────── Data loading (instant from cache, then refresh) ───────── */
  async function load() {
    let cached = null;
    if (!C.DEMO) { try { cached = JSON.parse(store.get(CACHE_KEY) || 'null'); } catch (e) {} }
    if (cached) { setData(cached); route(); hideSplash(); }
    try {
      const fresh = await C.apiGetPublic();
      const changed = !cached || JSON.stringify(stripTime(fresh)) !== JSON.stringify(stripTime(cached));
      if (!C.DEMO) store.set(CACHE_KEY, JSON.stringify(fresh));
      // only redraw when something visible changed (likes alone don't need a full redraw)
      if (changed) { setData(fresh); if (!cached || viewChanged(fresh, cached)) route(true); }
    } catch (err) {
      console.error(err);
      if (!cached) $('#main').innerHTML = '<div class="container empty">' + icon('globe') + '<h3>Could not load the website data</h3><p>Please check your internet connection and refresh the page.</p></div>';
    }
    hideSplash();
    if (!store.get('sh_hit', true)) {
      store.set('sh_hit', '1', true);
      // count the visit with the approximate area only (city / region from the internet connection)
      visitorLoc().catch(() => ({})).then(l => {
        l = l || {};
        const ua = navigator.userAgent || '';
        const device = /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : 'Computer';
        let ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
        if (/[?&]wa\b/i.test(location.search)) ref = ref || 'WhatsApp';
        C.apiPost({ action: 'hit', area: l.city || '', region: l.region || '', country: l.country || '', device, ref: ref || 'Direct', page: location.hash || '/' }).catch(() => {});
      });
    }
  }
  let LOC_P = null;
  function visitorLoc() {
    if (!LOC_P) LOC_P = (async () => {
      let loc = null; try { loc = JSON.parse(store.get('sh_loc2', true) || 'null'); } catch (e) {}
      if (loc) return loc;
      const g = await (await fetch('https://get.geojs.io/v1/ip/geo.json')).json();
      loc = { lat: +g.latitude, lon: +g.longitude, city: g.city || g.region || '', region: g.region || '', country: g.country || '' };
      store.set('sh_loc2', JSON.stringify(loc), true);
      return loc;
    })();
    return LOC_P;
  }
  const stripTime = (d) => Object.assign({}, d, { updated: '' });
  const viewChanged = (a, b) => JSON.stringify(Object.assign({}, a, { updated: '', likes: '' })) !== JSON.stringify(Object.assign({}, b, { updated: '', likes: '' }));
  function hideSplash() {
    // the opening curtain may be switched off (no SH) — the welcome screen must still appear
    const s = $('#splash');
    if (s && !s._hiding) { s._hiding = true; s.classList.add('out'); setTimeout(() => s.remove(), 600); }
    if (DATA) showWelcome();
  }
  /* Welcome screen: photo, name, a warm message and a little celebration */
  function showWelcome() {
    if (!yes(S['Show Welcome Screen']) || store.get('sh_welcomed', true) || location.hash.length > 3) return;
    store.set('sh_welcomed', '1', true);
    const secs = Math.max(2, Math.min(30, parseFloat(S['Welcome Seconds']) || 3));
    const photo = S['Welcome Photo'] || P['Profile Photo'];
    const w = document.createElement('div');
    w.id = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', t('welcome'));
    const colors = ['#f5b301', '#ffd84d', '#ffffff', '#4f7dff', '#22c55e', '#ff4d6d'];
    let conf = '';
    for (let i = 0; i < 60; i++) conf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + colors[i % colors.length] + ';animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's;animation-duration:' + (2.6 + Math.random() * 2.4).toFixed(2) + 's;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;--x:' + Math.round(Math.random() * 160 - 80) + 'px"></i>';
    w.innerHTML = '<div class="wl-confetti">' + conf + '</div><div class="wl-rays"></div><div class="wl-card">' +
      '<div class="wl-photo">' + (photo ? img(photo, 600, P['Full Name']) : '<span>' + initials() + '</span>') + '<b class="wl-badge">' + icon('sparkle') + '</b></div>' +
      '<div class="wl-hello">' + esc(t('welcome')) + '!</div>' +
      '<h2>' + esc(S['Welcome Title'] || 'Welcome to my world!') + '</h2>' +
      '<p class="wl-from">— ' + esc(P['Full Name'] || '') + (P.Designation ? '<small>' + esc(P.Designation) + '</small>' : '') + '</p>' +
      (S['Welcome Message'] ? '<p class="wl-msg">' + esc(S['Welcome Message']) + '</p>' : '') +
      '<button class="btn btn-gold" id="wlGo">' + esc(t('enter')) + ' ' + icon('arrow') + '</button>' +
      '<div class="wl-bar"><i style="animation-duration:' + secs + 's"></i></div></div>' +
      '<div class="wl-time" id="wlTime"></div>';
    document.body.appendChild(w);
    document.body.style.overflow = 'hidden';
    const tick = () => { const d = new Date(), loc = LANG === 'bn' ? 'bn-BD' : 'en-GB'; try { $('#wlTime').innerHTML = icon('clock') + ' ' + esc(d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit', second: '2-digit' })); } catch (e) {} };
    tick(); const ti = setInterval(tick, 1000);
    const close = () => { if (w._c) return; w._c = 1; clearInterval(ti); clearTimeout(to); w.classList.add('out'); document.body.style.overflow = ''; setTimeout(() => w.remove(), 700); };
    const to = setTimeout(close, secs * 1000);
    $('#wlGo').onclick = close;
    w.addEventListener('click', (e) => { if (!e.target.closest('.wl-card')) close(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    requestAnimationFrame(() => w.classList.add('in'));
  }
  setTimeout(hideSplash, 5000);

  function setData(d) {
    DATA = d || {};
    mergeUnlocked();
    P = DATA.personal || {};
    S = DATA.settings || {};
    if (!LANG) LANG = S['Default Language'] === 'bn' ? 'bn' : 'en';
    document.documentElement.lang = LANG === 'bn' ? 'bn' : 'en';
    C.applyTheme(S);
    applyDefaultTheme();
    renderChrome();
  }
  function mergeUnlocked() {
    let u = null; try { u = JSON.parse(store.get(UNLOCK_KEY, true) || 'null'); } catch (e) {}
    if (!u) return;
    Object.keys(u).forEach(k => {
      const cur = DATA[k] = (DATA[k] || []).slice();
      u[k].forEach(r => { const i = cur.findIndex(x => x.ID === r.ID); if (i > -1) cur[i] = r; else cur.push(r); });
    });
    DATA._unlocked = true;
  }
  const rows = (k) => {
    const sec = C.SECTIONS[k];
    return sortRows((DATA && DATA[k]) || [], sec ? sec.dateField : 'Date');
  };
  const yes = (v, def) => String(v == null || v === '' ? (def || 'Yes') : v).toLowerCase() !== 'no';
  const hiddenSet = () => new Set(list(S['Hidden Sections']).map(s => s.toLowerCase()));
  function menus() { const h = hiddenSet(); return C.resolveMenus(DATA.menus).filter(m => !h.has(m.key)); }
  const menuFor = (key) => menus().find(m => m.key === key);
  const mLabel = (m) => m ? (LANG === 'bn' ? m.bn : m.label) : '';
  const routeOf = (m) => m.key === 'home' ? '' : m.key;

  /* ───────── Small render helpers ───────── */
  function img(url, w, alt, cls, extra) {
    const src = imgUrl(url, w);
    if (!src) return '';
    const fb = imgFallback(url, w);
    return '<img src="' + esc(src) + '"' + (fb ? ' data-fb="' + esc(fb) + '"' : '') + ' alt="' + esc(alt || '') + '"' + (/fetchpriority/.test(extra || '') ? ' loading="eager"' : ' loading="lazy" decoding="async"') + (cls ? ' class="' + cls + '"' : '') + (extra || '') + '>';
  }
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el && el.tagName === 'IMG' && el.dataset.fb && el.src !== el.dataset.fb) { el.src = el.dataset.fb; el.removeAttribute('data-fb'); }
    else if (el && el.tagName === 'IMG' && el.dataset.hide) el.style.display = 'none';
  }, true);
  const initials = () => esc(S['Logo Text'] || 'SH');
  function photoOrInitials(url, w, cls) {
    return url ? img(url, w, P['Full Name'], cls) : '<div class="ph ' + (cls || '') + '"><span class="initials">' + initials() + '</span></div>';
  }
  function nameHtml() {
    const n = (P['Full Name'] || 'Md Safayat Hossain').trim().split(/\s+/);
    const last = n.length > 1 ? n.pop() : '';
    return esc(n.join(' ')) + (last ? ' <span class="gold">' + esc(last) + '</span>' : '');
  }
  function socialsHtml() {
    return rows('social').filter(r => r.URL).map(r =>
      '<a href="' + esc(C.socialHref(r.Platform, r.URL)) + '" target="_blank" rel="noopener me" aria-label="' + esc(r.Platform) + '" title="' + esc(r.Platform) + '">' + C.socialIcon(r.Platform) + '</a>').join('');
  }
  function banner(key, fallbackTitle, sub, iconName) {
    const m = menuFor(key);
    const title = m ? mLabel(m) : fallbackTitle;
    return '<section class="page-banner"><div class="container"><div class="crumbs"><a href="#/">' + esc(t('home')) + '</a> / ' + esc(title) + '</div>' +
      icon(iconName || (m && m.icon) || 'star', 'icon-big') + '<h1>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div></section>';
  }
  function empty(iconName, title, text) {
    return '<div class="empty card">' + icon(iconName) + '<h3>' + esc(title) + '</h3><p>' + esc(text || t('comingSoon')) + '</p></div>';
  }
  function lockBar(keys) {
    if (DATA._unlocked || !DATA.hasAccessPassword) return '';
    const n = keys.reduce((s, k) => s + ((DATA.protectedCounts || {})[k] || 0), 0);
    if (!n) return '';
    return '<div class="lock-bar card">' + icon('lock') + '<span><b>' + n + '</b> ' + esc(t('protectedItems')) + '</span><button class="btn btn-gold btn-sm" data-unlock>' + icon('lock') + ' ' + esc(t('unlock')) + '</button></div>';
  }
  function dateRange(a, b, current) {
    const s = fmtDate(a, true), e = String(current).toLowerCase() === 'yes' ? t('present') : fmtDate(b, true);
    return s || e ? (s || '…') + ' – ' + (e || t('present')) : '';
  }
  function duration(a, b, current) {
    const s = C.parseDate(a); if (!s) return '';
    const e = String(current).toLowerCase() === 'yes' || !b ? new Date() : C.parseDate(b);
    if (!e) return '';
    let m = (e.getFullYear() - s.getFullYear()) * 12 + e.getMonth() - s.getMonth() + 1;
    if (m < 1) return '';
    const y = Math.floor(m / 12); m %= 12;
    return [y ? y + ' yr' + (y > 1 ? 's' : '') : '', m ? m + ' mo' + (m > 1 ? 's' : '') : ''].filter(Boolean).join(' ');
  }
  function cvLink(cls) {
    if (!P['CV File']) return '';
    return '<a class="btn ' + (cls || 'btn-gold') + '" href="' + esc(C.fileUrl(P['CV File'])) + '" target="_blank" rel="noopener">' + icon('download') + ' ' + esc(t('downloadCV')) + '</a>';
  }
  const photosOf = (r) => list(r.Photos || r.Images);
  const siteUrl = () => (S['Site URL'] || location.href.split('#')[0]).trim();
  function ytThumb(url) { const m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' : ''; }
  const companies = () => rows('experience').filter(e => e.Company);
  const companyByName = (n) => companies().find(e => String(e.Company).trim().toLowerCase() === String(n || '').trim().toLowerCase());
  const sameCo = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase() && !!String(a || '').trim();

  /* phone, WhatsApp and email at the bottom of every page */
  function footContacts() {
    const tel = (n) => String(n || '').replace(/[^\d+]/g, '');
    const items = [];
    if (P.Phone) items.push('<a href="tel:' + esc(tel(P.Phone)) + '">' + icon('phone') + '<span>' + esc(P.Phone) + '</span></a>');
    if (P.WhatsApp) items.push('<a class="fc-wa" target="_blank" rel="noopener" href="' + esc(C.socialHref('whatsapp', P.WhatsApp)) + '">' + C.socialIcon('whatsapp') + '<span>' + esc(P.WhatsApp) + '</span></a>');
    if (P.Email) items.push('<a href="mailto:' + esc(P.Email) + '">' + icon('mail') + '<span>' + esc(P.Email) + '</span></a>');
    return items.length ? '<div class="foot-contacts">' + items.join('') + '</div>' : '';
  }
  /* ───────── Header, footer, SEO ───────── */
  function renderChrome() {
    const useClock = yes(S['Header Clock']);
    $('#brand').innerHTML = (useClock ? '<span class="hclock" id="hclock">' + (yes(S['Show Weather']) ? '<span class="wx" id="wx"><span class="wx-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 15a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 7z"/></svg><i></i><i></i><i></i></span><span class="wx-t" id="wxT">…</span></span>' : '') + '<b></b><small></small></span>' : (S['Logo Image'] ? img(S['Logo Image'], 200, 'Logo', 'logo-img') : '<span class="logo-mark">' + initials() + '</span>')) +
      '<span class="brand-text"><b class="gname">' + esc(P['Full Name'] || 'Md Safayat Hossain') + '</b><small>' + esc(S['Logo Subtitle'] || '') + '</small></span>';
    tickHeader(); loadWeather();
    const ms = menus();
    const link = (m) => m.type === 'link'
      ? '<a href="' + esc(m.url || '#') + '" target="_blank" rel="noopener">' + icon(m.icon) + '<span>' + esc(mLabel(m)) + '</span></a>'
      : '<a href="#/' + routeOf(m) + '" data-route="' + esc(routeOf(m)) + '">' + icon(m.icon) + '<span>' + esc(mLabel(m)) + '</span></a>';
    const INLINE = 7;
    $('#nav').innerHTML = '<div class="nav-inline">' + ms.slice(0, INLINE).map(link).join('') + '</div>' +
      (ms.length > INLINE ? '<div class="nav-more"><button class="nav-more-btn" aria-haspopup="true" aria-expanded="false">' + icon('menu') + '<span>' + (LANG === 'bn' ? 'আরও' : 'More') + '</span></button><div class="nav-drop">' + ms.slice(INLINE).map(link).join('') + '</div></div>' : '') +
      '<div class="nav-all">' + ms.map(link).join('') + '</div>';
    const mb = $('.nav-more-btn');
    if (mb) mb.onclick = (e) => { e.stopPropagation(); const o = mb.parentNode.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
    updateThemeIcon();
    $('#langBtn').textContent = LANG === 'bn' ? 'EN' : 'বাং';
    $('#langBtn').title = LANG === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন';
    $('#menuBtn').innerHTML = icon('menu');
    $('#toTop').innerHTML = icon('up');

    // notice
    const nb = $('#noticeBar');
    const showN = yes(S['Show Notice'], 'No') && S['Notice Text'] && store.get('sh_notice_closed', true) !== S['Notice Text'];
    nb.hidden = !showN;
    nb.innerHTML = showN ? '<div class="container">' + icon('bell') + (S['Notice Link'] ? '<a href="' + esc(S['Notice Link']) + '"' + (/^https?:/.test(S['Notice Link']) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(S['Notice Text']) + ' ' + icon('arrow') + '</a>' : '<span>' + esc(S['Notice Text']) + '</span>') + '<button aria-label="Close" id="noticeX">' + icon('x') + '</button></div>' : '';
    if (showN) $('#noticeX').onclick = () => { store.set('sh_notice_closed', S['Notice Text'], true); nb.hidden = true; };

    const q = S['Footer Quote'];
    const qb = $('#quoteBand');
    qb.hidden = !q;
    qb.innerHTML = q ? '<div class="container"><div class="q">' + icon('quote') + esc(q) + '</div><div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-ghost btn-sm" data-share>' + icon('share') + ' ' + esc(t('shareProfile')) + '</button>' +
      '<a class="btn btn-gold btn-sm" href="#/contact">' + icon('send') + ' ' + esc(LANG === 'bn' ? 'মেসেজ পাঠান' : 'Send a message') + '</a></div>' + footContacts() + '</div>' : '';
    const soc = socialsHtml();
    $('#footer').innerHTML = '<div class="container"><span>© ' + new Date().getFullYear() + ' ' + esc(P['Full Name'] || '') + '. All Rights Reserved.</span>' +
      (yes(S['Show Date Time']) ? '<span class="clock" id="clock"></span>' : '') +
      (S['Footer Text'] ? '<span>' + esc(S['Footer Text']).replace(/love/i, '<span class="heart">' + icon('heart') + '</span>') + '</span>' : '') +
      (soc ? '<div class="socials">' + soc + '</div>' : '') +
      (yes(S['Show Map']) ? '<small class="map-credit">Map: <a href="https://www.geoboundaries.org" target="_blank" rel="noopener">geoBoundaries</a> (CC BY 4.0)</small>' : '') + '</div>';
    tickClock();

    // WhatsApp floating button
    const wa = String(P.WhatsApp || '').replace(/\D/g, '');
    const waEl = $('#waBtn');
    waEl.hidden = !(wa && yes(S['Show WhatsApp Button']));
    if (!waEl.hidden) { waEl.href = 'https://wa.me/' + wa; waEl.innerHTML = icon('whatsapp'); }

    if (C.DEMO) $('#demoBar').innerHTML = '<div class="demo-bar">Demo mode — data is saved only in this browser. <a href="admin.html">Open Admin Panel</a> (password: demo)</div>';
    setupGlow();

    // SEO
    const title = S['Site Title'] || ((P['Full Name'] || '') + ' – Personal Portfolio');
    document.title = title;
    setMeta('description', S['Meta Description'] || '');
    setMeta('og:title', title, true);
    setMeta('og:description', S['Meta Description'] || '', true);
    setMeta('og:url', siteUrl(), true);
    if (P['Profile Photo']) setMeta('og:image', imgUrl(P['Profile Photo'], 1200), true);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Person', name: P['Full Name'], jobTitle: P.Designation,
      worksFor: P.Company ? { '@type': 'Organization', name: P.Company } : undefined,
      address: P.Location, email: P.Email || undefined, image: P['Profile Photo'] ? imgUrl(P['Profile Photo'], 800) : undefined,
      sameAs: rows('social').map(r => C.socialHref(r.Platform, r.URL)), url: siteUrl()
    };
    let s = $('#ld'); if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld'; document.head.appendChild(s); }
    s.textContent = JSON.stringify(ld);
  }
  function setMeta(name, content, prop) {
    const attr = prop ? 'property' : 'name';
    let m = document.head.querySelector('meta[' + attr + '="' + name + '"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute(attr, name); document.head.appendChild(m); }
    m.setAttribute('content', content);
  }
  function tickClock() {
    const el = $('#clock'); if (!el) return;
    const d = new Date();
    const loc = LANG === 'bn' ? 'bn-BD' : 'en-GB';
    let txt;
    try { txt = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { txt = d.toDateString() + ' ' + d.toTimeString().slice(0, 5); }
    el.innerHTML = icon('clock') + ' ' + esc(txt);
  }
  setInterval(tickClock, 20000);

  /* Header clock: date switches Bangla ↔ English, time switches 24h ↔ 12h */
  let hMode = 0;
  function tickHeader() {
    const el = $('#hclock'); if (!el) return;
    const d = new Date(), bn = hMode % 2 === 1;
    let date, time;
    try {
      date = d.toLocaleDateString(bn ? 'bn-BD' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      time = d.toLocaleTimeString(bn ? 'bn-BD' : 'en-GB', bn ? { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true } : { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch (e) { date = d.toDateString(); time = d.toTimeString().slice(0, 8); }
    $('b', el).textContent = time; $('small', el).textContent = date;
    el.classList.toggle('bn', bn);
  }
  setInterval(tickHeader, 1000);

  /* Live weather (free Open-Meteo service, no key) */
  let WX = null, wxStep = 0, WX_PLACE = '';
  const WX_CODES = [
    [[0], 'Clear sky', 'পরিষ্কার আকাশ'], [[1, 2], 'Partly cloudy', 'আংশিক মেঘলা'], [[3], 'Cloudy', 'মেঘলা'], [[45, 48], 'Foggy', 'কুয়াশা'],
    [[51, 53, 55, 56, 57], 'Drizzle', 'গুঁড়ি গুঁড়ি বৃষ্টি'], [[61, 63, 65, 66, 67, 80, 81, 82], 'Rain', 'বৃষ্টি'], [[71, 73, 75, 77, 85, 86], 'Snow', 'তুষার'], [[95, 96, 99], 'Thunderstorm', 'বজ্রঝড়']];
  async function loadWeather() {
    if (!$('#wx')) return;
    try { const c = JSON.parse(store.get('sh_wx', true) || 'null'); if (c && Date.now() - c.t < 15 * 60e3) { WX = c.d; return showWeather(); } } catch (e) {}
    let lat = parseFloat(S['Weather Latitude']) || 23.81, lon = parseFloat(S['Weather Longitude']) || 90.41;
    WX_PLACE = S['Weather Place'] || 'Dhaka';
    if (yes(S['Weather Auto Location'])) {
      // approximate place of the visitor from their internet connection (no permission popup)
      try {
        const loc = await visitorLoc();
        if (isFinite(loc.lat) && isFinite(loc.lon)) { lat = loc.lat; lon = loc.lon; if (loc.city) WX_PLACE = loc.city; }
      } catch (e) {}
    }
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,relative_humidity_2m,weather_code,apparent_temperature&timezone=auto');
      const j = await r.json();
      WX = j.current; WX.place = WX_PLACE; store.set('sh_wx', JSON.stringify({ t: Date.now(), d: WX }), true); showWeather();
    } catch (e) { const el = $('#wx'); if (el) el.style.display = 'none'; }
  }
  setInterval(() => { store.set('sh_wx', '', true); loadWeather(); }, 30 * 60e3);
  function showWeather() {
    const el = $('#wxT'); if (!el || !WX) return;
    const bn = LANG === 'bn';
    const num = (n) => bn ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(n);
    const tC = Math.round(WX.temperature_2m), feel = Math.round(WX.apparent_temperature);
    const code = (WX_CODES.find(c => c[0].includes(WX.weather_code)) || [0, 'Weather', 'আবহাওয়া']);
    const hot = feel >= 33 ? (bn ? 'গরম' : 'Hot') : feel <= 18 ? (bn ? 'ঠান্ডা' : 'Cool') : (bn ? 'মনোরম' : 'Pleasant');
    const items = [num(tC) + '°C · ' + hot, bn ? code[2] : code[1], (bn ? 'আর্দ্রতা ' : 'Humidity ') + num(WX.relative_humidity_2m) + '%', (bn ? 'অনুভূত ' : 'Feels ') + num(feel) + '°C', '📍 ' + (WX.place || S['Weather Place'] || 'Dhaka')];
    el.textContent = items[wxStep % items.length];
    el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
  }
  setInterval(() => { wxStep++; showWeather(); }, 3000);
  setInterval(() => { hMode++; const el = $('#hclock'); if (el) { el.classList.add('flip'); setTimeout(() => el.classList.remove('flip'), 500); } tickHeader(); }, 5000);

  /* Theme & language */
  function currentTheme() { return document.documentElement.getAttribute('data-theme'); }
  function updateThemeIcon() { $('#themeBtn').innerHTML = icon(currentTheme() === 'dark' ? 'sun' : 'moon'); }
  function applyDefaultTheme() {
    if (!store.get('sh_theme') && S['Default Theme']) document.documentElement.setAttribute('data-theme', S['Default Theme'] === 'light' ? 'light' : 'dark');
  }
  $('#themeBtn').addEventListener('click', () => {
    const th = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', th);
    store.set('sh_theme', th); updateThemeIcon();
  });
  $('#langBtn').addEventListener('click', () => {
    LANG = LANG === 'bn' ? 'en' : 'bn'; store.set('sh_lang', LANG);
    document.documentElement.lang = LANG; renderChrome(); route(true);
  });
  $('#menuBtn').addEventListener('click', () => {
    const open = $('#nav').classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded', open);
    $('#menuBtn').innerHTML = icon(open ? 'x' : 'menu');
  });
  document.addEventListener('click', (e) => {
    const nm = $('.nav-more.open'); if (nm && !e.target.closest('.nav-more')) nm.classList.remove('open');
    const sh = e.target.closest('[data-share]'); if (sh) { e.preventDefault(); shareProfile(); }
    const ul = e.target.closest('[data-unlock]'); if (ul) { e.preventDefault(); askUnlock(); }
  });
  window.addEventListener('scroll', () => $('#toTop').classList.toggle('show', scrollY > 600), { passive: true });
  $('#toTop').addEventListener('click', () => scrollTo({ top: 0 }));

  /* Gold glow following the mouse (computers only) */
  let glowOn = false;
  function setupGlow() {
    const want = yes(S['Mouse Glow Effect']) && matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const g = $('#glow');
    g.hidden = !want;
    if (want && !glowOn) {
      glowOn = true;
      let raf = 0, x = 0, y = 0;
      addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(() => { g.style.transform = 'translate(' + (x - 200) + 'px,' + (y - 200) + 'px)'; raf = 0; }); }, { passive: true });
    }
  }

  /* ───────── Stats (calculated from your real data) ───────── */
  function stats() {
    const out = [];
    let first = null;
    rows('experience').forEach(r => { const d = C.parseDate(r['Start Date']); if (d && (!first || d < first)) first = d; });
    const ey = String(P['Experience Years'] || '').match(/(\d+)\s*(\+?)/);
    if (ey) out.push({ v: +ey[1], s: ey[2] || '', l: t('years'), i: 'trophy' });
    else if (first) { const y = Math.floor((Date.now() - first) / (365.25 * 864e5)); if (y >= 1) out.push({ v: y, s: '+', l: t('years'), i: 'trophy' }); }
    const apps = rows('apps').length;
    if (apps) out.push({ v: apps, s: '+', l: t('appsN'), i: 'apps' });
    const tr = rows('training').filter(r => /training|certificate|award/i.test(r.Type || '')).length;
    if (tr) out.push({ v: tr, s: tr > 1 ? '+' : '', l: t('trainings'), i: 'award' });
    const act = rows('professional').length + rows('market').length + rows('sales').length;
    if (act) out.push({ v: act, s: '+', l: t('activitiesN'), i: 'users' });
    const places = rows('travel').length;
    if (places) out.push({ v: places, s: '+', l: t('places'), i: 'plane' });
    const posts = rows('blog').length;
    if (posts) out.push({ v: posts, s: '', l: t('posts'), i: 'pen' });
    const photos = rows('gallery').length + rows('travel').reduce((n, r) => n + photosOf(r).length + (r['Cover Image'] ? 1 : 0), 0);
    if (photos) out.push({ v: photos, s: '+', l: t('photos'), i: 'image' });
    return out.slice(0, 4);
  }
  function countUp(el) {
    const end = +el.dataset.count, suf = el.dataset.suf || '';
    if (!end || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (now) => { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ───────── App icon (logo or coloured letter) ───────── */
  function appIcon(a, size) {
    const color = /^#[\da-f]{6}$/i.test(a['Icon Color'] || '') ? a['Icon Color'] : '#2a4fa8';
    const letter = esc(String(a.Name || '?').trim().charAt(0).toUpperCase());
    return '<span class="app-ic" style="--c:' + color + '">' + '<b>' + letter + '</b>' + (a.Logo ? img(a.Logo, size || 200, a.Name, '', ' data-hide="1"') : '') + '</span>';
  }
  function appsStrip() {
    const apps = rows('apps').slice().sort((a, b) => (String(b.Featured).toLowerCase() === 'yes') - (String(a.Featured).toLowerCase() === 'yes'));
    const items = apps.map(a => ({ name: a.Name, href: '#/apps/' + a.ID, icon: appIcon(a, 120) }))
      .concat(rows('websites').map(w => ({ name: w.Name, href: '#/websites', icon: '<span class="app-ic" style="--c:#0b2d72"><b>' + icon('monitor') + '</b>' + (w.Logo ? img(w.Logo, 120, w.Name, '', ' data-hide="1"') : '') + '</span>' })));
    if (items.length < 3) return '';
    const one = items.map(i => '<a class="mq-item" href="' + esc(i.href) + '">' + i.icon + '<span>' + esc(i.name) + '</span></a>').join('');
    return '<section class="apps-strip"><div class="container strip-head"><h3>' + icon('apps') + ' ' + esc(t('myApps')) + ' & ' + esc(t('myWebsites')) + '</h3><a class="link-more" href="#/apps">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></div>' +
      '<div class="marquee" style="--n:' + items.length + '"><div class="mq-track">' + one + one + '</div></div></section>';
  }

  /* ───────── Pages ───────── */
  const pages = {};

  pages.home = function () {
    const st = yes(S['Show Stats']) ? stats() : [];
    const bgs = list(S['Hero Background Images']).concat(S['Hero Background Image'] ? [S['Hero Background Image']] : []);
    const tall = S['Hero Tall Photo'] || '';
    const photos = [tall || P['Profile Photo']].concat(list(S['Hero Slideshow Photos'])).filter(Boolean);
    const hero = '<section class="hero' + (tall ? ' hero-tall' : '') + '"><div class="hero-bg">' + bgs.map((b, i) => img(b, 1920, '', 'bg-slide' + (i ? '' : ' on'))).join('') + '</div>' +
      '<div class="hero-light"></div><div class="hero-arc a1"></div><div class="hero-arc a2"></div>' +
      '<div class="container hero-inner"><div class="hero-text">' +
      (P.Greeting ? '<div class="hero-hello">' + esc(P.Greeting) + '</div>' : '') +
      '<h1>' + nameHtml() + '</h1>' +
      (P.Designation ? '<p class="hero-role">' + esc(P.Designation) + (P.Territory ? ' <span style="opacity:.6">|</span> ' + esc(P.Territory) : '') + '</p>' : '') +
      (P.Company ? '<p class="hero-company">' + esc(P.Company) + '</p>' : '') +
      heroNotes() +
      (socialsHtml() ? '<div class="socials">' + socialsHtml() + '</div>' : '') +
      '<div class="hero-actions">' + cvLink() + '<a class="btn btn-ghost" href="#/contact">' + icon('send') + ' ' + esc(t('contactMe')) + '</a>' +
      (!P['CV File'] ? '<a class="btn btn-gold" href="#/about">' + icon('user') + ' ' + esc(t('aboutMe')) + '</a>' : '') + '</div></div>' +
      (tall ? heroStage(photos) : '<div class="hero-figure"><div class="hero-photo"><div class="ring"></div><div class="glow-ring"></div>' +
      (photos.length ? photos.map((p, i) => img(p, 900, P['Full Name'], 'ph-slide' + (i ? '' : ' on'), i ? '' : ' fetchpriority="high"')).join('') : photoOrInitials('', 900)) + '</div></div>') +
      '<div class="hero-side">' + (P['Hero Script Line'] ? '<div class="hero-script">' + esc(P['Hero Script Line']) + '</div>' : '') +
      st.map(s => '<div class="stat shine">' + icon(s.i) + '<div><b data-count="' + s.v + '" data-suf="' + s.s + '">' + s.v + s.s + '</b><span>' + esc(s.l) + '</span></div></div>').join('') +
      '</div></div></section>';

    const tiles = menus().filter(m => m.key !== 'home').map(m => {
      const href = m.type === 'link' ? esc(m.url || '#') + '" target="_blank" rel="noopener' : '#/' + routeOf(m);
      return '<a class="tile shine reveal" href="' + href + '">' + icon(m.icon) + '<b>' + esc(mLabel(m)) + '</b></a>';
    });
    const quick = '<section class="quick"><div class="container"><div class="quick-grid">' + tiles.join('') + '</div></div></section>';

    const cards = [];
    const intro = P['Short Intro'] || plain(P['About Me'], 260);
    const ap = P['About Photo'] || P['Profile Photo'];
    cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('user') + esc(t('aboutMe')) + '</h3><a class="link-more" href="#/about">' + esc(t('viewDetails')) + ' ' + icon('arrow') + '</a></div>' +
      '<div class="about-mini">' + (ap ? '<div class="am-photo">' + img(ap, 400, P['Full Name']) + '</div>' : '') +
      '<div><p style="color:var(--muted)">' + esc(intro || [P.Designation, P.Company].filter(Boolean).join(' at ')) + '</p>' +
      (P['Signature Text'] ? '<div class="signature">' + esc(P['Signature Text']) + '</div>' : '') + '</div></div></article>');
    const journey = [];
    rows('education').slice(0, 2).forEach(r => journey.push({ h: t('education'), t: r.Degree + (/running/i.test(r['Passing Year'] || '') ? ' (Running)' : ''), s: r.Institution || r['Board / University'] }));
    rows('experience').slice(0, 2).forEach(r => journey.push({ h: t('experience'), t: r.Designation, s: r.Company }));
    const trn = rows('training').filter(r => /training|certificate/i.test(r.Type || '')).slice(0, 3).map(r => r.Title);
    if (trn.length) journey.push({ h: t('training'), t: trn.join(', ') });
    if (journey.length) cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('grad') + esc(t('myJourney')) + '</h3></div><ul class="timeline">' +
      journey.slice(0, 4).map(j => '<li><div class="chip muted" style="margin-bottom:4px">' + esc(j.h) + '</div><h4>' + esc(j.t) + '</h4>' + (j.s ? '<div class="meta">' + esc(j.s) + '</div>' : '') + '</li>').join('') + '</ul></article>');
    const posts = byDateDesc(rows('blog'), 'Date');
    const fp = posts.find(p => String(p.Featured).toLowerCase() === 'yes') || posts[0];
    if (fp && menuFor('blog')) cards.push('<article class="card item reveal shine" data-href="#/blog/' + esc(fp.ID) + '"><div class="thumb">' + (fp['Cover Image'] ? img(fp['Cover Image'], 800, fp.Title) : icon('pen')) + '</div>' +
      '<div class="body"><div class="card-head" style="margin:0"><h3 style="font-size:16px">' + icon('pen') + esc(t('myBlog')) + '</h3><a class="link-more" href="#/blog">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></div>' +
      '<h3>' + esc(fp.Title) + '</h3><div class="meta-row"><span>' + icon('calendar') + esc(fmtDate(fp.Date)) + '</span></div></div></article>');
    const trips = rows('travel');
    if (trips.length && menuFor('travel')) {
      const t0 = trips[0], thumbs = trips.slice(1, 4);
      cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('plane') + esc(t('travel')) + '</h3><a class="link-more" href="#/travel">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></div>' +
        '<div class="trip-mini' + (thumbs.length ? '' : ' one') + '"><a href="#/travel" class="tm-main">' + img(t0['Cover Image'] || photosOf(t0)[0], 800, t0.Place) + '<span>' + icon('pin') + esc(t0.Place) + '</span></a>' +
        (thumbs.length ? '<div class="tm-side">' + thumbs.map(x => '<a href="#/travel">' + img(x['Cover Image'] || photosOf(x)[0], 400, x.Place) + '</a>').join('') + '</div>' : '') + '</div></article>');
    }
    const cardsHtml = '<section class="section"><div class="container"><div class="grid ' + (cards.length >= 3 ? 'home-cards' : 'g2') + '">' + cards.join('') + '</div></div></section>';

    const strip = yes(S['Show Apps Strip']) && menuFor('apps') ? appsStrip() : '';

    const tm = rows('testimonials');
    const testi = tm.length ? '<section class="section"><div class="container"><div class="section-title"><h2>' + esc(t('testimonials')) + '</h2></div>' +
      '<div class="snap" id="tmSnap">' + tm.map(x => '<figure class="card testi shine">' + icon('quote') + '<blockquote>' + esc(x.Quote) + '</blockquote><figcaption>' +
        (x.Photo ? img(x.Photo, 160, x.Name, 'tp') : '<span class="tp ph-sm">' + esc(String(x.Name || '?').charAt(0)) + '</span>') +
        '<span><b>' + esc(x.Name) + '</b><small>' + esc([x.Designation, x.Organization].filter(Boolean).join(', ')) + '</small></span></figcaption></figure>').join('') + '</div>' +
      (tm.length > 1 ? '<div class="snap-nav"><button data-snap="-1" aria-label="Previous">' + icon('left') + '</button><button data-snap="1" aria-label="Next">' + icon('right') + '</button></div>' : '') + '</div></section>' : '';

    const acts = allActivities().slice(0, 3);
    const actHtml = acts.length && menuFor('activities') ? '<section class="section" style="padding-top:0"><div class="container"><div class="section-title"><h2>' + esc(t('latestActivities')) + '</h2></div><div class="grid g3">' +
      acts.map(activityCard).join('') + '</div><p style="text-align:center;margin-top:24px"><a class="btn btn-line" href="#/activities">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></p></div></section>' : '';

    return {
      html: C.homeOrder(S['Home Sections']).filter(o => o.on).map(o => ({ hero, menu: quick, orbit: orbitSection(), moments: momentsStrip(), cards: cardsHtml, apps: strip, social: socialSection(), testimonials: testi, activities: actHtml })[o.k] || '').join(''), after() {
        bindItemLinks(); bindMoments(); runNotes();
        rotate('.ph-slide', 5000); rotate('.bg-slide', 7000);
        const sn = $('#tmSnap');
        $$('[data-snap]').forEach(b => b.onclick = () => sn.scrollBy({ left: (+b.dataset.snap) * sn.clientWidth * .9, behavior: 'smooth' }));
      }
    };
  };

  /* ───────── Hero stage: tall photo, Bangladesh map, big word, flag ───────── */
  // Rough outline of Bangladesh (longitude, latitude), enough for a faint background map
  const BD_OUTLINE = [[88.43,26.63],[88.75,26.3],[89.05,26.38],[89.35,26.0],[89.6,26.22],[89.86,25.95],[89.83,25.3],[90.1,25.2],[90.6,25.18],[91.2,25.2],[91.8,25.17],[92.4,25.02],[92.48,24.85],[92.25,24.45],[92.12,24.17],[91.9,24.15],[91.62,24.1],[91.38,24.1],[91.15,23.65],[91.2,23.15],[91.4,22.95],[91.62,23.15],[91.82,23.55],[92.0,23.7],[92.3,23.72],[92.38,23.25],[92.58,22.0],[92.42,21.45],[92.3,20.75],[92.05,21.2],[91.92,21.75],[91.84,22.3],[91.6,22.6],[91.4,22.78],[91.0,22.62],[90.62,22.05],[90.2,21.85],[89.6,21.75],[89.08,21.62],[89.05,22.2],[88.95,22.9],[88.75,23.25],[88.6,23.65],[88.75,24.2],[88.35,24.38],[88.05,24.6],[88.15,24.85],[88.45,25.2],[88.9,25.2],[88.98,25.35],[88.6,25.5],[88.1,25.8],[88.2,26.2],[88.43,26.63]];
  const DEFAULT_PLACES = 'Joydebpur | 24.00 | 90.42\nGazipur Chowrasta | 23.99 | 90.38\nBoard Bazar | 23.95 | 90.38\nTongi | 23.89 | 90.40\nPubail | 23.93 | 90.47\nUttara | 23.87 | 90.39\nNotun Bazar / Vatara | 23.80 | 90.42\nBanasree | 23.76 | 90.43\nMalibagh | 23.75 | 90.41\nMoghbazar | 23.75 | 90.40\nMohammadpur | 23.76 | 90.36\nAminbazar | 23.79 | 90.32\nSreenagar | 23.54 | 90.29\nNawabganj | 23.67 | 90.15\nJoypara / Dohar | 23.58 | 90.12\nRamganj | 23.10 | 90.86\nSonaimuri | 22.99 | 91.09\nChowmuhani | 22.94 | 91.10\nMaijdee (Noakhali) | 22.87 | 91.10\nHathazari / Chittagong University | 22.47 | 91.78\nChittagong City | 22.35 | 91.82';
  function mapPlaces() {
    return String(S['Map Places'] || DEFAULT_PLACES).split(/\n+/).map(l => l.split('|').map(x => x.trim()))
      .filter(a => a.length >= 3 && !isNaN(parseFloat(a[1])) && !isNaN(parseFloat(a[2]))).map(a => ({ n: a[0], lat: parseFloat(a[1]), lon: parseFloat(a[2]) }));
  }
  const mapXY = (lon, lat) => [+((lon - 88) * 96).toFixed(1), +((26.7 - lat) * 105).toFixed(1)];
  function inPoly(x, y, f) {
    let ins = false;
    for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
      const xi = f[i], yi = f[i + 1], xj = f[j], yj = f[j + 1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  }
  function bdMap(filled) {
    const shapes = window.BD_SHAPES && window.BD_SHAPES.length ? window.BD_SHAPES.map(s => s[1]) : [BD_OUTLINE.map(p => mapXY(p[0], p[1])).flat()];
    const pl = mapPlaces().map(p => Object.assign(p, { xy: mapXY(p.lon, p.lat) }));
    const toD = (f) => 'M' + f.join(' ').replace(/^(\S+ \S+)/, '$1L') + 'Z';
    const all = shapes.map(toD).join('');
    // the upazila under each worked place lights up (or the closest one if the point sits in a gap)
    const lit = new Set();
    pl.forEach(p => {
      let k = shapes.findIndex(f => inPoly(p.xy[0], p.xy[1], f));
      if (k < 0) { let best = 1e9; shapes.forEach((f, i) => { for (let j = 0; j < f.length; j += 2) { const d = (f[j] - p.xy[0]) ** 2 + (f[j + 1] - p.xy[1]) ** 2; if (d < best) { best = d; k = i; } } }); if (best > 100) k = -1; }
      if (k > -1) lit.add(k);
    });
    const worked = Array.from(lit).map(i => toD(shapes[i])).join('');
    return '<svg class="bd-map' + (filled ? ' filled' : '') + '" viewBox="-12 -12 474 666" aria-hidden="true"><defs>' +
      '<radialGradient id="pg"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="landG" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#1d4fb8"/><stop offset=".5" stop-color="#0f2f74"/><stop offset="1" stop-color="#0a1f52"/></linearGradient>' +
      '<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#ffe9a3" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="bdClip"><path d="' + all + '"/></clipPath>' +
      '<filter id="bdGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
      '<path class="bd-halo" d="' + all + '"/>' +
      '<path class="bd-edge" d="' + all + '"/>' +
      '<path class="bd-fill" d="' + all + '"/>' +
      (worked ? '<path class="bd-worked" d="' + worked + '"/>' : '') +
      '<g clip-path="url(#bdClip)"><rect class="bd-sweep" x="-200" y="-12" width="200" height="666" fill="url(#shine)"/></g>' +
      pl.map((p, i) => '<g class="bd-pl" style="--d:' + ((i * 0.37) % 3).toFixed(2) + 's"><circle class="halo" cx="' + p.xy[0] + '" cy="' + p.xy[1] + '" r="14" fill="url(#pg)"/><circle class="dot" cx="' + p.xy[0] + '" cy="' + p.xy[1] + '" r="3.4"/><title>' + esc(p.n) + '</title></g>').join('') +
      (filled ? mapLabels() : '') + '</svg>';
  }
  // names of the areas I worked in, in gold tags at the side of the map (Admin → Design & Settings → Map Labels)
  const DEFAULT_LABELS = 'Gazipur · Tongi | 24.00 | 90.42\nDhaka City | 23.77 | 90.40\nDohar Territory | 23.60 | 90.17\nLakshmipur · Noakhali | 22.97 | 91.00\nChattogram | 22.40 | 91.80';
  function mapLabels() {
    const L = String(S['Map Labels'] == null || S['Map Labels'] === '' ? DEFAULT_LABELS : S['Map Labels']).split(/\n+/).map(l => l.split('|').map(x => x.trim()))
      .filter(a => a.length >= 3 && a[0] && !isNaN(parseFloat(a[1])) && !isNaN(parseFloat(a[2])))
      .map(a => ({ n: a[0], xy: mapXY(parseFloat(a[2]), parseFloat(a[1])) })).sort((a, b) => a.xy[1] - b.xy[1]);
    let lastY = -99;
    return '<g class="bd-labels">' + L.map((l, i) => {
      const w = Math.round(l.n.length * 7.4 + 18), x = Math.min(462 - w, Math.max(300, l.xy[0] + 22));
      const y = Math.max(l.xy[1], lastY + 30); lastY = y;
      return '<g class="bd-lab" style="--d:' + (0.4 + i * 0.25).toFixed(2) + 's"><path d="M' + l.xy[0] + ',' + l.xy[1] + 'L' + (x - 6) + ',' + y + 'H' + x + '"/><circle cx="' + l.xy[0] + '" cy="' + l.xy[1] + '" r="4.5"/>' +
        '<rect x="' + x + '" y="' + (y - 12) + '" width="' + w + '" height="24" rx="12"/><text x="' + (x + w / 2) + '" y="' + (y + 4.5) + '">' + esc(l.n) + '</text></g>';
    }).join('') + '</g>';
  }
  // "Bangladesh", a thin gold line and small gold logos of the companies I worked for
  function mapHead() {
    const word = S['Hero Big Word'] == null || S['Hero Big Word'] === '' ? 'Bangladesh' : S['Hero Big Word'];
    const cos = []; C.sortRows(rows('experience'), 'Start Date').forEach(e => { if (e.Company && !cos.some(c => c.Company === e.Company)) cos.push(e); });
    // each company as a small gold badge: its own logo (uploaded in Admin → Experience) turned gold, otherwise its name in gold letters
    const logos = yes(S['Show Company Logos']) ? cos.map(e => {
      const nm = String(e.Company).replace(/\s*[(–].*$/, '').replace(/\b(Limited|Ltd\.?|Factory|Group of Industries|Food & Beverage|Beverages)\b/gi, '').replace(/\s+/g, ' ').trim();
      const w = nm.split(' ');
      const short = String(e['Short Name'] || (/^city$/i.test(w[0]) ? w.slice(0, 2).join(' ') : w[0]));
      const pre = /assets\/logos\//.test(e['Company Logo'] || '');
      return '<span class="mh-logo' + (e['Company Logo'] ? (pre ? ' pre' : ' has-img') : '') + '" title="' + esc(e.Company) + '">' +
        (e['Company Logo'] ? img(e['Company Logo'], 240, short) : '<b>' + esc(short) + '</b>') + '</span>';
    }).join('') : '';
    if (!word && !logos) return '';
    return '<div class="map-head">' + (word ? '<div class="mh-title">' + esc(word) + '</div>' : '') + '<i class="mh-line"></i>' + (logos ? '<div class="mh-logos">' + logos + '</div>' : '') + '</div>';
  }
  const FLAG = '<svg viewBox="0 0 50 30" aria-hidden="true"><rect width="50" height="30" fill="#006a4e"/><circle cx="22.5" cy="15" r="9" fill="#f42a41"/></svg>';
  // flag on a pole at chest height, hoisted up and waving (never down near the feet)
  function flagHtml() { return yes(S['Show Flag']) ? '<div class="bd-flag" title="Bangladesh"><span class="pole"><i></i></span><span class="cloth">' + FLAG + '</span></div>' : ''; }
  function heroStage(photos) {
    const word = S['Hero Big Word'] == null || S['Hero Big Word'] === '' ? 'SALES' : S['Hero Big Word'];
    const cut = S['Hero Cutout'];
    if (cut) return '<div class="hero-figure stage in-map">' + mapHead() +
      bdMap(true) +
      img(cut, 760, P['Full Name'], 'cutout', ' fetchpriority="high"') + flagHtml() +
      '<div class="map-legend"><i></i>' + esc(LANG === 'bn' ? 'যেসব এলাকায় কাজ করেছি' : 'Areas I have worked in') + '</div>' +
      '</div>';
    return '<div class="hero-figure stage">' +
      (yes(S['Show Map']) ? bdMap() : '') +
      (word ? '<div class="big-word" aria-hidden="true">' + esc(word) + '</div>' : '') +
      '<div class="tall-photo">' + photos.map((p, i) => img(p, 1000, P['Full Name'], 'ph-slide' + (i ? '' : ' on'), i ? '' : ' fetchpriority="high"')).join('') + '<i class="tp-shine"></i></div>' +
      flagHtml() +
      '</div>';
  }

  /* ───────── Second photo with three cards moving around it ───────── */
  const DEFAULT_ORBIT = 'Sales Leader | Driving growth with my team\nTerritory Management | Markets, routes and distributors\nDigital Tools | Apps I build for smarter work';
  const ORBIT_ICONS = ['trend', 'pin', 'apps', 'star', 'users', 'award'];
  function orbitSection() {
    const ph = S['Orbit Photo'] || P['About Photo'] || P['Profile Photo'];
    const cards = String(S['Orbit Cards'] || DEFAULT_ORBIT).split(/\n+/).map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).slice(0, 6);
    if (!ph && !cards.length) return '';
    const n = cards.length || 1;
    return '<section class="section orbit-sec"><div class="container"><div class="section-title"><h2>' + esc(S['Orbit Title'] || (LANG === 'bn' ? 'যা নিয়ে আমি কাজ করি' : 'What I Do Best')) + '</h2></div>' +
      '<div class="orbit" style="--n:' + n + '"><div class="orbit-glow"></div><div class="orbit-track"></div>' +
      '<div class="orbit-photo">' + photoOrInitials(ph, 700) + '</div>' +
      '<div class="orbit-ring">' + cards.map((c, i) => '<div class="oc" style="--a:' + (360 / n * i) + 'deg"><div class="oc-spin"><div class="oc-card">' +
        icon(ORBIT_ICONS[i % ORBIT_ICONS.length]) + '<b>' + esc(c[0]) + '</b>' + (c[1] ? '<small>' + esc(c[1]) + '</small>' : '') + '</div></div></div>').join('') + '</div></div>' +
      '<div class="orbit-list">' + cards.map((c, i) => '<div class="ol-item">' + icon(ORBIT_ICONS[i % ORBIT_ICONS.length]) + '<span><b>' + esc(c[0]) + '</b>' + (c[1] ? '<small>' + esc(c[1]) + '</small>' : '') + '</span></div>').join('') + '</div>' +
      '</div></section>';
  }

  /* ───────── Moving strip of gallery moments ───────── */
  const isSpecial = (g) => String(g.Special || '').toLowerCase() === 'yes';
  function specialFirst(arr) { return arr.filter(isSpecial).concat(arr.filter(g => !isSpecial(g))); }
  let MOMENTS = [];
  function momentsStrip() {
    if (!yes(S['Show Moments Strip']) || !menuFor('gallery')) return '';
    // only ★ special photos move here; all photos are inside the Gallery
    let g = C.sortRows(rows('gallery').filter(x => x.Image && isSpecial(x)), 'Date').slice(0, 24);
    if (!g.length) return '';
    MOMENTS = g;
    while (g.length < 6) g = g.concat(MOMENTS);
    const one = g.map((x, i) => '<button class="mo' + (isSpecial(x) ? ' special' : '') + '" data-mo="' + (i % MOMENTS.length) + '" aria-label="' + esc(x.Title || 'Photo') + '">' + img(x.Image, 500, x.Title) + (isSpecial(x) ? '<span class="sp-badge">' + icon('star') + '</span>' : '') + '</button>').join('');
    return '<section class="moments"><div class="container strip-head"><h3>' + icon('image') + ' ' + esc(LANG === 'bn' ? 'মুহূর্তগুলো' : 'Moments') + '</h3><a class="link-more" href="#/gallery">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></div>' +
      '<div class="marquee mo-marquee" style="--n:' + g.length + '"><div class="mq-track">' + one + one + '</div></div></section>';
  }
  function bindMoments() {
    $$('[data-mo]').forEach(b => b.onclick = () => lightbox(MOMENTS.map(g => ({ src: imgUrl(g.Image, 2000), fb: imgFallback(g.Image, 2000), cap: [g.Title, g.Caption, g.Location].filter(Boolean).join(' — ') })), +b.dataset.mo));
  }


  /* ───────── Moving notes under the name (one after another, from alternate sides) ───────── */
  function noteList() {
    const n = String(S['Hero Notes'] || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
    return n.length ? n : (P['Hero Tagline'] ? [P['Hero Tagline']] : []);
  }
  function heroNotes() {
    if (!yes(S['Show Hero Notes'])) return P['Hero Tagline'] ? '<div class="hero-quote">' + icon('quote') + '<span>' + esc(P['Hero Tagline']) + '</span></div>' : '';
    const n = noteList(); if (!n.length) return '';
    return '<div class="hero-notes" aria-live="polite">' + icon('quote') + '<div class="hn-stage">' +
      n.map((x, i) => '<p class="hn c' + (i % 6) + (i ? '' : ' on') + '">' + esc(x) + '</p>').join('') + '</div></div>';
  }
  function runNotes() {
    const els = $$('.hero-notes .hn'); if (els.length < 2) return;
    let i = 0, t = 0;
    const stay = (el) => Math.min(9000, Math.max(4000, el.textContent.length * 75));
    els.forEach((el, k) => el.classList.toggle('from-right', k % 2 === 1));
    let wait = stay(els[0]);
    rotTimers.push(setInterval(() => {
      t += 250; if (t < wait) return;
      t = 0;
      const cur = els[i]; cur.classList.remove('on'); cur.classList.add('out');
      setTimeout(() => cur.classList.remove('out'), 900);
      i = (i + 1) % els.length;
      els[i].classList.add('on'); wait = stay(els[i]) + 900;
    }, 250));
  }
  /* ───────── Social media row ───────── */
  function socialSection() {
    // every platform shows and moves; ones without a link yet are shown but not clickable
    const brandCls = (p) => { p = String(p || '').toLowerCase(); const k = ['whatsapp', 'messenger', 'facebook', 'youtube', 'instagram', 'linkedin', 'tiktok', 'telegram', 'viber', 'snapchat', 'imo', 'threads', 'pinterest', 'twitter'].find(x => p.includes(x)); return k || (p === 'x' ? 'twitter' : 'web'); };
    const items = rows('social').filter(r => r.Platform).map(r => ({ name: r.Platform, href: r.URL ? C.socialHref(r.Platform, r.URL) : '', ic: C.socialIcon(r.Platform), cls: brandCls(r.Platform) }));
    if (P.WhatsApp && !items.some(x => x.cls === 'whatsapp' && x.href)) items.unshift({ name: 'WhatsApp', href: C.socialHref('whatsapp', P.WhatsApp), ic: C.socialIcon('whatsapp'), cls: 'whatsapp' });
    if (P.Email) items.push({ name: 'Email', href: 'mailto:' + P.Email, ic: icon('mail'), cls: 'email' });
    if (P.Phone) items.push({ name: LANG === 'bn' ? 'কল করুন' : 'Call', href: 'tel:' + String(P.Phone).replace(/[^\d+]/g, ''), ic: icon('phone'), cls: 'phone' });
    if (!items.length) return '';
    let list_ = items.slice(); while (list_.length < 8) list_ = list_.concat(items);
    const one = list_.map(x => x.href ? '<a class="so-pill so-' + esc(x.cls) + '" href="' + esc(x.href) + '"' + (/^https?:/.test(x.href) ? ' target="_blank" rel="noopener me"' : '') + '>' + x.ic + '<span>' + esc(x.name) + '</span></a>'
      : '<span class="so-pill so-' + esc(x.cls) + ' soon" title="' + esc(LANG === 'bn' ? 'শীঘ্রই' : 'Coming soon') + '">' + x.ic + '<span>' + esc(x.name) + '</span></span>').join('');
    return '<section class="social-strip"><div class="container strip-head"><h3>' + icon('globe') + ' ' + esc(LANG === 'bn' ? 'আমার সাথে যুক্ত থাকুন' : 'Connect with me') + '</h3></div>' +
      '<div class="marquee so-marquee" style="--n:' + list_.length + '"><div class="mq-track">' + one + one + '</div></div></section>';
  }

  /* ───────── Logos (own logo, or the icon of the organisation's website) ───────── */
  function hostOf(u) { const m = String(u || '').trim().match(/^(?:https?:\/\/)?([^\/\s?#]+)/i); return m ? m[1].replace(/^www\./, '') : ''; }
  function logoHtml(logo, site, name) {
    const letter = esc(String(name || '?').replace(/^(the|govt\.?|government)\s+/i, '').trim().charAt(0).toUpperCase());
    if (logo) return '<span class="org-logo">' + img(logo, 240, name) + '</span>';
    const h = hostOf(site);
    return '<span class="org-logo"><b>' + letter + '</b>' + (h ? '<img src="https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=128" alt="" loading="lazy" data-hide="1" onload="if(this.naturalWidth<=16)this.style.display=\'none\'">' : '') + '</span>';
  }
  function photoTicker() {
    if (!yes(S['Show Photo Ticker'], 'No') || !S['Photo Ticker Text']) return '';
    const parts = String(S['Photo Ticker Text']).split(/\s*✦\s*|\n+/).map(x => x.trim()).filter(Boolean);
    const one = parts.map(x => '<span>' + esc(x) + '</span><i>✦</i>').join('');
    return '<div class="ph-ticker" aria-label="' + esc(parts.join('. ')) + '"><div class="pt-track">' + one + one + '</div></div>';
  }
  let rotTimers = [];
  function rotate(sel, ms) {
    const els = $$(sel); if (els.length < 2) return;
    let i = 0;
    rotTimers.push(setInterval(() => { els[i].classList.remove('on'); i = (i + 1) % els.length; els[i].classList.add('on'); }, ms));
  }

  pages.about = function () {
    const facts = [
      ['user', t('name'), P['Full Name']], ['briefcase', t('designation'), P.Designation], ['building', t('company'), P.Company],
      ['pin', t('territory'), P.Territory], ['globe', t('location'), P.Location], ['mail', t('email'), P.Email], ['phone', t('phone'), P.Phone]
    ].filter(f => f[2]);
    const skills = rows('training').filter(r => /skill/i.test(r.Type || '')).slice(0, 6);
    const block = (tt, i, v) => v ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon(i) + esc(tt) + '</h3></div><div class="prose">' + md(v) + '</div></article>' : '';
    const html = banner('about', 'About Me', '') +
      '<section class="section"><div class="container"><div class="about-grid">' +
      '<div class="about-photo reveal">' + photoOrInitials(P['About Photo'] || P['Profile Photo'], 900) + '</div>' +
      '<div class="reveal"><h2>Hello! I\'m ' + nameHtml() + '</h2>' +
      (P['About Me'] ? '<div class="prose">' + md(P['About Me']) + '</div>' : (P['Short Intro'] ? '<p>' + esc(P['Short Intro']) + '</p>' : '')) +
      (facts.length ? '<ul class="facts">' + facts.map(f => '<li>' + icon(f[0]) + '<div><b>' + esc(f[1]) + '</b>' + esc(f[2]) + '</div></li>').join('') + '</ul>' : '') +
      '<div class="hero-actions">' + cvLink() + '<a class="btn btn-line" href="#/contact">' + icon('send') + ' ' + esc(t('contactMe')) + '</a><button class="btn btn-line" data-share>' + icon('share') + ' ' + esc(t('shareProfile')) + '</button></div>' +
      (P['Signature Text'] ? '<div class="signature" style="margin-top:18px">' + esc(P['Signature Text']) + '</div>' : '') +
      '</div></div></div></section>' +
      ((P['Goals & Future Plans'] || P['Thoughts & Interests'] || skills.length) ? '<section class="section" style="padding-top:0"><div class="container"><div class="grid g2">' +
        block(t('goals'), 'rocket', P['Goals & Future Plans']) + block(t('interests'), 'sparkle', P['Thoughts & Interests']) +
        (skills.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('award') + esc(t('skills')) + '</h3><a class="link-more" href="#/training">' + esc(t('viewAll')) + ' ' + icon('arrow') + '</a></div>' + skills.map(skillBar).join('') + '</article>' : '') +
        '</div></div></section>' : '');
    return { html };
  };

  pages.education = function () {
    const r = rows('education');
    const html = banner('education', 'Education', '') + '<section class="section"><div class="container" style="max-width:900px">' + lockBar(['education']) +
      (r.length ? '<ul class="edu-list">' + r.map((e, i) =>
        '<li class="reveal" style="--i:' + i + '"><article class="card edu-card shine">' + logoHtml(e.Logo, e.Website, e.Institution || e['Board / University'] || e.Degree) + '<div class="edu-body"><div class="meta-row" style="margin-bottom:6px">' +
        (e['Start Year'] || e['Passing Year'] ? '<span class="chip">' + icon('calendar') + esc([e['Start Year'], e['Passing Year']].filter(Boolean).join(' – ')) + '</span>' : '') +
        (e.Result ? '<span class="chip muted">' + esc(e.Result) + '</span>' : '') + (String(e.Status).toLowerCase() === 'protected' ? '<span class="chip muted">' + icon('lock') + '</span>' : '') + '</div>' +
        '<h3 style="margin:0 0 4px;font-size:20px">' + esc(e.Degree) + (e['Group / Major'] ? ' <span style="font-weight:500;color:var(--muted);font-size:16px">— ' + esc(e['Group / Major']) + '</span>' : '') + '</h3>' +
        '<div class="meta">' + esc([e.Institution, e['Board / University']].filter(Boolean).join(' · ')) + '</div>' +
        (e.Description ? '<p style="margin:10px 0 0">' + esc(e.Description) + '</p>' : '') +
        (e.Certificate ? '<p style="margin:12px 0 0"><a class="link-more" href="' + esc(C.fileUrl(e.Certificate)) + '" target="_blank" rel="noopener">' + icon('file') + 'Certificate</a></p>' : '') +
        '</div></article></li>').join('') + '</ul>' : empty('grad', mLabel(menuFor('education')) || 'Education')) + '</div></section>';
    return { html };
  };

  pages.experience = function (id) {
    if (id) return companyPage(id);
    const r = rows('experience');
    const html = banner('experience', 'Experience', '') + '<section class="section"><div class="container" style="max-width:960px">' + lockBar(['experience']) +
      (r.length ? '<ol class="stairs" style="--n:' + r.length + '">' + r.map((e, i) => {
        const resp = lines(e.Responsibilities).slice(0, 4);
        const showY = yes(S['Show Experience Years'], 'No');
        const cur = String(e['Current Job']).toLowerCase() === 'yes';
        return '<li class="step reveal" style="--i:' + i + '"><span class="step-no">' + (r.length - i) + '</span><article class="card step-card shine' + (cur ? ' current' : '') + '"><div class="exp-row">' +
          logoHtml(e['Company Logo'], e['Company Website'], e.Company) +
          '<div style="flex:1;min-width:0"><div class="meta-row" style="margin-bottom:6px">' +
          (showY && dateRange(e['Start Date'], e['End Date'], e['Current Job']) ? '<span class="chip">' + icon('calendar') + esc(dateRange(e['Start Date'], e['End Date'], e['Current Job'])) + '</span>' : '') +
          (showY && duration(e['Start Date'], e['End Date'], e['Current Job']) ? '<span class="chip muted">' + esc(duration(e['Start Date'], e['End Date'], e['Current Job'])) + '</span>' : '') +
          (cur ? '<span class="chip">' + icon('star') + esc(t('current')) + '</span>' : '') + '</div>' +
          '<h3 style="margin:0 0 2px;font-size:20px">' + esc(e.Designation) + '</h3>' +
          '<div class="meta" style="color:var(--muted)">' + esc([e.Company, e.Department, e.Location].filter(Boolean).join(' · ')) + '</div>' +
          (resp.length ? '<ul class="bullets">' + resp.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
          '<p style="margin:14px 0 0"><a class="btn btn-gold btn-sm" href="#/experience/' + esc(e.ID) + '">' + icon('building') + ' ' + esc(t('details')) + ' ' + icon('arrow') + '</a></p>' +
          '</div></div></article><i class="tread"></i></li>';
      }).join('') + '</ol>' : empty('briefcase', mLabel(menuFor('experience')))) + '</div></section>';
    return { html };
  };

  function companyPage(id) {
    const e = rows('experience').find(x => String(x.ID) === String(id));
    if (!e) return pages._404();
    const co = e.Company;
    const resp = lines(e.Responsibilities), ach = lines(e.Achievements);
    const coAch = rows('career').filter(x => sameCo(x.Company, co));
    const prods = rows('products').filter(x => sameCo(x.Company, co));
    const moments = allActivities().filter(a => sameCo(a.Company, co));
    const vids = rows('videos').filter(v => sameCo(v.Company, co));
    const pla = String(e['Price List Access'] || 'Public').toLowerCase();
    const offers = e['Offers & News'];
    let price = '';
    if (pla !== 'hidden') {
      if (e['Price List']) price = '<a class="btn btn-gold" target="_blank" rel="noopener" href="' + esc(C.fileUrl(e['Price List'])) + '">' + icon('file') + ' ' + esc(t('priceList')) + '</a>';
      else if (e['Price List Locked']) price = '<button class="btn btn-line" data-unlock>' + icon('lock') + ' ' + esc(t('priceList')) + '</button>';
    }
    const html = '<section class="co-hero">' + (e['Company Cover'] ? img(e['Company Cover'], 1920, co, 'co-cover') : '') + '<div class="container"><div class="crumbs"><a href="#/">' + esc(t('home')) + '</a> / <a href="#/experience">' + esc(mLabel(menuFor('experience')) || 'Experience') + '</a></div>' +
      '<div class="co-head">' + '<div class="co-logo-big">' + logoHtml(e['Company Logo'], e['Company Website'], co) + '</div>' +
      '<div><h1>' + esc(co) + '</h1><p>' + esc(e.Designation) + (dateRange(e['Start Date'], e['End Date'], e['Current Job']) ? ' · ' + esc(dateRange(e['Start Date'], e['End Date'], e['Current Job'])) : '') + '</p>' +
      '<div class="hero-actions">' + (e['Company Website'] ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(C.socialHref('website', e['Company Website'])) + '">' + icon('globe') + ' ' + esc(t('companyWebsite')) + '</a>' : '') + price + '</div></div></div></div></section>' +
      '<section class="section"><div class="container">' +
      '<div class="grid g2">' +
      (e['Company About'] ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('building') + esc(co) + '</h3></div><div class="prose">' + md(e['Company About']) + '</div></article>' : '') +
      (resp.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('briefcase') + esc(t('responsibilities')) + '</h3></div><ul class="bullets">' + resp.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></article>' : '') +
      (ach.length || coAch.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('trophy') + esc(t('achievements')) + '</h3></div><ul class="bullets">' + ach.map(x => '<li>' + esc(x) + '</li>').join('') +
        coAch.map(x => '<li><b>' + esc(x.Title) + '</b>' + (x.Date ? ' <small style="color:var(--muted)">(' + esc(fmtDate(x.Date)) + ')</small>' : '') + (x.Description ? '<br><span style="color:var(--muted)">' + esc(plain(x.Description, 160)) + '</span>' : '') + '</li>').join('') + '</ul></article>' : '') +
      (offers ? '<article class="card card-pad reveal offer"><div class="card-head"><h3>' + icon('bell') + esc(t('offers')) + '</h3></div><div class="prose">' + md(offers) + '</div></article>' : '') +
      '</div>' +
      (prods.length ? '<div class="section-title" style="margin-top:44px"><h2>' + esc(t('products')) + '</h2></div><div class="prod-grid">' + prods.map(p =>
        '<article class="card prod shine reveal">' + (p.Image ? '<div class="pimg">' + img(p.Image, 500, p.Product) + '</div>' : '<div class="pimg">' + icon('box') + '</div>') +
        '<div class="pb"><b>' + esc(p.Product) + '</b>' + (p.Category ? '<small>' + esc(p.Category) + '</small>' : '') + (p.Price ? '<span class="price">' + esc(p.Price) + '</span>' : '') +
        (p.Description ? '<p>' + esc(plain(p.Description, 110)) + '</p>' : '') + '</div></article>').join('') + '</div>' : '') +
      (moments.length || vids.length ? '<div class="section-title" style="margin-top:44px"><h2>' + esc(t('moments')) + '</h2></div><div class="grid g3">' + moments.map(activityCard).join('') + vids.map(videoCard).join('') + '</div>' : '') +
      '</div></section>';
    return { html, title: co, after: () => { bindItemLinks(); bindVideos(vids); } };
  }

  function skillBar(s) {
    const lvl = Math.max(0, Math.min(100, parseFloat(s['Skill Level']) || 0));
    return '<div class="skill"><div class="skill-top"><span>' + esc(s.Title) + '</span>' + (lvl ? '<span class="gold">' + lvl + '%</span>' : '') + '</div>' +
      (lvl ? '<div class="bar"><i data-w="' + lvl + '"></i></div>' : '') + (s.Description ? '<small style="color:var(--muted)">' + esc(s.Description) + '</small>' : '') + '</div>';
  }

  pages.training = function () {
    const r = rows('training');
    const pro = r.filter(x => /professional/i.test(x.Type || '')), per = r.filter(x => /personal/i.test(x.Type || ''));
    const other = r.filter(x => !pro.includes(x) && !per.includes(x));
    const trCards = other.map(certCard).join('');
    const html = banner('training', 'Training & Skills', '') + '<section class="section"><div class="container">' + lockBar(['training']) +
      (!r.length ? empty('award', mLabel(menuFor('training'))) : '') +
      (pro.length || per.length ? '<div class="grid g2" style="margin-bottom:40px">' +
        (pro.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('briefcase') + esc(t('proSkills')) + '</h3></div>' + pro.map(skillBar).join('') + '</article>' : '') +
        (per.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('heart') + esc(t('perSkills')) + '</h3></div>' + per.map(skillBar).join('') + '</article>' : '') + '</div>' : '') +
      (trCards ? '<div class="section-title"><h2>' + esc(t('trainCert')) + '</h2></div><div class="grid g3">' + trCards + '</div>' : '') + '</div></section>';
    return { html };
  };
  function certCard(x) {
    const isImg = /\.(jpe?g|png|webp)|lh3|thumbnail/i.test(x.Certificate || '') || (x.Certificate && !/pdf/i.test(x.Certificate));
    return '<article class="card card-pad reveal shine' + (/award/i.test(x.Type || '') ? ' award' : '') + '"><div class="meta-row" style="margin-bottom:8px"><span class="chip">' + (/award/i.test(x.Type || '') ? icon('trophy') : '') + esc(x.Type || 'Training') + '</span>' +
      (x.Date ? '<span>' + icon('calendar') + esc(fmtDate(x.Date)) + '</span>' : '') + (x.Duration ? '<span>' + icon('clock') + esc(x.Duration) + '</span>' : '') + (String(x.Status).toLowerCase() === 'protected' ? '<span>' + icon('lock') + '</span>' : '') + '</div>' +
      '<h3 style="font-size:18px;margin:0 0 4px">' + esc(x.Title) + '</h3>' + (x.Organization ? '<div style="color:var(--muted)">' + icon('building') + ' ' + esc(x.Organization) + '</div>' : '') +
      (x.Description ? '<p style="margin:10px 0 0;font-size:15px">' + esc(x.Description) + '</p>' : '') +
      (x.Certificate ? (isImg ? '<button class="cert-thumb" data-cert="' + esc(x.Certificate) + '">' + img(x.Certificate, 600, x.Title) + '</button>' : '') +
        '<p style="margin:12px 0 0"><a class="link-more" href="' + esc(C.fileUrl(x.Certificate)) + '" target="_blank" rel="noopener">' + icon('file') + 'Certificate</a></p>' : '') + '</article>';
  }

  pages.achievements = function () {
    const items = [];
    rows('career').filter(x => /achievement|award/i.test(x.Category || '')).forEach(x => items.push({ d: x.Date, ic: 'trophy', type: x.Category, title: x.Title, sub: x.Company || x.Organization, text: x.Description, image: x.Image }));
    rows('training').filter(x => /certificate|award|training/i.test(x.Type || '')).forEach(x => items.push({ d: x.Date, ic: /award/i.test(x.Type) ? 'trophy' : 'award', type: x.Type, title: x.Title, sub: x.Organization, text: x.Description, file: x.Certificate }));
    rows('experience').forEach(e => lines(e.Achievements).forEach(a => items.push({ d: e['End Date'] || e['Start Date'], ic: 'star', type: e.Company, title: a, sub: e.Designation, link: '#/experience/' + e.ID })));
    rows('sales').filter(x => x.Result).forEach(x => items.push({ d: x.Date, ic: 'trend', type: x['Activity Type'] || 'Sales', title: x.Result, sub: x.Title }));
    items.sort((a, b) => { const da = C.parseDate(a.d), db = C.parseDate(b.d); return (db ? db.getTime() : 0) - (da ? da.getTime() : 0); });
    const groups = {};
    items.forEach(i => { const d = C.parseDate(i.d); const y = d ? d.getFullYear() : '—'; (groups[y] = groups[y] || []).push(i); });
    const years = Object.keys(groups).sort((a, b) => (b === '—') - (a === '—') || b - a);
    const html = banner('achievements', 'Achievements', '') + '<section class="section"><div class="container" style="max-width:960px">' + lockBar(['career', 'training']) +
      (items.length ? years.map(y => '<div class="year-block"><div class="year-tag">' + esc(y) + '</div><ul class="timeline">' + groups[y].map(i =>
        '<li class="reveal"><article class="card tl-card shine ach"><div class="ach-ic">' + icon(i.ic) + '</div><div style="flex:1;min-width:0"><div class="meta-row"><span class="chip">' + esc(i.type || '') + '</span>' + (i.d ? '<span>' + icon('calendar') + esc(fmtDate(i.d)) + '</span>' : '') + '</div>' +
        '<h3>' + (i.link ? '<a href="' + i.link + '">' + esc(i.title) + '</a>' : esc(i.title)) + '</h3>' + (i.sub ? '<div class="meta">' + esc(i.sub) + '</div>' : '') +
        (i.text ? '<p>' + esc(plain(i.text, 220)) + '</p>' : '') + (i.file ? '<a class="link-more" target="_blank" rel="noopener" href="' + esc(C.fileUrl(i.file)) + '">' + icon('file') + 'Certificate</a>' : '') +
        '</div>' + (i.image ? '<div class="ach-img">' + img(i.image, 300, i.title) + '</div>' : '') + '</article></li>').join('') + '</ul></div>').join('')
        : empty('trophy', mLabel(menuFor('achievements')))) + '</div></section>';
    return { html };
  };

  pages.career = function () {
    const r = rows('career');
    const cats = [...new Set(r.map(x => x.Category || 'Career'))];
    const html = banner('career', 'Career', '') + '<section class="section"><div class="container">' + lockBar(['career']) +
      (r.length ? cats.map(c => '<div class="section-title" style="text-align:left;margin-bottom:20px"><h2 style="font-size:24px">' + esc(c) + '</h2></div><div class="grid g2" style="margin-bottom:36px">' +
        r.filter(x => (x.Category || 'Career') === c).map(x => '<article class="card reveal shine" style="overflow:hidden">' + (x.Image ? img(x.Image, 900, x.Title, 'wide-img') : '') +
          '<div class="card-pad"><div class="meta-row" style="margin-bottom:6px">' + (x.Date ? '<span>' + icon('calendar') + esc(fmtDate(x.Date)) + '</span>' : '') + ((x.Company || x.Organization) ? '<span>' + icon('building') + esc(x.Company || x.Organization) + '</span>' : '') + '</div>' +
          '<h3 style="font-size:19px">' + esc(x.Title) + '</h3><div class="prose" style="font-size:15.5px">' + md(x.Description) + '</div></div></article>').join('') + '</div>').join('')
        : empty('rocket', mLabel(menuFor('career')))) + '</div></section>';
    return { html };
  };

  /* Blog */
  const state = { blogCat: 'All', blogQ: '', album: 'All', year: 'All', galQ: '', travelQ: '', actTab: 'all', actType: 'All', actCo: 'All', actQ: '', appCat: 'All', appQ: '', vidCat: 'All' };
  pages.blog = function (id) {
    const all = byDateDesc(rows('blog'), 'Date');
    if (id) return blogPost(all, id);
    const cats = ['All', ...new Set(all.map(p => p.Category).filter(Boolean))];
    const html = banner('blog', 'Blog', '') + '<section class="section"><div class="container">' + lockBar(['blog']) +
      (all.length ? '<div class="toolbar"><label class="search">' + icon('search') + '<input id="blogQ" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.blogQ) + '"></label>' +
        (cats.length > 2 ? '<div class="filters" id="blogCats">' + cats.map(c => '<button data-v="' + esc(c) + '" class="' + (c === state.blogCat ? 'on' : '') + '">' + esc(c === 'All' ? t('all') : c) + '</button>').join('') + '</div>' : '') + '</div><div class="grid g3" id="blogList"></div>'
        : empty('pen', mLabel(menuFor('blog')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.blogQ.toLowerCase();
          const f = all.filter(p => (state.blogCat === 'All' || p.Category === state.blogCat) && (!q || (p.Title + ' ' + p.Excerpt + ' ' + p.Content + ' ' + p.Tags).toLowerCase().includes(q)));
          $('#blogList').innerHTML = f.length ? f.map(blogCard).join('') : '<div style="grid-column:1/-1">' + empty('search', t('nothingFound'), ' ') + '</div>';
          bindItemLinks(); revealNow();
        };
        $('#blogQ').addEventListener('input', e => { state.blogQ = e.target.value; draw(); });
        const fc = $('#blogCats'); if (fc) fc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.blogCat = b.dataset.v; $$('button', fc).forEach(x => x.classList.toggle('on', x === b)); draw(); });
        draw();
      }
    };
  };
  function blogCard(p) {
    const likes = (DATA.likes || {})[p.ID] || 0;
    return '<article class="card item shine reveal" data-href="#/blog/' + esc(p.ID) + '"><div class="thumb">' + (p['Cover Image'] ? img(p['Cover Image'], 800, p.Title) : icon('pen')) + '</div>' +
      '<div class="body"><div class="meta-row">' + (p.Category ? '<span class="chip">' + esc(p.Category) + '</span>' : '') + (p.Date ? '<span>' + icon('calendar') + esc(fmtDate(p.Date)) + '</span>' : '') + (likes ? '<span>' + icon('heart') + likes + '</span>' : '') + '</div>' +
      '<h3>' + esc(p.Title) + '</h3><p>' + esc(p.Excerpt || plain(p.Content, 150)) + '</p><span class="link-more" style="margin-top:auto">' + esc(t('readMore')) + ' ' + icon('arrow') + '</span></div></article>';
  }
  function blogPost(all, id) {
    const i = all.findIndex(p => String(p.ID) === String(id));
    if (i < 0) return pages._404();
    const p = all[i];
    setMeta('description', p.Excerpt || plain(p.Content, 160));
    const words = plain(p.Content).split(/\s+/).length;
    const url = siteUrl() + '#/blog/' + p.ID;
    const prev = all[i + 1], next = all[i - 1];
    const liked = !!store.get('sh_like_' + p.ID);
    const likes = (DATA.likes || {})[p.ID] || 0;
    const html = '<section class="page-banner"><div class="container post-wrap"><div class="crumbs"><a href="#/">' + esc(t('home')) + '</a> / <a href="#/blog">' + esc(mLabel(menuFor('blog')) || 'Blog') + '</a></div>' +
      '<h1>' + esc(p.Title) + '</h1><div class="meta-row" style="color:rgba(255,255,255,.8)">' + (p.Date ? '<span>' + icon('calendar') + esc(fmtDate(p.Date)) + '</span>' : '') +
      '<span>' + icon('clock') + Math.max(1, Math.round(words / 200)) + ' ' + esc(t('minRead')) + '</span>' + (p.Category ? '<span class="chip">' + esc(p.Category) + '</span>' : '') + '</div></div></section>' +
      '<section class="section"><div class="container post-wrap">' + (p['Cover Image'] ? img(p['Cover Image'], 1600, p.Title, 'post-cover') : '') +
      '<article class="prose">' + md(p.Content || p.Excerpt) + '</article>' +
      (list(p.Tags).length ? '<div class="tags">' + list(p.Tags).map(x => '<span class="pill">#' + esc(x) + '</span>').join('') + '</div>' : '') +
      '<div class="share"><button class="like-btn' + (liked ? ' on' : '') + '" id="likeBtn">' + icon('heart') + ' <span id="likeN">' + likes + '</span> ' + esc(t('likes')) + '</button><span class="sp"></span><b style="margin-right:6px">' + esc(t('share')) + ':</b>' +
      '<a target="_blank" rel="noopener" aria-label="Facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">' + icon('facebook') + '</a>' +
      '<a target="_blank" rel="noopener" aria-label="LinkedIn" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url) + '">' + icon('linkedin') + '</a>' +
      '<a target="_blank" rel="noopener" aria-label="WhatsApp" href="https://wa.me/?text=' + encodeURIComponent(p.Title + ' ' + url) + '">' + icon('whatsapp') + '</a>' +
      '<button id="copyLink" aria-label="' + esc(t('copyLink')) + '">' + icon('copy') + '</button></div>' +
      '<div class="grid g2" style="margin-top:30px">' + (prev ? '<a class="card card-pad" href="#/blog/' + esc(prev.ID) + '"><small style="color:var(--muted)">←</small><h4 style="margin:4px 0 0">' + esc(prev.Title) + '</h4></a>' : '<span></span>') +
      (next ? '<a class="card card-pad" style="text-align:right" href="#/blog/' + esc(next.ID) + '"><small style="color:var(--muted)">→</small><h4 style="margin:4px 0 0">' + esc(next.Title) + '</h4></a>' : '') + '</div></div></section>';
    return {
      html, title: p.Title, after() {
        $('#copyLink').addEventListener('click', () => copyText(url));
        $('#likeBtn').addEventListener('click', async () => {
          if (store.get('sh_like_' + p.ID)) return;
          store.set('sh_like_' + p.ID, '1');
          $('#likeBtn').classList.add('on', 'pop');
          $('#likeN').textContent = likes + 1;
          (DATA.likes = DATA.likes || {})[p.ID] = likes + 1;
          C.apiPost({ action: 'like', id: p.ID }).catch(() => {});
        });
        $$('.prose img').forEach((im, k, arr) => { im.style.cursor = 'zoom-in'; im.addEventListener('click', () => lightbox(arr.map(x => ({ src: x.src, cap: x.alt })), k)); });
      }
    };
  }

  /* Gallery */
  const yearOf = (v) => { const d = C.parseDate(v); return d ? String(d.getFullYear()) : ''; };
  pages.gallery = function () {
    const all = specialFirst(C.sortRows(rows('gallery'), 'Date').filter(g => g.Image));
    const albums = ['All', ...new Set(all.map(g => g.Album).filter(Boolean))];
    const years = ['All', ...new Set(all.map(g => yearOf(g.Date)).filter(Boolean))];
    const html = banner('gallery', 'Gallery', '') + '<section class="section"><div class="container">' + lockBar(['gallery']) +
      (all.length ? '<div class="toolbar"><label class="search">' + icon('search') + '<input id="galQ" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.galQ) + '"></label>' +
        (years.length > 2 ? '<div class="filters" id="years">' + years.map(a => '<button data-v="' + esc(a) + '" class="' + (a === state.year ? 'on' : '') + '">' + esc(a === 'All' ? t('all') : a) + '</button>').join('') + '</div>' : '') + '</div>' +
        (albums.length > 2 ? '<div class="filters" id="albums" style="margin:-10px 0 22px">' + albums.map(a => '<button data-v="' + esc(a) + '" class="' + (a === state.album ? 'on' : '') + '">' + esc(a === 'All' ? t('all') : a) + '</button>').join('') + '</div>' : '') +
        '<div class="masonry" id="gal"></div>' : empty('image', mLabel(menuFor('gallery')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.galQ.toLowerCase();
          const f = all.filter(g => (state.album === 'All' || g.Album === state.album) &&
            (state.year === 'All' || yearOf(g.Date) === state.year) &&
            (!q || [g.Title, g.Caption, g.Location, g.Tags, g.Album].join(' ').toLowerCase().includes(q)));
          $('#gal').innerHTML = f.length ? f.map((g, i) => '<figure data-i="' + i + '"' + (isSpecial(g) ? ' class="special"' : '') + '>' + (isSpecial(g) ? '<span class="sp-badge">' + icon('star') + '</span>' : '') + img(g.Image, 900, g.Title || g.Caption) + (g.Title || g.Caption || g.Location ? '<figcaption>' + esc(g.Title || g.Caption || '') + (g.Location ? '<small>' + icon('pin') + esc(g.Location) + '</small>' : '') + '</figcaption>' : '') + '</figure>').join('') : empty('search', t('nothingFound'), ' ');
          $('#gal').onclick = (e) => { const fig = e.target.closest('figure'); if (!fig) return; lightbox(f.map(g => ({ src: imgUrl(g.Image, 2000), fb: imgFallback(g.Image, 2000), cap: [g.Title, g.Caption, g.Location, fmtDate(g.Date)].filter(Boolean).join(' — ') })), +fig.dataset.i); };
        };
        const bindF = (id, key) => { const el = $(id); if (el) el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state[key] = b.dataset.v; $$('button', el).forEach(x => x.classList.toggle('on', x === b)); draw(); }); };
        bindF('#albums', 'album'); bindF('#years', 'year');
        $('#galQ').addEventListener('input', e => { state.galQ = e.target.value; draw(); });
        draw();
      }
    };
  };

  /* Videos */
  function videoCard(v) {
    const th = v.Thumbnail ? img(v.Thumbnail, 800, v.Title) : (ytThumb(v['Video Link']) ? '<img src="' + esc(ytThumb(v['Video Link'])) + '" alt="' + esc(v.Title) + '" loading="lazy">' : icon('video'));
    return '<article class="card item shine reveal" data-video="' + esc(v.ID) + '"><div class="thumb">' + th + '<span class="play">' + icon('play') + '</span></div><div class="body">' +
      '<div class="meta-row">' + (v.Category ? '<span class="chip">' + esc(v.Category) + '</span>' : '') + (v.Date ? '<span>' + icon('calendar') + esc(fmtDate(v.Date)) + '</span>' : '') + '</div><h3>' + esc(v.Title) + '</h3>' +
      (v.Description ? '<p>' + esc(plain(v.Description, 110)) + '</p>' : '') + '</div></article>';
  }
  function bindVideos(list_) {
    $$('[data-video]').forEach(el => el.onclick = () => {
      const v = list_.find(x => x.ID === el.dataset.video); if (!v) return;
      const emb = C.youtubeEmbed(v['Video Link']);
      openModal('<div class="modal-body"><h2>' + esc(v.Title) + '</h2>' + (emb ? '<div class="video"><iframe src="' + esc(emb) + '" allowfullscreen allow="autoplay; encrypted-media" title="' + esc(v.Title) + '"></iframe></div>' : '<p><a class="btn btn-gold" target="_blank" rel="noopener" href="' + esc(v['Video Link']) + '">' + icon('play') + ' ' + esc(t('watch')) + '</a></p>') +
        (v.Description ? '<div class="prose">' + md(v.Description) + '</div>' : '') + '</div>');
    });
  }
  pages.videos = function () {
    const all = byDateDesc(rows('videos'), 'Date');
    const cats = ['All', ...new Set(all.map(v => v.Category).filter(Boolean))];
    const html = banner('videos', 'Videos', '') + '<section class="section"><div class="container">' + lockBar(['videos']) +
      (all.length ? (cats.length > 2 ? '<div class="filters" id="vidCats" style="margin-bottom:24px">' + cats.map(c => '<button data-v="' + esc(c) + '" class="' + (c === state.vidCat ? 'on' : '') + '">' + esc(c === 'All' ? t('all') : c) + '</button>').join('') + '</div>' : '') + '<div class="grid g3" id="vidList"></div>'
        : empty('video', mLabel(menuFor('videos')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => { const f = all.filter(v => state.vidCat === 'All' || v.Category === state.vidCat); $('#vidList').innerHTML = f.map(videoCard).join(''); bindVideos(f); revealNow(); };
        const vc = $('#vidCats'); if (vc) vc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.vidCat = b.dataset.v; $$('button', vc).forEach(x => x.classList.toggle('on', x === b)); draw(); });
        draw();
      }
    };
  };

  /* Travel */
  pages.travel = function () {
    const all = byDateDesc(rows('travel'), 'Date');
    const html = banner('travel', 'Travel', '') + '<section class="section"><div class="container">' + lockBar(['travel']) +
      (all.length ? '<div class="toolbar"><label class="search">' + icon('search') + '<input id="travelQ" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.travelQ) + '"></label></div><div class="grid g3" id="travelList"></div>'
        : empty('plane', mLabel(menuFor('travel')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.travelQ.toLowerCase();
          const f = all.filter(x => !q || (x.Place + ' ' + x.Location + ' ' + x.Story).toLowerCase().includes(q));
          $('#travelList').innerHTML = f.length ? f.map(x => {
            const ph = photosOf(x), cover = x['Cover Image'] || ph[0];
            return '<article class="card item shine reveal" data-travel="' + esc(x.ID) + '"><div class="thumb">' + (cover ? img(cover, 800, x.Place) : icon('plane')) +
              (ph.length ? '<span class="count">' + icon('image') + ph.length + '</span>' : '') + '</div><div class="body"><h3>' + esc(x.Place) + '</h3><div class="meta-row">' +
              (x.Location ? '<span>' + icon('pin') + esc(x.Location) + '</span>' : '') + (x.Date ? '<span>' + icon('calendar') + esc(fmtDate(x.Date)) + '</span>' : '') + '</div>' +
              (x.Story ? '<p>' + esc(plain(x.Story, 120)) + '</p>' : '') + '</div></article>';
          }).join('') : '<div style="grid-column:1/-1">' + empty('search', t('nothingFound'), ' ') + '</div>';
          $$('[data-travel]').forEach(el => el.addEventListener('click', () => openDetail(all.find(x => x.ID === el.dataset.travel), 'travel')));
          revealNow();
        };
        $('#travelQ').addEventListener('input', e => { state.travelQ = e.target.value; draw(); });
        draw();
      }
    };
  };

  /* Activities */
  function allActivities() {
    const isTop = (r) => String(r.Featured || '').toLowerCase() === 'yes';
    const all = byDateDesc([].concat(
      rows('professional').map(r => Object.assign({ _k: 'professional', _type: r['Activity Type'] || 'Professional' }, r)),
      rows('market').map(r => Object.assign({ _k: 'market', _type: 'Market Activity' }, r)),
      rows('sales').map(r => Object.assign({ _k: 'sales', _type: r['Activity Type'] || 'Sales' }, r))), 'Date');
    // ★ pinned activities come first (in their Order), then the rest by date
    return C.sortRows(all.filter(isTop), 'Date').concat(all.filter(r => !isTop(r)));
  }
  function activityCard(a) {
    const ph = photosOf(a);
    const place = a.Location || a['Market / Area'] || a.Area;
    return '<article class="card item shine reveal" data-act="' + esc(a._k + ':' + a.ID) + '"><div class="thumb">' + (ph[0] ? img(ph[0], 800, a.Title) : icon(C.SECTIONS[a._k].icon)) +
      (ph.length > 1 ? '<span class="count">' + icon('image') + ph.length + '</span>' : '') + '</div><div class="body"><div class="meta-row"><span class="chip">' + esc(a._type) + '</span>' +
      (a.Date ? '<span>' + icon('calendar') + esc(fmtDate(a.Date)) + '</span>' : '') + '</div><h3>' + esc(a.Title) + '</h3>' +
      (place || a.Company ? '<div class="meta-row">' + (place ? '<span>' + icon('pin') + esc(place) + '</span>' : '') + (a.Company ? '<span>' + icon('building') + esc(a.Company) + '</span>' : '') + '</div>' : '') +
      (a.Result ? '<div class="meta-row"><span>' + icon('trophy') + esc(a.Result) + '</span></div>' : '') +
      (a.Description ? '<p>' + esc(plain(a.Description, 120)) + '</p>' : '') + '</div></article>';
  }
  function monthlySummary(all) {
    const m = {};
    all.forEach(a => { const d = C.parseDate(a.Date); if (!d) return; const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); (m[k] = m[k] || { professional: 0, market: 0, sales: 0, n: 0 }); m[k][a._k]++; m[k].n++; });
    const keys = Object.keys(m).sort().reverse().slice(0, 6);
    if (keys.length < 1) return '';
    const max = Math.max.apply(null, keys.map(k => m[k].n));
    return '<details class="card card-pad monthly" open><summary><h3>' + icon('chart') + esc(t('monthly')) + '</h3></summary><div class="mrows">' + keys.map(k => {
      return '<div class="mrow"><span class="ml">' + esc(fmtDate(k)) + '</span><div class="mbar">' +
        ['professional', 'market', 'sales'].map(x => m[k][x] ? '<i class="' + x + '" style="width:' + (m[k][x] / max * 100) + '%" title="' + C.SECTIONS[x].title + ': ' + m[k][x] + '"></i>' : '').join('') +
        '</div><b>' + m[k].n + '</b></div>';
    }).join('') + '</div><div class="legend"><span><i class="professional"></i>Professional</span><span><i class="market"></i>Market</span><span><i class="sales"></i>Sales</span></div></details>';
  }
  const ACT_TABS = [{ k: 'all', l: 'All' }, { k: 'professional', l: 'Professional' }, { k: 'market', l: 'Market' }, { k: 'sales', l: 'Sales' }];
  pages.activities = function () {
    const all = allActivities();
    const tabs = ACT_TABS.filter(x => x.k === 'all' || all.some(a => a._k === x.k));
    const cos = ['All', ...new Set(all.map(a => a.Company).filter(Boolean))];
    const html = banner('activities', 'Activities', 'Co-activities, market visits, dealer meetings, sales & team work') + '<section class="section"><div class="container">' + lockBar(['professional', 'market', 'sales']) +
      (all.length ? monthlySummary(all) + '<div class="toolbar" style="margin-top:24px"><div class="filters" id="actTabs">' + tabs.map(x => '<button data-v="' + x.k + '" class="' + (x.k === state.actTab ? 'on' : '') + '">' + (x.k === 'all' ? esc(t('all')) : x.l) + '</button>').join('') + '</div>' +
        '<label class="search">' + icon('search') + '<input id="actQ" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.actQ) + '"></label></div>' +
        (cos.length > 2 ? '<div class="filters" id="actCos" style="margin:-10px 0 14px">' + cos.map(c => '<button data-v="' + esc(c) + '" class="' + (c === state.actCo ? 'on' : '') + '">' + (c === 'All' ? icon('building') + ' ' + esc(t('all')) : esc(c)) + '</button>').join('') + '</div>' : '') +
        '<div class="filters" id="actTypes" style="margin:0 0 24px"></div><div class="grid g3" id="actList"></div>'
        : empty('users', mLabel(menuFor('activities')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const base = all.filter(a => (state.actTab === 'all' || a._k === state.actTab) && (state.actCo === 'All' || a.Company === state.actCo));
          const types = ['All', ...new Set(base.map(a => a._type))];
          if (!types.includes(state.actType)) state.actType = 'All';
          $('#actTypes').innerHTML = types.length > 2 ? types.map(x => '<button data-v="' + esc(x) + '" class="' + (x === state.actType ? 'on' : '') + '">' + esc(x === 'All' ? t('all') : x) + '</button>').join('') : '';
          const q = state.actQ.toLowerCase();
          const f = base.filter(a => (state.actType === 'All' || a._type === state.actType) && (!q || [a.Title, a.Description, a.Location, a['Market / Area'], a.Area, a.Result, a.Company].join(' ').toLowerCase().includes(q)));
          $('#actList').innerHTML = f.length ? f.map(activityCard).join('') : '<div style="grid-column:1/-1">' + empty('search', t('nothingFound'), ' ') + '</div>';
          bindItemLinks(); revealNow();
        };
        const bindF = (id, key) => { const el = $(id); if (el) el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state[key] = b.dataset.v; $$('button', el).forEach(x => x.classList.toggle('on', x === b)); draw(); }); };
        bindF('#actTabs', 'actTab'); bindF('#actCos', 'actCo');
        $('#actTypes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.actType = b.dataset.v; draw(); });
        $('#actQ').addEventListener('input', e => { state.actQ = e.target.value; draw(); });
        draw();
      }
    };
  };

  /* My Apps: phone home-screen */
  pages.apps = function (id) {
    const all = rows('apps');
    const cats = ['All', ...new Set(all.map(a => a.Category).filter(Boolean))];
    const now = new Date();
    const html = banner('apps', 'My Apps', LANG === 'bn' ? 'আমার নিজের বানানো অ্যাপগুলো — যেকোনোটিতে চাপ দিন' : 'Apps I have built — tap any app') + '<section class="section"><div class="container">' + lockBar(['apps']) +
      (all.length ? '<div class="apps-layout"><div class="apps-side">' +
        '<label class="search">' + icon('search') + '<input id="appQ" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.appQ) + '"></label>' +
        (cats.length > 2 ? '<div class="filters" id="appCats">' + cats.map(c => '<button data-v="' + esc(c) + '" class="' + (c === state.appCat ? 'on' : '') + '">' + esc(c === 'All' ? t('all') : c) + '</button>').join('') + '</div>' : '') +
        '<div class="apps-count"><b data-count="' + all.length + '" data-suf="">' + all.length + '</b><span>' + esc(t('appsN')) + '</span></div></div>' +
        '<div class="phone reveal"><div class="phone-notch"></div><div class="phone-screen"><div class="phone-status"><span>' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + '</span><span>' + initials() + '</span><span>' + icon('globe') + '</span></div>' +
        '<div class="app-grid" id="appGrid"></div></div><div class="phone-home"></div></div></div>'
        : empty('apps', mLabel(menuFor('apps')))) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.appQ.toLowerCase();
          const f = all.filter(a => (state.appCat === 'All' || a.Category === state.appCat) && (!q || [a.Name, a.Description, a.Category, a.Platform].join(' ').toLowerCase().includes(q)));
          $('#appGrid').innerHTML = f.length ? f.map(a => '<button class="app-tile' + (a.Locked === 'Yes' ? ' locked' : '') + '" data-app="' + esc(a.ID) + '">' + appIcon(a, 160) + (a.Locked === 'Yes' ? '<em class="lk">' + icon('lock') + '</em>' : '') + '<span>' + esc(a.Name) + '</span></button>').join('') : '<p class="phone-empty">' + esc(t('nothingFound')) + '</p>';
        };
        $('#appGrid').addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (b) openApp(all.find(a => a.ID === b.dataset.app)); });
        const ac = $('#appCats'); if (ac) ac.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.appCat = b.dataset.v; $$('button', ac).forEach(x => x.classList.toggle('on', x === b)); draw(); });
        $('#appQ').addEventListener('input', e => { state.appQ = e.target.value; draw(); });
        draw();
        if (id) openApp(all.find(a => String(a.ID) === String(id)));
      }
    };
  };
  function openApp(a) {
    if (!a) return;
    const shots = list(a.Screenshots);
    const locked = a.Locked === 'Yes';
    const open = !locked && String(a.Access || '').toLowerCase().includes('open');
    const bn = LANG === 'bn';
    openModal('<div class="modal-body app-sheet"><div class="as-head">' + appIcon(a, 240) + '<div><h2>' + esc(a.Name) + '</h2><div class="meta-row">' +
      (a.Category ? '<span class="chip">' + esc(a.Category) + '</span>' : '') + (a.Platform ? '<span>' + esc(a.Platform) + '</span>' : '') +
      '<span class="chip ' + (open ? '' : 'muted') + '">' + icon(open ? 'globe' : 'lock') + esc(open ? t('openAll') : (locked ? (bn ? 'PIN লাগবে' : 'PIN required') : t('loginReq'))) + '</span></div></div></div>' +
      (a.Description ? '<p class="as-desc">' + esc(a.Description) + '</p>' : '') +
      (shots.length ? '<div class="snap shots">' + shots.map((s, i) => '<button data-i="' + i + '">' + img(s, 600, a.Name) + '</button>').join('') + '</div>' : '') +
      (locked
        ? '<form class="pin-form" id="pinForm"><p>' + icon('lock') + ' ' + (bn ? 'এই অ্যাপটি লক করা। খুলতে PIN দিন।' : 'This app is locked. Enter the PIN to open it.') + '</p>' +
          '<input type="password" inputmode="numeric" id="pinIn" placeholder="PIN" autocomplete="off" value="' + esc(store.get('sh_apppin', true) || '') + '" required>' +
          '<button class="btn btn-gold" type="submit">' + icon('lock') + ' ' + (bn ? 'খুলুন' : 'Unlock') + '</button></form><div id="pinOut"></div>'
        : '<a class="btn btn-gold" style="width:100%;margin-top:18px" target="_blank" rel="noopener" href="' + esc(a['App Link']) + '">' + icon('ext') + ' ' + esc(t('openApp')) + '</a>') + '</div>', 'sheet');
    if (locked) {
      $('#pinForm').onsubmit = async (e) => {
        e.preventDefault();
        const b = $('#pinForm button'); b.disabled = true;
        try {
          const r = await C.apiPost({ action: 'openApp', id: a.ID, pin: $('#pinIn').value });
          if (!r.ok) { toast(r.error === 'Wrong PIN' ? (bn ? 'ভুল PIN' : 'Wrong PIN') : (r.error || 'Error')); b.disabled = false; return; }
          store.set('sh_apppin', $('#pinIn').value, true);
          $('#pinForm').remove();
          $('#pinOut').innerHTML = '<a class="btn btn-gold" style="width:100%;margin-top:14px" target="_blank" rel="noopener" href="' + esc(r.url) + '">' + icon('ext') + ' ' + esc(t('openApp')) + '</a>';
        } catch (err) { toast('Could not connect'); b.disabled = false; }
      };
    }
    $$('.shots button').forEach(b => b.onclick = () => lightbox(shots.map(s => ({ src: imgUrl(s, 1600), fb: imgFallback(s, 1600), cap: a.Name })), +b.dataset.i));
  }

  /* My Websites: laptop frames */
  pages.websites = function () {
    const all = rows('websites');
    const html = banner('websites', 'My Websites', '') + '<section class="section"><div class="container">' + lockBar(['websites']) +
      (all.length ? '<div class="grid g2">' + all.map(w => {
        let host = ''; try { host = new URL(w.URL).hostname; } catch (e) {}
        const pv = w['Preview Image'] ? img(w['Preview Image'], 1000, w.Name) :
          '<div class="lap-ph"><img src="https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=128" alt="" data-hide="1"><b>' + esc(w.Name) + '</b><small>' + esc(host) + '</small></div>';
        return '<article class="site-card reveal"><a class="laptop shine" href="' + esc(w.URL) + '" target="_blank" rel="noopener"><div class="lap-screen"><div class="lap-bar"><i></i><i></i><i></i><span>' + esc(host) + '</span></div><div class="lap-view">' + pv + '</div></div><div class="lap-base"></div></a>' +
          '<div class="site-info"><h3>' + esc(w.Name) + '</h3>' + (w.Category ? '<span class="chip">' + esc(w.Category) + '</span>' : '') + (w.Description ? '<p>' + esc(w.Description) + '</p>' : '') +
          '<a class="btn btn-gold btn-sm" target="_blank" rel="noopener" href="' + esc(w.URL) + '">' + icon('ext') + ' ' + esc(t('visit')) + '</a></div></article>';
      }).join('') + '</div>' : empty('monitor', mLabel(menuFor('websites')))) + '</div></section>';
    return { html };
  };

  /* Printable CV */
  pages.cv = function () {
    const exp = rows('experience'), edu = rows('education'), tr = rows('training');
    const certs = tr.filter(x => /training|certificate|award/i.test(x.Type || '')), skills = tr.filter(x => /skill/i.test(x.Type || ''));
    const contact = [P.Email, P.Phone, P['Phone 2'], P['Phone 3'], P['Office Phone'] ? P['Office Phone'] + ' (Office)' : '', P.Address || P.Location, siteUrl()].filter(Boolean);
    const html = '<section class="section cv-wrap"><div class="container"><div class="cv-actions no-print"><button class="btn btn-gold" onclick="window.print()">' + icon('printer') + ' ' + esc(t('printCV')) + '</button>' + cvLink('btn-line') + '</div>' +
      '<article class="cv-page"><header class="cv-head">' + (P['Profile Photo'] ? img(P['Profile Photo'], 400, P['Full Name'], 'cv-photo') : '') + '<div><h1>' + esc(P['Full Name']) + '</h1><p class="cv-role">' + esc([P.Designation, P.Company].filter(Boolean).join(' · ')) + '</p>' +
      '<p class="cv-contact">' + contact.map(esc).join('  •  ') + '</p></div></header>' +
      (P['Short Intro'] || P['About Me'] ? '<h2>Profile</h2><p>' + esc(P['Short Intro'] || plain(P['About Me'], 500)) + '</p>' : '') +
      (exp.length ? '<h2>Experience</h2>' + exp.map(e => '<div class="cv-item"><div class="cv-top"><b>' + esc(e.Designation) + '</b><span>' + esc(dateRange(e['Start Date'], e['End Date'], e['Current Job'])) + '</span></div><div class="cv-sub">' + esc([e.Company, e.Location].filter(Boolean).join(', ')) + '</div>' +
        (lines(e.Responsibilities).length || lines(e.Achievements).length ? '<ul>' + lines(e.Responsibilities).concat(lines(e.Achievements)).slice(0, 7).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>').join('') : '') +
      (edu.length ? '<h2>Education</h2>' + edu.map(e => '<div class="cv-item"><div class="cv-top"><b>' + esc(e.Degree) + (e['Group / Major'] ? ' — ' + esc(e['Group / Major']) : '') + '</b><span>' + esc([e['Start Year'], e['Passing Year']].filter(Boolean).join(' – ')) + '</span></div><div class="cv-sub">' + esc([e.Institution, e['Board / University'], e.Result].filter(Boolean).join(', ')) + '</div></div>').join('') : '') +
      (certs.length ? '<h2>Training & Certificates</h2><ul>' + certs.map(x => '<li><b>' + esc(x.Title) + '</b>' + (x.Organization ? ', ' + esc(x.Organization) : '') + (x.Date ? ' (' + esc(fmtDate(x.Date)) + ')' : '') + '</li>').join('') + '</ul>' : '') +
      (skills.length ? '<h2>Skills</h2><p>' + skills.map(s => esc(s.Title)).join(' · ') + '</p>' : '') +
      (P['Thoughts & Interests'] ? '<h2>Interests</h2><p>' + esc(plain(P['Thoughts & Interests'])) + '</p>' : '') +
      '</article></div></section>';
    return { html, title: 'CV' };
  };

  /* Contact */
  pages.contact = function () {
    const items = [];
    if (P.Email) items.push(['mail', t('email'), P.Email, 'mailto:' + P.Email]);
    ['Phone', 'Phone 2', 'Phone 3'].forEach(k => { if (P[k]) items.push(['phone', t('phone'), P[k], 'tel:' + P[k].replace(/[^\d+]/g, '')]); });
    if (P['Office Phone']) items.push(['building', t('officePhone'), P['Office Phone'], 'tel:' + P['Office Phone'].replace(/[^\d+]/g, '')]);
    if (P.WhatsApp) items.push(['whatsapp', 'WhatsApp', P.WhatsApp, 'https://wa.me/' + P.WhatsApp.replace(/\D/g, '')]);
    if (P.Address || P.Location) items.push(['pin', t('location'), P.Address || P.Location, '']);
    rows('social').forEach(r => { if (r.URL && !/email|whatsapp/i.test(r.Platform)) items.push([r.Platform, r.Platform, String(r.URL).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), C.socialHref(r.Platform, r.URL)]); });
    const showForm = yes(S['Show Contact Form']);
    const attach = yes(S['Allow Attachments']);
    const html = banner('contact', 'Contact', '') + '<section class="section"><div class="container"><div class="grid ' + (showForm ? 'g2' : '') + '" style="' + (showForm ? '' : 'max-width:640px;margin:0 auto') + '">' +
      '<div style="display:grid;gap:22px;align-content:start"><article class="card card-pad reveal"><div class="card-head"><h3>' + icon('user') + esc(t('getInTouch')) + '</h3></div>' +
      (items.length ? '<ul class="contact-list">' + items.map(i => '<li>' + (i[3] ? '<a href="' + esc(i[3]) + '"' + (/^http/.test(i[3]) ? ' target="_blank" rel="noopener"' : '') + '>' : '<div>') +
        '<span class="ic-wrap">' + icon(i[0]) + '</span><span><small>' + esc(i[1]) + '</small>' + esc(i[2]) + '</span>' + (i[3] ? '</a>' : '</div>') + '</li>').join('') + '</ul>' : '') + '</article>' +
      '<article class="card card-pad reveal qr-card"><div id="qrBox" class="qr-box"></div><div><h3>' + icon('qr') + ' QR</h3><p style="color:var(--muted)">' + esc(t('scanQR')) + '</p>' +
      '<div class="hero-actions"><button class="btn btn-line btn-sm" data-share>' + icon('share') + ' ' + esc(t('shareProfile')) + '</button><a class="btn btn-line btn-sm" id="qrDl" download="safayat-qr.png" href="#">' + icon('download') + ' PNG</a></div></div></article></div>' +
      (showForm ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('send') + esc(t('send')) + '</h3></div>' +
        '<form class="form" id="contactForm" novalidate><input name="name" placeholder="' + esc(t('yourName')) + '" required maxlength="100"><input name="email" type="email" placeholder="' + esc(t('yourEmail')) + '" maxlength="120">' +
        '<input name="phone" placeholder="' + esc(t('yourPhone')) + '" maxlength="40"><input name="subject" placeholder="' + esc(t('subject')) + '" maxlength="150"><textarea name="message" placeholder="' + esc(t('yourMessage')) + '" required maxlength="3000"></textarea>' +
        (attach ? '<label class="attach">' + icon('clip') + '<span id="attLbl">' + esc(t('attach')) + '</span><input type="file" id="attIn" accept="image/*,application/pdf" multiple></label>' : '') +
        '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn btn-gold" type="submit">' + icon('send') + ' ' + esc(t('send')) + '</button></form></article>' : '') +
      '</div></div></section>';
    return {
      html, after() {
        makeQR($('#qrBox'), siteUrl(), $('#qrDl'));
        const f = $('#contactForm'); if (!f) return;
        const ai = $('#attIn');
        if (ai) ai.onchange = () => { const fs = Array.from(ai.files).slice(0, 3); $('#attLbl').textContent = fs.length ? fs.map(x => x.name).join(', ') : t('attach'); };
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(f).entries());
          delete d.attIn;
          if (!String(d.name).trim() || !String(d.message).trim()) return toast(t('yourName') + ' / ' + t('yourMessage'));
          const b = f.querySelector('button[type=submit]'); b.disabled = true; b.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span> ' + esc(t('sending'));
          try {
            const files = [];
            if (ai) for (const file of Array.from(ai.files).slice(0, 3)) {
              if (file.size > 12 * 1024 * 1024) continue;
              const c = /^image\//.test(file.type) ? await C.compressImage(file, 1600, .82) : { dataUrl: await C.readFile(file), type: file.type, name: file.name };
              if (c.dataUrl.length > 7.2e6) continue;
              files.push({ name: c.name, mimeType: c.type, data: c.dataUrl.split(',')[1] });
            }
            const r = await C.apiPost(Object.assign({ action: 'contact', files }, d));
            if (r.ok) { f.reset(); if ($('#attLbl')) $('#attLbl').textContent = t('attach'); toast(t('sent')); } else toast(r.error || 'Could not send. Please try again.');
          } catch (err) { toast('Could not send. Please check your connection.'); }
          b.disabled = false; b.innerHTML = icon('send') + ' ' + esc(t('send'));
        });
      }
    };
  };

  /* Custom pages from Admin → Menus */
  pages.p = function (id) {
    const m = C.resolveMenus(DATA.menus).find(x => x.id === id && x.visible);
    if (!m) return pages._404();
    const html = '<section class="page-banner"><div class="container"><div class="crumbs"><a href="#/">' + esc(t('home')) + '</a> / ' + esc(mLabel(m)) + '</div>' + icon(m.icon, 'icon-big') + '<h1>' + esc(mLabel(m)) + '</h1></div></section>' +
      '<section class="section"><div class="container post-wrap">' + (m.image ? img(m.image, 1600, mLabel(m), 'post-cover') : '') + '<article class="prose">' + md(m.content || '') + '</article></div></section>';
    return { html, title: mLabel(m) };
  };

  pages._404 = function () {
    return { html: '<div class="container section">' + empty('search', t('notFound'), ' ') + '<p style="text-align:center;margin-top:20px"><a class="btn btn-gold" href="#/">' + esc(t('goHome')) + '</a></p></div>' };
  };

  /* ───────── QR, share, unlock ───────── */
  let qrLib = null;
  function loadQR() {
    if (window.QRCode) return Promise.resolve();
    if (qrLib) return qrLib;
    qrLib = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return qrLib;
  }
  function makeQR(box, text, dl) {
    if (!box) return;
    loadQR().then(() => {
      box.innerHTML = '';
      new window.QRCode(box, { text, width: 180, height: 180, colorDark: '#0B1F4B', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
      setTimeout(() => { const c = $('canvas', box); if (dl && c) dl.href = c.toDataURL('image/png'); }, 300);
    }).catch(() => { box.innerHTML = '<small>' + esc(text) + '</small>'; });
  }
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); toast(t('copied')); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(t('copied')); } catch (e2) {} ta.remove(); }
  }
  function shareProfile() {
    const url = siteUrl(), title = (P['Full Name'] || '') + ' – ' + (P.Designation || 'Portfolio');
    openModal('<div class="modal-body share-sheet"><h2>' + icon('share') + ' ' + esc(t('shareProfile')) + '</h2><div class="share-row">' +
      (navigator.share ? '<button class="btn btn-gold" id="nativeShare">' + icon('share') + ' ' + esc(t('share')) + '</button>' : '') +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(title + ' ' + url) + '">' + icon('whatsapp') + ' WhatsApp</a>' +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">' + icon('facebook') + ' Facebook</a>' +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url) + '">' + icon('linkedin') + ' LinkedIn</a>' +
      '<button class="btn btn-line" id="copyProf">' + icon('copy') + ' ' + esc(t('copyLink')) + '</button></div>' +
      '<div class="qr-card" style="margin-top:20px"><div id="qrBox2" class="qr-box"></div><div><p style="word-break:break-all"><b>' + esc(url) + '</b></p><p style="color:var(--muted)">' + esc(t('scanQR')) + '</p><a class="btn btn-line btn-sm" id="qrDl2" download="safayat-qr.png" href="#">' + icon('download') + ' QR PNG</a></div></div></div>');
    makeQR($('#qrBox2'), url, $('#qrDl2'));
    $('#copyProf').onclick = () => copyText(url);
    const ns = $('#nativeShare'); if (ns) ns.onclick = () => navigator.share({ title, url }).catch(() => {});
  }
  function askUnlock() {
    openModal('<div class="modal-body"><h2>' + icon('lock') + ' ' + esc(t('unlock')) + '</h2><p style="color:var(--muted)">' + esc(t('enterAccess')) + '</p>' +
      '<form class="form" id="unlockForm"><input type="password" id="accPw" placeholder="' + esc(t('accessPassword')) + '" autocomplete="off" required><button class="btn btn-gold" type="submit">' + icon('lock') + ' ' + esc(t('unlock')) + '</button></form></div>');
    $('#accPw').focus();
    $('#unlockForm').onsubmit = async (e) => {
      e.preventDefault();
      const b = $('#unlockForm button'); b.disabled = true;
      try {
        const r = await C.apiPost({ action: 'unlock', password: $('#accPw').value });
        if (!r.ok) { toast(r.error || 'Wrong password'); b.disabled = false; return; }
        store.set(UNLOCK_KEY, JSON.stringify(r.data || {}), true);
        closeModal(); setData(DATA); route(true); toast('✓');
      } catch (err) { toast('Could not connect'); b.disabled = false; }
    };
  }

  /* ───────── Modals, details, lightbox ───────── */
  function openModal(inner, cls) {
    const m = $('#modal');
    m.innerHTML = '<div class="modal-box ' + (cls || '') + '"><button class="icon-btn modal-close" aria-label="Close">' + icon('x') + '</button>' + inner + '</div>';
    m.classList.add('open'); document.body.style.overflow = 'hidden';
    m.onclick = (e) => { if (e.target === m || e.target.closest('.modal-close')) closeModal(); };
    m._close = closeModal;
  }
  function closeModal() { const m = $('#modal'); m.classList.remove('open', 'exit'); m.innerHTML = ''; document.body.style.overflow = ''; }
  function openDetail(r, kind) {
    if (!r) return;
    const ph = photosOf(r);
    const cover = kind === 'travel' ? (r['Cover Image'] || ph[0]) : ph[0];
    const gallery = kind === 'travel' ? [r['Cover Image']].concat(ph).filter(Boolean) : ph;
    const place = r.Location || r['Market / Area'] || r.Area;
    const vid = C.youtubeEmbed(r['Video Link']);
    const co = r.Company && companyByName(r.Company);
    openModal((cover ? img(cover, 1600, r.Place || r.Title, 'modal-cover') : '') + '<div class="modal-body">' +
      '<div class="meta-row" style="margin-bottom:8px">' + (r._type ? '<span class="chip">' + esc(r._type) + '</span>' : '') + (r.Date ? '<span>' + icon('calendar') + esc(fmtDate(r.Date)) + '</span>' : '') + (place ? '<span>' + icon('pin') + esc(place) + '</span>' : '') +
      (r.Company ? '<span>' + icon('building') + (co ? '<a href="#/experience/' + esc(co.ID) + '">' + esc(r.Company) + '</a>' : esc(r.Company)) + '</span>' : '') + '</div>' +
      '<h2>' + esc(r.Place || r.Title) + '</h2>' + (r.Result ? '<p><span class="chip">' + icon('trophy') + esc(r.Result) + '</span></p>' : '') +
      '<div class="prose">' + md(r.Story || r.Description) + '</div>' +
      (vid ? '<div class="video"><iframe src="' + esc(vid) + '" allowfullscreen loading="lazy" title="Video"></iframe></div>' : (r['Video Link'] ? '<p><a class="link-more" target="_blank" rel="noopener" href="' + esc(r['Video Link']) + '">' + icon('play') + esc(t('watch')) + '</a></p>' : '')) +
      (gallery.length > 1 || (gallery.length === 1 && !cover) ? '<div class="photo-strip" style="margin-top:18px">' + gallery.map((g, i) => '<button data-i="' + i + '" aria-label="Open photo">' + img(g, 400, '') + '</button>').join('') + '</div>' : '') + '</div>');
    const m = $('#modal');
    m.onclick = (e) => {
      if (e.target === m || e.target.closest('.modal-close') || e.target.closest('.modal-body a[href^="#/"]')) return closeModal();
      const b = e.target.closest('.photo-strip button');
      const items = gallery.map(g => ({ src: imgUrl(g, 2000), fb: imgFallback(g, 2000), cap: r.Place || r.Title }));
      if (b) lightbox(items, +b.dataset.i);
      if (e.target.classList.contains('modal-cover')) lightbox(items, 0);
    };
  }
  function bindItemLinks() {
    $$('[data-href]').forEach(el => { el.onclick = (e) => { if (e.target.closest('a')) return; location.hash = el.dataset.href; }; });
    $$('[data-act]').forEach(el => { el.onclick = () => { const [k, id] = el.dataset.act.split(':'); openDetail(allActivities().find(x => x._k === k && x.ID === id), 'activity'); }; });
    $$('[data-cert]').forEach(el => { el.onclick = () => lightbox([{ src: imgUrl(el.dataset.cert, 2000), fb: imgFallback(el.dataset.cert, 2000), cap: '' }], 0); });
  }

  let LB = { items: [], i: 0 };
  function lightbox(items, i) {
    LB = { items, i: i || 0 };
    const el = $('#lightbox');
    el.innerHTML = '<span class="lb-count"></span><img alt=""><div class="cap"></div><button class="lb-btn lb-close" aria-label="Close">' + icon('x') + '</button>' +
      (items.length > 1 ? '<button class="lb-btn lb-prev" aria-label="Previous">' + icon('left') + '</button><button class="lb-btn lb-next" aria-label="Next">' + icon('right') + '</button>' : '');
    el.classList.add('open'); document.body.style.overflow = 'hidden';
    showLB();
  }
  function showLB() {
    const el = $('#lightbox'), it = LB.items[LB.i]; if (!it) return;
    const im = $('img', el);
    im.onerror = () => { if (it.fb && im.src !== it.fb) im.src = it.fb; };
    im.src = it.src; im.alt = it.cap || '';
    $('.cap', el).textContent = it.cap || '';
    $('.lb-count', el).textContent = LB.items.length > 1 ? (LB.i + 1) + ' / ' + LB.items.length : '';
  }
  function closeLB() { $('#lightbox').classList.remove('open'); if (!$('#modal').classList.contains('open')) document.body.style.overflow = ''; }
  function stepLB(d) { LB.i = (LB.i + d + LB.items.length) % LB.items.length; showLB(); }
  $('#lightbox').addEventListener('click', (e) => {
    if (e.target.closest('.lb-close') || e.target.id === 'lightbox') return closeLB();
    if (e.target.closest('.lb-prev')) return stepLB(-1);
    if (e.target.closest('.lb-next')) return stepLB(1);
  });
  let tx = null;
  $('#lightbox').addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  $('#lightbox').addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50 && LB.items.length > 1) stepLB(dx < 0 ? 1 : -1); tx = null; });
  document.addEventListener('keydown', (e) => {
    if ($('#lightbox').classList.contains('open')) { if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowRight') stepLB(1); if (e.key === 'ArrowLeft') stepLB(-1); }
    else if (e.key === 'Escape' && $('#modal').classList.contains('open')) closeModal();
  });
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('show'), 3200); }

  /* ───────── Router ───────── */
  let io = null;
  function revealNow() {
    const done = (el) => { el.classList.add('in'); $$('.bar i', el).forEach(b => b.style.width = b.dataset.w + '%'); $$('[data-count]', el).forEach(countUp); };
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(done); $$('.stat').forEach(done); return; }
    if (!io) io = new IntersectionObserver((es) => es.forEach(en => { if (en.isIntersecting) { done(en.target); io.unobserve(en.target); } }), { threshold: .08 });
    $$('.reveal:not(.in), .hero-side, .apps-count').forEach(el => io.observe(el));
  }
  const NAVSTACK = [], SCROLLS = {};
  let lastKey = location.hash || '#/';
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let routing = false;
  addEventListener('scroll', () => { if (!routing) SCROLLS[lastKey] = scrollY; }, { passive: true });
  function route(isRefresh) {
    if (!DATA) return;
    routing = true;
    const savedY = SCROLLS[location.hash || '#/'] || 0;
    lastKey = location.hash || '#/';
    rotTimers.forEach(clearInterval); rotTimers = [];
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const name = parts[0] || 'home';
    const visible = name === 'p' || !!menuFor(name);
    const fn = (visible && pages[name] && name[0] !== '_') ? pages[name] : pages._404;
    const res = fn(parts[1]);
    const main = $('#main');
    const y = scrollY;
    main.innerHTML = res.html;
    if (res.after) res.after();
    if (isRefresh) $$('.reveal', main).forEach(el => { el.classList.add('in', 'no-anim'); $$('.bar i', el).forEach(b => b.style.width = b.dataset.w + '%'); });
    revealNow();
    const active = name === 'p' ? 'p/' + parts[1] : (name === 'home' ? '' : name);
    $$('#nav a[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === active));
    const more = $('.nav-more'); if (more) { more.classList.toggle('has-active', !!$('.nav-drop a.active', more)); more.classList.remove('open'); }
    $('#nav').classList.remove('open'); $('#menuBtn').innerHTML = icon('menu');
    const m = menuFor(name);
    document.title = (res.title ? res.title + ' – ' : (name !== 'home' && m ? mLabel(m) + ' – ' : '')) + (S['Site Title'] || P['Full Name'] || '');
    const key = location.hash || '#/';
    if (isRefresh) { scrollTo(0, y); if (NAVSTACK[NAVSTACK.length - 1] !== key) NAVSTACK.push(key); }
    else if (NAVSTACK.length > 1 && NAVSTACK[NAVSTACK.length - 2] === key) {
      // going back: return to the same spot (e.g. the menu tiles), not the top
      NAVSTACK.pop();
      const want = savedY;
      scrollTo(0, want);
      setTimeout(() => { if (Math.abs(scrollY - want) > 40) scrollTo(0, want); routing = false; }, 400);
      return;
    } else { if (NAVSTACK[NAVSTACK.length - 1] !== key) NAVSTACK.push(key); scrollTo(0, 0); }
    setTimeout(() => { routing = false; }, 50);
  }
  window.addEventListener('hashchange', () => {
    if ($('#modal').classList.contains('open')) closeModal();
    if ($('#lightbox').classList.contains('open')) closeLB();
    route();
  });

  /* Ask before leaving the website with the phone's Back button */
  let leaving = false;
  function armExitGuard() {
    try {
      history.replaceState({ sh: 'base' }, '', location.href);
      history.pushState({ sh: 'guard' }, '', location.href);
    } catch (e) {}
  }
  addEventListener('popstate', (e) => {
    if (leaving || !e.state || e.state.sh !== 'base') return;
    // something open? close it instead of leaving
    if ($('#lightbox').classList.contains('open')) { closeLB(); history.pushState({ sh: 'guard' }, '', location.href); return; }
    if ($('#modal').classList.contains('open') && !$('#modal').classList.contains('exit')) { closeModal(); history.pushState({ sh: 'guard' }, '', location.href); return; }
    history.pushState({ sh: 'guard' }, '', location.href);
    const bn = LANG === 'bn';
    openModal('<div class="modal-body exit-box">' +
      '<div class="rate-box"><b>' + (bn ? 'আমার ওয়েবসাইট কেমন লাগল?' : 'How did you like my website?') + '</b><div class="stars" id="exStars">' +
      [1, 2, 3, 4, 5].map(n => '<button type="button" data-s="' + n + '" aria-label="' + n + ' star">' + icon('star') + '</button>').join('') + '</div>' +
      '<input type="email" id="exMail" inputmode="email" autocomplete="email" placeholder="' + (bn ? 'আপনার ইমেইল (ইচ্ছা হলে)' : 'Your email (optional)') + '"></div>' +
      icon('logout') + '<h2>' + (bn ? 'আপনি কি বের হতে চান?' : 'Do you want to leave?') + '</h2>' +
      '<p>' + (bn ? 'আমার ওয়েবসাইটে আসার জন্য ধন্যবাদ।' : 'Thank you for visiting my website.') + '</p>' +
      '<div class="exit-btns"><button class="btn btn-line" id="exNo">' + (bn ? 'না, থাকব' : 'No, stay') + '</button><button class="btn btn-gold" id="exYes">' + (bn ? 'হ্যাঁ, বের হব' : 'Yes, leave') + '</button></div></div>', 'exit-modal');
    $('#modal').classList.add('exit');
    let stars = 0;
    $$('#exStars [data-s]').forEach(b => b.onclick = () => { stars = +b.dataset.s; $$('#exStars [data-s]').forEach(x => x.classList.toggle('on', +x.dataset.s <= stars)); });
    const sendRating = () => {
      const email = (($('#exMail') || {}).value || '').trim();
      if ((!stars && !email) || store.get('sh_rated', true)) return false;
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
      store.set('sh_rated', '1', true);
      let area = ''; try { area = (JSON.parse(store.get('sh_loc2', true) || 'null') || {}).city || ''; } catch (e) {}
      const body = { action: 'rate', stars, email, area };
      if (C.DEMO) { C.apiPost(body).catch(() => {}); return true; }
      // sendBeacon keeps working while the page closes
      try { if (navigator.sendBeacon && navigator.sendBeacon(C.CFG.API_URL, new Blob([JSON.stringify(body)], { type: 'text/plain' }))) return true; } catch (e) {}
      fetch(C.CFG.API_URL, { method: 'POST', body: JSON.stringify(body), keepalive: true }).catch(() => {});
      return true;
    };
    $('#exNo').onclick = () => { if (sendRating()) toast(bn ? 'ধন্যবাদ! ❤' : 'Thank you! ❤'); $('#modal').classList.remove('exit'); closeModal(); };
    $('#exYes').onclick = () => {
      sendRating();
      leaving = true; $('#modal').classList.remove('exit'); closeModal();
      const before = location.href;
      history.go(-2);
      setTimeout(() => { if (location.href === before) { try { window.close(); } catch (er) {} history.back(); } }, 400);
    };
  });
  let armed = false;
  const armOnce = () => { if (armed) return; armed = true; armExitGuard(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, armOnce, { once: true, passive: true }));

  /* Install as an app (PWA) */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  load();
})();
