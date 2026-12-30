// Guest-list backend: the Google Apps Script web app URL (see README).
// While empty, the site shows example data so the design can be reviewed.
const API_URL = 'https://script.google.com/macros/s/AKfycbyHmJ4Meq6AR2wWOKTM1lo2pntcPPv0rvHxbkalY5foRP2VvUHeAfFGt3_A2yTZ8N93/exec';

const WEDDING = '2027-06-11';
const BASE_FROM = '2027-06-09'; // Palmezzo stay, always shown in the chart
const BASE_TO = '2027-06-13';
const KEY = 'ellassen-haat.k'; // personal invite code, remembered on this device
const CACHE = 'ellassen-haat.data'; // last guest-list answer, so a return visit shows it instantly

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Dates (all in UTC to avoid timezone surprises) ----------
const DAY = 86400000;
const toDate = (s) => new Date(s + 'T00:00:00Z');
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const WEEKDAY = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];
const MONTH = ['tammikuu', 'helmikuu', 'maaliskuu', 'huhtikuu', 'toukokuu', 'kesäkuu', 'heinäkuu', 'elokuu', 'syyskuu', 'lokakuu', 'marraskuu', 'joulukuu'];
const pretty = (s) => { const d = toDate(s); return `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`; };
// Dates typed by hand into the sheet can arrive as plain text ("5.6.2027"): turn them into 2027-06-05.
const isoDate = (s) => {
  const m = String(s || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s;
};
const withIsoDates = (o) => ({ ...o, arrive: isoDate(o.arrive), depart: isoDate(o.depart) });

// ---------- Countdown ----------
(function countdown() {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((toDate(WEDDING) - today) / DAY);
  const el = $('#countdown');
  if (days > 1) el.textContent = `${days} päivää jäljellä`;
  else if (days === 1) el.textContent = 'Huomenna!';
  else if (days === 0) el.textContent = 'Tänään!';
})();

// ---------- Invite code from the link (#matti-ja-ida-x7k2p, earlier #k=…), remembered on this device ----------
// A bare code is told apart from section links by its shape: a five-character ending, or ten random characters (codes
// from before the names). Keep the shape the same as BARE_CODE in apps-script.gs.
const BARE_CODE = /^(?:[a-z0-9-]+-[a-hjkmnp-z2-9]{5}|[a-hjkmnp-z2-9]{10})$/;
const codeInLink = () => {
  const hash = location.hash.slice(1);
  const keyed = hash.match(/^(?:kutsu|k)=([\w-]+)/);
  return keyed ? keyed[1] : BARE_CODE.test(hash) && !document.getElementById(hash) ? hash : '';
};
// An invite link opened in a tab that already shows the site only changes the #: load the page again to use it.
addEventListener('hashchange', () => { if (codeInLink()) location.reload(); });
const code = (() => {
  const found = codeInLink();
  if (found) {
    localStorage.setItem(KEY, found);
    history.replaceState(null, '', location.pathname);
  }
  return localStorage.getItem(KEY);
})();

// ---------- Chart ----------
const EXAMPLE = [
  { name: 'Ella & Lasse', people: 2, arrive: '2027-06-06', depart: '2027-06-16', flightIn: '', flightOut: '' },
  { name: 'Anna & Mikko', people: 2, arrive: '2027-06-08', depart: '2027-06-14', flightIn: 'AY1771', flightOut: 'AY1772' },
  { name: 'Sanna & Pekka', people: 2, arrive: '2027-06-09', depart: '2027-06-13', flightIn: 'D84380', flightOut: '' },
  { name: 'Virtaset', people: 4, arrive: '2027-06-10', depart: '2027-06-20', flightIn: '', flightOut: '' },
  { name: 'Jussi', people: 1, arrive: '2027-06-11', depart: '2027-06-12', flightIn: '', flightOut: '' },
];

function renderChart(guests) {
  const chart = $('#chart');
  // Same order as the rows in the sheet (Lasse, 28.12.2026)
  const list = guests.map(withIsoDates).filter((g) => g.arrive && g.depart && g.depart >= g.arrive);

  if (!list.length) {
    chart.style.removeProperty('--days');
    chart.innerHTML = '<p class="note invite-note">Kukaan ei ole vielä jakanut matkapäiviään kaikille vieraille.</p>';
    $('#flights').hidden = true;
    return;
  }

  let from = toDate(BASE_FROM), to = toDate(BASE_TO);
  for (const g of list) {
    if (toDate(g.arrive) < from) from = toDate(g.arrive);
    if (toDate(g.depart) > to) to = toDate(g.depart);
  }
  from = addDays(from, -1); to = addDays(to, 1);
  const days = Math.round((to - from) / DAY) + 1;
  const idx = (s) => Math.round((toDate(s) - from) / DAY);
  chart.style.setProperty('--days', days);

  // Month label covers the whole range, e.g. "kesäkuu 2027" or "touko–kesäkuu 2027"
  const first = MONTH[from.getUTCMonth()], last = MONTH[to.getUTCMonth()];
  const month = (first === last ? first : `${first.replace(/kuu$/, '')}–${last}`) + ` ${to.getUTCFullYear()}`;

  let html = `<div class="wed" style="grid-column:${idx(WEDDING) + 2};grid-row:2/${list.length + 4}"></div>`;
  html += `<div class="month" style="grid-row:1">${month}</div>`;
  const counts = new Array(days).fill(0);
  for (const g of list) for (let i = idx(g.arrive); i <= idx(g.depart); i++) counts[i] += Number(g.people) || 1;
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    html += `<div class="hd" style="grid-column:${i + 2};grid-row:2">${WEEKDAY[d.getUTCDay()]}<b>${d.getUTCDate()}</b></div>`;
    html += `<div class="count${counts[i] ? '' : ' zero'}" style="grid-column:${i + 2};grid-row:3" title="${counts[i]} henkeä">${counts[i]}</div>`;
  }
  html += `<div class="label" style="grid-row:3">paikalla</div>`;
  list.forEach((g, n) => {
    const row = n + 4;
    const start = idx(g.arrive) + 2, end = idx(g.depart) + 3;
    // The name sits above the start of its bar. Late arrivals have little room on the right, so theirs ends where the bar ends.
    const late = days + 2 - start < 7 && end - 2 > days + 2 - start;
    const ppl = Number(g.people) > 2 ? ` <small>×${Number(g.people)}</small>` : '';
    const only = g.onlyUs ? ' <small>vain meille</small>' : ''; // sent only to Ella & Lasse's own link
    html += `<div class="name${late ? ' late' : ''}" style="grid-row:${row};grid-column:${late ? `2/${end}` : `${start}/-1`}" title="${esc(g.name)}">${esc(g.name)}${ppl}${only}</div>`;
    html += `<div class="bar${n % 2 ? ' alt' : ''}" style="grid-row:${row};grid-column:${start}/${end}" title="${esc(g.name)}: ${pretty(g.arrive)} – ${pretty(g.depart)}"></div>`;
  });
  chart.innerHTML = html;
  // Early arrivals can make the chart wider than a phone: start from the wedding week, not from the first arrival.
  // Only when the range changes, so a refresh doesn't undo the guest's own scrolling.
  const range = `${+from}-${+to}`;
  if (chart.dataset.range !== range) {
    chart.dataset.range = range;
    const days = chart.querySelectorAll('.hd');
    chart.parentElement.scrollLeft = days[idx(BASE_FROM) - 1].offsetLeft - days[0].offsetLeft;
  }
  renderFlights(list);
}

