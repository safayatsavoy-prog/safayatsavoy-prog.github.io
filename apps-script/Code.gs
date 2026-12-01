/**
 * Md Safayat Hossain – Personal Portfolio
 * Backend API v2 (Google Apps Script, runs on YOUR Google account)
 *
 * What this does:
 *  - Gives the website only the rows marked "Published" (rows marked "Protected" need the visitor access password).
 *  - Lets the Admin Panel (admin.html) add / edit / delete / publish everything after login.
 *  - Uploads photos and files into your "My Website" Drive folders.
 *  - Saves Contact-form messages (and attachments) privately and emails you about them.
 *  - Counts visitors and blog likes.
 *  - Makes a backup copy of the Master Sheet every week automatically (and on request).
 *
 * UPDATING FROM v1 (your password stays the same):
 *  1. Replace all code here with this file → Save.
 *  2. Select "setup" → ▶ Run → allow the new permissions (email + weekly backup).
 *  3. Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy. (Same URL.)
 *
 * FIRST-TIME SETUP: change FIRST_PASSWORD, run setup, Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone), put the URL in config.js.
 */

const FIRST_PASSWORD = 'CHANGE-ME-123'; // used only if no admin password exists yet

const ROOT_FOLDER_ID = '1GRid6p0Qj4M67PptrAdWdpKUvGQI4esf'; // "My Website"
const FOLDERS = {
  profile:      { id: '1dx4f0YurGJsB3MQwIpVr3f4zA3jccfmJ', name: '01. Profile Photos' },
  gallery:      { id: '1xTgiBmcONurQsuEEPYEGKCldDbKrllM2', name: '02. Gallery' },
  travel:       { id: '19m_1NdLnjefPQNsLhd5S8ikTL8kTnNxl', name: '03. Travel & Memories' },
  education:    { id: '1-IC_-zMQnJVDvXNpSE6d30b5UU4RkmdO', name: '04. Education' },
  experience:   { id: '1d_LEWD7yiah_-lFb8vsX4OrZuWrKyOD1', name: '05. Experience' },
  training:     { id: '1wy-D_nZkelvqh6PK9edik42m3Qwgc0vi', name: '06. Training & Certificates' },
  professional: { id: '1i8Kt1PlbFJ1QoR3Zp7bauNa2GmnlFT_x', name: '07. Professional Activities' },
  market:       { id: '1Cz2BR7qEtrPk-jJ5-4d0M4U4uxANdJ8d', name: '08. Market Activities' },
  sales:        { id: '19RDYU5qXmuUxlXso2UpVIiAxJqnWKRE7', name: '09. Sales Activities' },
  blog:         { id: '1OTxM3WDui8b4YNY6xqtSd4fkGQ_ej_wn', name: '10. Blog & Writing' },
  documents:    { id: '1JPGVFXtS0YvAHyb75absG6J9bOCItYMX', name: '11. Documents & CV' },
  assets:       { id: '103oiAxBQVRxDh5da5secGLqBBHwazMhw', name: '12. Website Assets' }
};

