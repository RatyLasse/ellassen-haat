/** @OnlyCurrentDoc */
/**
 * Guest list backend for the wedding website. Runs inside Lasse & Ella's Google Sheet
 * (Extensions → Apps Script). Setup: README.md.
 *
 * The "Vieraat" sheet is the admin view. One row = one invitation (a person, couple or family).
 *  - Type a name in the "Nimi" column → a personal invite link appears in "Kutsulinkki".
 *  - Send that link to the guest. With it they can RSVP and edit their answers anytime.
 *  - Their answers fill the same row. You can fix anything by editing the cells.
 *
 * Only people with a valid invite link can see the guest list or save answers.
 * "Näkyvyys" is each guest's own choice for their dates and flights:
 *   kaikille = shown to all invited guests, ei = not given,
 *   vain meille = only you two see them: here, and on the site with your own invite link.
 * Your own invitation is the row whose names include both "Ella" and "Lasse".
 * "Viesti" is always private.
 *
 * "Avec" is yours to fill in: who else the invitation covers, e.g. "Kaija" or "Iida & Erik".
 * Guests can't add or change avecs themselves; they only tick who of them is coming ("Tulijat").
 *
 * The "Yhteystiedot" sheet holds your phone numbers. The site shows them in the footer only to
 * guests who open their invite link, so the numbers never sit in the public code on GitHub.
 */
// The site's address. If it changes: edit this line, save, and choose Häät → Päivitä kutsulinkit in the sheet.
// The codes stay the same, only the links are rewritten.
const SITE_URL = 'https://ratylasse.github.io/ellassen-haat/';
// Links look like …/#matti-ja-ida-x7k2p. A code typed by hand in another shape gets #kutsu= in front,
// so the site can still tell it apart from its section links. Same rule as BARE_CODE in app.js.
const BARE_CODE = /^(?:[a-z0-9-]+-[a-hjkmnp-z2-9]{5}|[a-hjkmnp-z2-9]{10})$/;
const SHEET = 'Vieraat';
const COLS = {
  name: 'Nimi', link: 'Kutsulinkki', attending: 'Tulossa', people: 'Tulijat', avec: 'Avec', share: 'Näkyvyys',
  arrive: 'Tulopäivä', depart: 'Lähtöpäivä', flightIn: 'Lento tänne', flightOut: 'Lento kotiin',
  message: 'Viesti', updated: 'Päivitetty', code: 'Koodi',
};
const KEYS = Object.keys(COLS);
const CONTACTS = 'Yhteystiedot';
const col = (k) => KEYS.indexOf(k) + 1;

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET, 0);
    sh.appendRow(KEYS.map((k) => COLS[k]));
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, KEYS.length).setFontWeight('bold');
    sh.getRange(2, col('arrive'), sh.getMaxRows() - 1, 2).setNumberFormat('d.M.yyyy');
    sh.setColumnWidth(col('name'), 180);
    sh.setColumnWidth(col('link'), 320);
  }
  return sh;
}

// Your phone numbers, one per row: Nimi | Puhelin. Created with your names the first time.
// A row with a web link instead of a number (e.g. the WhatsApp group) shows as a link named by Nimi.
function contacts_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(CONTACTS);
  if (!sh) {
    sh = ss.insertSheet(CONTACTS);
    sh.getRange(1, 1, 3, 2).setValues([['Nimi', 'Puhelin'], ['Ella', ''], ['Lasse', '']]);
    sh.getRange('B:B').setNumberFormat('@'); // keep the leading zero
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 2).setFontWeight('bold');
  }
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 2).getDisplayValues()
    .map((r) => ({ name: r[0].trim(), phone: r[1].trim() }))
    .filter((c) => c.name && c.phone);
}

// At most two first names plus a random ending, e.g. "matti-ja-ida-x7k2p" or "saga-m4t9w". The ending keeps the links impossible to guess.
function newCode_(name, avec) {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const random = (n) => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  const avecs = split_(avec);
  const names = [...split_(name), ...(avecs.length === 1 ? avecs : [])] // several avecs = a family: main guest only
    .map((s) => s.split(/\s+/)[0].toLowerCase().normalize('NFD').replace(/[^a-z0-9-]/g, '')) // ä → a, ö → o
    .filter(Boolean).slice(0, 2);
  return names.length ? names.join('-ja-') + '-' + random(5) : random(10);
}

/**
 * Gives every row that has a name but no code a new code, and keeps every invite link in step with
 * its code and SITE_URL. An existing code never changes; to get a new one, empty the Koodi cell.
 * Writes only the link and code columns, and one run at a time, so names typed
 * quickly one after another are never overwritten.
 */
function fillLinks() {
  const lock = LockService.getDocumentLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    if (n < 1) return;
    const names = sh.getRange(2, col('name'), n, 1).getValues();
    const avecs = sh.getRange(2, col('avec'), n, 1).getValues();
    const linkRange = sh.getRange(2, col('link'), n, 1);
    const codeRange = sh.getRange(2, col('code'), n, 1);
    const links = linkRange.getValues();
    const codes = codeRange.getValues();
    let changed = false;
    names.forEach((r, i) => {
      if (!String(r[0]).trim()) return;
      if (!codes[i][0]) {
        codes[i][0] = newCode_(r[0], avecs[i][0]);
        changed = true;
      }
      const link = SITE_URL + (BARE_CODE.test(codes[i][0]) ? '#' : '#kutsu=') + codes[i][0];
      if (links[i][0] !== link) {
        links[i][0] = link;
        changed = true;
      }
    });
    if (changed) {
      codeRange.setValues(codes);
      linkRange.setValues(links);
    }
  } finally {
    lock.releaseLock();
  }
}