function renderFlights(list) {
  const byDate = {};
  for (const g of list) {
    if (g.flightIn) (byDate[g.arrive] ||= []).push(`↘ ${esc(g.name)}: ${esc(g.flightIn)}`);
    if (g.flightOut) (byDate[g.depart] ||= []).push(`↗ ${esc(g.name)}: ${esc(g.flightOut)}`);
  }
  const dates = Object.keys(byDate).sort();
  $('#flights').hidden = !dates.length;
  $('#flight-list').innerHTML = dates.map((d) => `<h4>${pretty(d)}</h4>` + byDate[d].map((t) => `<p>${t}</p>`).join('')).join('')
    + '<p class="note" style="margin-top:1rem">↘ saapuu · ↗ lähtee. Sama lento? Jakakaa taksi!</p>';
}

// ---------- RSVP form ----------
const form = $('#rsvp');
const status = (msg, cls = '') => { const el = $('#form-status'); el.className = 'status ' + cls; el.innerHTML = msg; };
const FIELDS = ['arrive', 'depart', 'flightIn', 'flightOut', 'message'];
// The diet field is saved as the first line of the message ("Ruokavalio: …"), so the sheet needs no new column.
const DIET = /^Ruokavalio: (.*)\n*/;
const syncForm = () => {
  form.classList.toggle('no', form.attending.value === 'no');
  form.message.placeholder = form.attending.value === 'no' ? 'Terveisiä meille…' : 'Kysymykset, terveiset…';
};

