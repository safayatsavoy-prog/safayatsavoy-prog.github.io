/**
 * Md Safayat Hossain – Personal Portfolio
 * Backend API (Google Apps Script, runs on YOUR Google account)
 *
 * What this does:
 *  - Reads the Master Sheet and gives the website only the rows marked "Published".
 *  - Lets the Admin Panel (admin.html) add / edit / delete / publish content after login.
 *  - Uploads photos and files from the Admin Panel into your "My Website" Drive folders.
 *  - Saves Contact-form messages to the "Messages" tab (never shown publicly).
 *  - Makes a full backup copy of the Master Sheet on request.
 *
 * First-time setup (see README / Admin → Help):
 *  1. Change FIRST_PASSWORD below to your own password.
 *  2. Select the function "setup" at the top and press ▶ Run. Allow the permissions.
 *  3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → Deploy.
 *  4. Copy the Web app URL into config.js on the website.
 */

const FIRST_PASSWORD = 'CHANGE-ME-123'; // used only once by setup(); change it later from the Admin Panel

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

// Sheet tab -> key used by the website, plus its columns.
const TABS = {
  personal:     { sheet: 'Personal Information', kv: true, headers: ['Field', 'Value', 'Status', 'Note'] },
  settings:     { sheet: 'Website Settings', kv: true, headers: ['Setting', 'Value', 'Note'] },
  education:    { sheet: 'Education', headers: ['ID','Degree','Institution','Board / University','Group / Major','Start Year','Passing Year','Result','Description','Certificate','Certificate Public','Status','Order','Updated'] },
  experience:   { sheet: 'Work Experience', headers: ['ID','Designation','Company','Department','Location','Start Date','End Date','Current Job','Responsibilities','Achievements','Company Logo','Status','Order','Updated'] },
  training:     { sheet: 'Training & Skills', headers: ['ID','Type','Title','Organization','Date','Duration','Skill Level','Description','Certificate','Certificate Public','Status','Order','Updated'] },
  career:       { sheet: 'Career & Job', headers: ['ID','Title','Category','Organization','Date','Description','Image','Status','Order','Updated'] },
  blog:         { sheet: 'Blog & Writing', headers: ['ID','Title','Category','Tags','Date','Excerpt','Content','Cover Image','Featured','Status','Order','Updated'] },
  gallery:      { sheet: 'Personal Gallery', headers: ['ID','Title','Album','Date','Image','Caption','Status','Order','Updated'] },
  travel:       { sheet: 'Travel & Memories', headers: ['ID','Place','Location','Date','Story','Cover Image','Photos','Video Link','Status','Order','Updated'] },
  professional: { sheet: 'Professional Activities', headers: ['ID','Title','Activity Type','Date','Location','Description','Images','Status','Order','Updated'] },
  market:       { sheet: 'Market Activities', headers: ['ID','Title','Market / Area','Date','Description','Images','Status','Order','Updated'] },
  sales:        { sheet: 'Sales Activities', headers: ['ID','Title','Activity Type','Date','Area','Result','Description','Images','Status','Order','Updated'] },
  social:       { sheet: 'Social Media Links', headers: ['ID','Platform','URL','Status','Order','Updated'] },
  messages:     { sheet: 'Messages', private: true, headers: ['ID','Date','Name','Email','Phone','Subject','Message','Read'] }
};

const PUBLIC_CACHE_KEY = 'public_json_v1';
const TOKEN_HOURS = 6;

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
    if (statusCol > 0) {
      const rule = SpreadsheetApp.newDataValidation().requireValueInList(['Published', 'Draft'], true).build();
      sh.getRange(2, statusCol, sh.getMaxRows() - 1, 1).setDataValidation(rule);
    }
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_HASH')) {
    setPassword_(FIRST_PASSWORD);
  }
  // touch every folder so permission is requested now
  Object.keys(FOLDERS).forEach(function (k) { getFolder_(k); });
  clearPublicCache_();
  Logger.log('Setup complete. Now: Deploy → New deployment → Web app.');
}

/** Run this from the editor if you ever forget the admin password. */
function resetPasswordToFirstPassword() {
  setPassword_(FIRST_PASSWORD);
  Logger.log('Password reset to FIRST_PASSWORD value.');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🌐 My Website')
    .addItem('Refresh website now (clear cache)', 'clearPublicCache_')
    .addItem('Create backup copy now', 'menuBackup_')
    .addToUi();
}

function onEdit() { clearPublicCache_(); }

function menuBackup_() {
  const r = createBackup_();
  SpreadsheetApp.getUi().alert('Backup created:\n' + r.url);
}