const H = (extra) => ['ID'].concat(extra, ['Status', 'Order', 'Updated']);
const TABS = {
  personal:     { sheet: 'Personal Information', kv: true, headers: ['Field', 'Value', 'Status', 'Note'] },
  settings:     { sheet: 'Website Settings', kv: true, headers: ['Setting', 'Value', 'Note'] },
  menus:        { sheet: 'Menus', headers: H(['Key', 'Label', 'Label BN', 'Icon', 'Type', 'Content', 'Image', 'URL']) },
  education:    { sheet: 'Education', headers: H(['Degree', 'Institution', 'Board / University', 'Group / Major', 'Start Year', 'Passing Year', 'Result', 'Description', 'Certificate', 'Certificate Public', 'Logo', 'Website']) },
  experience:   { sheet: 'Work Experience', headers: H(['Designation', 'Company', 'Department', 'Location', 'Start Date', 'End Date', 'Current Job', 'Responsibilities', 'Achievements', 'Company Logo', 'Company About', 'Company Website', 'Company Cover', 'Price List', 'Price List Access', 'Offers & News']) },
  products:     { sheet: 'Company Products', headers: H(['Company', 'Product', 'Category', 'Image', 'Price', 'Description']) },
  training:     { sheet: 'Training & Skills', headers: H(['Type', 'Title', 'Organization', 'Date', 'Duration', 'Skill Level', 'Description', 'Certificate', 'Certificate Public']) },
  career:       { sheet: 'Career & Job', headers: H(['Title', 'Category', 'Organization', 'Date', 'Description', 'Image', 'Company']) },
  blog:         { sheet: 'Blog & Writing', headers: H(['Title', 'Category', 'Tags', 'Date', 'Excerpt', 'Content', 'Cover Image', 'Featured']) },
  gallery:      { sheet: 'Personal Gallery', headers: H(['Title', 'Album', 'Date', 'Image', 'Caption', 'Location', 'Tags', 'Special']) },
  videos:       { sheet: 'Videos', headers: H(['Title', 'Category', 'Date', 'Video Link', 'Thumbnail', 'Description', 'Company']) },
  travel:       { sheet: 'Travel & Memories', headers: H(['Place', 'Location', 'Date', 'Story', 'Cover Image', 'Photos', 'Video Link']) },
  professional: { sheet: 'Professional Activities', headers: H(['Title', 'Activity Type', 'Date', 'Location', 'Description', 'Images', 'Company']) },
  market:       { sheet: 'Market Activities', headers: H(['Title', 'Market / Area', 'Date', 'Description', 'Images', 'Company']) },
  sales:        { sheet: 'Sales Activities', headers: H(['Title', 'Activity Type', 'Date', 'Area', 'Result', 'Description', 'Images', 'Company']) },
  apps:         { sheet: 'My Apps', headers: H(['Name', 'Category', 'Platform', 'Description', 'App Link', 'Logo', 'Icon Color', 'Access', 'Screenshots', 'Created Date', 'Featured']) },
  websites:     { sheet: 'My Websites', headers: H(['Name', 'Category', 'Description', 'URL', 'Preview Image', 'Logo']) },
  testimonials: { sheet: 'Testimonials', headers: H(['Name', 'Designation', 'Organization', 'Photo', 'Quote', 'Date']) },
  social:       { sheet: 'Social Media Links', headers: H(['Platform', 'URL']) },
  messages:     { sheet: 'Messages', private: true, headers: ['ID', 'Date', 'Name', 'Email', 'Phone', 'Subject', 'Message', 'Read', 'Attachments'] }
};

const PUBLIC_CACHE_KEY = 'public_json_v3';

// My Apps follow your "Apps Control Register" sheet. Login IDs and passwords there are NEVER read.
const APPS_CONTROL_ID = '1WBMESnKCDITL1WOYlMPWzPyUbiUXWvHI4EIxj9aryRQ';
const APPS_CONTROL_TAB = 'আমার বানানো অ্যাপ';
const TOKEN_HOURS = 6;
const TZ = 'Asia/Dhaka';

/* ───────────────────────── Setup ───────────────────────── */

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (key) {
    const t = TABS[key];
    let sh = ss.getSheetByName(t.sheet);
    if (!sh) sh = ss.insertSheet(t.sheet);
    ensureHeaders_(sh, t.headers);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
    sh.setFrozenRows(1);
    const statusCol = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('Status') + 1;
    if (statusCol > 0 && !t.kv) {
      const rule = SpreadsheetApp.newDataValidation().requireValueInList(['Published', 'Draft', 'Protected'], true).build();
      sh.getRange(2, statusCol, sh.getMaxRows() - 1, 1).setDataValidation(rule);
    }
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_HASH')) setPassword_('ADMIN', FIRST_PASSWORD);
  Object.keys(FOLDERS).forEach(function (k) { getFolder_(k); });
  // weekly automatic backup (Sunday 3 AM)
  const has = ScriptApp.getProjectTriggers().some(function (tr) { return tr.getHandlerFunction() === 'weeklyBackup'; });
  if (!has) ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
  // touch mail permission so it is granted now
  MailApp.getRemainingDailyQuota();
  clearPublicCache_();
  Logger.log('Setup complete (v2). Now: Deploy → Manage deployments → Edit → New version → Deploy.');
}