// The form opens only once the guest's own details are in it (names, earlier answers).
// Tapped before that, the button shows "Ladataan…" and the form opens as soon as they arrive.
let ready = false, loading = false, openWhenReady = false;
function waiting(on) {
  openWhenReady = on;
  $('#open-form').classList.toggle('loading', on);
  $('#open-form').disabled = on;
}

function openForm() {
  if (!ready) {
    waiting(true);
    $('#vieraat').scrollIntoView({ behavior: 'smooth' });
    if (!loading) load(); // the first try failed: try again
    return;
  }
  form.hidden = false;
  $('#open-form').hidden = true;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('#open-form').addEventListener('click', openForm);
document.querySelectorAll('[data-open-form]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (!$('#open-form').hidden || !form.hidden) openForm();
  else $('#vieraat').scrollIntoView({ behavior: 'smooth' });
}));
form.addEventListener('change', syncForm);
// Saying yes needs at least one person ticked: say so right under the boxes, as soon as it happens.
const checkPeople = () => {
  const bad = form.attending.value === 'yes' && !$('#people').hidden && !form.querySelector('[name=coming]:checked');
  $('#people').classList.toggle('invalid', bad);
  $('#people-err').hidden = !bad;
  return !bad;
};
form.addEventListener('change', (e) => { if (e.target.name === 'coming' || !$('#people-err').hidden) checkPeople(); });
// New answers start with "Kaikille vieraille" (Lasse, 28.12.2026). Only the removed "En kerro vielä" answer leaves this empty.
const checkShare = () => {
  const bad = form.attending.value === 'yes' && !form.share.value;
  $('#share').classList.toggle('invalid', bad);
  $('#share-err').hidden = !bad;
  return !bad;
};
form.addEventListener('change', () => { if (!$('#share-err').hidden) checkShare(); });

// "Tyhjennä päivät" shows once a date is filled in. The guest list changes only when the form is saved.
const syncDates = () => {
  $('#clear-dates').hidden = !form.arrive.value && !form.depart.value;
  // The calendar keeps these in order; this catches dates typed straight into the sheet.
  const { arrive, depart } = form;
  for (const el of [arrive, depart]) {
    const btn = $(`#${el.name}-date`);
    btn.textContent = el.value ? pretty(el.value) + el.value.slice(0, 4) : 'Valitse päivä';
    btn.classList.toggle('empty', !el.value);
  }
  depart.min = arrive.value > arrive.min ? arrive.value : arrive.min;
  const bad = !!depart.value && depart.value < arrive.value;
  depart.classList.toggle('invalid', bad);
  $('#dates-status').className = bad ? 'status err' : 'status';
  $('#dates-status').textContent = bad ? 'Lähtöpäivä ei voi olla ennen tulopäivää.' : '';
};
for (const el of [form.arrive, form.depart]) el.addEventListener('change', () => { syncDates(); status(''); });
$('#clear-dates').addEventListener('click', () => {
  form.arrive.value = form.depart.value = '';
  syncDates();
  status('');
});