// Runs automatically when a cell is edited: new names get a link right away.
function onEdit(e) {
  if (e && e.range.getSheet().getName() === SHEET && e.range.getRow() > 1) fillLinks();
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Häät').addItem('Päivitä kutsulinkit', 'fillLinks').addToUi();
  sheet_();
  contacts_();
}

function rows_() {
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  return sh.getRange(2, 1, n, KEYS.length).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    KEYS.forEach((k, j) => {
      const v = r[j];
      o[k] = v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v == null ? '' : v).trim();
    });
    return o;
  });
}

// Everyone on one invitation: the name plus the avec(s) you typed in.
const names_ = (r) => [r.name, ...String(r.avec || '').split(/\s*(?:,|&|\+|\sja\s)\s*/)].map((s) => s.trim()).filter(Boolean);
const split_ = (s) => String(s || '').split(/\s*(?:,|&|\+|\sja\s)\s*/).map((x) => x.trim()).filter(Boolean);
// Who of the invitation is actually coming (Tulijat). Empty or a plain number = everyone.
const coming_ = (r) => {
  const all = names_(r);
  const picked = split_(r.people).filter((n) => all.includes(n));
  return picked.length ? picked : all;
};
const joinNames_ = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' & ' + a[a.length - 1]);

const json_ = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const isYes_ = (v) => !/^(ei|no|n)$/i.test(v || '');

// Ella & Lasse's own invitation. Same rule as isCouple in app.js; guests can't change the names on a row.
const isCouple_ = (r) => { const n = joinNames_(names_(r)); return /\bElla\b/.test(n) && /\bLasse\b/.test(n); };

// What this invitation may see: "kaikille" for everyone, "vain meille" only for Ella & Lasse.
function guestList_(rows, me) {
  const couple = isCouple_(me);
  const isPrivate = (r) => /^vain meille$/i.test(r.share);
  return rows
    .filter((r) => r.name && r.attending && isYes_(r.attending) && r.arrive && r.depart
      && (/^kaikille$/i.test(r.share) || (couple && isPrivate(r))))
    .map((r) => ({
      name: joinNames_(coming_(r)),
      people: coming_(r).length,
      arrive: r.arrive, depart: r.depart, flightIn: r.flightIn, flightOut: r.flightOut,
      ...(isPrivate(r) && { onlyUs: true }), // marked on the site, so you know others don't see it
    }));
}

function mine_(r) {
  return {
    name: joinNames_(names_(r)), invited: names_(r), coming: r.people ? coming_(r) : names_(r), attending: r.attending ? (isYes_(r.attending) ? 'yes' : 'no') : '',
    share: /^kaikille$/i.test(r.share) ? 'all' : /^ei$/i.test(r.share) ? 'none' : r.share ? 'us' : '',
    arrive: r.arrive, depart: r.depart,
    flightIn: r.flightIn, flightOut: r.flightOut, message: r.message,
  };
}

function doGet(e) {
  const k = e && e.parameter && e.parameter.k;
  const rows = rows_();
  const me = k ? rows.find((r) => r.code && r.code === k) : null;
  if (!me) return json_({ ok: false, error: 'invalid' });
  return json_({ ok: true, me: mine_(me), guests: guestList_(rows, me), contacts: contacts_() });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad request' }); }
  const clean = (v, n) => String(v || '').replace(/^[=+\-@]+/, '').trim().slice(0, n); // no formulas
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const me = d.k ? rows_().find((r) => r.code && r.code === d.k) : null;
    if (!me) return json_({ ok: false, error: 'invalid' });
    const yes = d.attending !== 'no';
    const all = names_(me);
    const picked = (Array.isArray(d.coming) ? d.coming : []).map(String).filter((n) => all.includes(n));
    const coming = picked.length ? picked : all;
    const share = d.share === 'all' ? 'all' : d.share === 'none' ? 'none' : 'us';
    const trip = yes && share !== 'none';
    const set = {
      attending: yes ? 'kyllä' : 'ei',
      people: yes ? coming.join(', ') : '',
      avec: me.avec, // set by Ella & Lasse, never by the guest
      share: yes ? { all: 'kaikille', us: 'vain meille', none: 'ei' }[share] : '',
      arrive: trip && isDate(d.arrive) ? d.arrive : '',
      depart: trip && isDate(d.depart) ? d.depart : '',
      flightIn: trip ? clean(d.flightIn, 40) : '',
      flightOut: trip ? clean(d.flightOut, 40) : '',
      message: clean(d.message, 1000),
      updated: new Date(),
    };
    const sh = sheet_();
    const first = col('attending');
    const vals = KEYS.slice(first - 1, col('updated')).map((k) => set[k]);
    sh.getRange(me._row, first, 1, vals.length).setValues([vals]);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