function resetPasswordToFirstPassword() { setPassword_('ADMIN', FIRST_PASSWORD); Logger.log('Admin password reset.'); }

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🌐 My Website')
    .addItem('Refresh website now (clear cache)', 'clearPublicCache_')
    .addItem('Create backup copy now', 'menuBackup_')
    .addToUi();
}
function onEdit() { clearPublicCache_(); }
function menuBackup_() { SpreadsheetApp.getUi().alert('Backup created:\n' + createBackup_().url); }
function weeklyBackup() { createBackup_(); }

/* ───────────────────────── HTTP ───────────────────────── */

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'public';
  try {
    if (action === 'public') return json_({ ok: true, data: getPublicData_() });
    if (action === 'ping') return json_({ ok: true, version: 2, time: new Date().toISOString() });
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) { return json_({ ok: false, error: String(err && err.message || err) }); }
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'Bad request' }); }
  const a = body.action;
  try {
    if (a === 'login') return json_(login_(body.password));
    if (a === 'contact') return json_(saveContact_(body));
    if (a === 'hit') return json_(hit_(body));
    if (a === 'rate') return json_(rate_(body));
    if (a === 'like') return json_(like_(body.id));
    if (a === 'unlock') return json_(unlock_(body.password));
    if (a === 'openApp') return json_(openApp_(body.id, body.pin));
    if (!checkToken_(body.token)) return json_({ ok: false, error: 'AUTH', message: 'Please log in again.' });

    switch (a) {
      case 'getAll':         return json_({ ok: true, data: getAllData_() });
      case 'saveRow':        return json_(withLock_(function () { return saveRow_(body.tab, body.row); }));
      case 'deleteRow':      return json_(withLock_(function () { return deleteRow_(body.tab, body.id); }));
      case 'saveKV':         return json_(withLock_(function () { return saveKV_(body.tab, body.items); }));
      case 'upload':         return json_(upload_(body));
      case 'setFilePublic':  return json_(setFilePublic_(body.fileId, body.isPublic));
      case 'fileData':       return json_(fileData_(body.fileId));
      case 'backup':         return json_(createBackup_());
      case 'changePassword': return json_(changePassword_(body.oldPassword, body.newPassword));
      case 'setAccessPassword': return json_(setAccessPassword_(body.newPassword));
      case 'setAppPin':      return json_(setAppPin_(body.pin));
      case 'logout':         CacheService.getScriptCache().remove('tok_' + body.token); return json_({ ok: true });
      default:               return json_({ ok: false, error: 'Unknown action' });
    }
  } catch (err) { return json_({ ok: false, error: String(err && err.message || err) }); }
}

function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { const r = fn(); clearPublicCache_(); return r; } finally { lock.releaseLock(); }
}

/* ───────────────────────── Passwords ───────────────────────── */

function hash_(text, salt) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + text, Utilities.Charset.UTF_8));
}
function setPassword_(kind, pw) {
  const salt = Utilities.getUuid();
  const props = PropertiesService.getScriptProperties();
  props.setProperty(kind + '_SALT', salt);
  props.setProperty(kind + '_HASH', hash_(pw, salt));
}
function verify_(kind, pw) {
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty(kind + '_SALT'), h = props.getProperty(kind + '_HASH');
  return !!(salt && h && hash_(String(pw || ''), salt) === h);
}
function tooMany_(key, limit) {
  const c = CacheService.getScriptCache();
  return Number(c.get(key) || 0) >= limit;
}
function bump_(key) {
  const c = CacheService.getScriptCache();
  c.put(key, String(Number(c.get(key) || 0) + 1), 900);
}

function login_(pw) {
  if (tooMany_('login_fails', 8)) return { ok: false, error: 'Too many wrong attempts. Try again after 15 minutes.' };
  if (!verify_('ADMIN', pw)) { bump_('login_fails'); Utilities.sleep(800); return { ok: false, error: 'Wrong password' }; }
  CacheService.getScriptCache().remove('login_fails');
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('tok_' + token, '1', TOKEN_HOURS * 3600);
  return { ok: true, token: token, hours: TOKEN_HOURS };
}
function checkToken_(t) { return !!t && CacheService.getScriptCache().get('tok_' + t) === '1'; }
function changePassword_(oldPw, newPw) {
  if (!verify_('ADMIN', oldPw)) return { ok: false, error: 'Current password is wrong' };
  if (!newPw || String(newPw).length < 8) return { ok: false, error: 'New password must be at least 8 characters' };
  setPassword_('ADMIN', String(newPw));
  return { ok: true };
}
function setAccessPassword_(pw) {
  if (!pw) { ['ACCESS_SALT', 'ACCESS_HASH'].forEach(function (k) { PropertiesService.getScriptProperties().deleteProperty(k); }); return { ok: true, cleared: true }; }
  if (String(pw).length < 4) return { ok: false, error: 'Access password must be at least 4 characters' };
  setPassword_('ACCESS', String(pw));
  return { ok: true };
}