// ---------- Calendar for the arrival and departure dates ----------
// Our own instead of the phone's built-in one, because that can't highlight the wedding day.
// Both dates are picked in the same window: it moves on to the date that is still missing, and closes once both are
// there. So correcting one date never leads to changing the other by accident.
(function calendar() {
  const iso = (d) => d.toISOString().slice(0, 10);
  const cal = document.createElement('dialog');
  cal.className = 'cal';
  cal.setAttribute('aria-label', 'Matkan päivät');
  document.body.append(cal);
  let input, month; // the field being filled, and the visible month as "2027-06"
  let closing;
  cal.addEventListener('close', () => clearTimeout(closing));

  function render() {
    const first = toDate(month + '-01');
    const y = first.getUTCFullYear(), m = first.getUTCMonth();
    const from = form.arrive.value, to = form.depart.value;
    const trip = from && to > from; // both chosen: the days between are painted too
    let days = '';
    for (let d = first; d.getUTCMonth() === m; d = addDays(d, 1)) {
      const s = iso(d);
      const cls = [s === WEDDING && 'wedding', (s === from || s === to) && 'picked',
        trip && s === from && 'from', trip && s === to && 'to', trip && s > from && s < to && 'between'].filter(Boolean).join(' ');
      days += `<button type="button" data-day="${s}" class="${cls}"${s < input.min || s > input.max ? ' disabled' : ''}`
        + ` aria-label="${pretty(s)}${s === WEDDING ? ' hääpäivä' : ''}"${s === input.value ? ' aria-current="date"' : ''}`
        + `${d === first ? ` style="grid-column:${(d.getUTCDay() + 6) % 7 + 1}"` : ''}>${d.getUTCDate()}</button>`;
    }
    const nav = (step, label, path, off) =>
      `<button type="button" data-step="${step}" aria-label="${label}"${off ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
    const tab = (el, label) => `<button type="button" data-field="${el.name}" aria-pressed="${el === input}">${label}<span>${el.value ? pretty(el.value) : 'Valitse päivä'}</span></button>`;
    cal.innerHTML = `<div class="cal-tabs">${tab(form.arrive, 'Tulopäivä')}${tab(form.depart, 'Lähtöpäivä')}
      <button type="button" class="cal-close" aria-label="Sulje"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="cal-head">${nav(-1, 'Edellinen kuukausi', 'M15 5l-7 7 7 7', month <= input.min.slice(0, 7))}
      <strong aria-live="polite">${MONTH[m]} ${y}</strong>
      ${nav(1, 'Seuraava kuukausi', 'M9 5l7 7-7 7', month >= input.max.slice(0, 7))}</div>
      <div class="cal-days">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<span aria-hidden="true">${WEEKDAY[n]}</span>`).join('')}${days}</div>
      <button type="button" class="cal-clear"${from || to ? '' : ' disabled'}>Tyhjennä päivät</button>`;
  }
  const focusDay = (s) => cal.querySelector(`[data-day="${s}"]`)?.focus();

  function choose(name) {
    input = form[name];
    // Shows the chosen day, or the wedding month
    const start = input.value || form.arrive.value || form.depart.value || WEDDING;
    month = (start < input.min ? input.min : start > input.max ? input.max : start).slice(0, 7);
    render();
  }
  form.querySelectorAll('.date').forEach((btn) => btn.addEventListener('click', () => {
    choose(btn.dataset.for);
    cal.showModal();
    if (input.value) focusDay(input.value);
    else cal.querySelector('[aria-pressed="true"]').focus();
  }));

  cal.addEventListener('click', (e) => {
    if (e.target === cal) return cal.close(); // tapped outside
    const btn = e.target.closest('button');
    if (!btn) return;
    clearTimeout(closing);
    if (btn.matches('.cal-close')) return cal.close();
    if (btn.matches('.cal-clear')) {
      $('#clear-dates').click();
      choose('arrive');
      return cal.querySelector('[aria-pressed="true"]').focus();
    }
    if (btn.dataset.field) {
      choose(btn.dataset.field);
      return cal.querySelector('[aria-pressed="true"]').focus();
    }
    if (btn.dataset.step) {
      month = iso(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + +btn.dataset.step, 1))).slice(0, 7);
      render();
      const same = cal.querySelector(`[data-step="${btn.dataset.step}"]`);
      (same.disabled ? cal.querySelector('[data-step]:not(:disabled)') : same).focus();
      return;
    }
    const day = btn.dataset.day;
    input.value = day;
    if (input === form.arrive && form.depart.value < day) form.depart.value = ''; // moved past the old departure
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const other = input === form.arrive ? form.depart : form.arrive;
    if (!other.value) input = other;
    render();
    focusDay(day);
    if (!other.value) return;
    closing = setTimeout(() => cal.close(), 700); // stays open for a moment, so the guest sees the painted days
  });
  cal.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const from = document.activeElement.dataset.day;
    if (!move || !from) return;
    e.preventDefault();
    const to = iso(addDays(toDate(from), move));
    if (to < input.min || to > input.max) return;
    if (to.slice(0, 7) !== month) { month = to.slice(0, 7); render(); }
    focusDay(to);
  });
})();

