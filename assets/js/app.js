/* Public website: reads published content and renders every page. */
(function () {
  'use strict';
  const C = window.Core;
  const { esc, icon, imgUrl, imgFallback, fmtDate, md, plain, list, lines, sortRows, byDateDesc } = C;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const CACHE_KEY = 'sh_public_cache_v1';

  let DATA = null;
  let P = {}, S = {};

  /* ───────── Data loading (instant from cache, then refresh) ───────── */
  async function load() {
    let cached = null;
    if (!C.DEMO) { try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {} }
    if (cached) { setData(cached); route(); }
    try {
      const fresh = await C.apiGetPublic();
      const changed = !cached || JSON.stringify(stripTime(fresh)) !== JSON.stringify(stripTime(cached));
      if (!C.DEMO) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(fresh)); } catch (e) {} }
      if (changed) { setData(fresh); route(true); }
    } catch (err) {
      console.error(err);
      if (!cached) $('#main').innerHTML = '<div class="container empty">' + icon('globe') + '<h3>Could not load the website data</h3><p>Please check your internet connection and refresh the page.</p></div>';
    }
  }
  const stripTime = (d) => Object.assign({}, d, { updated: '' });

  function setData(d) {
    DATA = d || {};
    P = DATA.personal || {};
    S = DATA.settings || {};
    C.applyTheme(S);
    applyDefaultTheme();
    renderChrome();
  }
  const rows = (k) => {
    const sec = C.SECTIONS[k];
    return sortRows((DATA && DATA[k]) || [], sec ? sec.dateField : 'Date');
  };
  const hiddenSet = () => new Set(list(S['Hidden Sections']).map(s => s.toLowerCase()));
  function navVisible(item) {
    if (hiddenSet().has(item.route)) return false;
    if (!item.needs) return true;
    return item.needs.some(k => rows(k).length > 0);
  }

  /* ───────── Small render helpers ───────── */
  function img(url, w, alt, cls) {
    const src = imgUrl(url, w);
    if (!src) return '';
    const fb = imgFallback(url, w);
    return '<img src="' + esc(src) + '"' + (fb ? ' data-fb="' + esc(fb) + '"' : '') + ' alt="' + esc(alt || '') + '" loading="lazy" decoding="async"' + (cls ? ' class="' + cls + '"' : '') + '>';
  }
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.dataset.fb && t.src !== t.dataset.fb) { t.src = t.dataset.fb; t.removeAttribute('data-fb'); }
  }, true);
  const initials = () => esc(S['Logo Text'] || (P['Full Name'] || 'SH').split(/\s+/).filter(w => w.length > 2).map(w => w[0]).join('').slice(0, 2) || 'SH');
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
  function banner(iconName, title, sub) {
    return '<section class="page-banner"><div class="container"><div class="crumbs"><a href="#/">Home</a> / ' + esc(title) + '</div>' +
      icon(iconName, 'icon-big') + '<h1>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div></section>';
  }
  function empty(iconName, title, text) {
    return '<div class="empty card">' + icon(iconName) + '<h3>' + esc(title) + '</h3><p>' + esc(text || 'New content is coming soon.') + '</p></div>';
  }
  function dateRange(a, b, current) {
    const s = fmtDate(a, true), e = String(current).toLowerCase() === 'yes' ? 'Present' : fmtDate(b, true);
    return s || e ? (s || '…') + ' – ' + (e || 'Present') : '';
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
    return '<a class="btn ' + (cls || 'btn-gold') + '" href="' + esc(C.fileUrl(P['CV File'])) + '" target="_blank" rel="noopener">' + icon('download') + ' Download CV</a>';
  }
  function photosOf(r) { return list(r.Photos || r.Images); }

  /* ───────── Header, footer, SEO ───────── */
  function renderChrome() {
    const brand = $('#brand');
    brand.innerHTML = (S['Logo Image'] ? img(S['Logo Image'], 200, 'Logo', 'logo-img') : '<span class="logo-mark">' + initials() + '</span>') +
      '<span class="brand-text"><b>' + esc(P['Full Name'] || 'Md Safayat Hossain') + '</b><small>' + esc(S['Logo Subtitle'] || '') + '</small></span>';
    $('#nav').innerHTML = C.NAV.filter(navVisible).map(n =>
      '<a href="#/' + n.route + '" data-route="' + n.route + '">' + icon(n.icon) + '<span>' + n.label + '</span></a>').join('');
    updateThemeIcon();
    $('#menuBtn').innerHTML = icon('menu');
    $('#toTop').innerHTML = icon('up');

    const q = S['Footer Quote'];
    const qb = $('#quoteBand');
    qb.hidden = !q;
    qb.innerHTML = q ? '<div class="container"><div class="q">' + icon('quote') + esc(q) + '</div>' +
      '<a class="btn btn-gold btn-sm" href="#/contact">Get In Touch ' + icon('arrow') + '</a></div>' : '';
    const soc = socialsHtml();
    $('#footer').innerHTML = '<div class="container"><span>© ' + new Date().getFullYear() + ' ' + esc(P['Full Name'] || '') + '. All Rights Reserved.</span>' +
      (S['Footer Text'] ? '<span>' + esc(S['Footer Text']).replace(/love/i, '<span class="heart">' + icon('heart') + '</span>') + '</span>' : '') +
      (soc ? '<div class="socials">' + soc + '</div>' : '') + '</div>';

    if (C.DEMO) $('#demoBar').innerHTML = '<div class="demo-bar">Demo mode — data is saved only in this browser. <a href="admin.html">Open Admin Panel</a> (password: demo)</div>';

    // SEO
    const title = S['Site Title'] || ((P['Full Name'] || '') + ' – Personal Portfolio');
    document.title = title;
    setMeta('description', S['Meta Description'] || '');
    setMeta('og:title', title, true);
    setMeta('og:description', S['Meta Description'] || '', true);
    if (P['Profile Photo']) setMeta('og:image', imgUrl(P['Profile Photo'], 1200), true);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Person', name: P['Full Name'], jobTitle: P.Designation,
      worksFor: P.Company ? { '@type': 'Organization', name: P.Company } : undefined,
      address: P.Location, image: P['Profile Photo'] ? imgUrl(P['Profile Photo'], 800) : undefined,
      sameAs: rows('social').map(r => C.socialHref(r.Platform, r.URL)), url: location.href.split('#')[0]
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

  /* Theme toggle */
  function currentTheme() { return document.documentElement.getAttribute('data-theme'); }
  function updateThemeIcon() { $('#themeBtn').innerHTML = icon(currentTheme() === 'dark' ? 'sun' : 'moon'); }
  function applyDefaultTheme() {
    let saved = null; try { saved = localStorage.getItem('sh_theme'); } catch (e) {}
    if (!saved && S['Default Theme']) document.documentElement.setAttribute('data-theme', S['Default Theme'] === 'light' ? 'light' : 'dark');
  }
  $('#themeBtn').addEventListener('click', () => {
    const t = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('sh_theme', t); } catch (e) {}
    updateThemeIcon();
  });
  $('#menuBtn').addEventListener('click', () => {
    const open = $('#nav').classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded', open);
    $('#menuBtn').innerHTML = icon(open ? 'x' : 'menu');
  });
  window.addEventListener('scroll', () => $('#toTop').classList.toggle('show', scrollY > 600), { passive: true });
  $('#toTop').addEventListener('click', () => scrollTo({ top: 0 }));

  /* ───────── Stats (calculated from your real data, never typed) ───────── */
  function stats() {
    const out = [];
    const exp = rows('experience');
    let first = null;
    exp.forEach(r => { const d = C.parseDate(r['Start Date']); if (d && (!first || d < first)) first = d; });
    if (first) { const y = Math.floor((Date.now() - first) / (365.25 * 864e5)); if (y >= 1) out.push({ v: y + '+', l: 'Years Experience', i: 'trophy' }); }
    const tr = rows('training').filter(r => /training|certificate/i.test(r.Type || '')).length;
    if (tr) out.push({ v: tr + (tr > 1 ? '+' : ''), l: 'Trainings & Certifications', i: 'award' });
    const act = rows('professional').length + rows('market').length + rows('sales').length;
    if (act) out.push({ v: act + '+', l: 'Professional Activities', i: 'users' });
    const places = rows('travel').length;
    if (places) out.push({ v: places + '+', l: 'Places Visited', i: 'plane' });
    const posts = rows('blog').length;
    if (posts) out.push({ v: posts, l: posts > 1 ? 'Blog Posts' : 'Blog Post', i: 'pen' });
    const photos = rows('gallery').length + rows('travel').reduce((n, r) => n + photosOf(r).length + (r['Cover Image'] ? 1 : 0), 0);
    if (photos) out.push({ v: photos + '+', l: 'Photos & Memories', i: 'image' });
    return out.slice(0, 4);
  }

  /* ───────── Pages ───────── */
  const pages = {};

  pages[''] = function home() {
    const st = String(S['Show Stats'] || 'Yes').toLowerCase() !== 'no' ? stats() : [];
    const hb = S['Hero Background Image'];
    const hero = '<section class="hero"><div class="hero-bg">' + (hb ? img(hb, 1920, '') : '') + '</div><div class="hero-arc a1"></div><div class="hero-arc a2"></div>' +
      '<div class="container hero-inner"><div class="hero-text">' +
      (P.Greeting ? '<div class="hero-hello">' + esc(P.Greeting) + '</div>' : '') +
      '<h1>' + nameHtml() + '</h1>' +
      (P.Designation ? '<p class="hero-role">' + esc(P.Designation) + (P.Territory ? ' <span style="opacity:.6">|</span> ' + esc(P.Territory) : '') + '</p>' : '') +
      (P.Company ? '<p class="hero-company">' + esc(P.Company) + '</p>' : '') +
      (P['Hero Tagline'] ? '<div class="hero-quote">' + icon('quote') + '<span>' + esc(P['Hero Tagline']) + '</span></div>' : '') +
      (socialsHtml() ? '<div class="socials">' + socialsHtml() + '</div>' : '') +
      '<div class="hero-actions">' + cvLink() + '<a class="btn btn-ghost" href="#/contact">' + icon('send') + ' Contact Me</a>' +
      (!P['CV File'] ? '<a class="btn btn-gold" href="#/about">' + icon('user') + ' About Me</a>' : '') + '</div></div>' +
      '<div class="hero-photo"><div class="ring"></div>' + photoOrInitials(P['Profile Photo'], 900) + '</div>' +
      '<div class="hero-side">' + (P['Hero Script Line'] ? '<div class="hero-script">' + esc(P['Hero Script Line']) + '</div>' : '') +
      st.map(s => '<div class="stat">' + icon(s.i) + '<div><b>' + esc(s.v) + '</b><span>' + esc(s.l) + '</span></div></div>').join('') +
      '</div></div></section>';

    const tiles = [
      { r: 'about', t: 'About Me', s: 'Know More', i: 'user' },
      { r: 'education', t: 'Education', s: 'My Education', i: 'grad' },
      { r: 'experience', t: 'Experience', s: 'My Experience', i: 'briefcase' },
      { r: 'training', t: 'Training & Skills', s: 'My Skills', i: 'award' },
      { r: 'career', t: 'Career', s: 'My Job Profile', i: 'rocket' },
      { r: 'blog', t: 'My Blog', s: 'My Thoughts', i: 'pen' },
      { r: 'gallery', t: 'Gallery', s: 'My Photos', i: 'image' },
      { r: 'travel', t: 'Travel', s: 'My Journey', i: 'plane' },
      { r: 'activities', t: 'Activities', s: 'My Activities', i: 'users' },
      { r: 'contact', t: 'Contact', s: "Let's Connect", i: 'mail' }
    ].filter(t => navVisible(C.NAV.find(n => n.route === t.r)));
    const quick = '<section class="quick"><div class="container"><div class="quick-grid">' +
      tiles.map(t => '<a class="tile reveal" href="#/' + t.r + '">' + icon(t.i) + '<b>' + t.t + '</b><small>' + t.s + '</small></a>').join('') + '</div></div></section>';

    // Cards row
    const cards = [];
    const intro = P['Short Intro'] || plain(P['About Me'], 260);
    cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('user') + 'About Me</h3><a class="link-more" href="#/about">View Details ' + icon('arrow') + '</a></div>' +
      '<div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap">' +
      (P['About Photo'] || P['Profile Photo'] ? '<div style="width:120px;flex:none">' + img(P['About Photo'] || P['Profile Photo'], 400, P['Full Name'], '') .replace('<img', '<img style="border-radius:12px;border:4px solid #fff;aspect-ratio:4/5;object-fit:cover;transform:rotate(-3deg)"') + '</div>' : '') +
      '<div style="flex:1;min-width:180px"><p style="color:var(--muted)">' + esc(intro || [P.Designation, P.Company].filter(Boolean).join(' at ')) + '</p>' +
      (P['Signature Text'] ? '<div class="signature">' + esc(P['Signature Text']) + '</div>' : '') + '</div></div></article>');

    const journey = [];
    rows('education').slice(0, 2).forEach(r => journey.push({ h: 'Education', t: r.Degree + (r['Passing Year'] && /running/i.test(r['Passing Year']) ? ' (Running)' : ''), s: r.Institution || r['Board / University'] }));
    rows('experience').slice(0, 2).forEach(r => journey.push({ h: 'Experience', t: r.Designation, s: r.Company }));
    const trn = rows('training').filter(r => /training|certificate/i.test(r.Type || '')).slice(0, 3).map(r => r.Title);
    if (trn.length) journey.push({ h: 'Training', t: trn.join(', ') });
    if (journey.length) {
      cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('grad') + 'My Journey</h3></div><ul class="timeline">' +
        journey.slice(0, 4).map(j => '<li><div class="chip muted" style="margin-bottom:4px">' + esc(j.h) + '</div><h4>' + esc(j.t) + '</h4>' + (j.s ? '<div class="meta">' + esc(j.s) + '</div>' : '') + '</li>').join('') + '</ul></article>');
    }
    const posts = byDateDesc(rows('blog'), 'Date');
    const fp = posts.find(p => String(p.Featured).toLowerCase() === 'yes') || posts[0];
    if (fp && navVisible(C.NAV.find(n => n.route === 'blog'))) {
      cards.push('<article class="card item reveal" data-href="#/blog/' + esc(fp.ID) + '"><div class="thumb">' + (fp['Cover Image'] ? img(fp['Cover Image'], 800, fp.Title) : icon('pen')) + '</div>' +
        '<div class="body"><div class="card-head" style="margin:0"><h3 style="font-size:16px">' + icon('pen') + 'My Blog</h3><a class="link-more" href="#/blog">View All ' + icon('arrow') + '</a></div>' +
        '<h3>' + esc(fp.Title) + '</h3><div class="meta-row"><span>' + icon('calendar') + esc(fmtDate(fp.Date)) + '</span></div></div></article>');
    }
    const trips = rows('travel');
    if (trips.length && navVisible(C.NAV.find(n => n.route === 'travel'))) {
      const t0 = trips[0];
      const thumbs = trips.slice(1, 4);
      cards.push('<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('plane') + 'Travel & Memories</h3><a class="link-more" href="#/travel">View All ' + icon('arrow') + '</a></div>' +
        '<div style="display:grid;grid-template-columns:' + (thumbs.length ? '2fr 1fr' : '1fr') + ';gap:8px">' +
        '<a href="#/travel" style="position:relative;border-radius:12px;overflow:hidden;min-height:180px;background:var(--surface-2)">' + img(t0['Cover Image'] || photosOf(t0)[0], 800, t0.Place).replace('<img', '<img style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0"') +
        '<span style="position:absolute;left:10px;bottom:10px;color:#fff;font-weight:600;display:flex;gap:6px;align-items:center;text-shadow:0 1px 6px #000">' + icon('pin') + esc(t0.Place) + '</span></a>' +
        (thumbs.length ? '<div style="display:grid;gap:8px">' + thumbs.map(t => '<a href="#/travel" style="border-radius:10px;overflow:hidden;background:var(--surface-2);aspect-ratio:16/10">' + img(t['Cover Image'] || photosOf(t)[0], 400, t.Place).replace('<img', '<img style="width:100%;height:100%;object-fit:cover"') + '</a>').join('') + '</div>' : '') +
        '</div></article>');
    }
    const cardsHtml = '<section class="section"><div class="container"><div class="grid ' + (cards.length >= 3 ? 'home-cards' : 'g2') + '">' + cards.join('') + '</div></div></section>';

    // Latest activities
    const acts = byDateDesc([].concat(
      rows('professional').map(r => Object.assign({ _k: 'professional' }, r)),
      rows('market').map(r => Object.assign({ _k: 'market' }, r)),
      rows('sales').map(r => Object.assign({ _k: 'sales' }, r))), 'Date').slice(0, 3);
    const actHtml = acts.length && navVisible(C.NAV.find(n => n.route === 'activities')) ? '<section class="section" style="padding-top:0"><div class="container"><div class="section-title"><h2>Latest Activities</h2><p>Field work, market visits and sales programs</p></div><div class="grid g3">' +
      acts.map(activityCard).join('') + '</div><p style="text-align:center;margin-top:24px"><a class="btn btn-line" href="#/activities">See all activities ' + icon('arrow') + '</a></p></div></section>' : '';

    return { html: hero + quick + cardsHtml + actHtml, after: bindItemLinks };
  };

  pages.about = function () {
    const facts = [
      ['user', 'Name', P['Full Name']], ['briefcase', 'Designation', P.Designation], ['building', 'Company', P.Company],
      ['pin', 'Territory', P.Territory], ['globe', 'Location', P.Location], ['mail', 'Email', P.Email]
    ].filter(f => f[2]);
    const skills = rows('training').filter(r => /skill/i.test(r.Type || '')).slice(0, 6);
    const block = (t, i, v) => v ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon(i) + esc(t) + '</h3></div><div class="prose">' + md(v) + '</div></article>' : '';
    const html = banner('user', 'About Me', 'Know more about me') +
      '<section class="section"><div class="container"><div class="grid" style="grid-template-columns:minmax(0,.8fr) minmax(0,1.4fr);gap:40px;align-items:start" id="aboutGrid">' +
      '<div class="about-photo reveal">' + photoOrInitials(P['About Photo'] || P['Profile Photo'], 900) + '</div>' +
      '<div class="reveal"><h2>Hello! I\'m ' + nameHtml() + '</h2>' +
      (P['About Me'] ? '<div class="prose">' + md(P['About Me']) + '</div>' : (P['Short Intro'] ? '<p>' + esc(P['Short Intro']) + '</p>' : '')) +
      (facts.length ? '<ul class="facts">' + facts.map(f => '<li>' + icon(f[0]) + '<div><b>' + f[1] + '</b>' + esc(f[2]) + '</div></li>').join('') + '</ul>' : '') +
      '<div class="hero-actions">' + cvLink() + '<a class="btn btn-line" href="#/contact">' + icon('send') + ' Contact Me</a></div>' +
      (P['Signature Text'] ? '<div class="signature" style="margin-top:18px">' + esc(P['Signature Text']) + '</div>' : '') +
      '</div></div></div></section>' +
      ((P['Goals & Future Plans'] || P['Thoughts & Interests'] || skills.length) ? '<section class="section" style="padding-top:0"><div class="container"><div class="grid g2">' +
        block('My Goals & Future Plans', 'rocket', P['Goals & Future Plans']) + block('My Thoughts & Interests', 'sparkle', P['Thoughts & Interests']) +
        (skills.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('award') + 'My Skills</h3><a class="link-more" href="#/training">All ' + icon('arrow') + '</a></div>' + skills.map(skillBar).join('') + '</article>' : '') +
        '</div></div></section>' : '');
    return { html, after: () => { if (innerWidth < 800) $('#aboutGrid').style.gridTemplateColumns = '1fr'; } };
  };

  pages.education = function () {
    const r = rows('education');
    const html = banner('grad', 'Education', 'My academic journey') + '<section class="section"><div class="container" style="max-width:900px">' +
      (r.length ? '<ul class="timeline">' + r.map(e =>
        '<li class="reveal"><article class="card tl-card"><div class="meta-row" style="margin-bottom:6px">' +
        (e['Start Year'] || e['Passing Year'] ? '<span class="chip">' + icon('calendar') + esc([e['Start Year'], e['Passing Year']].filter(Boolean).join(' – ')) + '</span>' : '') +
        (e.Result ? '<span class="chip muted">' + esc(e.Result) + '</span>' : '') + '</div>' +
        '<h3 style="margin:0 0 4px;font-size:20px">' + esc(e.Degree) + (e['Group / Major'] ? ' <span style="font-weight:500;color:var(--muted);font-size:16px">— ' + esc(e['Group / Major']) + '</span>' : '') + '</h3>' +
        '<div class="meta">' + esc([e.Institution, e['Board / University']].filter(Boolean).join(' · ')) + '</div>' +
        (e.Description ? '<p style="margin:10px 0 0">' + esc(e.Description) + '</p>' : '') +
        (e.Certificate ? '<p style="margin:12px 0 0"><a class="link-more" href="' + esc(C.fileUrl(e.Certificate)) + '" target="_blank" rel="noopener">' + icon('file') + 'View Certificate</a></p>' : '') +
        '</article></li>').join('') + '</ul>' : empty('grad', 'Education details coming soon')) + '</div></section>';
    return { html };
  };

  pages.experience = function () {
    const r = rows('experience');
    const html = banner('briefcase', 'Professional Experience', 'My professional journey') + '<section class="section"><div class="container" style="max-width:960px">' +
      (r.length ? '<ul class="timeline">' + r.map(e => {
        const resp = lines(e.Responsibilities), ach = lines(e.Achievements);
        return '<li class="reveal"><article class="card tl-card"><div style="display:flex;gap:16px;align-items:flex-start">' +
          (e['Company Logo'] ? '<div style="width:56px;height:56px;border-radius:12px;overflow:hidden;background:#fff;flex:none;display:grid;place-items:center">' + img(e['Company Logo'], 200, e.Company).replace('<img', '<img style="max-width:100%;max-height:100%;object-fit:contain"') + '</div>' : '') +
          '<div style="flex:1;min-width:0"><div class="meta-row" style="margin-bottom:6px">' +
          (dateRange(e['Start Date'], e['End Date'], e['Current Job']) ? '<span class="chip">' + icon('calendar') + esc(dateRange(e['Start Date'], e['End Date'], e['Current Job'])) + '</span>' : '') +
          (duration(e['Start Date'], e['End Date'], e['Current Job']) ? '<span class="chip muted">' + esc(duration(e['Start Date'], e['End Date'], e['Current Job'])) + '</span>' : '') +
          (String(e['Current Job']).toLowerCase() === 'yes' ? '<span class="chip">Current</span>' : '') + '</div>' +
          '<h3 style="margin:0 0 2px;font-size:20px">' + esc(e.Designation) + '</h3>' +
          '<div class="meta" style="color:var(--muted)">' + esc([e.Company, e.Department, e.Location].filter(Boolean).join(' · ')) + '</div>' +
          (resp.length ? '<h4 style="margin:14px 0 0;font-size:15px">Responsibilities</h4><ul class="bullets">' + resp.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
          (ach.length ? '<h4 style="margin:14px 0 0;font-size:15px">Achievements</h4><ul class="bullets">' + ach.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
          '</div></div></article></li>';
      }).join('') + '</ul>' : empty('briefcase', 'Experience details coming soon')) + '</div></section>';
    return { html };
  };

  function skillBar(s) {
    const lvl = Math.max(0, Math.min(100, parseFloat(s['Skill Level']) || 0));
    return '<div class="skill"><div class="skill-top"><span>' + esc(s.Title) + '</span>' + (lvl ? '<span class="gold">' + lvl + '%</span>' : '') + '</div>' +
      (lvl ? '<div class="bar"><i data-w="' + lvl + '"></i></div>' : '') + (s.Description ? '<small style="color:var(--muted)">' + esc(s.Description) + '</small>' : '') + '</div>';
  }

  pages.training = function () {
    const r = rows('training');
    const tr = r.filter(x => /training|certificate/i.test(x.Type || ''));
    const pro = r.filter(x => /professional/i.test(x.Type || ''));
    const per = r.filter(x => /personal/i.test(x.Type || ''));
    const other = r.filter(x => !tr.includes(x) && !pro.includes(x) && !per.includes(x));
    const trCards = tr.concat(other).map(t => '<article class="card card-pad reveal"><div class="meta-row" style="margin-bottom:8px"><span class="chip">' + esc(t.Type || 'Training') + '</span>' +
      (t.Date ? '<span>' + icon('calendar') + esc(fmtDate(t.Date)) + '</span>' : '') + (t.Duration ? '<span>' + icon('clock') + esc(t.Duration) + '</span>' : '') + '</div>' +
      '<h3 style="font-size:18px;margin:0 0 4px">' + esc(t.Title) + '</h3>' + (t.Organization ? '<div style="color:var(--muted)">' + icon('building') + ' ' + esc(t.Organization) + '</div>' : '') +
      (t.Description ? '<p style="margin:10px 0 0;font-size:15px">' + esc(t.Description) + '</p>' : '') +
      (t.Certificate ? '<p style="margin:12px 0 0"><a class="link-more" href="' + esc(C.fileUrl(t.Certificate)) + '" target="_blank" rel="noopener">' + icon('file') + 'View Certificate</a></p>' : '') + '</article>').join('');
    const html = banner('award', 'Training & Skills', 'Trainings, certificates and skills') + '<section class="section"><div class="container">' +
      (!r.length ? empty('award', 'Training & skills coming soon') : '') +
      (pro.length || per.length ? '<div class="grid g2" style="margin-bottom:40px">' +
        (pro.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('briefcase') + 'Professional Skills</h3></div>' + pro.map(skillBar).join('') + '</article>' : '') +
        (per.length ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('heart') + 'Personal Skills</h3></div>' + per.map(skillBar).join('') + '</article>' : '') + '</div>' : '') +
      (trCards ? '<div class="section-title"><h2>Trainings & Certificates</h2></div><div class="grid g3">' + trCards + '</div>' : '') +
      '</div></section>';
    return { html };
  };

  pages.career = function () {
    const r = rows('career');
    const cats = [...new Set(r.map(x => x.Category || 'Career'))];
    const html = banner('rocket', 'Career & Job', 'My career, achievements and responsibilities') + '<section class="section"><div class="container">' +
      (r.length ? cats.map(c => '<div class="section-title" style="text-align:left;margin-bottom:20px"><h2 style="font-size:24px">' + esc(c) + '</h2></div><div class="grid g2" style="margin-bottom:36px">' +
        r.filter(x => (x.Category || 'Career') === c).map(x => '<article class="card reveal" style="overflow:hidden">' + (x.Image ? img(x.Image, 900, x.Title, '').replace('<img', '<img style="width:100%;aspect-ratio:16/8;object-fit:cover"') : '') +
          '<div class="card-pad"><div class="meta-row" style="margin-bottom:6px">' + (x.Date ? '<span>' + icon('calendar') + esc(fmtDate(x.Date)) + '</span>' : '') + (x.Organization ? '<span>' + icon('building') + esc(x.Organization) + '</span>' : '') + '</div>' +
          '<h3 style="font-size:19px">' + esc(x.Title) + '</h3><div class="prose" style="font-size:15.5px">' + md(x.Description) + '</div></div></article>').join('') + '</div>').join('')
        : empty('rocket', 'Career details coming soon')) + '</div></section>';
    return { html };
  };

  /* Blog list + post */
  const state = { blogCat: 'All', blogQ: '', album: 'All', travelQ: '', actTab: 'all', actType: 'All', actQ: '' };
  pages.blog = function (id) {
    const all = byDateDesc(rows('blog'), 'Date');
    if (id) return blogPost(all, id);
    const cats = ['All', ...new Set(all.map(p => p.Category).filter(Boolean))];
    const html = banner('pen', 'My Blog', 'Thoughts, ideas & updates') + '<section class="section"><div class="container">' +
      (all.length ? '<div class="toolbar"><label class="search">' + icon('search') + '<input id="blogQ" type="search" placeholder="Search posts..." value="' + esc(state.blogQ) + '"></label>' +
        (cats.length > 2 ? '<div class="filters" id="blogCats">' + cats.map(c => '<button data-v="' + esc(c) + '" class="' + (c === state.blogCat ? 'on' : '') + '">' + esc(c) + '</button>').join('') + '</div>' : '') + '</div><div class="grid g3" id="blogList"></div>'
        : empty('pen', 'No posts yet', 'New writing will appear here soon.')) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.blogQ.toLowerCase();
          const f = all.filter(p => (state.blogCat === 'All' || p.Category === state.blogCat) && (!q || (p.Title + ' ' + p.Excerpt + ' ' + p.Content + ' ' + p.Tags).toLowerCase().includes(q)));
          $('#blogList').innerHTML = f.length ? f.map(blogCard).join('') : '<div style="grid-column:1/-1">' + empty('search', 'Nothing found', 'Try a different word.') + '</div>';
          bindItemLinks();
        };
        $('#blogQ').addEventListener('input', e => { state.blogQ = e.target.value; draw(); });
        const fc = $('#blogCats'); if (fc) fc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.blogCat = b.dataset.v; $$('button', fc).forEach(x => x.classList.toggle('on', x === b)); draw(); });
        draw();
      }
    };
  };
  function blogCard(p) {
    return '<article class="card item" data-href="#/blog/' + esc(p.ID) + '"><div class="thumb">' + (p['Cover Image'] ? img(p['Cover Image'], 800, p.Title) : icon('pen')) + '</div>' +
      '<div class="body"><div class="meta-row">' + (p.Category ? '<span class="chip">' + esc(p.Category) + '</span>' : '') + (p.Date ? '<span>' + icon('calendar') + esc(fmtDate(p.Date)) + '</span>' : '') + '</div>' +
      '<h3>' + esc(p.Title) + '</h3><p>' + esc(p.Excerpt || plain(p.Content, 150)) + '</p><span class="link-more" style="margin-top:auto">Read More ' + icon('arrow') + '</span></div></article>';
  }
  function blogPost(all, id) {
    const i = all.findIndex(p => String(p.ID) === String(id));
    if (i < 0) return pages._404();
    const p = all[i];
    document.title = p.Title + ' – ' + (P['Full Name'] || '');
    setMeta('description', p.Excerpt || plain(p.Content, 160));
    const words = plain(p.Content).split(/\s+/).length;
    const url = location.href;
    const prev = all[i + 1], next = all[i - 1];
    const html = '<section class="page-banner"><div class="container post-wrap"><div class="crumbs"><a href="#/">Home</a> / <a href="#/blog">Blog</a></div>' +
      '<h1>' + esc(p.Title) + '</h1><div class="meta-row" style="color:rgba(255,255,255,.8)">' + (p.Date ? '<span>' + icon('calendar') + esc(fmtDate(p.Date)) + '</span>' : '') +
      '<span>' + icon('clock') + Math.max(1, Math.round(words / 200)) + ' min read</span>' + (p.Category ? '<span class="chip">' + esc(p.Category) + '</span>' : '') + '</div></div></section>' +
      '<section class="section"><div class="container post-wrap">' + (p['Cover Image'] ? img(p['Cover Image'], 1600, p.Title, 'post-cover') : '') +
      '<article class="prose">' + md(p.Content || p.Excerpt) + '</article>' +
      (list(p.Tags).length ? '<div class="tags">' + list(p.Tags).map(t => '<span class="pill">#' + esc(t) + '</span>').join('') + '</div>' : '') +
      '<div class="share"><b style="margin-right:6px">Share:</b>' +
      '<a target="_blank" rel="noopener" aria-label="Facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">' + icon('facebook') + '</a>' +
      '<a target="_blank" rel="noopener" aria-label="LinkedIn" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url) + '">' + icon('linkedin') + '</a>' +
      '<a target="_blank" rel="noopener" aria-label="WhatsApp" href="https://wa.me/?text=' + encodeURIComponent(p.Title + ' ' + url) + '">' + icon('whatsapp') + '</a>' +
      '<button id="copyLink" aria-label="Copy link">' + icon('copy') + '</button></div>' +
      '<div class="grid g2" style="margin-top:30px">' + (prev ? '<a class="card card-pad" href="#/blog/' + esc(prev.ID) + '"><small style="color:var(--muted)">← Previous</small><h4 style="margin:4px 0 0">' + esc(prev.Title) + '</h4></a>' : '<span></span>') +
      (next ? '<a class="card card-pad" style="text-align:right" href="#/blog/' + esc(next.ID) + '"><small style="color:var(--muted)">Next →</small><h4 style="margin:4px 0 0">' + esc(next.Title) + '</h4></a>' : '') + '</div>' +
      '</div></section>';
    return {
      html, title: p.Title, after() {
        $('#copyLink').addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(url).then(() => toast('Link copied')); });
        $$('.prose img').forEach((im, k, arr) => { im.style.cursor = 'zoom-in'; im.addEventListener('click', () => lightbox(arr.map(x => ({ src: x.src, cap: x.alt })), k)); });
      }
    };
  }

  /* Gallery */
  pages.gallery = function () {
    const all = byDateDesc(rows('gallery'), 'Date').filter(g => g.Image);
    const albums = ['All', ...new Set(all.map(g => g.Album).filter(Boolean))];
    const html = banner('image', 'My Gallery', 'Photos & memories') + '<section class="section"><div class="container">' +
      (all.length ? (albums.length > 2 ? '<div class="toolbar"><div class="filters" id="albums">' + albums.map(a => '<button data-v="' + esc(a) + '" class="' + (a === state.album ? 'on' : '') + '">' + esc(a) + '</button>').join('') + '</div></div>' : '') +
        '<div class="masonry" id="gal"></div>' : empty('image', 'Photos coming soon')) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const f = all.filter(g => state.album === 'All' || g.Album === state.album);
          $('#gal').innerHTML = f.map((g, i) => '<figure data-i="' + i + '">' + img(g.Image, 900, g.Title || g.Caption) + (g.Title || g.Caption ? '<figcaption>' + esc(g.Title || g.Caption) + '</figcaption>' : '') + '</figure>').join('');
          $('#gal').onclick = (e) => { const fig = e.target.closest('figure'); if (!fig) return; lightbox(f.map(g => ({ src: imgUrl(g.Image, 2000), fb: imgFallback(g.Image, 2000), cap: [g.Title, g.Caption, fmtDate(g.Date)].filter(Boolean).join(' — ') })), +fig.dataset.i); };
        };
        const al = $('#albums'); if (al) al.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.album = b.dataset.v; $$('button', al).forEach(x => x.classList.toggle('on', x === b)); draw(); });
        draw();
      }
    };
  };

  /* Travel */
  pages.travel = function () {
    const all = byDateDesc(rows('travel'), 'Date');
    const html = banner('plane', 'Travel & Memories', 'Places I have visited and moments I keep') + '<section class="section"><div class="container">' +
      (all.length ? '<div class="toolbar"><label class="search">' + icon('search') + '<input id="travelQ" type="search" placeholder="Search places..." value="' + esc(state.travelQ) + '"></label></div><div class="grid g3" id="travelList"></div>'
        : empty('plane', 'Travel stories coming soon')) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const q = state.travelQ.toLowerCase();
          const f = all.filter(t => !q || (t.Place + ' ' + t.Location + ' ' + t.Story).toLowerCase().includes(q));
          $('#travelList').innerHTML = f.length ? f.map(t => {
            const ph = photosOf(t), cover = t['Cover Image'] || ph[0];
            return '<article class="card item" data-travel="' + esc(t.ID) + '"><div class="thumb">' + (cover ? img(cover, 800, t.Place) : icon('plane')) +
              (ph.length ? '<span class="count">' + icon('image') + ph.length + '</span>' : '') + '</div><div class="body"><h3>' + esc(t.Place) + '</h3><div class="meta-row">' +
              (t.Location ? '<span>' + icon('pin') + esc(t.Location) + '</span>' : '') + (t.Date ? '<span>' + icon('calendar') + esc(fmtDate(t.Date)) + '</span>' : '') + '</div>' +
              (t.Story ? '<p>' + esc(plain(t.Story, 120)) + '</p>' : '') + '</div></article>';
          }).join('') : '<div style="grid-column:1/-1">' + empty('search', 'Nothing found') + '</div>';
          $$('[data-travel]').forEach(el => el.addEventListener('click', () => openDetail(all.find(t => t.ID === el.dataset.travel), 'travel')));
        };
        $('#travelQ').addEventListener('input', e => { state.travelQ = e.target.value; draw(); });
        draw();
      }
    };
  };

  /* Activities (Professional / Market / Sales) */
  const ACT_TABS = [{ k: 'all', l: 'All' }, { k: 'professional', l: 'Professional' }, { k: 'market', l: 'Market' }, { k: 'sales', l: 'Sales' }];
  function allActivities() {
    return byDateDesc([].concat(
      rows('professional').map(r => Object.assign({ _k: 'professional', _type: r['Activity Type'] || 'Professional' }, r)),
      rows('market').map(r => Object.assign({ _k: 'market', _type: 'Market Activity' }, r)),
      rows('sales').map(r => Object.assign({ _k: 'sales', _type: r['Activity Type'] || 'Sales' }, r))), 'Date');
  }
  function activityCard(a) {
    const ph = photosOf(a);
    const place = a.Location || a['Market / Area'] || a.Area;
    return '<article class="card item reveal" data-act="' + esc(a._k + ':' + a.ID) + '"><div class="thumb">' + (ph[0] ? img(ph[0], 800, a.Title) : icon(C.SECTIONS[a._k].icon)) +
      (ph.length > 1 ? '<span class="count">' + icon('image') + ph.length + '</span>' : '') + '</div><div class="body"><div class="meta-row"><span class="chip">' + esc(a._type || a['Activity Type'] || C.SECTIONS[a._k].title) + '</span>' +
      (a.Date ? '<span>' + icon('calendar') + esc(fmtDate(a.Date)) + '</span>' : '') + '</div><h3>' + esc(a.Title) + '</h3>' +
      (place ? '<div class="meta-row"><span>' + icon('pin') + esc(place) + '</span></div>' : '') +
      (a.Result ? '<div class="meta-row"><span>' + icon('trophy') + esc(a.Result) + '</span></div>' : '') +
      (a.Description ? '<p>' + esc(plain(a.Description, 120)) + '</p>' : '') + '</div></article>';
  }
  pages.activities = function () {
    const all = allActivities();
    const tabs = ACT_TABS.filter(t => t.k === 'all' || all.some(a => a._k === t.k));
    const html = banner('users', 'Professional Activities', 'Co-activities, market visits, dealer meetings, sales & team work') + '<section class="section"><div class="container">' +
      (all.length ? '<div class="toolbar"><div class="filters" id="actTabs">' + tabs.map(t => '<button data-v="' + t.k + '" class="' + (t.k === state.actTab ? 'on' : '') + '">' + t.l + '</button>').join('') + '</div>' +
        '<label class="search">' + icon('search') + '<input id="actQ" type="search" placeholder="Search activities..." value="' + esc(state.actQ) + '"></label></div>' +
        '<div class="filters" id="actTypes" style="margin:-10px 0 24px"></div><div class="grid g3" id="actList"></div>'
        : empty('users', 'Activities coming soon')) + '</div></section>';
    return {
      html, after() {
        if (!all.length) return;
        const draw = () => {
          const base = all.filter(a => state.actTab === 'all' || a._k === state.actTab);
          const types = ['All', ...new Set(base.map(a => a._type))];
          if (!types.includes(state.actType)) state.actType = 'All';
          $('#actTypes').innerHTML = types.length > 2 ? types.map(t => '<button data-v="' + esc(t) + '" class="' + (t === state.actType ? 'on' : '') + '">' + esc(t) + '</button>').join('') : '';
          const q = state.actQ.toLowerCase();
          const f = base.filter(a => (state.actType === 'All' || a._type === state.actType) && (!q || [a.Title, a.Description, a.Location, a['Market / Area'], a.Area, a.Result].join(' ').toLowerCase().includes(q)));
          $('#actList').innerHTML = f.length ? f.map(activityCard).join('') : '<div style="grid-column:1/-1">' + empty('search', 'Nothing found') + '</div>';
          bindItemLinks(); revealNow();
        };
        $('#actTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.actTab = b.dataset.v; $$('#actTabs button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
        $('#actTypes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.actType = b.dataset.v; draw(); });
        $('#actQ').addEventListener('input', e => { state.actQ = e.target.value; draw(); });
        draw();
      }
    };
  };

  /* Contact */
  pages.contact = function () {
    const items = [];
    if (P.Email) items.push(['mail', 'Email', P.Email, 'mailto:' + P.Email]);
    if (P.Phone) items.push(['phone', 'Phone', P.Phone, 'tel:' + P.Phone.replace(/[^\d+]/g, '')]);
    if (P.WhatsApp) items.push(['whatsapp', 'WhatsApp', P.WhatsApp, 'https://wa.me/' + P.WhatsApp.replace(/\D/g, '')]);
    if (P.Address || P.Location) items.push(['pin', 'Location', P.Address || P.Location, '']);
    rows('social').forEach(r => { if (r.URL && !/email|whatsapp/i.test(r.Platform)) items.push([r.Platform, r.Platform, String(r.URL).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), C.socialHref(r.Platform, r.URL)]); });
    const showForm = String(S['Show Contact Form'] || 'Yes').toLowerCase() !== 'no';
    const html = banner('mail', 'Contact Me', "Let's connect") + '<section class="section"><div class="container"><div class="grid ' + (showForm ? 'g2' : '') + '" style="' + (showForm ? '' : 'max-width:640px;margin:0 auto') + '">' +
      '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('user') + 'Get in touch</h3></div>' +
      (items.length ? '<ul class="contact-list">' + items.map(i => '<li>' + (i[3] ? '<a href="' + esc(i[3]) + '"' + (/^http/.test(i[3]) ? ' target="_blank" rel="noopener"' : '') + '>' : '<div>') +
        '<span class="ic-wrap">' + icon(i[0]) + '</span><span><small>' + esc(i[1]) + '</small>' + esc(i[2]) + '</span>' + (i[3] ? '</a>' : '</div>') + '</li>').join('') + '</ul>'
        : '<p style="color:var(--muted)">Contact details will be added soon.</p>') + '</article>' +
      (showForm ? '<article class="card card-pad reveal"><div class="card-head"><h3>' + icon('send') + 'Send a message</h3></div>' +
        '<form class="form" id="contactForm" novalidate><input name="name" placeholder="Your Name *" required maxlength="100"><input name="email" type="email" placeholder="Your Email" maxlength="120">' +
        '<input name="phone" placeholder="Your Phone" maxlength="40"><input name="subject" placeholder="Subject" maxlength="150"><textarea name="message" placeholder="Your Message *" required maxlength="3000"></textarea>' +
        '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn btn-gold" type="submit">' + icon('send') + ' Send Message</button></form></article>' : '') +
      '</div></div></section>';
    return {
      html, after() {
        const f = $('#contactForm'); if (!f) return;
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(f).entries());
          if (!d.name.trim() || !d.message.trim()) return toast('Please write your name and message');
          const b = f.querySelector('button'); b.disabled = true; b.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span> Sending...';
          try {
            const r = await C.apiPost(Object.assign({ action: 'contact' }, d));
            if (r.ok) { f.reset(); toast('Thank you! Your message has been sent.'); } else toast(r.error || 'Could not send. Please try again.');
          } catch (err) { toast('Could not send. Please check your connection.'); }
          b.disabled = false; b.innerHTML = icon('send') + ' Send Message';
        });
      }
    };
  };

  pages._404 = function () {
    return { html: '<div class="container section">' + empty('search', 'Page not found', 'The page you are looking for does not exist.') + '<p style="text-align:center;margin-top:20px"><a class="btn btn-gold" href="#/">Go Home</a></p></div>' };
  };

  /* ───────── Detail modal (travel & activities) ───────── */
  function openDetail(r, kind) {
    if (!r) return;
    const ph = photosOf(r);
    const cover = kind === 'travel' ? (r['Cover Image'] || ph[0]) : ph[0];
    const gallery = kind === 'travel' ? [r['Cover Image']].concat(ph).filter(Boolean) : ph;
    const place = r.Location || r['Market / Area'] || r.Area;
    const vid = C.youtubeEmbed(r['Video Link']);
    const m = $('#modal');
    m.innerHTML = '<div class="modal-box"><button class="icon-btn modal-close" aria-label="Close">' + icon('x') + '</button>' +
      (cover ? img(cover, 1600, r.Place || r.Title, 'modal-cover') : '') + '<div class="modal-body">' +
      '<div class="meta-row" style="margin-bottom:8px">' + (r._type ? '<span class="chip">' + esc(r._type) + '</span>' : '') + (r.Date ? '<span>' + icon('calendar') + esc(fmtDate(r.Date)) + '</span>' : '') + (place ? '<span>' + icon('pin') + esc(place) + '</span>' : '') + '</div>' +
      '<h2>' + esc(r.Place || r.Title) + '</h2>' + (r.Result ? '<p><span class="chip">' + icon('trophy') + esc(r.Result) + '</span></p>' : '') +
      '<div class="prose">' + md(r.Story || r.Description) + '</div>' +
      (vid ? '<div class="video"><iframe src="' + esc(vid) + '" allowfullscreen loading="lazy" title="Video"></iframe></div>' : (r['Video Link'] ? '<p><a class="link-more" target="_blank" rel="noopener" href="' + esc(r['Video Link']) + '">' + icon('play') + 'Watch video</a></p>' : '')) +
      (gallery.length > 1 || (gallery.length === 1 && !cover) ? '<div class="photo-strip" style="margin-top:18px">' + gallery.map((g, i) => '<button data-i="' + i + '" aria-label="Open photo">' + img(g, 400, '') + '</button>').join('') + '</div>' : '') +
      '</div></div>';
    m.classList.add('open'); document.body.style.overflow = 'hidden';
    const close = () => { m.classList.remove('open'); document.body.style.overflow = ''; };
    m.onclick = (e) => {
      if (e.target === m || e.target.closest('.modal-close')) return close();
      const b = e.target.closest('.photo-strip button');
      if (b) lightbox(gallery.map(g => ({ src: imgUrl(g, 2000), fb: imgFallback(g, 2000), cap: r.Place || r.Title })), +b.dataset.i);
      if (e.target.classList.contains('modal-cover')) lightbox(gallery.map(g => ({ src: imgUrl(g, 2000), fb: imgFallback(g, 2000), cap: r.Place || r.Title })), 0);
    };
    m._close = close;
  }
  function bindItemLinks() {
    $$('[data-href]').forEach(el => { el.onclick = (e) => { if (e.target.closest('a')) return; location.hash = el.dataset.href; }; });
    $$('[data-act]').forEach(el => {
      el.onclick = () => { const [k, id] = el.dataset.act.split(':'); const a = allActivities().find(x => x._k === k && x.ID === id); openDetail(a, 'activity'); };
    });
  }

  /* ───────── Lightbox ───────── */
  let LB = { items: [], i: 0 };
  function lightbox(items, i) {
    LB = { items, i: i || 0 };
    const el = $('#lightbox');
    el.innerHTML = '<span class="lb-count"></span><img alt=""><div class="cap"></div>' +
      '<button class="lb-btn lb-close" aria-label="Close">' + icon('x') + '</button>' +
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
    if ($('#lightbox').classList.contains('open')) {
      if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowRight') stepLB(1); if (e.key === 'ArrowLeft') stepLB(-1);
    } else if (e.key === 'Escape' && $('#modal').classList.contains('open')) $('#modal')._close();
  });

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }

  /* ───────── Router ───────── */
  let io = null;
  function revealNow() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(el => el.classList.add('in')); return; }
    if (!io) io = new IntersectionObserver((es) => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); $$('.bar i', en.target).forEach(b => b.style.width = b.dataset.w + '%'); io.unobserve(en.target); }
    }), { threshold: .08 });
    $$('.reveal:not(.in)').forEach(el => io.observe(el));
  }
  function route(isRefresh) {
    if (!DATA) return;
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const name = parts[0] || '';
    const hidden = hiddenSet();
    const fn = (!hidden.has(name) && pages[name] && name[0] !== '_') ? pages[name] : pages._404;
    const res = fn(parts[1]);
    const main = $('#main');
    const y = scrollY;
    main.innerHTML = res.html;
    if (res.after) res.after();
    revealNow();
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === name));
    $('#nav').classList.remove('open'); $('#menuBtn').innerHTML = icon('menu');
    if (!res.title) document.title = (name ? (C.NAV.find(n => n.route === name) || {}).label + ' – ' : '') + (S['Site Title'] || P['Full Name'] || '');
    if (isRefresh) scrollTo(0, y); else scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => {
    const m = $('#modal'); if (m.classList.contains('open')) m._close();
    if ($('#lightbox').classList.contains('open')) closeLB();
    route();
  });

  load();
})();
