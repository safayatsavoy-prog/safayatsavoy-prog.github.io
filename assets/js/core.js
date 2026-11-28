/* Shared code for the public website and the Admin Panel. */
(function () {
  'use strict';
  const CFG = window.SITE_CONFIG || {};
  const API = (CFG.API_URL || '').trim();
  const DEMO = !API;

  /* ───────── Content structure (matches the Master Sheet tabs) ───────── */
  const STATUS = ['Published', 'Draft'];
  const SECTIONS = {
    education: {
      sheet: 'Education', title: 'Education', bn: 'শিক্ষাগত যোগ্যতা', icon: 'grad', route: 'education', folder: 'education',
      titleField: 'Degree', subField: 'Institution', dateField: 'Passing Year',
      fields: [
        { k: 'Degree', label: 'ডিগ্রি / পরীক্ষা (যেমন: MBA, BBA, HSC)', req: true },
        { k: 'Institution', label: 'প্রতিষ্ঠানের নাম' },
        { k: 'Board / University', label: 'বোর্ড / বিশ্ববিদ্যালয়' },
        { k: 'Group / Major', label: 'বিভাগ / Major' },
        { k: 'Start Year', label: 'শুরুর সাল', half: true },
        { k: 'Passing Year', label: 'পাসের সাল (চলমান হলে "Running")', half: true },
        { k: 'Result', label: 'ফলাফল (CGPA / GPA / Class)' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Certificate', label: 'সার্টিফিকেট (ফাইল)', type: 'file', publicField: 'Certificate Public' }
      ]
    },
    experience: {
      sheet: 'Work Experience', title: 'Professional Experience', bn: 'চাকরির অভিজ্ঞতা', icon: 'briefcase', route: 'experience', folder: 'experience',
      titleField: 'Designation', subField: 'Company', dateField: 'Start Date',
      fields: [
        { k: 'Designation', label: 'পদবি', req: true },
        { k: 'Company', label: 'কোম্পানির নাম', req: true },
        { k: 'Department', label: 'বিভাগ / Department' },
        { k: 'Location', label: 'কর্মস্থল / Territory' },
        { k: 'Start Date', label: 'যোগদানের তারিখ', type: 'month', half: true },
        { k: 'End Date', label: 'শেষ তারিখ', type: 'month', half: true },
        { k: 'Current Job', label: 'বর্তমানে এখানে কাজ করছি', type: 'yesno' },
        { k: 'Responsibilities', label: 'দায়িত্বসমূহ (প্রতিটি নতুন লাইনে)', type: 'textarea' },
        { k: 'Achievements', label: 'অর্জনসমূহ (প্রতিটি নতুন লাইনে)', type: 'textarea' },
        { k: 'Company Logo', label: 'কোম্পানির লোগো', type: 'image' }
      ]
    },
    training: {
      sheet: 'Training & Skills', title: 'Training & Skills', bn: 'ট্রেনিং ও দক্ষতা', icon: 'award', route: 'training', folder: 'training',
      titleField: 'Title', subField: 'Organization', dateField: 'Date',
      fields: [
        { k: 'Type', label: 'ধরন', type: 'select', options: ['Training', 'Certificate', 'Professional Skill', 'Personal Skill'], req: true },
        { k: 'Title', label: 'নাম / শিরোনাম', req: true },
        { k: 'Organization', label: 'প্রতিষ্ঠান (ট্রেনিং/সার্টিফিকেটের জন্য)' },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Duration', label: 'সময়কাল (যেমন: 3 days)', half: true },
        { k: 'Skill Level', label: 'দক্ষতার মাত্রা % (শুধু Skill-এর জন্য)', type: 'number' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Certificate', label: 'সার্টিফিকেট (ফাইল/ছবি)', type: 'file', publicField: 'Certificate Public' }
      ]
    },
    career: {
      sheet: 'Career & Job', title: 'Career & Job', bn: 'ক্যারিয়ার ও অর্জন', icon: 'rocket', route: 'career', folder: 'experience',
      titleField: 'Title', subField: 'Category', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Category', label: 'ধরন', type: 'select', options: ['Career Summary', 'Achievement', 'Award', 'Project', 'Responsibility'] },
        { k: 'Organization', label: 'প্রতিষ্ঠান' },
        { k: 'Date', label: 'তারিখ', type: 'date' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Image', label: 'ছবি', type: 'image' }
      ]
    },
    blog: {
      sheet: 'Blog & Writing', title: 'My Blog & Writing', bn: 'ব্লগ ও লেখা', icon: 'pen', route: 'blog', folder: 'blog',
      titleField: 'Title', subField: 'Category', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Category', label: 'ক্যাটাগরি (যেমন: Life, Career, Travel)', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Tags', label: 'ট্যাগ (কমা দিয়ে আলাদা)' },
        { k: 'Excerpt', label: 'সংক্ষিপ্ত সারাংশ (২-৩ লাইন)', type: 'textarea' },
        { k: 'Content', label: 'পুরো লেখা', type: 'richtext' },
        { k: 'Cover Image', label: 'কভার ছবি', type: 'image' },
        { k: 'Featured', label: 'হোম পেজে বিশেষভাবে দেখাবে', type: 'yesno' }
      ]
    },
    gallery: {
      sheet: 'Personal Gallery', title: 'My Gallery', bn: 'গ্যালারি', icon: 'image', route: 'gallery', folder: 'gallery',
      titleField: 'Title', subField: 'Album', dateField: 'Date', bulkImage: 'Image',
      fields: [
        { k: 'Image', label: 'ছবি', type: 'image', req: true },
        { k: 'Title', label: 'শিরোনাম' },
        { k: 'Album', label: 'অ্যালবাম (যেমন: Family, Office, Friends)', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Caption', label: 'ক্যাপশন', type: 'textarea' }
      ]
    },
    travel: {
      sheet: 'Travel & Memories', title: 'Travel & Memories', bn: 'ভ্রমণ ও স্মৃতি', icon: 'plane', route: 'travel', folder: 'travel',
      titleField: 'Place', subField: 'Location', dateField: 'Date',
      fields: [
        { k: 'Place', label: 'স্থানের নাম', req: true },
        { k: 'Location', label: 'জেলা / দেশ', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Story', label: 'ভ্রমণের গল্প ও স্মৃতি', type: 'textarea' },
        { k: 'Cover Image', label: 'কভার ছবি', type: 'image' },
        { k: 'Photos', label: 'আরও ছবি', type: 'images' },
        { k: 'Video Link', label: 'ভিডিও লিংক (YouTube বা Drive)' }
      ]
    },
    professional: {
      sheet: 'Professional Activities', title: 'Professional Activities', bn: 'পেশাগত কার্যক্রম', icon: 'users', route: 'activities', folder: 'professional',
      titleField: 'Title', subField: 'Activity Type', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Activity Type', label: 'ধরন', type: 'select', options: ['Co-Activity', 'Dealer Meeting', 'Market Visit', 'Business Development', 'Team Activity', 'Training Session', 'Other'] },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Location', label: 'স্থান', half: true },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ]
    },
    market: {
      sheet: 'Market Activities', title: 'Market Activities', bn: 'মার্কেট কার্যক্রম', icon: 'store', route: 'activities', folder: 'market',
      titleField: 'Title', subField: 'Market / Area', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Market / Area', label: 'মার্কেট / এলাকা', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ]
    },
    sales: {
      sheet: 'Sales Activities', title: 'Sales Activities', bn: 'সেলস কার্যক্রম', icon: 'trend', route: 'activities', folder: 'sales',
      titleField: 'Title', subField: 'Activity Type', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Activity Type', label: 'ধরন', type: 'select', options: ['Sales Campaign', 'Target Achievement', 'Product Launch', 'Dealer Program', 'Promotion', 'Other'] },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Area', label: 'এলাকা', half: true },
        { k: 'Result', label: 'ফলাফল / অর্জন' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ]
    },
    social: {
      sheet: 'Social Media Links', title: 'Social Media Links', bn: 'সোশ্যাল মিডিয়া লিংক', icon: 'globe', folder: 'assets',
      titleField: 'Platform', subField: 'URL',
      fields: [
        { k: 'Platform', label: 'প্ল্যাটফর্ম', type: 'select', options: ['Facebook', 'LinkedIn', 'Instagram', 'YouTube', 'X (Twitter)', 'WhatsApp', 'TikTok', 'GitHub', 'Email', 'Website', 'Other'], req: true },
        { k: 'URL', label: 'লিংক (https://...)', req: true }
      ]
    }
  };

  const PERSONAL_FIELDS = [
    { k: 'Full Name', label: 'পূর্ণ নাম', def: 'Md Safayat Hossain' },
    { k: 'Greeting', label: 'নামের আগে লেখা (Hello, I\'m)' },
    { k: 'Designation', label: 'পদবি' },
    { k: 'Company', label: 'প্রতিষ্ঠান' },
    { k: 'Territory', label: 'Territory / কর্মএলাকা' },
    { k: 'Location', label: 'অবস্থান' },
    { k: 'Hero Tagline', label: 'হোম পেজের ছোট উক্তি', type: 'textarea' },
    { k: 'Short Intro', label: 'সংক্ষিপ্ত পরিচিতি (হোম পেজ)', type: 'textarea' },
    { k: 'About Me', label: 'বিস্তারিত পরিচিতি (About পেজ)', type: 'richtext' },
    { k: 'Goals & Future Plans', label: 'লক্ষ্য ও ভবিষ্যৎ পরিকল্পনা', type: 'textarea' },
    { k: 'Thoughts & Interests', label: 'চিন্তাভাবনা ও আগ্রহ', type: 'textarea' },
    { k: 'Email', label: 'ইমেইল' },
    { k: 'Phone', label: 'ফোন নম্বর' },
    { k: 'WhatsApp', label: 'WhatsApp নম্বর' },
    { k: 'Address', label: 'ঠিকানা' },
    { k: 'Profile Photo', label: 'প্রধান প্রোফাইল ছবি', type: 'image', folder: 'profile' },
    { k: 'About Photo', label: 'About পেজের ছবি', type: 'image', folder: 'profile' },
    { k: 'CV File', label: 'CV (PDF)', type: 'file', folder: 'documents', forcePublic: true },
    { k: 'Hero Script Line', label: 'হোম পেজের হাতের লেখা স্টাইলের লাইন' },
    { k: 'Signature Text', label: 'About অংশের নিচের ছোট লাইন' }
  ];

  const SETTINGS_FIELDS = [
    { k: 'Site Title', label: 'ওয়েবসাইটের শিরোনাম (ব্রাউজার ও Google-এ)' },
    { k: 'Meta Description', label: 'Google-এ দেখানোর বিবরণ (SEO)', type: 'textarea' },
    { k: 'Logo Text', label: 'লোগোর লেখা' },
    { k: 'Logo Subtitle', label: 'লোগোর নিচের লেখা' },
    { k: 'Logo Image', label: 'লোগো ছবি (ঐচ্ছিক)', type: 'image', folder: 'assets' },
    { k: 'Primary Color', label: 'প্রধান রং (Navy)', type: 'color', def: '#0B1F4B' },
    { k: 'Accent Color', label: 'হাইলাইট রং (Gold)', type: 'color', def: '#F5B301' },
    { k: 'Default Theme', label: 'ডিফল্ট মোড', type: 'select', options: ['dark', 'light'] },
    { k: 'Hero Background Image', label: 'হোম পেজের ব্যাকগ্রাউন্ড ছবি (ঐচ্ছিক)', type: 'image', folder: 'assets' },
    { k: 'Footer Quote', label: 'ফুটারের উক্তি' },
    { k: 'Footer Text', label: 'ফুটারের লেখা' },
    { k: 'Show Stats', label: 'হোম পেজে পরিসংখ্যান কার্ড দেখাবে', type: 'yesno' },
    { k: 'Show Contact Form', label: 'Contact পেজে মেসেজ ফর্ম দেখাবে', type: 'yesno' },
    { k: 'Hidden Sections', label: 'যে বিভাগগুলো লুকিয়ে রাখবেন', type: 'sections' }
  ];

  const NAV = [
    { route: '', label: 'Home', icon: 'home' },
    { route: 'about', label: 'About Me', icon: 'user' },
    { route: 'education', label: 'Education', icon: 'grad', needs: ['education'] },
    { route: 'experience', label: 'Experience', icon: 'briefcase', needs: ['experience'] },
    { route: 'training', label: 'Training', icon: 'award', needs: ['training'] },
    { route: 'career', label: 'Career', icon: 'rocket', needs: ['career'] },
    { route: 'blog', label: 'Blog', icon: 'pen', needs: ['blog'] },
    { route: 'gallery', label: 'Gallery', icon: 'image', needs: ['gallery'] },
    { route: 'travel', label: 'Travel', icon: 'plane', needs: ['travel'] },
    { route: 'activities', label: 'Activities', icon: 'users', needs: ['professional', 'market', 'sales'] },
    { route: 'contact', label: 'Contact', icon: 'mail' }
  ];

  /* ───────── Demo data (only used when API_URL is empty) ───────── */
  function demoSeed() {
    const kv = (pairs) => pairs.map(([k, v, s]) => ({ Field: k, Value: v, Status: s || 'Published' }));
    return {
      personal: kv([
        ['Full Name', 'Md Safayat Hossain'], ['Greeting', "Hello, I'm"],
        ['Designation', 'Territory Sales Manager (TSM)'], ['Company', 'Savoy Ice Cream Factory Limited'],
        ['Territory', 'Dohar Territory'], ['Location', 'Dohar, Dhaka, Bangladesh'],
        ['Hero Tagline', 'Explore my journey, achievements and the beautiful moments of my life...'],
        ['Short Intro', ''], ['About Me', ''], ['Goals & Future Plans', ''], ['Thoughts & Interests', ''],
        ['Email', ''], ['Phone', '', 'Draft'], ['WhatsApp', '', 'Draft'], ['Address', '', 'Draft'],
        ['Profile Photo', ''], ['About Photo', ''], ['CV File', ''],
        ['Hero Script Line', 'Work Hard... Dream Big...'], ['Signature Text', 'Keep Smiling...']
      ]),
      settings: [
        ['Site Title', 'Md Safayat Hossain – Personal Portfolio'],
        ['Meta Description', 'Personal portfolio of Md Safayat Hossain: career, experience, training, blog, travel and professional activities.'],
        ['Logo Text', 'SH'], ['Logo Subtitle', 'Dream • Plan • Achieve'], ['Logo Image', ''],
        ['Primary Color', '#0B1F4B'], ['Accent Color', '#F5B301'], ['Default Theme', 'dark'],
        ['Hero Background Image', ''], ['Footer Quote', 'Life is a journey, not a destination...'],
        ['Footer Text', 'Made with love for a better tomorrow'], ['Show Stats', 'Yes'],
        ['Show Contact Form', 'Yes'], ['Hidden Sections', '']
      ].map(([k, v]) => ({ Setting: k, Value: v })),
      education: [
        { ID: 'seed-edu-1', Degree: 'MBA', 'Passing Year': 'Running', Status: 'Draft', Order: '1' },
        { ID: 'seed-edu-2', Degree: 'BBA', 'Board / University': 'National University', Status: 'Draft', Order: '2' }
      ],
      experience: [
        { ID: 'seed-exp-1', Designation: 'Territory Sales Manager (TSM)', Company: 'Savoy Ice Cream Factory Limited', Department: 'Sales', Location: 'Dohar Territory', 'Current Job': 'Yes', Status: 'Draft', Order: '1' }
      ],
      training: [], career: [], blog: [], gallery: [], travel: [],
      professional: [], market: [], sales: [], social: [], messages: []
    };
  }
  const DEMO_KEY = 'sh_demo_db_v1';
  function demoDB() {
    try { const s = localStorage.getItem(DEMO_KEY); if (s) return JSON.parse(s); } catch (e) {}
    const d = demoSeed(); demoSave(d); return d;
  }
  function demoSave(d) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch (e) { console.warn('Demo storage full', e); } }
  const pub = (r) => String(r.Status || '').toLowerCase() === 'published';
  function kvToObj(rows, keyCol, onlyPub) {
    const o = {};
    (rows || []).forEach(r => { if (!r[keyCol]) return; if (onlyPub && 'Status' in r && !pub(r)) return; o[r[keyCol]] = r.Value || ''; });
    return o;
  }
  function demoPublic() {
    const d = demoDB();
    const out = { updated: new Date().toISOString(), personal: kvToObj(d.personal, 'Field', true), settings: kvToObj(d.settings, 'Setting') };
    Object.keys(SECTIONS).forEach(k => {
      out[k] = (d[k] || []).filter(pub).map(r => {
        const c = Object.assign({}, r);
        if ('Certificate Public' in c && String(c['Certificate Public']).toLowerCase() !== 'yes') c.Certificate = '';
        return c;
      });
    });
    return out;
  }
  function uid(p) { return (p || 'id') + '-' + Math.random().toString(36).slice(2, 10); }
  function nowText() { const d = new Date(); return d.toISOString().slice(0, 10) + ' ' + d.toTimeString().slice(0, 5); }

  async function demoPost(body) {
    const d = demoDB();
    const a = body.action;
    if (a === 'login') return body.password === 'demo' ? { ok: true, token: 'demo' } : { ok: false, error: 'Demo mode password is: demo' };
    if (a === 'contact') {
      d.messages.push({ ID: uid('msg'), Date: nowText(), Name: body.name, Email: body.email, Phone: body.phone, Subject: body.subject, Message: body.message, Read: 'No' });
      demoSave(d); return { ok: true };
    }
    if (a === 'getAll') return { ok: true, data: Object.assign({ folders: {}, sheetUrl: CFG.SHEET_URL, rootUrl: CFG.DRIVE_URL }, d) };
    if (a === 'saveRow') {
      const list = d[body.tab] = d[body.tab] || [];
      const row = Object.assign({}, body.row);
      if (!row.ID) row.ID = uid(body.tab.slice(0, 3));
      row.Updated = nowText(); if (!row.Status && body.tab !== 'messages') row.Status = 'Draft';
      const i = list.findIndex(r => r.ID === row.ID);
      if (i > -1) list[i] = Object.assign(list[i], row); else list.push(row);
      demoSave(d); return { ok: true, row: i > -1 ? list[i] : row };
    }
    if (a === 'deleteRow') { d[body.tab] = (d[body.tab] || []).filter(r => r.ID !== body.id); demoSave(d); return { ok: true }; }
    if (a === 'saveKV') {
      const keyCol = body.tab === 'personal' ? 'Field' : 'Setting';
      const list = d[body.tab];
      body.items.forEach(it => {
        let r = list.find(x => x[keyCol] === it.key);
        if (!r) { r = { [keyCol]: it.key }; list.push(r); }
        r.Value = it.value; if (it.status) r.Status = it.status;
      });
      demoSave(d); return { ok: true, data: list };
    }
    if (a === 'upload') {
      // demo: keep the (compressed) file inside the browser
      return { ok: true, id: '', url: body.dataUrl || ('data:' + body.mimeType + ';base64,' + body.data), name: body.name, isPublic: true };
    }
    if (a === 'backup') return { ok: true, url: '#', name: 'Demo mode: no Drive backup' };
    if (a === 'changePassword') return { ok: false, error: 'Demo mode: password is always "demo"' };
    if (a === 'setFilePublic' || a === 'logout') return { ok: true };
    return { ok: false, error: 'Unknown action' };
  }

  /* ───────── API client ───────── */
  async function apiGetPublic() {
    if (DEMO) return demoPublic();
    const res = await fetch(API + (API.includes('?') ? '&' : '?') + 'action=public&t=' + Date.now(), { method: 'GET', redirect: 'follow' });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'Could not load data');
    return j.data;
  }
  async function apiPost(body) {
    if (DEMO) return demoPost(body);
    const res = await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(body) }); // text/plain: no CORS preflight
    return res.json();
  }

  /* ───────── Helpers ───────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function driveId(url) {
    const s = String(url || '');
    if (!s || s.startsWith('data:')) return '';
    let m = s.match(/\/d\/([-\w]{20,})/) || s.match(/[?&]id=([-\w]{20,})/) || s.match(/^([-\w]{25,})$/);
    return m ? m[1] : '';
  }
  function imgUrl(url, w) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (s.startsWith('data:')) return s;
    const id = driveId(s);
    if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=w' + (w || 1200);
    return s;
  }
  function imgFallback(url, w) {
    const id = driveId(url);
    return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + (w || 1200) : '';
  }
  function fileUrl(url) {
    const id = driveId(url);
    return id ? 'https://drive.google.com/file/d/' + id + '/view' : String(url || '');
  }
  function list(v) { const t = String(v || ''); return t.split(t.includes('data:') ? /\n+/ : /[\n,]+/).map(s => s.trim()).filter(Boolean); }
  function lines(v) { return String(v || '').split(/\n+/).map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean); }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parseDate(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
    if (m) return new Date(+m[1], +m[2] - 1, +(m[3] || 1));
    m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = s.match(/^(\d{4})$/);
    if (m) return new Date(+m[1], 0, 1);
    return null;
  }
  function fmtDate(v, monthOnly) {
    const s = String(v || '').trim();
    if (!s) return '';
    if (/^\d{4}$/.test(s)) return s;
    const d = parseDate(s);
    if (!d || isNaN(d)) return s;
    const ym = /^\d{4}-\d{1,2}$/.test(s) || monthOnly;
    return ym ? MONTHS[d.getMonth()] + ' ' + d.getFullYear() : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function sortRows(rows, dateField) {
    return rows.slice().sort((a, b) => {
      const oa = parseFloat(a.Order), ob = parseFloat(b.Order);
      if (!isNaN(oa) || !isNaN(ob)) { if (isNaN(oa)) return 1; if (isNaN(ob)) return -1; if (oa !== ob) return oa - ob; }
      const da = parseDate(a[dateField]), db = parseDate(b[dateField]);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });
  }
  function byDateDesc(rows, f) {
    return rows.slice().sort((a, b) => { const da = parseDate(a[f]), db = parseDate(b[f]); return (db ? db.getTime() : 0) - (da ? da.getTime() : 0); });
  }
  /* Tiny, safe Markdown: **bold**, *italic*, # headings, - lists, > quotes, links, images */
  function md(src) {
    const text = esc(String(src || '').replace(/\r/g, ''));
    const inline = (s) => s
      .replace(/!\[([^\]]*)\]\((https?:[^)\s]+|[^)\s]+)\)/g, (m, alt, u) => '<img loading="lazy" src="' + esc(imgUrl(u.replace(/&amp;/g, '&'), 1400)) + '" alt="' + alt + '">')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    const blocks = text.split(/\n{2,}/);
    return blocks.map(b => {
      const t = b.trim();
      if (!t) return '';
      let m;
      if ((m = t.match(/^(#{1,3})\s+(.*)$/))) { const n = m[1].length + 1; return '<h' + n + '>' + inline(m[2]) + '</h' + n + '>'; }
      if (/^(&gt;)\s?/.test(t)) return '<blockquote>' + inline(t.replace(/^&gt;\s?/gm, '')).replace(/\n/g, '<br>') + '</blockquote>';
      if (t.split('\n').every(l => /^\s*[-*•]\s+/.test(l))) return '<ul>' + t.split('\n').map(l => '<li>' + inline(l.replace(/^\s*[-*•]\s+/, '')) + '</li>').join('') + '</ul>';
      if (t.split('\n').every(l => /^\s*\d+[.)]\s+/.test(l))) return '<ol>' + t.split('\n').map(l => '<li>' + inline(l.replace(/^\s*\d+[.)]\s+/, '')) + '</li>').join('') + '</ol>';
      return '<p>' + inline(t).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function plain(src, n) {
    const s = String(src || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#*>_`-]/g, '').replace(/\s+/g, ' ').trim();
    return n && s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
  }
  function youtubeEmbed(url) {
    const s = String(url || '');
    const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    const id = driveId(s);
    if (id) return 'https://drive.google.com/file/d/' + id + '/preview';
    return '';
  }

  /* ───────── Icons (inline SVG, no external library) ───────── */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    grad: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
    rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 12a22 22 0 0 1 11-9 22 22 0 0 1-9 11z"/><path d="M9 12H5l2-4h5M12 15v4l4-2v-5"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    plane: '<path d="M10.5 13.5 3 11l1.5-1.5 8 1L17 6c1-1 3-1.5 3.5-1s0 2.5-1 3.5l-4.5 4.5 1 8L14.5 22 12 14.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.5 2 4.5 5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    quote: '<path d="M10 7H6a2 2 0 0 0-2 2v4h5v5H4M20 7h-4a2 2 0 0 0-2 2v4h5v5h-5" />',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
    logout: '<path d="M15 4h4v16h-4M10 17l-5-5 5-5M5 12h11"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7M8 21v-7h8v7"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    store: '<path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9M10 21v-5h4v5"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M4 3v5h5M20 21v-5h-5"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'
  };
  const BRAND = {
    facebook: '<path fill="currentColor" stroke="none" d="M14 8.5V6.8c0-.8.5-1 1-1h2V2.2L14.3 2C11.3 2 10.5 4 10.5 6v2.5H8V12h2.5v10H14V12h2.7l.4-3.5z"/>',
    linkedin: '<path fill="currentColor" stroke="none" d="M4.5 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 8.5h3V21H3zM9 8.5h2.9v1.7c.5-.9 1.7-2 3.6-2 3.5 0 4.5 2.2 4.5 5.4V21h-3v-6.4c0-1.6-.3-3-2.1-3-1.9 0-2.9 1.1-2.9 3.1V21H9z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>',
    youtube: '<path fill="currentColor" stroke="none" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15.2V8.8l5.2 3.2z"/>',
    'x (twitter)': '<path fill="currentColor" stroke="none" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/>',
    whatsapp: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2.4-1.8-2.8-2.8l.8-1-1-2z" fill="currentColor"/>',
    tiktok: '<path fill="currentColor" stroke="none" d="M16.5 3c.3 2.2 1.6 3.6 3.8 3.8v3.1a7 7 0 0 1-3.8-1.2v6.2A5.9 5.9 0 1 1 10.6 9v3.2a2.8 2.8 0 1 0 2.8 2.8V3z"/>',
    github: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>'
  };
  function icon(name, cls) {
    const key = String(name || '').toLowerCase();
    const body = BRAND[key] || P[key] || P.globe;
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  function socialIcon(platform) {
    const p = String(platform || '').toLowerCase();
    if (BRAND[p]) return icon(p);
    if (p.includes('twitter') || p === 'x') return icon('x (twitter)');
    if (p === 'email') return icon('mail');
    return icon('globe');
  }
  function socialHref(platform, url) {
    const p = String(platform || '').toLowerCase(), u = String(url || '').trim();
    if (p === 'email' && !u.startsWith('mailto:')) return 'mailto:' + u;
    if (p === 'whatsapp' && /^\+?\d[\d\s-]+$/.test(u)) return 'https://wa.me/' + u.replace(/\D/g, '');
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    return 'https://' + u.replace(/^\/+/, '');
  }

  /* Colour helpers for theme settings */
  function hexToRgb(h) {
    const m = String(h || '').trim().match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  }
  function applyTheme(settings) {
    const root = document.documentElement;
    const p = hexToRgb(settings['Primary Color']) || [11, 31, 75];
    const a = hexToRgb(settings['Accent Color']) || [245, 179, 1];
    root.style.setProperty('--navy-rgb', p.join(','));
    root.style.setProperty('--gold-rgb', a.join(','));
  }

  /* Image compression before upload (keeps Drive and the website fast) */
  function readFile(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  async function compressImage(file, maxSide, quality) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { dataUrl: await readFile(file), type: file.type, name: file.name };
    const dataUrl = await readFile(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
    const scale = Math.min(1, (maxSide || 1920) / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const keepPng = file.type === 'image/png' && file.size < 400000;
    const type = keepPng ? 'image/png' : 'image/jpeg';
    const out = c.toDataURL(type, quality || 0.85);
    const name = file.name.replace(/\.[^.]+$/, '') + (keepPng ? '.png' : '.jpg');
    return { dataUrl: out.length < dataUrl.length || !keepPng ? out : dataUrl, type, name };
  }

  window.Core = {
    CFG, API, DEMO, STATUS, SECTIONS, PERSONAL_FIELDS, SETTINGS_FIELDS, NAV,
    apiGetPublic, apiPost, demoPublic,
    esc, driveId, imgUrl, imgFallback, fileUrl, list, lines, parseDate, fmtDate, sortRows, byDateDesc, md, plain,
    youtubeEmbed, icon, socialIcon, socialHref, applyTheme, compressImage, readFile, kvToObj, pub
  };
})();