// Ella & Lasse's own invitation (both names on it) also shows the drafts: elements with class="couple-only".
const isCouple = (me) => /\bElla\b/.test(me.name) && /\bLasse\b/.test(me.name);
const root = document.documentElement.classList;

function fillForm(me) {
  me = withIsoDates(me);
  root.toggle('couple', isCouple(me));
  root.toggle('answered', !!me.attending);
  // Who's coming: one checkbox per invited person (avecs are set by Ella & Lasse), shown only for 2+.
  const invited = me.invited || [me.name];
  // "Risto", "Risto ja Kaija", "Risto, Kaija ja Ville"
  const names = invited.length < 2 ? me.name.replace(/ & /g, ' ja ') : invited.slice(0, -1).join(', ') + ' ja ' + invited[invited.length - 1];
  $('#greeting').textContent = `Tervetuloa viettämään häitämme, ${names}!`;
  // Nobody is ticked until the guest does it, so an avec isn't announced by accident. Earlier answers come back as saved.
  const coming = me.attending === 'yes' ? me.coming || invited : invited.length < 2 ? invited : [];
  $('#people').hidden = invited.length < 2;
  $('#people-list').innerHTML = invited.map((n) =>
    `<label><input type="checkbox" name="coming" value="${esc(n)}"${coming.includes(n) ? ' checked' : ''}> ${esc(n)}</label>`).join('');
  for (const k of FIELDS) form[k].value = me[k] || ''; // also empties, so a cleared answer stays cleared
  const diet = (me.message || '').match(DIET);
  form.diet.value = diet ? diet[1] : '';
  if (diet) form.message.value = me.message.replace(DIET, '');
  // "none" is the removed "En kerro vielä": tick nothing, so those dates never become public unnoticed
  const share = me.share || (me.attending === 'yes' ? '' : 'all');
  for (const el of form.share) el.checked = el.value === share;
  if (me.attending) {
    form.attending.value = me.attending;
    form.querySelector('[type=submit]').textContent = 'Päivitä';
    for (const el of [$('#open-form'), ...document.querySelectorAll('[data-open-form]')]) el.textContent = 'Muokkaa ilmoittautumista';
  }
  syncForm();
  syncDates();
  ready = true;
  if (openWhenReady) { waiting(false); openForm(); }
}