/* ───────────────────────── Data ───────────────────────── */

function sheet_(key) {
  const t = TABS[key];
  if (!t) throw new Error('Unknown section: ' + key);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(t.sheet);
  if (!sh) { sh = ss.insertSheet(t.sheet); ensureHeaders_(sh, t.headers); sh.getRange('A:Z').setNumberFormat('@'); }
  return sh;
}
function ensureHeaders_(sh, headers) {
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const current = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  if (current.join('') === '') { sh.getRange(1, 1, 1, headers.length).setValues([headers]); return headers.slice(); }
  const missing = headers.filter(function (h) { return current.indexOf(h) === -1; });
  if (missing.length) sh.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
  return current.concat(missing);
}
function readTable_(key) {
  const values = sheet_(key).getDataRange().getDisplayValues();
  if (values.length < 1) return [];
  const headers = values[0].map(String), out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (r.join('').trim() === '') continue;
    const o = {};
    headers.forEach(function (h, j) { if (h) o[h] = r[j]; });
    out.push(o);
  }
  return out;
}
const st_ = (row) => String(row.Status || '').trim().toLowerCase();
function readKV_(key, onlyPublished) {
  const keyCol = TABS[key].headers[0], obj = {};
  readTable_(key).forEach(function (r) {
    const k = String(r[keyCol] || '').trim();
    if (!k) return;
    if (onlyPublished && 'Status' in r && st_(r) !== 'published') return;
    obj[k] = r.Value;
  });
  return obj;
}
function cleanPublic_(key, r, unlocked) {
  if ('Certificate Public' in r && String(r['Certificate Public']).toLowerCase() !== 'yes' && !unlocked) r.Certificate = '';
  if (key === 'experience' && String(r['Price List Access']).toLowerCase() === 'protected' && !unlocked) {
    if (r['Price List']) r['Price List Locked'] = 'Yes';
    r['Price List'] = '';
  }
  delete r.Updated;
  return r;
}
function getPublicData_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(PUBLIC_CACHE_KEY);
  if (hit) return JSON.parse(hit);
  const data = { updated: new Date().toISOString(), protectedCounts: {} };
  Object.keys(TABS).forEach(function (key) {
    const t = TABS[key];
    if (t.private) return;
    if (t.kv) { data[key] = readKV_(key, true); return; }
    const rows = readTable_(key);
    const prot = rows.filter(function (r) { return st_(r) === 'protected'; }).length;
    if (prot) data.protectedCounts[key] = prot;
    data[key] = rows.filter(function (r) {
      // menus: built-in rows are sent even when hidden, so the website knows to hide them
      return st_(r) === 'published' || (key === 'menus' && String(r.Type).toLowerCase() === 'builtin');
    }).map(function (r) { return cleanPublic_(key, r, false); });
  });
  data.apps = getApps_().filter(function (a) { return st_(a) === 'published'; }).map(function (a) {
    const c = Object.assign({}, a);
    if (isLocked_(c)) { c['App Link'] = ''; c.Locked = 'Yes'; }
    delete c.Updated;
    return c;
  });
  data.hasAppPin = !!PropertiesService.getScriptProperties().getProperty('APPPIN_HASH');
  data.likes = JSON.parse(PropertiesService.getScriptProperties().getProperty('LIKES') || '{}');
  data.hasAccessPassword = !!PropertiesService.getScriptProperties().getProperty('ACCESS_HASH');
  const text = JSON.stringify(data);
  if (text.length < 95000) cache.put(PUBLIC_CACHE_KEY, text, 600);
  return data;
}
function clearPublicCache_() { CacheService.getScriptCache().remove(PUBLIC_CACHE_KEY); }