/* ───────────────────────── HTTP ───────────────────────── */

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'public';
  try {
    if (action === 'public') return json_({ ok: true, data: getPublicData_() });
    if (action === 'ping') return json_({ ok: true, time: new Date().toISOString() });
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'Bad request' }); }
  const a = body.action;
  try {
    if (a === 'login') return json_(login_(body.password));
    if (a === 'contact') return json_(saveContact_(body));
    if (!checkToken_(body.token)) return json_({ ok: false, error: 'AUTH', message: 'Please log in again.' });

    switch (a) {
      case 'getAll':         return json_({ ok: true, data: getAllData_() });
      case 'saveRow':        return json_(withLock_(function () { return saveRow_(body.tab, body.row); }));
      case 'deleteRow':      return json_(withLock_(function () { return deleteRow_(body.tab, body.id); }));
      case 'saveKV':         return json_(withLock_(function () { return saveKV_(body.tab, body.items); }));
      case 'upload':         return json_(upload_(body));
      case 'setFilePublic':  return json_(setFilePublic_(body.fileId, body.isPublic));
      case 'backup':         return json_(createBackup_());
      case 'changePassword': return json_(changePassword_(body.oldPassword, body.newPassword));
      case 'logout':         CacheService.getScriptCache().remove('tok_' + body.token); return json_({ ok: true });
      default:               return json_({ ok: false, error: 'Unknown action' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { const r = fn(); clearPublicCache_(); return r; }
  finally { lock.releaseLock(); }
}

/* ───────────────────────── Auth ───────────────────────── */

function hash_(text, salt) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + text, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(raw);
}

function setPassword_(pw) {
  const salt = Utilities.getUuid();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('ADMIN_SALT', salt);
  props.setProperty('ADMIN_HASH', hash_(pw, salt));
}

function verifyPassword_(pw) {
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('ADMIN_SALT');
  const h = props.getProperty('ADMIN_HASH');
  if (!salt || !h) return false;
  return hash_(String(pw || ''), salt) === h;
}

function login_(pw) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('login_fails') || 0);
  if (fails >= 8) return { ok: false, error: 'Too many wrong attempts. Try again after 15 minutes.' };
  if (!verifyPassword_(pw)) {
    cache.put('login_fails', String(fails + 1), 900);
    Utilities.sleep(800);
    return { ok: false, error: 'Wrong password' };
  }
  cache.remove('login_fails');
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('tok_' + token, '1', TOKEN_HOURS * 3600);
  return { ok: true, token: token, hours: TOKEN_HOURS };
}

function checkToken_(token) {
  if (!token) return false;
  return CacheService.getScriptCache().get('tok_' + token) === '1';
}

function changePassword_(oldPw, newPw) {
  if (!verifyPassword_(oldPw)) return { ok: false, error: 'Current password is wrong' };
  if (!newPw || String(newPw).length < 8) return { ok: false, error: 'New password must be at least 8 characters' };
  setPassword_(String(newPw));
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
  if (current.join('') === '') {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    return headers.slice();
  }
  const missing = headers.filter(function (h) { return current.indexOf(h) === -1; });
  if (missing.length) sh.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
  return current.concat(missing);
}

function readTable_(key) {
  const sh = sheet_(key);
  const values = sh.getDataRange().getDisplayValues();
  if (values.length < 1) return [];
  const headers = values[0].map(String);
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (r.join('').trim() === '') continue;
    const o = {};
    headers.forEach(function (h, j) { if (h) o[h] = r[j]; });
    out.push(o);
  }
  return out;
}

function isPublished_(row) {
  return String(row.Status || '').trim().toLowerCase() === 'published';
}

function readKV_(key, onlyPublished) {
  const t = TABS[key];
  const rows = readTable_(key);
  const keyCol = t.headers[0];
  const obj = {};
  rows.forEach(function (r) {
    const k = String(r[keyCol] || '').trim();
    if (!k) return;
    if (onlyPublished && 'Status' in r && !isPublished_(r)) return;
    obj[k] = r.Value;
  });
  return obj;
}

function getPublicData_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(PUBLIC_CACHE_KEY);
  if (hit) return JSON.parse(hit);
  const data = { updated: new Date().toISOString() };
  Object.keys(TABS).forEach(function (key) {
    const t = TABS[key];
    if (t.private) return;
    if (t.kv) { data[key] = readKV_(key, true); return; }
    data[key] = readTable_(key).filter(isPublished_).map(function (r) {
      // never send private certificate links
      if ('Certificate Public' in r && String(r['Certificate Public']).toLowerCase() !== 'yes') r.Certificate = '';
      delete r.Updated;
      return r;
    });
  });
  const text = JSON.stringify(data);
  if (text.length < 95000) cache.put(PUBLIC_CACHE_KEY, text, 600);
  return data;
}

function clearPublicCache_() {
  CacheService.getScriptCache().remove(PUBLIC_CACHE_KEY);
}

function getAllData_() {
  const data = {};
  Object.keys(TABS).forEach(function (key) {
    const t = TABS[key];
    data[key] = readTable_(key);
  });
  data.folders = {};
  Object.keys(FOLDERS).forEach(function (k) { data.folders[k] = 'https://drive.google.com/drive/folders/' + FOLDERS[k].id; });
  data.sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  data.rootUrl = 'https://drive.google.com/drive/folders/' + ROOT_FOLDER_ID;
  return data;
}

function nowText_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Dhaka', 'yyyy-MM-dd HH:mm');
}