// Phone numbers in the footer: they come from the guest sheet, only for invite-link holders.
const telHref = (p) => { const d = p.replace(/[^\d+]/g, ''); return 'tel:' + (d.startsWith('0') ? '+358' + d.slice(1) : d); };
// The WhatsApp group link stays in the sheet but is hidden from everyone for now (Lasse, 28.12.2026).
// To show it again, set this to true.
const SHOW_WHATSAPP = false;
const visibleContacts = (list) => (list || []).filter((c) => SHOW_WHATSAPP || !/whatsapp|wa\.me/i.test(c.name + ' ' + c.phone));
function renderContacts(list) {
  const el = $('#phones');
  if (!el) return;
  // A row whose value is a web link shows as a link named by its first column.
  const isLink = (c) => /^https:\/\//.test(c.phone);
  const rows = visibleContacts(list);
  el.innerHTML = [
    ...rows.filter(isLink).map((c) => `<a href="${esc(c.phone)}" target="_blank" rel="noopener">${esc(c.name)}&nbsp;↗</a>`),
    ...rows.filter((c) => !isLink(c)).map((c) => `${esc(c.name)} <a href="${esc(telHref(c.phone))}">${esc(c.phone)}</a>`),
  ].join('<br>');
  el.hidden = !el.innerHTML;
}

// Without an invite link there's nothing to fill in: show a short note instead.
function noInvite(msg) {
  root.remove('couple', 'answered');
  ready = false;
  waiting(false);
  form.hidden = true;
  $('#open-form').hidden = true;
  $('#chart').innerHTML = `<p class="note invite-note">${msg}</p>`;
}