function unlock_(pw) {
  if (tooMany_('unlock_fails', 10)) return { ok: false, error: 'Too many attempts. Try again later.' };
  if (!verify_('ACCESS', pw)) { bump_('unlock_fails'); Utilities.sleep(600); return { ok: false, error: 'Wrong access password' }; }
  const data = {};
  Object.keys(TABS).forEach(function (key) {
    const t = TABS[key];
    if (t.private || t.kv || key === 'apps') return;
    const rows = readTable_(key).filter(function (r) {
      const s = st_(r);
      if (s === 'protected') return true;
      if (s !== 'published') return false;
      return (key === 'experience' && String(r['Price List Access']).toLowerCase() === 'protected') ||
        ('Certificate Public' in r && r.Certificate && String(r['Certificate Public']).toLowerCase() !== 'yes');
    });
    if (rows.length) data[key] = rows.map(function (r) { return cleanPublic_(key, r, true); });
  });
  return { ok: true, data: data };
}

function getAllData_() {
  const data = {};
  Object.keys(TABS).forEach(function (key) { data[key] = readTable_(key); });
  data.folders = {};
  Object.keys(FOLDERS).forEach(function (k) { data.folders[k] = 'https://drive.google.com/drive/folders/' + FOLDERS[k].id; });
  data.sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  data.rootUrl = 'https://drive.google.com/drive/folders/' + ROOT_FOLDER_ID;
  const props = PropertiesService.getScriptProperties();
  data.visits = JSON.parse(props.getProperty('VISITS') || '{}');
  data.visitLog = tailRows_('Visitors', 400);
  data.ratings = tailRows_('Ratings', 400);
  data.appsMerged = getApps_();
  data.appsControlUrl = 'https://docs.google.com/spreadsheets/d/' + APPS_CONTROL_ID + '/edit';
  data.hasAppPin = !!props.getProperty('APPPIN_HASH');
  data.likes = JSON.parse(props.getProperty('LIKES') || '{}');
  data.hasAccessPassword = !!props.getProperty('ACCESS_HASH');
  data.backendVersion = 4;
  return data;
}

function nowText_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }

function saveRow_(key, row) {
  const t = TABS[key];
  if (!t || t.kv) throw new Error('Cannot save rows in ' + key);
  const sh = sheet_(key);
  let headers = ensureHeaders_(sh, t.headers);
  const extra = Object.keys(row).filter(function (k) { return headers.indexOf(k) === -1 && /^[\w\s\/&()%-]{1,40}$/.test(k); });
  if (extra.length) { sh.getRange(1, headers.length + 1, 1, extra.length).setValues([extra]); headers = headers.concat(extra); }
  if (!row.ID) row.ID = key.slice(0, 3) + '-' + Utilities.getUuid().slice(0, 8);
  if (headers.indexOf('Updated') > -1) row.Updated = nowText_();
  const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(function (r) { return r[0]; });
  let rowIndex = ids.indexOf(String(row.ID)) + 1;
  if (rowIndex < 2 && headers.indexOf('Status') > -1 && !row.Status) row.Status = 'Draft'; // only for new rows
  const current = rowIndex > 1 ? sh.getRange(rowIndex, 1, 1, headers.length).getDisplayValues()[0] : [];
  const values = headers.map(function (h, j) {
    const v = (h in row) ? row[h] : (current[j] || '');
    return v === null || v === undefined ? '' : String(v);
  });
  if (rowIndex < 2) rowIndex = sh.getLastRow() + 1;
  sh.getRange(rowIndex, 1, 1, headers.length).setNumberFormat('@').setValues([values]);
  const saved = {};
  headers.forEach(function (h, j) { saved[h] = values[j]; });
  return { ok: true, row: saved };
}
function deleteRow_(key, id) {
  const t = TABS[key];
  if (!t || t.kv) throw new Error('Cannot delete in ' + key);
  const sh = sheet_(key);
  const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(function (r) { return r[0]; });
  const idx = ids.indexOf(String(id));
  if (idx < 1) return { ok: false, error: 'Not found' };
  sh.deleteRow(idx + 1);
  return { ok: true };
}
function saveKV_(key, items) {
  const t = TABS[key];
  if (!t || !t.kv) throw new Error('Not a settings tab: ' + key);
  const sh = sheet_(key);
  const headers = ensureHeaders_(sh, t.headers);
  const data = sh.getDataRange().getDisplayValues();
  const index = {};
  for (let i = 1; i < data.length; i++) index[String(data[i][0]).trim()] = i + 1;
  const vCol = headers.indexOf('Value') + 1, sCol = headers.indexOf('Status') + 1;
  (items || []).forEach(function (it) {
    const k = String(it.key || '').trim();
    if (!k) return;
    let r = index[k];
    if (!r) { r = sh.getLastRow() + 1; index[k] = r; sh.getRange(r, 1).setNumberFormat('@').setValue(k); }
    sh.getRange(r, vCol).setNumberFormat('@').setValue(it.value == null ? '' : String(it.value));
    if (sCol > 0 && it.status) sh.getRange(r, sCol).setValue(it.status);
  });
  return { ok: true, data: readTable_(key) };
}