function saveRow_(key, row) {
  const t = TABS[key];
  if (!t || t.kv) throw new Error('Cannot save rows in ' + key);
  const sh = sheet_(key);
  let headers = ensureHeaders_(sh, t.headers);
  // add any new columns the website sends
  const extra = Object.keys(row).filter(function (k) { return headers.indexOf(k) === -1 && /^[\w\s\/&()%-]{1,40}$/.test(k); });
  if (extra.length) { sh.getRange(1, headers.length + 1, 1, extra.length).setValues([extra]); headers = headers.concat(extra); }

  if (!row.ID) row.ID = key.slice(0, 3) + '-' + Utilities.getUuid().slice(0, 8);
  if ('Updated' === headers[headers.length - 1] || headers.indexOf('Updated') > -1) row.Updated = nowText_();
  if (headers.indexOf('Status') > -1 && !row.Status) row.Status = 'Draft';

  const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(function (r) { return r[0]; });
  let rowIndex = ids.indexOf(String(row.ID)) + 1; // 1-based
  const current = rowIndex > 1 ? sh.getRange(rowIndex, 1, 1, headers.length).getDisplayValues()[0] : [];
  const values = headers.map(function (h, j) {
    const v = (h in row) ? row[h] : (current[j] || '');
    return v === null || v === undefined ? '' : String(v);
  });
  if (rowIndex > 1) {
    sh.getRange(rowIndex, 1, 1, headers.length).setNumberFormat('@').setValues([values]);
  } else {
    rowIndex = sh.getLastRow() + 1;
    sh.getRange(rowIndex, 1, 1, headers.length).setNumberFormat('@').setValues([values]);
  }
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
  const keyCol = headers[0];
  const data = sh.getDataRange().getDisplayValues();
  const index = {};
  for (let i = 1; i < data.length; i++) index[String(data[i][0]).trim()] = i + 1;
  (items || []).forEach(function (it) {
    const k = String(it.key || '').trim();
    if (!k) return;
    let r = index[k];
    if (!r) { r = sh.getLastRow() + 1; index[k] = r; sh.getRange(r, 1).setNumberFormat('@').setValue(k); }
    const vCol = headers.indexOf('Value') + 1;
    sh.getRange(r, vCol).setNumberFormat('@').setValue(it.value == null ? '' : String(it.value));
    const sCol = headers.indexOf('Status') + 1;
    if (sCol > 0 && it.status) sh.getRange(r, sCol).setValue(it.status);
  });
  return { ok: true, data: readTable_(key) };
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

function upload_(body) {
  if (!body.data) throw new Error('No file data');
  const bytes = Utilities.base64Decode(String(body.data).replace(/^data:[^,]+,/, ''));
  if (bytes.length > 45 * 1024 * 1024) throw new Error('File too large (max ~45 MB). Upload big videos directly to Drive or YouTube.');
  const name = String(body.name || ('file-' + Date.now())).replace(/[\\\/:*?"<>|]/g, '_');
  const blob = Utilities.newBlob(bytes, body.mimeType || 'application/octet-stream', name);
  const file = getFolder_(body.folder).createFile(blob);
  if (body.isPublic !== false) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: file.getId(), url: 'https://drive.google.com/file/d/' + file.getId() + '/view', name: name, isPublic: body.isPublic !== false };
}

function setFilePublic_(fileId, isPublic) {
  const id = extractId_(fileId);
  const file = DriveApp.getFileById(id);
  file.setSharing(isPublic ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, isPublic ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE);
  return { ok: true };
}

function extractId_(s) {
  s = String(s || '');
  const m = s.match(/[-\w]{25,}/);
  return m ? m[0] : s;
}

/* ───────────────────────── Contact form ───────────────────────── */

function saveContact_(b) {
  if (b.website) return { ok: true }; // honeypot: bots fill hidden field
  const name = String(b.name || '').slice(0, 100).trim();
  const message = String(b.message || '').slice(0, 3000).trim();
  if (!name || !message) return { ok: false, error: 'Name and message are required' };
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('contact_count') || 0);
  if (n > 30) return { ok: false, error: 'Too many messages right now. Please try later.' };
  cache.put('contact_count', String(n + 1), 3600);
  const sh = sheet_('messages');
  ensureHeaders_(sh, TABS.messages.headers);
  const row = ['msg-' + Utilities.getUuid().slice(0, 8), nowText_(), name,
    String(b.email || '').slice(0, 120), String(b.phone || '').slice(0, 40),
    String(b.subject || '').slice(0, 150), message, 'No'];
  // prevent formula injection
  const safe = row.map(function (v) { return /^[=+\-@]/.test(v) ? "'" + v : v; });
  sh.appendRow(safe);
  return { ok: true };
}

/* ───────────────────────── Backup ───────────────────────── */

function createBackup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const assets = getFolder_('assets');
  const it = assets.getFoldersByName('Backups');
  const folder = it.hasNext() ? it.next() : assets.createFolder('Backups');
  const name = 'Master Database Backup ' + Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyyy-MM-dd HH-mm');
  const copy = DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  return { ok: true, url: copy.getUrl(), name: name };
}