async function load(afterSave) {
  if (!API_URL) {
    $('#demo-note').hidden = false;
    fillForm({ name: 'Anna & Mikko', invited: ['Anna', 'Mikko'] });
    return renderChart(EXAMPLE);
  }
  if (!code) return noInvite('Ilmoittautuminen ja vieraslista avautuvat henkilökohtaisesta kutsulinkistä, jonka saat meiltä.');
  // Show what we got last time right away (Apps Script takes a second or two), then refresh.
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE)); } catch {}
  if (cached && cached.k === code) {
    fillForm(cached.me);
    renderChart(cached.guests || []);
    renderContacts(cached.contacts);
  } else {
    cached = null;
    root.remove('couple', 'answered'); // a different invite link was opened on this device
  }
  loading = true;
  try {
    const res = await fetch(`${API_URL}?k=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!data.ok) {
      localStorage.removeItem(KEY);
      localStorage.removeItem(CACHE);
      renderContacts([]);
      return noInvite('Kutsulinkki ei toimi. Laita viestiä Ellalle tai Lasselle, niin korjataan.');
    }
    localStorage.setItem(CACHE, JSON.stringify({ k: code, me: data.me, guests: data.guests, contacts: visibleContacts(data.contacts) }));
    if (form.hidden || afterSave) fillForm(data.me); // don't overwrite answers the guest is already editing
    renderChart(data.guests || []);
    renderContacts(data.contacts);
  } catch {
    if (!cached) $('#chart').innerHTML = '<p class="note">Vieraslistaa ei saatu ladattua. Kokeile hetken päästä uudelleen.</p>';
    waiting(false);
  } finally {
    loading = false;
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!API_URL) return status('Tämä on esimerkki. Ilmoittautuminen aukeaa pian!', 'err');
  const fd = new FormData(form);
  const data = Object.fromEntries(fd);
  data.coming = fd.getAll('coming');
  if (!checkPeople()) return $('#people').scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!checkShare()) return $('#share').scrollIntoView({ behavior: 'smooth', block: 'center' });
  const diet = data.diet.trim();
  delete data.diet;
  if (data.attending === 'yes' && diet) data.message = `Ruokavalio: ${diet}\n${data.message}`;
  if (data.attending === 'yes') {
    if (!data.arrive !== !data.depart) return status('Täytä sekä tulo- että lähtöpäivä, tai jätä molemmat tyhjiksi.', 'err');
    if (data.arrive && data.depart < data.arrive) return status('Tarkista päivät: lähtöpäivä ei voi olla ennen tulopäivää.', 'err');
  }
  data.k = code;

  const btn = form.querySelector('[type=submit]');
  btn.disabled = true; status('Tallennetaan…');
  try {
    // text/plain body avoids a CORS preflight, which Apps Script can't answer
    const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(data) });
    const out = await res.json();
    if (!out.ok) throw new Error(out.error);
    status('Tallennettu, kiitos! ♡ Voit muuttaa tietoja milloin vain samasta kutsulinkistä.', 'ok');
    localStorage.removeItem(CACHE); // the old answers must not flash back into the form
    load(true);
  } catch {
    status('Jokin meni vikaan. Yritä uudelleen tai laita meille viestiä.', 'err');
  } finally {
    btn.disabled = false;
  }
});

load();

// Phone menu: see-through over the photo, frosted bar once the page is scrolled
(function () {
  var nav = document.querySelector('.nav');
  if (!nav) return;
  function update() { nav.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// Old English section links (#day etc.) still land in the right place
(function () {
  const old = { top: 'alku', day: 'ohjelma', travel: 'lennot-ja-majoitus', matka: 'lennot-ja-majoitus', 'matka-ja-majoitus': 'lennot-ja-majoitus', guests: 'vieraat', dresscode: 'pukukoodi', gifts: 'lahjat' }[location.hash.slice(1)];
  if (!old) return;
  history.replaceState(null, '', '#' + old);
  document.getElementById(old).scrollIntoView();
})();

// Desktop: the programme shows every day open as cards, and the travel section gets a map
(function () {
  const wide = matchMedia('(min-width: 1000px)');
  const days = document.querySelectorAll('.days details');
  const map = document.getElementById('map');
  function sync() {
    if (!wide.matches) return;
    days.forEach(d => { d.open = true; });
    if (map && !map.firstChild) {
      const f = document.createElement('iframe');
      f.src = map.dataset.src; f.title = 'Palmezzo kartalla'; f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      map.appendChild(f); map.hidden = false;
    }
  }
  document.querySelectorAll('.days summary').forEach(s =>
    s.addEventListener('click', e => { if (wide.matches) e.preventDefault(); }));
  wide.addEventListener('change', sync);
  sync();
})();

// ---------- Photo viewer: on wider screens a click opens the photo larger ----------
(function photoViewer() {
  const photos = [...document.querySelectorAll('.palmezzo .gallery img')];
  const wide = matchMedia('(min-width: 700px)');
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Kuvia Palmezzosta');
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  viewer.innerHTML = `<img alt="">
    <button type="button" class="prev" aria-label="Edellinen kuva">${icon('M15 5l-7 7 7 7')}</button>
    <button type="button" class="next" aria-label="Seuraava kuva">${icon('M9 5l7 7-7 7')}</button>
    <button type="button" class="close" aria-label="Sulje">${icon('M6 6l12 12M18 6L6 18')}</button>`;
  document.body.append(viewer);

  let current = 0;
  function show(i) {
    current = (i + photos.length) % photos.length;
    const photo = photos[current];
    const [w, h] = (photo.dataset.size || `${photo.getAttribute('width')}x${photo.getAttribute('height')}`).split('x');
    const img = new Image();
    img.alt = photo.alt;
    img.style.setProperty('--w', w);
    img.style.setProperty('--h', h);
    img.style.backgroundImage = `url("${photo.src}")`; // the small photo shows until the large one has loaded
    img.src = photo.dataset.large || photo.src;
    viewer.querySelector('img').replaceWith(img);
  }
  const open = (i) => { show(i); viewer.showModal(); };

  photos.forEach((photo, i) => {
    photo.addEventListener('click', () => { if (wide.matches) open(i); });
    photo.addEventListener('keydown', (e) => {
      if (wide.matches && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(i); }
    });
  });
  viewer.addEventListener('click', (e) => {
    if (e.target.closest('.prev')) show(current - 1);
    else if (e.target.closest('.next')) show(current + 1);
    else if (!e.target.closest('img')) viewer.close();
  });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  viewer.addEventListener('wheel', (e) => e.preventDefault(), { passive: false }); // keep the page still behind it

  // Phones swipe through the photos instead, so there they are plain images
  function update() {
    for (const photo of photos) {
      if (wide.matches) { photo.setAttribute('role', 'button'); photo.tabIndex = 0; }
      else { photo.removeAttribute('role'); photo.removeAttribute('tabindex'); }
    }
    if (!wide.matches && viewer.open) viewer.close();
  }
  wide.addEventListener('change', update);
  update();
})();