/* ───────────────────────── My Apps (from Apps Control) ───────────────────────── */

function readAppsControl_() {
  try {
    const sh = SpreadsheetApp.openById(APPS_CONTROL_ID).getSheetByName(APPS_CONTROL_TAB);
    if (!sh) return null;
    const v = sh.getDataRange().getDisplayValues();
    const h = v[0].map(String);
    const col = function (name) { return h.indexOf(name); };
    const g = function (r, name) { const i = col(name); return i > -1 ? String(r[i] || '').trim() : ''; };
    const out = [];
    for (let i = 1; i < v.length; i++) {
      const r = v[i];
      const id = g(r, 'ID'), name = g(r, 'অ্যাপের নাম');
      if (!id || !name) continue;
      const status = g(r, 'স্ট্যাটাস').toLowerCase();
      const access = g(r, 'অ্যাক্সেস');
      const cat = g(r, 'হোমের ভাগ') || g(r, 'অ্যাপের ধরন');
      out.push({
        ID: id, Name: name, Category: cat, Platform: g(r, 'প্ল্যাটফর্ম'), Description: g(r, 'কেন বানালাম'),
        'App Link': g(r, 'অ্যাপ লিংক'), Logo: g(r, 'লোগো লিংক'), 'Icon Color': g(r, 'আইকনের রং'),
        Access: /খোলা|open/i.test(access) ? 'Open for all' : 'Login required',
        'Created Date': g(r, 'তৈরির তারিখ'), Order: g(r, 'ক্রম'), Featured: /most used/i.test(cat) ? 'Yes' : 'No',
        Status: status === 'active' ? 'Published' : 'Draft', Source: 'Apps Control'
      });
    }
    return out;
  } catch (e) { return null; }
}
/** Apps Control is the main list. Rows in this sheet's "My Apps" tab add extra apps, or add screenshots to an app with the same ID. */
function getApps_() {
  const local = readTable_('apps');
  const ctl = readAppsControl_();
  if (!ctl) return local;
  const byId = {};
  local.forEach(function (r) { byId[r.ID] = r; });
  const merged = ctl.map(function (a) {
    const extra = byId[a.ID];
    if (extra) { if (extra.Screenshots) a.Screenshots = extra.Screenshots; delete byId[a.ID]; }
    return a;
  });
  Object.keys(byId).forEach(function (id) { if (byId[id].Source !== 'Apps Control') merged.push(byId[id]); });
  return merged;
}
function isLocked_(a) { return !/open/i.test(String(a.Access || '')); }
function setAppPin_(pin) {
  if (!pin) { ['APPPIN_SALT', 'APPPIN_HASH'].forEach(function (k) { PropertiesService.getScriptProperties().deleteProperty(k); }); clearPublicCache_(); return { ok: true, cleared: true }; }
  if (String(pin).length < 4) return { ok: false, error: 'PIN must be at least 4 characters' };
  setPassword_('APPPIN', String(pin)); clearPublicCache_();
  return { ok: true };
}
function openApp_(id, pin) {
  if (tooMany_('apppin_fails', 10)) return { ok: false, error: 'Too many wrong PINs. Try again after 15 minutes.' };
  const app = getApps_().filter(function (a) { return String(a.ID) === String(id) && st_(a) === 'published'; })[0];
  if (!app) return { ok: false, error: 'App not found' };
  if (!isLocked_(app)) return { ok: true, url: app['App Link'] };
  if (!verify_('APPPIN', pin)) { bump_('apppin_fails'); Utilities.sleep(600); return { ok: false, error: 'Wrong PIN' }; }
  return { ok: true, url: app['App Link'] };
}

/* ───────────────────────── Visitors & likes ───────────────────────── */

function hit_(body) {
  body = body || {};
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: true };
  try {
    const props = PropertiesService.getScriptProperties();
    const v = JSON.parse(props.getProperty('VISITS') || '{}');
    const day = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    v.total = (v.total || 0) + 1;
    v.days = v.days || {};
    v.days[day] = (v.days[day] || 0) + 1;
    const keys = Object.keys(v.days).sort();
    while (keys.length > 120) delete v.days[keys.shift()];
    props.setProperty('VISITS', JSON.stringify(v));
    if (!tooMany_('hits_burst', 600)) {
      bump_('hits_burst');
      // approximate area only (city/region from the visitor's internet connection); no IP address is stored
      const clip = function (x, n) { return String(x || '').replace(/[<>=]/g, '').slice(0, n || 60); };
      appendLog_('Visitors', ['Time', 'Area', 'Region', 'Country', 'Device', 'Came From', 'Page'],
        [nowText_(), clip(body.area), clip(body.region), clip(body.country), clip(body.device, 20), clip(body.ref, 80), clip(body.page, 40)], 5000);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* Star rating (and an optional email) given when a visitor leaves the website */
function rate_(body) {
  const stars = Math.max(0, Math.min(5, parseInt(body.stars, 10) || 0));
  const email = String(body.email || '').trim().slice(0, 120);
  if (!stars && !email) return { ok: false };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Bad email' };
  if (tooMany_('rate_burst', 200)) return { ok: false };
  bump_('rate_burst');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false };
  try {
    const clip = function (x, n) { return String(x || '').replace(/^[=+\-@]/, "'").slice(0, n || 60); };
    appendLog_('Ratings', ['Time', 'Stars', 'Email', 'Area', 'Comment'], [nowText_(), stars || '', clip(email, 120), clip(body.area), clip(body.comment, 300)], 5000);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function appendLog_(name, headers, row, maxRows) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold'); sh.setFrozenRows(1); sh.getRange('A:Z').setNumberFormat('@'); }
  sh.appendRow(row);
  const extra = sh.getLastRow() - 1 - maxRows;
  if (extra > 0) sh.deleteRows(2, extra);
}
function tailRows_(name, n) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const last = sh.getLastRow(), cols = sh.getLastColumn(), from = Math.max(2, last - n + 1);
  const head = sh.getRange(1, 1, 1, cols).getDisplayValues()[0];
  return sh.getRange(from, 1, last - from + 1, cols).getDisplayValues().map(function (r) { const o = {}; head.forEach(function (h, i) { o[h] = r[i]; }); return o; });
}
function like_(id) {
  id = String(id || '').slice(0, 40);
  if (!id) return { ok: false };
  if (tooMany_('likes_burst', 300)) return { ok: false };
  bump_('likes_burst');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: false };
  try {
    const props = PropertiesService.getScriptProperties();
    const l = JSON.parse(props.getProperty('LIKES') || '{}');
    l[id] = (l[id] || 0) + 1;
    props.setProperty('LIKES', JSON.stringify(l));
    clearPublicCache_();
    return { ok: true, likes: l[id] };
  } finally { lock.releaseLock(); }
}

/* ───────────────────────── Files ───────────────────────── */

function getFolder_(key) {
  const f = FOLDERS[key] || FOLDERS.assets;
  try { return DriveApp.getFolderById(f.id); }
  catch (e) {
    const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const it = root.getFoldersByName(f.name);
    return it.hasNext() ? it.next() : root.createFolder(f.name);
  }
}
function subFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function upload_(body) {
  if (!body.data) throw new Error('No file data');
  const bytes = Utilities.base64Decode(String(body.data).replace(/^data:[^,]+,/, ''));
  if (bytes.length > 45 * 1024 * 1024) throw new Error('File too large (max ~45 MB). Put big videos on YouTube/Drive and paste the link.');
  const name = String(body.name || ('file-' + Date.now())).replace(/[\\\/:*?"<>|]/g, '_');
  const file = getFolder_(body.folder).createFile(Utilities.newBlob(bytes, body.mimeType || 'application/octet-stream', name));
  if (body.isPublic !== false) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: file.getId(), url: 'https://drive.google.com/file/d/' + file.getId() + '/view', name: name, isPublic: body.isPublic !== false };
}
/* Admin only: give a photo's bytes to the Admin Panel (used to remove its background in the browser). */
function fileData_(fileId) {
  const m = String(fileId || '').match(/[-\w]{25,}/);
  const blob = DriveApp.getFileById(m ? m[0] : fileId).getBlob();
  if (blob.getBytes().length > 15 * 1024 * 1024) throw new Error('Photo too large');
  return { ok: true, mimeType: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}
function setFilePublic_(fileId, isPublic) {
  const m = String(fileId || '').match(/[-\w]{25,}/);
  const file = DriveApp.getFileById(m ? m[0] : fileId);
  file.setSharing(isPublic ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, isPublic ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE);
  return { ok: true };
}

/* ───────────────────────── Contact form ───────────────────────── */

function saveContact_(b) {
  if (b.website) return { ok: true }; // honeypot
  const name = String(b.name || '').slice(0, 100).trim();
  const message = String(b.message || '').slice(0, 3000).trim();
  if (!name || !message) return { ok: false, error: 'Name and message are required' };
  if (tooMany_('contact_count', 30)) return { ok: false, error: 'Too many messages right now. Please try later.' };
  bump_('contact_count');

  const links = [];
  const files = Array.isArray(b.files) ? b.files.slice(0, 3) : [];
  if (files.length) {
    const folder = subFolder_(getFolder_('documents'), 'Contact Attachments');
    files.forEach(function (f) {
      const type = String(f.mimeType || '');
      if (!/^image\/(jpeg|png|webp|gif)$|^application\/pdf$/.test(type)) return;
      const bytes = Utilities.base64Decode(String(f.data || ''));
      if (!bytes.length || bytes.length > 6 * 1024 * 1024) return;
      const safe = (nowText_().replace(/[: ]/g, '-') + ' ' + name + ' - ' + String(f.name || 'file')).replace(/[\\\/:*?"<>|]/g, '_').slice(0, 120);
      const file = folder.createFile(Utilities.newBlob(bytes, type, safe)); // stays PRIVATE
      links.push(file.getUrl());
    });
  }
  const sh = sheet_('messages');
  const headers = ensureHeaders_(sh, TABS.messages.headers);
  const rowObj = { ID: 'msg-' + Utilities.getUuid().slice(0, 8), Date: nowText_(), Name: name, Email: String(b.email || '').slice(0, 120),
    Phone: String(b.phone || '').slice(0, 40), Subject: String(b.subject || '').slice(0, 150), Message: message, Read: 'No', Attachments: links.join('\n') };
  const row = headers.map(function (h) { const v = String(rowObj[h] || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; });
  sh.appendRow(row);

  try {
    const s = readKV_('settings', false);
    if (String(s['Email Notifications'] || 'Yes').toLowerCase() !== 'no') {
      const to = Session.getEffectiveUser().getEmail();
      MailApp.sendEmail({
        to: to, replyTo: /@/.test(rowObj.Email) ? rowObj.Email : undefined,
        subject: '📩 New website message from ' + name + (rowObj.Subject ? ': ' + rowObj.Subject : ''),
        body: 'Name: ' + name + '\nEmail: ' + rowObj.Email + '\nPhone: ' + rowObj.Phone + '\nSubject: ' + rowObj.Subject +
          '\n\n' + message + (links.length ? '\n\nAttachments (private in your Drive):\n' + links.join('\n') : '') +
          '\n\nOpen Admin Panel → Messages to reply.'
      });
    }
  } catch (err) { /* email is optional */ }
  return { ok: true };
}

/* ───────────────────────── Backup ───────────────────────── */

function createBackup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const folder = subFolder_(getFolder_('assets'), 'Backups');
  const name = 'Master Database Backup ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH-mm');
  const copy = DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  // keep the newest 12 backups
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^Master Database Backup /.test(f.getName())) files.push(f); }
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(12).forEach(function (f) { f.setTrashed(true); });
  return { ok: true, url: copy.getUrl(), name: name };
}
