'use strict';
/* Falter – Hashimoto-Tagebuch. Läuft offline, alle Daten bleiben auf dem Gerät (localStorage). */

// ---------- Hilfsfunktionen ----------
const WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const pad = n => String(n).padStart(2, '0');
const keyOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
const todayKey = () => keyOf(new Date());
const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
const fmt = (n, dec = 0) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmt1 = n => fmt(n, 1);
const fmtNum = n => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
const dShort = k => { const d = parseKey(k); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const dLong = k => { const d = parseKey(k); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const parseNum = s => { const v = parseFloat(String(s).replace(',', '.')); return isNaN(v) ? null : v; };
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
// Befinden: 0 = sehr schlecht (rot) … 10 = sehr gut (grün)
const moodColor = v => `hsl(${v * 13},62%,44%)`;
const moodBg = v => `hsla(${v * 13},75%,50%,${0.62 - v * 0.035})`;
const SEV_COL = ['#64748b', '#ca8a04', '#ea580c', '#dc2626'];
const SEV_TXT = ['keine', 'leicht', 'mittel', 'stark'];
const MOOD_WORDS = ['Sehr schlecht', 'Sehr schlecht', 'Schlecht', 'Schlecht', 'Mäßig', 'Mittel', 'Okay', 'Gut', 'Gut', 'Sehr gut', 'Hervorragend'];
const SQ_TXT = ['schlecht', 'mittel', 'gut'];
const TAG_EMOJIS = ['😣', '🏃', '🤧', '🍷', '🍞', '🥛', '☀️', '🌰', '💊', '🧘', '☕', '🍰', '🥗', '🚶', '🛌', '✈️', '🌧️', '🔥', '🧊', '💼', '👶', '🎉', '🤒', '🦷'];

function defaultDB() {
  return {
    version: 1, app: 'falter',
    med: { name: 'L-Thyroxin', doses: [], time: '06:30' },
    symptoms: [
      { id: 'fatigue', name: 'Erschöpfung', active: true },
      { id: 'fog', name: 'Brain Fog', active: true },
      { id: 'mood', name: 'Niedergeschlagenheit', active: true },
      { id: 'cold', name: 'Frieren', active: true },
      { id: 'pain', name: 'Gelenk-/Muskelschmerzen', active: true },
      { id: 'palp', name: 'Herzklopfen/Unruhe', active: true },
      { id: 'digest', name: 'Verdauung/Verstopfung', active: false },
      { id: 'water', name: 'Wassereinlagerungen', active: false },
      { id: 'hair', name: 'Haarausfall', active: false },
      { id: 'skin', name: 'Trockene Haut', active: false },
      { id: 'head', name: 'Kopfschmerzen', active: false },
      { id: 'anx', name: 'Reizbarkeit/Angst', active: false },
      { id: 'throat', name: 'Kloßgefühl im Hals', active: false },
      { id: 'sweat', name: 'Schwitzen/Hitze', active: false },
    ],
    tags: [
      { id: 'stress', name: 'Stress', emoji: '😣' },
      { id: 'sport', name: 'Sport', emoji: '🏃' },
      { id: 'infect', name: 'Infekt', emoji: '🤧' },
      { id: 'alcohol', name: 'Alkohol', emoji: '🍷' },
      { id: 'gluten', name: 'Gluten gegessen', emoji: '🍞' },
      { id: 'calcium', name: 'Milch/Kalzium nah an Tablette', emoji: '🥛' },
      { id: 'vitd', name: 'Vitamin D', emoji: '☀️' },
      { id: 'selen', name: 'Selen', emoji: '🌰' },
      { id: 'iron', name: 'Eisen', emoji: '💊' },
      { id: 'relax', name: 'Entspannung', emoji: '🧘' },
    ],
    labDefs: [
      { id: 'tsh', name: 'TSH', unit: 'mU/l', lo: 0.4, hi: 4.0 },
      { id: 'ft4', name: 'fT4', unit: 'pmol/l', lo: 12, hi: 22 },
      { id: 'ft3', name: 'fT3', unit: 'pmol/l', lo: 3.1, hi: 6.8 },
      { id: 'tpo', name: 'TPO-Antikörper', unit: 'IU/ml', lo: null, hi: 34 },
      { id: 'tg', name: 'Tg-Antikörper', unit: 'IU/ml', lo: null, hi: 115 },
      { id: 'vitd', name: 'Vitamin D (25-OH)', unit: 'ng/ml', lo: 30, hi: 100 },
      { id: 'ferritin', name: 'Ferritin', unit: 'µg/l', lo: 15, hi: 150 },
      { id: 'b12', name: 'Vitamin B12', unit: 'pg/ml', lo: 200, hi: 900 },
    ],
    labs: [],
    entries: {},
    settings: { cycle: true, weight: true, installHint: true },
  };
}
const emptyEntry = () => ({ med: { st: null, t: null, meal: null }, mood: null, sym: {}, sleep: null, sq: null, weight: null, period: false, tags: [], note: '' });
function migrate(d) {
  const def = defaultDB();
  for (const k of Object.keys(def)) if (d[k] == null) d[k] = def[k];
  for (const k of Object.keys(def.settings)) if (d.settings[k] == null) d.settings[k] = def.settings[k];
  for (const k of Object.keys(d.entries)) {
    const e = Object.assign(emptyEntry(), d.entries[k]);
    e.med = Object.assign({ st: null, t: null, meal: null }, e.med || {});
    d.entries[k] = e;
  }
  return d;
}

// ---------- Speicher ----------
const STORE_KEY = 'falter-data';
const Store = {
  timer: null,
  load() {
    let txt = null;
    try { txt = localStorage.getItem(STORE_KEY); } catch (e) { }
    if (!txt) return defaultDB();
    try { return migrate(JSON.parse(txt)); } catch (e) { return defaultDB(); }
  },
  write() {
    this.timer = null;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }
    catch (e) { toast('⚠️ Speichern fehlgeschlagen – bitte Backup exportieren'); }
  },
  save() { clearTimeout(this.timer); this.timer = setTimeout(() => this.write(), 250); },
  flush() { if (this.timer) { clearTimeout(this.timer); this.write(); } },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); });
window.addEventListener('pagehide', () => Store.flush());
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }

let DB = Store.load();
const ui = { tab: 'today', date: todayKey(), calMonth: todayKey().slice(0, 7), calMode: 'mood', calSym: null, range: 30, outcome: 'mood', reportDays: 90 };

const getEntry = k => DB.entries[k];
const ensureEntry = k => DB.entries[k] ||= emptyEntry();
function isEmpty(e) {
  return !e.med.st && e.mood == null && !Object.keys(e.sym).length && e.sleep == null && e.sq == null &&
    e.weight == null && !e.period && !e.tags.length && !e.note;
}
function cleanup(k) { const e = DB.entries[k]; if (e && isEmpty(e)) delete DB.entries[k]; }
let savedTimer;
function changed(k) {
  if (k) cleanup(k);
  Store.save();
  const s = $('#savedInd');
  if (s) { s.classList.add('on'); clearTimeout(savedTimer); savedTimer = setTimeout(() => s.classList.remove('on'), 1200); }
}
const activeSymptoms = () => DB.symptoms.filter(s => s.active);
const tagById = id => DB.tags.find(t => t.id === id);
const labDef = id => DB.labDefs.find(l => l.id === id);
const sortedDoses = () => [...DB.med.doses].sort((a, b) => a.from < b.from ? -1 : 1);
function doseAt(k) { let d = null; for (const x of sortedDoses()) if (x.from <= k) d = x; return d; }
function gapOf(e) {
  if (!e || e.med.st !== 'taken' || !e.med.t || !e.med.meal) return null;
  return toMin(e.med.meal) - toMin(e.med.t);
}
function symLoad(e) {
  if (!e) return null;
  const v = activeSymptoms().map(s => e.sym[s.id]).filter(x => x != null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10 / 3 * 10) / 10 : null;
}
function periodStart(k) { const e = getEntry(k); if (!e || !e.period) return false; const p = getEntry(addDays(k, -1)); return !(p && p.period); }
function cycleDay(k) {
  for (let i = 0; i < 60; i++) { const d = addDays(k, -i); if (periodStart(d)) return i + 1; }
  return null;
}
function labFlag(def, v) {
  if (v == null) return '';
  if (def.hi != null && v > def.hi) return 'hi';
  if (def.lo != null && v < def.lo) return 'lo';
  return (def.lo != null || def.hi != null) ? 'ok' : '';
}
const refTxt = d => d.lo != null && d.hi != null ? `${fmtNum(d.lo)}–${fmtNum(d.hi)}` : d.hi != null ? `< ${fmtNum(d.hi)}` : d.lo != null ? `> ${fmtNum(d.lo)}` : 'kein Referenzbereich';

// ---------- UI-Grundgerüst ----------
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600);
}
function setTab(tab) {
  ui.tab = tab;
  $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  render(); window.scrollTo(0, 0);
}
function render() {
  ({ today: renderToday, calendar: renderCalendar, labs: renderLabs, analysis: renderAnalysis, more: renderMore, report: renderReport })[ui.tab]($('#view'));
}
function openSheet(html, onMount) {
  const w = $('#sheetWrap'), s = $('#sheet');
  s.innerHTML = html; w.hidden = false; s.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  onMount && onMount(s);
}
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; document.body.style.overflow = ''; }
$('#sheetWrap .backdrop').addEventListener('click', closeSheet);
let dlgResolve = null;
function confirmDlg(title, text, ok = 'OK', danger = false) {
  return new Promise(res => {
    dlgResolve = res;
    $('#dlg').innerHTML = `<h3>${esc(title)}</h3><p>${text}</p><div class="btnrow"><button class="btn sec" data-r="0">Abbrechen</button><button class="btn ${danger ? 'danger' : ''}" data-r="1">${esc(ok)}</button></div>`;
    $('#dlgWrap').hidden = false;
  });
}
function closeDlg(v) { $('#dlgWrap').hidden = true; const r = dlgResolve; dlgResolve = null; r && r(v); }
$('#dlg').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) closeDlg(b.dataset.r === '1'); });
$('#dlgWrap .backdrop').addEventListener('click', () => closeDlg(false));
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

// ---------- Heute ----------
function renderToday(v) {
  const k = ui.date, t = todayKey(), e = getEntry(k) || emptyEntry(), d = parseKey(k);
  const rel = k === t ? 'Heute' : k === addDays(t, -1) ? 'Gestern' : '';
  const dose = doseAt(k);
  let mood = '';
  for (let i = 0; i <= 10; i++) mood += `<button class="pv ${e.mood === i ? 'sel' : ''}" style="--c:${moodColor(i)}" data-act="mood" data-v="${i}">${i}</button>`;
  const syms = activeSymptoms().map(s => {
    const val = e.sym[s.id];
    return `<div class="symrow"><span class="n">${esc(s.name)}</span><span class="sev">${[0, 1, 2, 3].map(i => `<button class="${val === i ? 'on' : ''}" data-act="sym" data-id="${s.id}" data-v="${i}">${SEV_TXT[i]}</button>`).join('')}</span></div>`;
  }).join('');
  const gap = gapOf(e);
  let gapHtml = '';
  if (gap != null) gapHtml = gap < 0 ? `<div class="gap warn">Frühstück/Kaffee vor der Tablette</div>`
    : `<div class="gap ${gap >= 30 ? 'ok' : 'warn'}">Abstand bis Frühstück/Kaffee: ${gap >= 60 ? Math.floor(gap / 60) + ' h ' + (gap % 60 ? gap % 60 + ' min' : '') : gap + ' min'}</div>`;
  const cd = DB.settings.cycle ? cycleDay(k) : null;
  const tags = DB.tags.map(tg => `<button class="chip ${e.tags.includes(tg.id) ? 'sel' : ''}" data-act="tag" data-id="${tg.id}"><span class="e">${esc(tg.emoji)}</span>${esc(tg.name)}</button>`).join('');
  const showInstall = isIOS && !isStandalone && DB.settings.installHint;

  v.innerHTML = `
  ${showInstall ? `<div class="install"><div>📲 <b>Als App installieren:</b> In Safari unten auf <b>Teilen</b> tippen und <b>„Zum Home-Bildschirm“</b> wählen. Dann läuft Falter offline wie eine echte App.</div><button data-act="hideInstall" aria-label="Schließen">×</button></div>` : ''}
  <header class="dayhead">
    <button class="nav" data-act="day" data-v="-1" aria-label="Vorheriger Tag">‹</button>
    <div class="daytitle" data-act="pickdate">
      <div class="dow">${WDL[d.getDay()]}${rel ? `<span class="relbadge">${rel}</span>` : ''}<span class="saved" id="savedInd">✓ gespeichert</span></div>
      <div class="date">${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}</div>
    </div>
    <button class="nav" data-act="day" data-v="1" ${k >= t ? 'disabled' : ''} aria-label="Nächster Tag">›</button>
  </header>

  <section class="card">
    <h2>💊 ${esc(DB.med.name)}${dose ? ' ' + fmtNum(dose.ug) + ' µg' : ''}<span class="sp"></span>${dose ? '' : '<button data-act="addDose" style="text-transform:none;letter-spacing:0;color:var(--accent);font-weight:600">Dosis eintragen</button>'}</h2>
    <div class="medrow">
      <button class="medbtn taken ${e.med.st === 'taken' ? 'sel' : ''}" data-act="med" data-v="taken">✓ Genommen</button>
      <button class="medbtn skip ${e.med.st === 'skipped' ? 'sel' : ''}" data-act="med" data-v="skipped">Ausgelassen</button>
    </div>
    ${e.med.st === 'taken' ? `
    <div class="times">
      <label>Einnahme<input type="time" id="medT" value="${e.med.t || ''}"></label>
      <label>Frühstück / Kaffee<input type="time" id="mealT" value="${e.med.meal || ''}"></label>
    </div>${gapHtml}` : ''}
  </section>

  <section class="card">
    <h2>Wie geht es dir insgesamt?</h2>
    <div class="painscale">${mood}</div>
    <div class="painends"><span>sehr schlecht</span><span>sehr gut</span></div>
    <div class="painword">${e.mood != null ? `<b style="color:${moodColor(e.mood)}">${e.mood} – ${MOOD_WORDS[e.mood]}</b>` : '<span class="hint">Tippe auf einen Wert</span>'}</div>
  </section>

  <section class="card">
    <h2>Symptome</h2>
    ${syms || '<p class="hint">Keine Symptome aktiv.</p>'}
    <div class="miniact"><button data-act="symNone">Übrige auf „keine“</button><button data-act="manageSym">Symptome anpassen</button></div>
  </section>

  <section class="card">
    <h2>Schlaf${DB.settings.weight ? ' & Gewicht' : ''}</h2>
    <div class="inrow"><span class="n">🌙 Schlafdauer</span>
      <button class="round" data-act="sleep" data-v="-0.5">−</button><span class="val">${e.sleep != null ? fmt1(e.sleep) + ' h' : '–'}</span><button class="round" data-act="sleep" data-v="0.5">+</button></div>
    <div class="inrow"><span class="n">Schlafqualität</span>
      <span class="chips">${SQ_TXT.map((x, i) => `<button class="chip ${e.sq === i ? 'sel' : ''}" data-act="sq" data-v="${i}" style="padding:6px 11px;min-height:0">${x}</button>`).join('')}</span></div>
    ${DB.settings.weight ? `<div class="inrow"><span class="n">⚖️ Gewicht (kg)</span><input class="numin" id="weightIn" inputmode="decimal" placeholder="–" value="${e.weight != null ? String(e.weight).replace('.', ',') : ''}"></div>` : ''}
  </section>

  ${DB.settings.cycle ? `
  <section class="card">
    <h2>Zyklus</h2>
    <div class="cycle"><button class="chip ${e.period ? 'sel' : ''}" data-act="period"><span class="e">🩸</span>Periode</button>
      <span class="hint">${cd ? `Zyklustag <b style="color:var(--text)">${cd}</b>` : 'Markiere Periodentage, dann wird der Zyklustag berechnet.'}</span></div>
  </section>` : ''}

  <section class="card">
    <h2>Ereignisse</h2>
    <div class="chips">${tags}<button class="chip add" data-act="addTag">+ Ereignis</button></div>
  </section>

  <section class="card">
    <h2>Notiz</h2>
    <textarea class="note" id="noteIn" placeholder="z. B. Arzttermin, neue Packung, Erkältung …">${esc(e.note)}</textarea>
  </section>
  ${getEntry(k) ? `<button class="linkbtn" data-act="clearDay">Eintrag für diesen Tag löschen</button>` : ''}`;

  const mt = $('#medT'), ml = $('#mealT');
  if (mt) mt.addEventListener('change', () => { ensureEntry(k).med.t = mt.value || null; changed(k); render(); });
  if (ml) ml.addEventListener('change', () => { ensureEntry(k).med.meal = ml.value || null; changed(k); render(); });
  const w = $('#weightIn');
  if (w) w.addEventListener('input', () => { const val = parseNum(w.value); ensureEntry(k).weight = val != null && val > 20 && val < 400 ? val : null; changed(k); });
  $('#noteIn').addEventListener('input', ev => { ensureEntry(k).note = ev.target.value; changed(k); });
}
function toggle(arr, id) { const i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id); }

const ACTIONS = {
  day(el) { const n = addDays(ui.date, Number(el.dataset.v)); if (n > todayKey()) return; ui.date = n; render(); },
  pickdate() { const p = $('#datePick'); p.max = todayKey(); p.value = ui.date; try { p.showPicker(); } catch (e) { p.focus(); p.click(); } },
  hideInstall() { DB.settings.installHint = false; changed(); render(); },
  med(el) {
    const k = ui.date, e = ensureEntry(k), v = el.dataset.v;
    if (e.med.st === v) { e.med.st = null; }
    else {
      e.med.st = v;
      if (v === 'taken' && !e.med.t) e.med.t = (k === todayKey() && new Date().getHours() < 11) ? nowHM() : DB.med.time;
    }
    changed(k); render();
  },
  mood(el) { const e = ensureEntry(ui.date), v = Number(el.dataset.v); e.mood = e.mood === v ? null : v; changed(ui.date); render(); },
  sym(el) {
    const e = ensureEntry(ui.date), id = el.dataset.id, v = Number(el.dataset.v);
    if (e.sym[id] === v) delete e.sym[id]; else e.sym[id] = v;
    changed(ui.date); render();
  },
  symNone() { const e = ensureEntry(ui.date); activeSymptoms().forEach(s => { if (e.sym[s.id] == null) e.sym[s.id] = 0; }); changed(ui.date); render(); },
  sleep(el) {
    const e = ensureEntry(ui.date), dv = Number(el.dataset.v);
    e.sleep = e.sleep == null ? (dv > 0 ? 7 : 6.5) : clamp(e.sleep + dv, 0, 16);
    changed(ui.date); render();
  },
  sq(el) { const e = ensureEntry(ui.date), v = Number(el.dataset.v); e.sq = e.sq === v ? null : v; changed(ui.date); render(); },
  period() { const e = ensureEntry(ui.date); e.period = !e.period; changed(ui.date); render(); },
  tag(el) { toggle(ensureEntry(ui.date).tags, el.dataset.id); changed(ui.date); render(); },
  addTag() { openTagEditor(null); },
  editTag(el) { openTagEditor(tagById(el.dataset.id)); },
  manageSym() { openSymManager(); },
  addDose() { openDoseEditor(); },
  async clearDay() {
    if (await confirmDlg('Eintrag löschen?', 'Alle Angaben für diesen Tag werden entfernt.', 'Löschen', true)) { delete DB.entries[ui.date]; changed(); render(); }
  },
  // Kalender
  month(el) { const [y, m] = ui.calMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.v), 1); ui.calMonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); render(); },
  calMode(el) { ui.calMode = el.dataset.v; render(); },
  calDay(el) { if (el.dataset.k > todayKey()) return; ui.date = el.dataset.k; setTab('today'); },
  range(el) { ui.range = Number(el.dataset.v); render(); },
  // Labor
  newLab() { openLabEditor(null); },
  editLab(el) { openLabEditor(DB.labs.find(l => l.id === el.dataset.id)); },
  labDetail(el) { openLabDetail(el.dataset.id); },
  editLabDef(el) { openLabDefEditor(labDef(el.dataset.id)); },
  newLabDef() { openLabDefEditor(null); },
  // Analyse / Bericht
  factor(el) { openFactorDetail(el.dataset.id); },
  report() { ui.tab = 'report'; $$('#tabs button').forEach(b => b.classList.remove('active')); render(); window.scrollTo(0, 0); },
  reportDays(el) { ui.reportDays = Number(el.dataset.v); render(); },
  print() { window.print(); },
  backFromReport() { setTab('analysis'); },
  // Mehr
  editMed() { openMedEditor(); },
  async delDose(el) {
    if (!await confirmDlg('Dosis-Eintrag löschen?', 'Dieser Eintrag in der Dosis-Historie wird entfernt.', 'Löschen', true)) return;
    DB.med.doses = DB.med.doses.filter(d => d.id !== el.dataset.id); changed(); render();
  },
  setting(el) { const k = el.dataset.k; DB.settings[k] = !DB.settings[k]; changed(); render(); },
  async exportData() {
    Store.flush();
    const json = JSON.stringify(DB, null, 1), name = `falter-backup-${todayKey()}.json`;
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Falter-Backup' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  },
  importData() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json,text/plain';
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => importText(r.result); r.readAsText(f); };
    i.click();
  },
  async demo() {
    if (await confirmDlg('Demodaten laden?', '120 Tage Beispieldaten inkl. Laborwerten werden erzeugt, damit du Kalender, Analyse und Bericht ausprobieren kannst. Danach mit einem Tipp wieder entfernbar.', 'Laden')) {
      DB = makeDemo(); changed(); toast('Demodaten geladen'); setTab('analysis');
    }
  },
  async wipe() {
    const demo = DB.demo;
    if (await confirmDlg(demo ? 'Demodaten entfernen?' : 'Alle Daten löschen?', demo ? 'Die Beispieldaten werden gelöscht.' : 'Alle Einträge, Laborwerte und Einstellungen werden <b>unwiderruflich</b> gelöscht. Tipp: vorher ein Backup sichern.', demo ? 'Entfernen' : 'Alles löschen', true)) {
      DB = defaultDB(); changed(); toast('Gelöscht'); render();
    }
  },
};
document.addEventListener('click', ev => {
  const tab = ev.target.closest('#tabs button');
  if (tab) { setTab(tab.dataset.tab); return; }
  const el = ev.target.closest('[data-act]');
  if (el && ACTIONS[el.dataset.act] && !el.closest('#sheet')) ACTIONS[el.dataset.act](el, ev);
});
document.addEventListener('contextmenu', ev => {
  const el = ev.target.closest('[data-act="tag"]');
  if (el) { ev.preventDefault(); openTagEditor(tagById(el.dataset.id)); }
});
$('#datePick').addEventListener('change', ev => { const v = ev.target.value; if (v && v <= todayKey()) { ui.date = v; render(); } });

// ---------- Editoren ----------
function openTagEditor(tag) {
  const isNew = !tag; const t = tag ? { ...tag } : { id: uid(), name: '', emoji: '😣' };
  openSheet(`
    <h2>${isNew ? 'Neues Ereignis' : 'Ereignis bearbeiten'}</h2>
    <label class="field"><span>Name</span><input id="tgName" maxlength="40" placeholder="z. B. Schichtdienst" value="${esc(t.name)}"></label>
    <div class="field"><span>Symbol</span><div class="emojis" id="tgEm">${TAG_EMOJIS.map(x => `<button data-e="${x}" class="${x === t.emoji ? 'on' : ''}">${x}</button>`).join('')}</div></div>
    <div class="btnrow"><button class="btn" id="tgSave">Speichern</button></div>
    ${isNew ? '' : '<div class="btnrow"><button class="btn danger" id="tgDel">Ereignis löschen</button></div>'}
  `, sh => {
    $('#tgEm', sh).onclick = ev => { const b = ev.target.closest('button'); if (!b) return; t.emoji = b.dataset.e; $$('#tgEm button', sh).forEach(x => x.classList.toggle('on', x === b)); };
    $('#tgSave', sh).onclick = () => {
      t.name = $('#tgName', sh).value.trim(); if (!t.name) { toast('Bitte einen Namen eingeben'); return; }
      const i = DB.tags.findIndex(x => x.id === t.id);
      if (i >= 0) DB.tags[i] = t; else { DB.tags.push(t); if (ui.tab === 'today') ensureEntry(ui.date).tags.push(t.id); }
      changed(ui.tab === 'today' ? ui.date : null); closeSheet(); render();
    };
    const del = $('#tgDel', sh);
    if (del) del.onclick = async () => {
      const used = Object.values(DB.entries).filter(e => e.tags.includes(t.id)).length;
      if (!await confirmDlg('Ereignis löschen?', used ? `Es ist an <b>${used} Tagen</b> eingetragen; diese Angaben gehen verloren.` : 'Das Ereignis wird entfernt.', 'Löschen', true)) return;
      DB.tags = DB.tags.filter(x => x.id !== t.id);
      for (const k of Object.keys(DB.entries)) { DB.entries[k].tags = DB.entries[k].tags.filter(id => id !== t.id); cleanup(k); }
      changed(); closeSheet(); render();
    };
  });
}
function openSymManager() {
  const draw = sh => {
    $('#symList', sh).innerHTML = DB.symptoms.map(s => `
      <div class="setrow"><div class="n">${esc(s.name)}</div>
      <button class="switch ${s.active ? 'on' : ''}" data-sw="${s.id}" aria-label="${esc(s.name)}"></button></div>`).join('');
  };
  openSheet(`
    <h2>Symptome anpassen</h2>
    <p class="hint" style="margin-top:-6px">Aktive Symptome erscheinen im Tagescheck. Ausgeblendete behalten ihre Daten.</p>
    <div id="symList"></div>
    <div class="field" style="margin-top:14px"><span>Eigenes Symptom</span>
      <div style="display:flex;gap:8px"><input id="symNew" maxlength="34" placeholder="z. B. Herzrasen nachts" style="flex:1;border:1.5px solid var(--line);border-radius:12px;padding:11px 12px;background:var(--bg);font-size:16px"><button class="btn" id="symAdd" style="width:auto;padding:0 18px">+</button></div></div>
    <div class="btnrow"><button class="btn sec" id="symDone">Fertig</button></div>
  `, sh => {
    draw(sh);
    $('#symList', sh).onclick = ev => { const b = ev.target.closest('[data-sw]'); if (!b) return; const s = DB.symptoms.find(x => x.id === b.dataset.sw); s.active = !s.active; changed(); draw(sh); };
    $('#symAdd', sh).onclick = () => { const n = $('#symNew', sh).value.trim(); if (!n) return; DB.symptoms.push({ id: uid(), name: n, active: true }); $('#symNew', sh).value = ''; changed(); draw(sh); };
    $('#symDone', sh).onclick = () => { closeSheet(); render(); };
  });
}
function openDoseEditor() {
  const cur = doseAt(todayKey());
  openSheet(`
    <h2>Dosis ${cur ? 'ändern' : 'eintragen'}</h2>
    <label class="field"><span>Dosis in µg</span><input id="dsUg" inputmode="decimal" placeholder="z. B. 75" value="${cur ? String(cur.ug).replace('.', ',') : ''}"></label>
    <label class="field"><span>Gültig ab</span><input id="dsFrom" type="date" value="${todayKey()}"></label>
    <p class="hint small">Dosisänderungen werden in Labor-Kurven markiert und in der Analyse vorher/nachher verglichen.</p>
    <div class="btnrow"><button class="btn" id="dsSave">Speichern</button></div>
  `, sh => {
    $('#dsSave', sh).onclick = () => {
      const ug = parseNum($('#dsUg', sh).value), from = $('#dsFrom', sh).value;
      if (ug == null || ug <= 0 || !from) { toast('Bitte Dosis und Datum angeben'); return; }
      DB.med.doses = DB.med.doses.filter(d => d.from !== from);
      DB.med.doses.push({ id: uid(), from, ug }); changed(); closeSheet(); render(); toast('Dosis gespeichert');
    };
  });
}
function openMedEditor() {
  openSheet(`
    <h2>Medikament</h2>
    <label class="field"><span>Name</span><input id="mdName" maxlength="40" value="${esc(DB.med.name)}"></label>
    <label class="field"><span>Übliche Einnahmezeit (Vorschlag beim Nachtragen)</span><input id="mdTime" type="time" value="${DB.med.time}"></label>
    <div class="btnrow"><button class="btn" id="mdSave">Speichern</button></div>
  `, sh => {
    $('#mdSave', sh).onclick = () => {
      DB.med.name = $('#mdName', sh).value.trim() || 'L-Thyroxin'; DB.med.time = $('#mdTime', sh).value || '06:30';
      changed(); closeSheet(); render();
    };
  });
}

// ---------- Kalender ----------
function renderCalendar(v) {
  const [y, m] = ui.calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), off = (first.getDay() + 6) % 7, nDays = new Date(y, m, 0).getDate();
  const t = todayKey(), mode = ui.calMode;
  if (!ui.calSym || !activeSymptoms().some(s => s.id === ui.calSym)) ui.calSym = (activeSymptoms()[0] || {}).id;
  let cells = '';
  for (let i = 0; i < off; i++) cells += '<div class="cell empty"></div>';
  const monthKeys = [];
  for (let d = 1; d <= nDays; d++) {
    const k = `${y}-${pad(m)}-${pad(d)}`, e = getEntry(k);
    if (e) monthKeys.push(k);
    let style = '', inner = '';
    if (e) {
      const bar = e.mood != null ? `<span class="bar" style="background:${moodColor(e.mood)}"></span>` : '';
      if (mode === 'mood') {
        if (e.mood != null) { style = `background:${moodBg(e.mood)}`; inner = `<span class="big">${e.mood}</span>`; }
        if (e.med.st === 'skipped') inner += `<span class="mini" style="font-size:10px">✗💊</span>`;
      } else if (mode === 'sym') {
        const sv = e.sym[ui.calSym];
        if (sv != null) { style = `background:${SEV_COL[sv]}${sv ? '' : '55'}`; inner = `<span class="big" style="color:#fff;font-size:13px">${SEV_TXT[sv]}</span>`; }
      } else if (mode === 'med') {
        if (e.med.st === 'taken') { const g = gapOf(e); inner = `<span class="big" style="color:#16a34a">✓</span>${g != null ? `<span style="font-size:10px;color:${g >= 30 ? 'var(--muted)' : '#d97706'}">${g}′</span>` : ''}`; }
        else if (e.med.st === 'skipped') inner = `<span class="big" style="color:#dc2626">✗</span>`;
        inner += bar;
      } else if (mode === 'cycle') {
        if (e.period) { style = 'background:#e11d4833'; inner = '<span style="font-size:15px;margin-top:6px">🩸</span>'; }
        inner += bar;
      } else if (mode === 'tags') {
        inner = `<div class="ems">${e.tags.map(tagById).filter(Boolean).slice(0, 4).map(tg => tg.emoji).join('')}</div>` + bar;
      }
    }
    if (mode === 'cycle' && !(e && e.period) && k <= t && DB.settings.cycle) { const cd = cycleDay(k); if (cd) inner = `<span style="font-size:11px;color:var(--muted);margin-top:8px">${cd}</span>` + inner; }
    cells += `<button class="cell ${k === t ? 'today' : ''} ${k > t ? 'fut' : ''}" style="${style}" data-act="calDay" data-k="${k}"><span class="dn">${d}</span>${inner}</button>`;
  }
  const ents = monthKeys.map(getEntry);
  const moods = ents.filter(e => e.mood != null).map(e => e.mood);
  const medDays = ents.filter(e => e.med.st), taken = medDays.filter(e => e.med.st === 'taken').length;
  const sleeps = ents.filter(e => e.sleep != null).map(e => e.sleep);
  const loads = ents.map(symLoad).filter(x => x != null);

  const modes = [['mood', 'Befinden'], ['sym', 'Symptom'], ['med', 'Tablette'], ...(DB.settings.cycle ? [['cycle', 'Zyklus']] : []), ['tags', 'Ereignisse']];
  let legend = '';
  if (mode === 'mood') legend = `<span>Befinden:</span>${[0, 2, 4, 6, 8, 10].map(i => `<span class="sw" style="background:${moodBg(i)}"></span>${i}`).join(' ')}`;
  else if (mode === 'sym') legend = SEV_TXT.map((x, i) => `<span class="sw" style="background:${SEV_COL[i]}${i ? '' : '55'}"></span>${x}`).join(' ');
  else if (mode === 'med') legend = '<span>✓ genommen · ✗ ausgelassen · Zahl = Minuten bis Frühstück</span>';
  else if (mode === 'cycle') legend = '<span>🩸 Periode · Zahl = Zyklustag</span>';
  else legend = '<span>Farbbalken unten = Befinden</span>';

  v.innerHTML = `
  <header class="calhead">
    <button class="round" data-act="month" data-v="-1">‹</button>
    <div class="t">${MON[m - 1]} ${y}</div>
    <button class="round" data-act="month" data-v="1" ${ui.calMonth >= t.slice(0, 7) ? 'disabled style="opacity:.3"' : ''}>›</button>
  </header>
  <div class="seg" style="overflow-x:auto">${modes.map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-act="calMode" data-v="${k}">${l}</button>`).join('')}</div>
  ${mode === 'sym' ? `<select id="calSym" class="outsel">${activeSymptoms().map(s => `<option value="${s.id}" ${s.id === ui.calSym ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
  <div class="wk"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>
  <div class="cal">${cells}</div>
  <div class="legend">${legend}</div>
  <section class="card">
    <h2>${MON[m - 1]} im Überblick</h2>
    <div class="stats">
      <div class="stat"><div class="v" style="${moods.length ? `color:${moodColor(Stats.mean(moods))}` : ''}">${moods.length ? fmt1(Stats.mean(moods)) : '–'}</div><div class="l">Ø Befinden (0–10)</div></div>
      <div class="stat"><div class="v">${loads.length ? fmt1(Stats.mean(loads)) : '–'}</div><div class="l">Ø Symptomlast (0–10)</div></div>
      <div class="stat"><div class="v">${medDays.length ? `${taken}/${medDays.length}` : '–'}</div><div class="l">Tablette genommen</div></div>
      <div class="stat"><div class="v">${sleeps.length ? fmt1(Stats.mean(sleeps)) + ' h' : '–'}</div><div class="l">Ø Schlaf</div></div>
    </div>
  </section>
  <section class="card chart">
    <h2>Verlauf <span class="sp"></span><span class="rangebtns">${[30, 90, 365].map(r => `<button class="${ui.range === r ? 'on' : ''}" data-act="range" data-v="${r}">${r === 365 ? '1 J' : r + ' T'}</button>`).join('')}</span></h2>
    ${trendSVG(ui.range)}
    <div class="legend" style="margin:8px 0 0"><span class="sw" style="background:var(--accent);height:3px"></span>Befinden <span class="sw" style="background:#ea580c;height:3px"></span>Symptomlast <span class="sw" style="background:#94a3b8;width:2px"></span>Dosisänderung</div>
  </section>`;
  const cs = $('#calSym'); if (cs) cs.onchange = () => { ui.calSym = cs.value; render(); };
}

function trendSVG(range) {
  const end = todayKey(), start = addDays(end, -(range - 1));
  const W = 340, H = 170, l = 22, r = 6, tp = 12, b = 22, iw = W - l - r, ih = H - tp - b;
  const x = i => l + i * iw / (range - 1), y = p => tp + (10 - p) * ih / 10;
  let p1 = '', p2 = '', pen1 = false, pen2 = false, dots = '', marks = '';
  for (let i = 0; i < range; i++) {
    const k = addDays(start, i), e = getEntry(k);
    if (e && e.mood != null) { p1 += (pen1 ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(e.mood).toFixed(1); pen1 = true; if (range <= 90) dots += `<circle cx="${x(i).toFixed(1)}" cy="${y(e.mood).toFixed(1)}" r="${range <= 30 ? 2.8 : 1.8}" fill="${moodColor(e.mood)}"/>`; } else pen1 = false;
    const sl = symLoad(e);
    if (sl != null) { p2 += (pen2 ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(sl).toFixed(1); pen2 = true; } else pen2 = false;
  }
  sortedDoses().forEach(d => {
    if (d.from < start || d.from > end) return;
    const xi = x(diffDays(start, d.from));
    marks += `<line x1="${xi}" x2="${xi}" y1="${tp}" y2="${tp + ih}" stroke="#94a3b8" stroke-dasharray="3 3"/><text x="${xi + 3}" y="${tp + 8}" font-size="9" fill="var(--muted)">${fmtNum(d.ug)} µg</text>`;
  });
  const grid = [0, 5, 10].map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="${v ? '3 3' : ''}"/><text x="${l - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--muted)">${v}</text>`).join('');
  const xl = [0, Math.floor((range - 1) / 2), range - 1].map((i, j) => `<text x="${x(i)}" y="${H - 6}" font-size="10" text-anchor="${['start', 'middle', 'end'][j]}" fill="var(--muted)">${dShort(addDays(start, i))}</text>`).join('');
  const has = p1 || p2;
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${marks}<path d="${p2}" fill="none" stroke="#ea580c" stroke-width="1.6" stroke-dasharray="4 3" opacity=".85"/><path d="${p1}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>${dots}${xl}
  ${has ? '' : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="12" fill="var(--muted)">Noch keine Daten in diesem Zeitraum</text>`}</svg>`;
}

// ---------- Labor ----------
function labSeries(id) { return DB.labs.filter(l => l.values[id] != null).sort((a, b) => a.date < b.date ? -1 : 1).map(l => ({ date: l.date, v: l.values[id] })); }
function sparkline(pts, def) {
  if (pts.length < 2) return '';
  const W = 70, H = 26, vals = pts.map(p => p.v);
  let lo = Math.min(...vals), hi = Math.max(...vals); if (hi === lo) { hi += 1; lo -= 1; }
  const path = pts.map((p, i) => (i ? 'L' : 'M') + (i * W / (pts.length - 1)).toFixed(1) + ',' + (H - 3 - (p.v - lo) / (hi - lo) * (H - 6)).toFixed(1)).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path d="${path}" fill="none" stroke="var(--accent)" stroke-width="1.8"/></svg>`;
}
function renderLabs(v) {
  const befunde = [...DB.labs].sort((a, b) => a.date < b.date ? 1 : -1);
  v.innerHTML = `
  <h1 style="font-size:22px;margin:6px 2px 12px">Labor</h1>
  <button class="btn" data-act="newLab" style="margin-bottom:12px">+ Laborbefund eintragen</button>
  <section class="card">
    <h2>Werte</h2>
    ${DB.labDefs.map(d => {
      const s = labSeries(d.id), last = s[s.length - 1], f = last ? labFlag(d, last.v) : '';
      return `<button class="labcard" data-act="labDetail" data-id="${d.id}">
        <div class="n"><b>${esc(d.name)}</b><div class="hint small">${esc(d.unit)} · Ref. ${refTxt(d)}</div></div>
        ${sparkline(s, d)}
        <div class="v ${f ? 'flag-' + f : ''}">${last ? fmtNum(last.v) + (f === 'hi' ? ' ↑' : f === 'lo' ? ' ↓' : '') : '–'}<small>${last ? dLong(last.date) : 'noch kein Wert'}</small></div>
      </button>`;
    }).join('')}
    <p class="hint small" style="margin:10px 0 0">Referenzbereiche sind Beispielwerte. Bitte unter „Mehr → Laborwerte“ an deinen Laborzettel anpassen.</p>
  </section>
  <section class="card">
    <h2>Befunde (${befunde.length})</h2>
    <div class="list">${befunde.map(b => `<button class="item" data-act="editLab" data-id="${b.id}"><span class="ic" style="font-size:20px">🧪</span><div class="n">${dLong(b.date)}<div class="s">${Object.keys(b.values).map(id => labDef(id) ? esc(labDef(id).name) : '').filter(Boolean).join(', ')}</div></div><span class="hint">›</span></button>`).join('') || '<p class="hint">Noch keine Befunde. Trage deine Werte vom Laborzettel ein.</p>'}</div>
  </section>`;
}
function openLabEditor(lab) {
  const isNew = !lab; const L = lab ? JSON.parse(JSON.stringify(lab)) : { id: uid(), date: todayKey(), values: {}, note: '' };
  openSheet(`
    <h2>${isNew ? 'Neuer Laborbefund' : 'Befund bearbeiten'}</h2>
    <label class="field"><span>Datum der Blutabnahme</span><input type="date" id="lbDate" value="${L.date}" max="${todayKey()}"></label>
    <div class="labgrid">${DB.labDefs.map(d => `<label for="lv-${d.id}">${esc(d.name)}<small>${esc(d.unit)} · Ref. ${refTxt(d)}</small></label><input id="lv-${d.id}" data-id="${d.id}" inputmode="decimal" placeholder="–" value="${L.values[d.id] != null ? String(L.values[d.id]).replace('.', ',') : ''}">`).join('')}</div>
    <label class="field" style="margin-top:14px"><span>Notiz (optional)</span><input id="lbNote" maxlength="120" value="${esc(L.note || '')}" placeholder="z. B. Tablette am Morgen vorher weggelassen"></label>
    <div class="btnrow"><button class="btn" id="lbSave">Speichern</button></div>
    ${isNew ? '' : '<div class="btnrow"><button class="btn danger" id="lbDel">Befund löschen</button></div>'}
  `, sh => {
    $('#lbSave', sh).onclick = () => {
      L.date = $('#lbDate', sh).value; if (!L.date) { toast('Bitte ein Datum wählen'); return; }
      L.values = {};
      $$('.labgrid input', sh).forEach(i => { const v = parseNum(i.value); if (v != null) L.values[i.dataset.id] = v; });
      if (!Object.keys(L.values).length) { toast('Bitte mindestens einen Wert eintragen'); return; }
      L.note = $('#lbNote', sh).value.trim();
      const i = DB.labs.findIndex(x => x.id === L.id); if (i >= 0) DB.labs[i] = L; else DB.labs.push(L);
      changed(); closeSheet(); render(); toast('Befund gespeichert');
    };
    const del = $('#lbDel', sh);
    if (del) del.onclick = async () => { if (!await confirmDlg('Befund löschen?', 'Alle Werte dieses Befunds werden entfernt.', 'Löschen', true)) return; DB.labs = DB.labs.filter(x => x.id !== L.id); changed(); closeSheet(); render(); };
  });
}
function labChart(def, pts) {
  const W = 330, H = 170, l = 34, r = 10, tp = 14, b = 24, iw = W - l - r, ih = H - tp - b;
  const vals = pts.map(p => p.v).concat([def.lo, def.hi].filter(x => x != null));
  let lo = Math.min(...vals), hi = Math.max(...vals); const padv = (hi - lo) * 0.12 || 1; lo = Math.max(0, lo - padv); hi += padv;
  const t0 = pts[0].date, t1 = pts[pts.length - 1].date, span = Math.max(1, diffDays(t0, t1));
  const x = k => pts.length === 1 ? l + iw / 2 : l + diffDays(t0, k) / span * iw, y = v => tp + (hi - v) / (hi - lo) * ih;
  let band = '';
  if (def.lo != null || def.hi != null) { const yh = y(def.hi != null ? def.hi : hi), yl = y(def.lo != null ? def.lo : lo); band = `<rect x="${l}" y="${yh}" width="${iw}" height="${Math.max(0, yl - yh)}" fill="#16a34a" opacity=".12"/>`; }
  let marks = '';
  sortedDoses().forEach(d => { if (d.from <= t0 || d.from > t1) return; const xi = x(d.from); marks += `<line x1="${xi}" x2="${xi}" y1="${tp}" y2="${tp + ih}" stroke="#8b5cf6" stroke-dasharray="3 3"/><text x="${xi + 3}" y="${tp + 9}" font-size="9" fill="#8b5cf6">${fmtNum(d.ug)} µg</text>`; });
  const path = pts.map((p, i) => (i ? 'L' : 'M') + x(p.date).toFixed(1) + ',' + y(p.v).toFixed(1)).join('');
  const dots = pts.map(p => { const f = labFlag(def, p.v); return `<circle cx="${x(p.date).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" fill="${f === 'hi' ? '#dc2626' : f === 'lo' ? '#2563eb' : 'var(--accent)'}"/>`; }).join('');
  const yl = [lo, (lo + hi) / 2, hi].map(v => `<text x="${l - 5}" y="${y(v) + 3}" font-size="9" text-anchor="end" fill="var(--muted)">${fmtNum(Math.round(v * 10) / 10)}</text>`).join('');
  const xl = `<text x="${l}" y="${H - 6}" font-size="10" fill="var(--muted)">${dLong(t0)}</text>` + (pts.length > 1 ? `<text x="${W - r}" y="${H - 6}" font-size="10" text-anchor="end" fill="var(--muted)">${dLong(t1)}</text>` : '');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%">${band}${marks}<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>${dots}${yl}${xl}</svg>`;
}
function openLabDetail(id) {
  const d = labDef(id), pts = labSeries(id);
  openSheet(`
    <h2>${esc(d.name)} <span class="hint" style="font-size:14px;font-weight:400">${esc(d.unit)}</span></h2>
    ${pts.length ? labChart(d, pts) : '<p class="hint">Noch keine Werte eingetragen.</p>'}
    <p class="hint small">Grüner Bereich = Referenz ${refTxt(d)} · lila Linien = Dosisänderungen</p>
    <div class="list">${[...pts].reverse().map(p => { const f = labFlag(d, p.v); const ds = doseAt(p.date); return `<div class="item"><div class="n">${dLong(p.date)}<div class="s">${ds ? 'Dosis damals: ' + fmtNum(ds.ug) + ' µg' : ''}</div></div><b class="${f ? 'flag-' + f : ''}">${fmtNum(p.v)}${f === 'hi' ? ' ↑' : f === 'lo' ? ' ↓' : ''}</b></div>`; }).join('')}</div>
    <div class="btnrow"><button class="btn sec" id="ldClose">Schließen</button></div>
  `, sh => { $('#ldClose', sh).onclick = closeSheet; });
}
function openLabDefEditor(def) {
  const isNew = !def; const d = def ? { ...def } : { id: uid(), name: '', unit: '', lo: null, hi: null };
  openSheet(`
    <h2>${isNew ? 'Neuer Laborwert' : esc(d.name) + ' bearbeiten'}</h2>
    <label class="field"><span>Name</span><input id="ldName" maxlength="30" value="${esc(d.name)}" placeholder="z. B. Selen"></label>
    <label class="field"><span>Einheit</span><input id="ldUnit" maxlength="15" value="${esc(d.unit)}" placeholder="z. B. µg/l"></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <label class="field"><span>Referenz von</span><input id="ldLo" inputmode="decimal" value="${d.lo != null ? String(d.lo).replace('.', ',') : ''}" placeholder="–"></label>
      <label class="field"><span>Referenz bis</span><input id="ldHi" inputmode="decimal" value="${d.hi != null ? String(d.hi).replace('.', ',') : ''}" placeholder="–"></label>
    </div>
    <p class="hint small">Übernimm Einheit und Referenzbereich von deinem Laborzettel – sie unterscheiden sich je nach Labor.</p>
    <div class="btnrow"><button class="btn" id="ldSave">Speichern</button></div>
    ${isNew ? '' : '<div class="btnrow"><button class="btn danger" id="ldDel">Laborwert entfernen</button></div>'}
  `, sh => {
    $('#ldSave', sh).onclick = () => {
      d.name = $('#ldName', sh).value.trim(); if (!d.name) { toast('Bitte einen Namen eingeben'); return; }
      d.unit = $('#ldUnit', sh).value.trim(); d.lo = parseNum($('#ldLo', sh).value); d.hi = parseNum($('#ldHi', sh).value);
      const i = DB.labDefs.findIndex(x => x.id === d.id); if (i >= 0) DB.labDefs[i] = d; else DB.labDefs.push(d);
      changed(); closeSheet(); render();
    };
    const del = $('#ldDel', sh);
    if (del) del.onclick = async () => {
      if (!await confirmDlg('Laborwert entfernen?', 'Der Wert verschwindet aus der Liste und aus allen Befunden.', 'Entfernen', true)) return;
      DB.labDefs = DB.labDefs.filter(x => x.id !== d.id); DB.labs.forEach(l => delete l.values[d.id]); DB.labs = DB.labs.filter(l => Object.keys(l.values).length);
      changed(); closeSheet(); render();
    };
  });
}

// ---------- Analyse ----------
const MIN_DAYS = 14;
let lastRun = null;
function outcomes() {
  const list = [
    { id: 'mood', name: 'Befinden', goodHigh: true, range: 10, y: e => e ? e.mood : null },
    { id: 'load', name: 'Symptomlast', goodHigh: false, range: 10, y: symLoad },
  ];
  activeSymptoms().forEach(s => list.push({ id: 'sym-' + s.id, name: s.name, goodHigh: false, range: 3, y: e => e && e.sym[s.id] != null ? e.sym[s.id] : null }));
  return list;
}
function buildDays(o) {
  const keys = Object.keys(DB.entries).sort(); if (!keys.length) return [];
  const start = keys[0], n = diffDays(start, keys[keys.length - 1]) + 1, out = [];
  for (let i = 0; i < n; i++) { const k = addDays(start, i), e = DB.entries[k] || null; out.push({ k, e, y: e ? o.y(e) : null }); }
  return out;
}
function buildFactors(days) {
  const F = [];
  DB.tags.forEach(t => {
    const has = i => !!(days[i].e && days[i].e.tags.includes(t.id));
    F.push({ id: 'tag-' + t.id, label: t.name, icon: t.emoji, pres: i => days[i].e ? has(i) : null, has, maxLag: 5 });
  });
  F.push({ id: 'skip', onlyWorse: true, label: 'Tablette ausgelassen', icon: '💊', pres: i => { const e = days[i].e; return e && e.med.st ? e.med.st === 'skipped' : null; }, maxLag: 3 });
  F.push({ id: 'gap', onlyWorse: true, label: 'Unter 30 min bis Frühstück', icon: '⏱️', pres: i => { const g = gapOf(days[i].e); return g == null ? null : g < 30; }, maxLag: 2 });
  const sl = days.filter(d => d.e && d.e.sleep != null).map(d => d.e.sleep);
  if (sl.length >= 8) {
    const thr = Math.max(4, Math.round(Stats.quantile(sl, 0.25) * 2) / 2);
    F.push({ id: 'sleep', label: `Wenig Schlaf (≤ ${fmt1(thr)} h)`, icon: '🌙', pres: i => { const e = days[i].e; return e && e.sleep != null ? e.sleep <= thr : null; }, maxLag: 2 });
  }
  F.push({ id: 'sq', label: 'Schlecht geschlafen', icon: '😴', pres: i => { const e = days[i].e; return e && e.sq != null ? e.sq === 0 : null; }, maxLag: 2 });
  if (DB.settings.cycle) {
    F.push({ id: 'period', label: 'Periode', icon: '🩸', pres: i => days[i].e ? !!days[i].e.period : null, maxLag: 2 });
    const starts = [];
    days.forEach((d, i) => { if (d.e && d.e.period && !(days[i - 1] && days[i - 1].e && days[i - 1].e.period)) starts.push(i); });
    if (starts.length >= 2) F.push({
      id: 'pms', label: 'Die 5 Tage vor der Periode', icon: '🌗', maxLag: 0,
      pres: i => { const nx = starts.find(s => s > i); if (nx == null) return null; return nx - i <= 5; },
    });
  }
  return F;
}
const whenTxt = L => L === 0 ? 'am selben Tag' : L === 1 ? 'am Folgetag' : `${L} Tage später`;
function effectWord(o, worse) {
  if (o.id === 'mood') return worse ? 'schlechteres Befinden' : 'besseres Befinden';
  if (o.id === 'load') return worse ? 'mehr Beschwerden' : 'weniger Beschwerden';
  return (worse ? 'mehr ' : 'weniger ') + o.name;
}
const fHead = (f, o) => f.type === 'since' ? `${f.N}+ Tage ohne ${esc(f.label)} → ${effectWord(o, true)}` : `${esc(f.label)} → ${whenTxt(f.lag)} ${effectWord(o, f.worse)}`;
function fSub(f, o) {
  const r = f.r, unit = o.range === 3 ? ' (Stufe 0–3)' : '';
  return `Ø ${fmt1(r.ma)} statt ${fmt1(r.mb)}${unit} · ${f.type === 'since' ? `${r.na} vs. ${r.nb} Tage` : `${r.na} Tage mit vs. ${r.nb} ohne`}`;
}
function doseCompare(o) {
  const res = [], ds = sortedDoses();
  for (let i = 1; i < ds.length; i++) {
    const d = ds[i].from, A = [], B = [];
    for (let j = 1; j <= 28; j++) { const e = getEntry(addDays(d, -j)); const v = e ? o.y(e) : null; if (v != null) B.push(v); }
    for (let j = 21; j <= 63; j++) { const e = getEntry(addDays(d, j)); const v = e ? o.y(e) : null; if (v != null) A.push(v); }
    res.push({ from: ds[i - 1].ug, to: ds[i].ug, date: d, r: Stats.compare(A, B, 5), nb: B.length, na: A.length });
  }
  return res;
}
function labVsOutcome(o) {
  return [...DB.labs].sort((a, b) => a.date < b.date ? 1 : -1).map(l => {
    const v = [];
    for (let j = -7; j <= 7; j++) { const e = getEntry(addDays(l.date, j)); const y = e ? o.y(e) : null; if (y != null) v.push(y); }
    return { lab: l, m: v.length >= 3 ? Stats.mean(v) : null, n: v.length };
  });
}
function renderAnalysis(v) {
  const outs = outcomes();
  let o = outs.find(x => x.id === ui.outcome) || outs[0]; ui.outcome = o.id;
  const days = buildDays(o), logged = days.filter(d => d.y != null).length;
  const sel = `<select id="outSel" class="outsel">${outs.map(x => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>Ziel: ${esc(x.name)}</option>`).join('')}</select>`;
  if (logged < MIN_DAYS) {
    v.innerHTML = `<h1 style="font-size:22px;margin:6px 2px 12px">Analyse</h1>${sel}
      <section class="card empty-state"><div class="big">🔍</div><h3 style="margin:8px 0">Noch zu wenig Daten</h3>
      <p class="hint">Für die Analyse von „${esc(o.name)}“ braucht es mindestens ${MIN_DAYS} Tage mit Angabe. Bisher: <b>${logged}</b>.</p>
      <div class="progress"><div style="width:${Math.min(100, logged / MIN_DAYS * 100)}%"></div></div>
      <p class="hint small">Muster werden ab etwa 6–8 Wochen verlässlich.</p>
      ${Object.keys(DB.entries).length === 0 ? '<button class="btn sec" data-act="demo" style="margin-top:12px">Mit Demodaten ausprobieren</button>' : ''}</section>
      <button class="btn sec" data-act="report" style="margin-bottom:12px">📄 Arzt-Bericht erstellen</button>${howItWorks()}`;
    $('#outSel').onchange = e => { ui.outcome = e.target.value; render(); };
    return;
  }
  // Medizinisch irreführende „Verbesserungen“ (z. B. Tablette auslassen) werden nicht angezeigt
  const facs = Analysis.run(days, buildFactors(days), { goodHigh: o.goodHigh, range: o.range }).filter(f => !(f.onlyWorse && !f.worse));
  lastRun = { facs, o };
  const strong = facs.filter(f => f.strength), bad = strong.filter(f => f.worse), good = strong.filter(f => !f.worse);
  const card = f => `<button class="finding" data-act="factor" data-id="${f.id}"><span class="ic">${esc(f.icon)}</span>
    <div class="tx"><div class="hd">${fHead(f, o)}</div><div class="sb">${fSub(f, o)}</div><span class="badge ${f.worse ? f.strength.cls : 'good'}">${f.strength.label}</span></div></button>`;
  const dc = doseCompare(o).filter(x => x.r);
  const lv = labVsOutcome(o).filter(x => x.m != null);
  const tsh = labDef('tsh');
  const vals = days.filter(d => d.y != null).map(d => d.y);
  const medDays = days.filter(d => d.e && d.e.med.st), taken = medDays.filter(d => d.e.med.st === 'taken').length;
  const gaps = days.map(d => gapOf(d.e)).filter(g => g != null);

  v.innerHTML = `
  <h1 style="font-size:22px;margin:6px 2px 12px">Analyse</h1>
  ${sel}
  <section class="card"><div class="stats">
    <div class="stat"><div class="v">${fmt1(Stats.mean(vals))}</div><div class="l">Ø ${esc(o.name)}${o.range === 3 ? ' (0–3)' : ' (0–10)'}</div></div>
    <div class="stat"><div class="v">${logged}</div><div class="l">Tage erfasst</div></div>
    <div class="stat"><div class="v">${medDays.length ? Math.round(taken / medDays.length * 100) + ' %' : '–'}</div><div class="l">Tablette genommen</div></div>
    <div class="stat"><div class="v">${gaps.length ? Math.round(Stats.mean(gaps)) + ' min' : '–'}</div><div class="l">Ø Abstand Frühstück</div></div>
  </div></section>
  <button class="btn sec" data-act="report" style="margin-bottom:12px">📄 Arzt-Bericht erstellen</button>
  <section class="card"><h2>Was mit ${o.id === 'mood' ? 'schlechterem Befinden' : 'mehr ' + (o.id === 'load' ? 'Beschwerden' : esc(o.name))} einhergeht</h2>
    ${bad.length ? bad.map(card).join('') : '<p class="hint">Noch kein Faktor mit klarem Zusammenhang.</p>'}</section>
  ${good.length ? `<section class="card"><h2>Was dir gut zu tun scheint</h2>${good.map(card).join('')}</section>` : ''}
  ${dc.length ? `<section class="card"><h2>Dosisänderungen</h2>
    ${dc.map(x => { const better = o.goodHigh ? x.r.diff > 0 : x.r.diff < 0; return `<div class="finding" style="cursor:default"><span class="ic">💊</span><div class="tx"><div class="hd">${fmtNum(x.from)} → ${fmtNum(x.to)} µg am ${dLong(x.date)}</div>
      <div class="sb">${esc(o.name)}: Ø ${fmt1(x.r.mb)} in den 4 Wochen davor → Ø ${fmt1(x.r.ma)} in Woche 3–9 danach</div>
      ${Math.abs(x.r.diff) / o.range * 10 >= 0.5 && x.r.p < 0.2 ? `<span class="badge ${better ? 'good' : 's2'}">${better ? 'besser' : 'schlechter'} seit der Änderung</span>` : '<span class="badge" style="background:var(--card2);color:var(--muted)">kein klarer Unterschied</span>'}</div></div>`; }).join('')}
    <p class="hint small" style="margin:6px 0 0">Die ersten 3 Wochen nach einer Änderung werden ausgelassen, weil sich der Spiegel erst einpendelt.</p></section>` : ''}
  ${lv.length ? `<section class="card"><h2>Laborwerte & ${esc(o.name)}</h2>
    <table class="tbl"><tr><th>Datum</th><th>TSH</th><th>fT4</th><th>Ø ±7 Tage</th></tr>
    ${lv.map(x => `<tr><td>${dLong(x.lab.date)}</td><td class="${x.lab.values.tsh != null ? 'flag-' + labFlag(tsh || {}, x.lab.values.tsh) : ''}">${x.lab.values.tsh != null ? fmtNum(x.lab.values.tsh) : '–'}</td><td>${x.lab.values.ft4 != null ? fmtNum(x.lab.values.ft4) : '–'}</td><td><b>${fmt1(x.m)}</b></td></tr>`).join('')}</table>
    <p class="hint small" style="margin:8px 0 0">Durchschnitt von „${esc(o.name)}“ in der Woche vor und nach der Blutabnahme.</p></section>` : ''}
  <section class="card"><details class="all"><summary>Alle geprüften Faktoren (${facs.length})</summary>
    ${facs.map(f => `<button class="row-f" data-act="factor" data-id="${f.id}"><span class="n">${esc(f.icon)} ${f.type === 'since' ? 'Ohne ' : ''}${esc(f.label)}<span class="hint small"> · ${f.type === 'since' ? `ab ${f.N} Tagen` : whenTxt(f.lag)}</span></span>
      <span class="d" style="color:${f.worse ? '#dc2626' : '#16a34a'}">${f.r.diff > 0 ? '+' : '−'}${fmt1(Math.abs(f.r.diff))}</span></button>`).join('') || '<p class="hint">Faktoren brauchen jeweils mindestens 3 Tage.</p>'}
  </details></section>
  ${howItWorks()}`;
  $('#outSel').onchange = e => { ui.outcome = e.target.value; render(); };
}
function howItWorks() {
  return `<div class="disclaimer"><b>So funktioniert die Analyse:</b> Für jedes Ereignis, Schlaf, Tabletteneinnahme und Zyklus wird verglichen, wie es dir am selben Tag und bis zu 5 Tage danach ging – mit und ohne diesen Faktor. Außerdem wird geprüft, ob längere Pausen (z. B. „5 Tage ohne Entspannung“) mit schlechteren Tagen einhergehen. Oben kannst du wählen, worauf sich die Analyse bezieht.<br><br>
  Das sind <b>statistische Zusammenhänge, keine Diagnosen</b>. Ändere Medikamente oder Dosis nie eigenständig, sondern besprich Auffälligkeiten mit deiner Ärztin oder deinem Arzt.</div>`;
}
function openFactorDetail(id) {
  if (!lastRun) return; const f = lastRun.facs.find(x => x.id === id), o = lastRun.o; if (!f) return;
  const W = 320, H = 150, l = 26, r = 6, tp = 14, b = 26, iw = W - l - r, ih = H - tp - b;
  let chart = '', text = '';
  if (f.type === 'lag') {
    const prof = f.prof, maxAbs = Math.max(o.range / 10, ...prof.filter(Boolean).map(p => Math.abs(p.diff)));
    const mid = tp + ih / 2, bw = iw / prof.length * 0.6; let bars = '';
    prof.forEach((p, i) => {
      const cx = l + (i + 0.5) * iw / prof.length;
      if (p) {
        const hgt = Math.abs(p.diff) / maxAbs * (ih / 2 - 8), yy = p.diff > 0 ? mid - hgt : mid;
        const worse = o.goodHigh ? p.diff < 0 : p.diff > 0, op = p.p < 0.05 ? 1 : p.p < 0.2 ? 0.6 : 0.3;
        bars += `<rect x="${cx - bw / 2}" y="${yy}" width="${bw}" height="${Math.max(1, hgt)}" rx="3" fill="${worse ? '#dc2626' : '#16a34a'}" opacity="${op}"/>`;
        bars += `<text x="${cx}" y="${p.diff > 0 ? yy - 4 : yy + hgt + 11}" font-size="10" text-anchor="middle" fill="var(--text)">${p.diff > 0 ? '+' : '−'}${fmt1(Math.abs(p.diff))}</text>`;
      } else bars += `<text x="${cx}" y="${mid + 4}" font-size="10" text-anchor="middle" fill="var(--muted)">n/a</text>`;
      bars += `<text x="${cx}" y="${H - 8}" font-size="10" text-anchor="middle" fill="${i === f.lag ? 'var(--accent)' : 'var(--muted)'}" font-weight="${i === f.lag ? 700 : 400}">${i === 0 ? 'Tag 0' : '+' + i}</text>`;
    });
    chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="${l}" x2="${W - r}" y1="${mid}" y2="${mid}" stroke="var(--line)"/>${bars}</svg>
      <p class="hint small" style="margin:4px 0 12px">Unterschied bei „${esc(o.name)}“ X Tage nach dem Faktor. Rot = schlechter, Grün = besser. Kräftige Farbe = statistisch klarer.</p>`;
    const p = f.prof[f.lag];
    text = `An <b>${p.na} Tagen</b> mit „${esc(f.label)}“ lag „${esc(o.name)}“ ${whenTxt(f.lag)} im Schnitt bei <b>${fmt1(p.ma)}</b>, sonst bei <b>${fmt1(p.mb)}</b>.`;
  } else {
    const bk = f.buckets, bw = iw / bk.length * 0.62; let bars = '';
    bk.forEach((x, i) => {
      const cx = l + (i + 0.5) * iw / bk.length;
      if (x.m != null) {
        const hgt = x.m / o.range * ih, yy = tp + ih - hgt, col = o.goodHigh ? moodColor(x.m) : SEV_COL[Math.min(3, Math.round(x.m * 3 / o.range))];
        bars += `<rect x="${cx - bw / 2}" y="${yy}" width="${bw}" height="${Math.max(1, hgt)}" rx="3" fill="${col}" opacity="${i >= f.N ? 1 : 0.5}"/><text x="${cx}" y="${yy - 4}" font-size="10" text-anchor="middle" fill="var(--text)">${fmt1(x.m)}</text>`;
      }
      bars += `<text x="${cx}" y="${H - 8}" font-size="10" text-anchor="middle" fill="var(--muted)">${i === 7 ? '7+' : i}</text>`;
    });
    chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="${l}" x2="${W - r}" y1="${tp + ih}" y2="${tp + ih}" stroke="var(--line)"/>${bars}</svg>
      <p class="hint small" style="margin:4px 0 12px">Ø „${esc(o.name)}“ nach Anzahl Tagen seit dem letzten Mal „${esc(f.label)}“.</p>`;
    text = `Nach <b>${f.N} oder mehr Tagen</b> ohne „${esc(f.label)}“ lag „${esc(o.name)}“ im Schnitt bei <b>${fmt1(f.r.ma)}</b> (${f.r.na} Tage), sonst bei <b>${fmt1(f.r.mb)}</b> (${f.r.nb} Tage).`;
  }
  openSheet(`<h2>${fHead(f, o)}</h2>${chart}<p>${text}</p>
    <p class="hint small">p = ${f.r.p < 0.001 ? '< 0,001' : fmt(f.r.p, 3)} (Welch-t-Test). ${f.strength ? 'Einstufung: ' + f.strength.label + '.' : 'Bisher kein klarer Zusammenhang.'} Da viele Faktoren und Zeitversätze geprüft werden, können einzelne Treffer Zufall sein.</p>
    <div class="btnrow"><button class="btn sec" id="fdClose">Schließen</button></div>`, sh => { $('#fdClose', sh).onclick = closeSheet; });
}

// ---------- Arzt-Bericht ----------
function renderReport(v) {
  const end = todayKey(), start = addDays(end, -(ui.reportDays - 1));
  const keys = []; for (let i = 0; i < ui.reportDays; i++) { const k = addDays(start, i); if (getEntry(k)) keys.push(k); }
  const ents = keys.map(getEntry);
  const moods = ents.filter(e => e.mood != null).map(e => e.mood);
  const medDays = ents.filter(e => e.med.st), taken = medDays.filter(e => e.med.st === 'taken').length, skipped = medDays.length - taken;
  const gaps = ents.map(gapOf).filter(g => g != null), shortGaps = gaps.filter(g => g < 30).length;
  const sleeps = ents.filter(e => e.sleep != null).map(e => e.sleep);
  const weights = keys.filter(k => getEntry(k).weight != null).map(k => ({ k, w: getEntry(k).weight }));
  const doseNow = doseAt(end), changes = sortedDoses().filter(d => d.from >= start && d.from <= end);
  // Monatsweise
  const months = {};
  keys.forEach(k => { const m = k.slice(0, 7); (months[m] ||= []).push(getEntry(k)); });
  const monthRows = Object.keys(months).sort().map(m => {
    const es = months[m], md = es.filter(e => e.mood != null).map(e => e.mood), ld = es.map(symLoad).filter(x => x != null);
    return `<tr><td>${MON[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</td><td>${es.length}</td><td>${md.length ? fmt1(Stats.mean(md)) : '–'}</td><td>${ld.length ? fmt1(Stats.mean(ld)) : '–'}</td></tr>`;
  }).join('');
  const symRows = DB.symptoms.map(s => {
    const vals = ents.filter(e => e.sym[s.id] != null).map(e => e.sym[s.id]);
    if (!vals.length) return null;
    const present = vals.filter(x => x > 0);
    return { s, n: vals.length, pct: Math.round(present.length / vals.length * 100), avg: Stats.mean(vals), strong: vals.filter(x => x === 3).length };
  }).filter(Boolean).sort((a, b) => b.avg - a.avg);
  const labs = DB.labs.filter(l => l.date >= addDays(start, -180) && l.date <= end).sort((a, b) => a.date < b.date ? -1 : 1);
  const usedDefs = DB.labDefs.filter(d => labs.some(l => l.values[d.id] != null));
  // Zusammenhänge (Befinden)
  const o = outcomes()[0], days = buildDays(o);
  let facs = [];
  if (days.filter(d => d.y != null).length >= MIN_DAYS) facs = Analysis.run(days, buildFactors(days), { goodHigh: true, range: 10 }).filter(f => f.strength && f.strength.rank >= 2 && !(f.onlyWorse && !f.worse)).slice(0, 6);
  const notes = keys.filter(k => getEntry(k).note).reverse().slice(0, 12);
  const periods = DB.settings.cycle ? keys.filter(periodStart).length : 0;

  v.innerHTML = `
  <div class="noprint" style="display:flex;gap:8px;margin:4px 0 12px">
    <button class="btn sec" data-act="backFromReport" style="width:auto;padding:10px 14px">‹ Zurück</button>
    <div class="rangebtns" style="flex:1;justify-content:center;align-items:center">${[30, 90, 180].map(r => `<button class="${ui.reportDays === r ? 'on' : ''}" data-act="reportDays" data-v="${r}">${r} Tage</button>`).join('')}</div>
    <button class="btn" data-act="print" style="width:auto;padding:10px 14px">PDF</button>
  </div>
  <section class="card report">
    <h1>Hashimoto-Tagebuch – Zusammenfassung</h1>
    <p class="meta">Zeitraum ${dLong(start)} – ${dLong(end)} · ${keys.length} Tage erfasst · erstellt am ${dLong(end)} mit Falter</p>

    <h3>Medikation</h3>
    <div class="kv">
      <span>Aktuell</span><span>${esc(DB.med.name)} ${doseNow ? fmtNum(doseNow.ug) + ' µg' : '(keine Dosis hinterlegt)'}</span>
      <span>Dosisänderungen</span><span>${changes.length ? changes.map(c => `${dLong(c.from)}: ${fmtNum(c.ug)} µg`).join(' · ') : 'keine im Zeitraum'}</span>
      <span>Einnahme</span><span>${medDays.length ? `${taken} von ${medDays.length} dokumentierten Tagen genommen (${Math.round(taken / medDays.length * 100)} %), ${skipped}× ausgelassen` : 'nicht dokumentiert'}</span>
      <span>Abstand zum Frühstück</span><span>${gaps.length ? `Ø ${Math.round(Stats.mean(gaps))} min · ${shortGaps}× unter 30 min` : '–'}</span>
    </div>

    <h3>Befinden & Beschwerden</h3>
    <p>Ø Befinden: <b>${moods.length ? fmt1(Stats.mean(moods)) + ' / 10' : '–'}</b> (0 = sehr schlecht, 10 = sehr gut)</p>
    ${monthRows ? `<table><tr><th>Monat</th><th>Tage</th><th>Ø Befinden</th><th>Ø Symptomlast</th></tr>${monthRows}</table>` : ''}

    <h3>Symptome</h3>
    ${symRows.length ? `<table><tr><th>Symptom</th><th>an % der Tage</th><th>Ø Stärke (0–3)</th><th>Tage „stark“</th></tr>
      ${symRows.map(r => `<tr><td>${esc(r.s.name)}</td><td>${r.pct} %</td><td>${fmt1(r.avg)}</td><td>${r.strong}</td></tr>`).join('')}</table>` : '<p class="meta">Keine Symptome dokumentiert.</p>'}

    <h3>Schlaf, Gewicht${DB.settings.cycle ? ', Zyklus' : ''}</h3>
    <div class="kv">
      <span>Schlaf</span><span>${sleeps.length ? `Ø ${fmt1(Stats.mean(sleeps))} h (${sleeps.length} Nächte)` : '–'}</span>
      <span>Gewicht</span><span>${weights.length ? `${fmtNum(weights[0].w)} kg (${dLong(weights[0].k)}) → ${fmtNum(weights[weights.length - 1].w)} kg (${dLong(weights[weights.length - 1].k)})` : '–'}</span>
      ${DB.settings.cycle ? `<span>Zyklus</span><span>${periods ? periods + ' Periodenbeginn(e) dokumentiert' : '–'}</span>` : ''}
    </div>

    <h3>Laborwerte</h3>
    ${labs.length ? `<div style="overflow-x:auto"><table><tr><th>Wert</th>${labs.map(l => `<th>${dShort(l.date)}${l.date.slice(2, 4)}</th>`).join('')}<th>Ref.</th></tr>
      ${usedDefs.map(d => `<tr><td>${esc(d.name)} <span class="meta">${esc(d.unit)}</span></td>${labs.map(l => { const x = l.values[d.id], f = labFlag(d, x); return `<td class="${f && f !== 'ok' ? 'flag-' + f : ''}">${x != null ? fmtNum(x) + (f === 'hi' ? '↑' : f === 'lo' ? '↓' : '') : '–'}</td>`; }).join('')}<td class="meta">${refTxt(d)}</td></tr>`).join('')}</table></div>` : '<p class="meta">Keine Laborwerte im Zeitraum (inkl. 6 Monate davor).</p>'}

    <h3>Auffällige Zusammenhänge (Befinden)</h3>
    ${facs.length ? `<ul>${facs.map(f => `<li>${fHead(f, o)} – Ø ${fmt1(f.r.ma)} statt ${fmt1(f.r.mb)} (${f.r.na} vs. ${f.r.nb} Tage)</li>`).join('')}</ul><p class="meta">Statistische Auswertung aller erfassten Tage; Zusammenhänge sind keine Belege für Ursachen.</p>` : '<p class="meta">Keine deutlichen Zusammenhänge oder noch zu wenige Daten.</p>'}

    ${notes.length ? `<h3>Notizen</h3><ul>${notes.map(k => `<li><b>${dLong(k)}:</b> ${esc(getEntry(k).note)}</li>`).join('')}</ul>` : ''}
  </section>`;
}

// ---------- Mehr ----------
function renderMore(v) {
  const n = Object.keys(DB.entries).length;
  v.innerHTML = `
  <h1 style="font-size:22px;margin:6px 2px 12px">Mehr</h1>
  <section class="card">
    <h2>Medikament<span class="sp"></span><button data-act="editMed" style="text-transform:none;letter-spacing:0;color:var(--accent);font-weight:600">Bearbeiten</button></h2>
    <p style="margin:0 0 8px"><b>${esc(DB.med.name)}</b> · übliche Einnahme ${DB.med.time} Uhr</p>
    <h3>Dosis-Historie</h3>
    <div>${[...sortedDoses()].reverse().map(d => `<div class="dose"><span>ab ${dLong(d.from)}</span><span><b>${fmtNum(d.ug)} µg</b> <button data-act="delDose" data-id="${d.id}" style="color:var(--muted);margin-left:8px">✕</button></span></div>`).join('') || '<p class="hint">Noch keine Dosis eingetragen.</p>'}</div>
    <div class="btnrow"><button class="btn sec" data-act="addDose">Dosis ändern / eintragen</button></div>
  </section>
  <section class="card">
    <h2>Tagescheck anpassen</h2>
    <div class="btnrow" style="margin-top:0"><button class="btn sec" data-act="manageSym">Symptome auswählen (${activeSymptoms().length} aktiv)</button></div>
    <h3>Ereignisse</h3>
    <div class="chips">${DB.tags.map(t => `<button class="chip" data-act="editTag" data-id="${t.id}"><span class="e">${esc(t.emoji)}</span>${esc(t.name)}</button>`).join('')}<button class="chip add" data-act="addTag">+ Neu</button></div>
    <h3>Weitere Angaben</h3>
    <div class="setrow"><div class="n">Zyklus erfassen</div><button class="switch ${DB.settings.cycle ? 'on' : ''}" data-act="setting" data-k="cycle" aria-label="Zyklus"></button></div>
    <div class="setrow"><div class="n">Gewicht erfassen</div><button class="switch ${DB.settings.weight ? 'on' : ''}" data-act="setting" data-k="weight" aria-label="Gewicht"></button></div>
  </section>
  <section class="card">
    <h2>Laborwerte & Referenzbereiche</h2>
    <div class="list">${DB.labDefs.map(d => `<button class="item" data-act="editLabDef" data-id="${d.id}"><div class="n">${esc(d.name)}<div class="s">${esc(d.unit)} · Ref. ${refTxt(d)}</div></div><span class="hint">›</span></button>`).join('')}</div>
    <div class="btnrow"><button class="btn sec" data-act="newLabDef">+ Eigenen Laborwert hinzufügen</button></div>
  </section>
  <section class="card">
    <h2>Arzt-Bericht</h2>
    <p class="hint" style="margin-top:0">Zusammenfassung von Einnahme, Befinden, Symptomen und Laborwerten zum Ausdrucken oder als PDF.</p>
    <div class="btnrow"><button class="btn sec" data-act="report">📄 Bericht öffnen</button></div>
  </section>
  <section class="card">
    <h2>Tägliche Erinnerung</h2>
    <p class="hint" style="margin:0">Web-Apps können auf dem iPhone ohne Server keine Erinnerungen senden. Tipp: In der iPhone-App <b>Erinnerungen</b> eine tägliche Erinnerung „Falter ausfüllen“ anlegen – oder in <b>Kurzbefehle → Automation</b> täglich Falter öffnen lassen.</p>
  </section>
  <section class="card">
    <h2>Daten & Backup</h2>
    <p class="hint" style="margin-top:0">Alle Daten liegen nur auf diesem Gerät (${n} Tage, ${DB.labs.length} Befunde) und werden nirgendwohin gesendet. Sichere regelmäßig ein Backup, z. B. in der Dateien-App – besonders vor einem Handywechsel.</p>
    <div class="btnrow"><button class="btn sec" data-act="exportData">⬆️ Backup sichern</button><button class="btn sec" data-act="importData">⬇️ Wiederherstellen</button></div>
    ${n === 0 ? '<div class="btnrow"><button class="btn sec" data-act="demo">🧪 Demodaten ausprobieren</button></div>' : ''}
    <div class="btnrow"><button class="btn danger" data-act="wipe">${DB.demo ? 'Demodaten entfernen' : 'Alle Daten löschen'}</button></div>
  </section>
  <p class="hint small" style="text-align:center">Falter 1.0 · offline · keine Werbung, kein Tracking<br>Ersetzt keine ärztliche Beratung.</p>`;
}
async function importText(text) {
  let obj; try { obj = JSON.parse(text); } catch (e) { toast('Datei ist kein gültiges Backup'); return; }
  if (!obj || obj.app !== 'falter' || !obj.entries) { toast('Datei ist kein Falter-Backup'); return; }
  if (!await confirmDlg('Backup wiederherstellen?', `Das Backup enthält <b>${Object.keys(obj.entries).length} Tage</b> und ${(obj.labs || []).length} Laborbefunde. Deine aktuellen Daten werden ersetzt.`, 'Wiederherstellen', true)) return;
  DB = migrate(obj); Store.save(); Store.flush(); toast('Backup wiederhergestellt'); render();
}

// ---------- Demodaten ----------
function makeDemo() {
  const db = defaultDB(); db.demo = true;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t = todayKey(), N = 120, start = addDays(t, -(N - 1));
  db.med.doses = [{ id: 'd1', from: addDays(start, -60), ug: 50 }, { id: 'd2', from: addDays(start, 40), ug: 75 }];
  const days = []; let lastRelax = -1, cycle = Math.floor(rnd() * 28);
  for (let i = 0; i < N; i++) {
    const k = addDays(start, i), e = emptyEntry(), dow = parseKey(k).getDay(), work = dow >= 1 && dow <= 5;
    e.med.st = rnd() < 0.93 ? 'taken' : 'skipped';
    if (e.med.st === 'taken') { const tm = 6 * 60 + 15 + Math.floor(rnd() * 40), gap = rnd() < 0.25 ? 10 + Math.floor(rnd() * 15) : 35 + Math.floor(rnd() * 40); e.med.t = pad(Math.floor(tm / 60)) + ':' + pad(tm % 60); e.med.meal = pad(Math.floor((tm + gap) / 60)) + ':' + pad((tm + gap) % 60); }
    if (rnd() < (work ? 0.35 : 0.12)) e.tags.push('stress');
    if (rnd() < 0.25) e.tags.push('sport');
    if (rnd() < 0.35) { e.tags.push('relax'); lastRelax = i; }
    if (rnd() < 0.12) e.tags.push('alcohol');
    if (rnd() < 0.5) e.tags.push('vitd');
    e.sleep = Math.round((work ? 6.6 : 7.6) * 2 + (rnd() - 0.5) * 4) / 2;
    e.sq = e.sleep < 6.5 ? (rnd() < 0.6 ? 0 : 1) : (rnd() < 0.5 ? 2 : 1);
    cycle = (cycle + 1) % 28; e.period = cycle < 5;
    e.weight = Math.round((66.5 - i * 0.012 + (rnd() - 0.5) * 0.8) * 10) / 10;
    days.push({ k, e, cycle, since: lastRelax < 0 ? 3 : i - lastRelax });
  }
  days.forEach((d, i) => {
    const back = n => days[i - n] ? days[i - n].e : null;
    let bad = 1.2 + rnd() * 1.2;
    if (d.k < db.med.doses[1].from) bad += 1.3;           // vor Dosiserhöhung mehr Beschwerden
    if (back(2) && back(2).tags.includes('stress')) bad += 1.4;
    if (back(1) && back(1).tags.includes('stress')) bad += 0.5;
    if (d.e.sq === 0 || (back(0) && d.e.sleep < 6)) bad += 1.1;
    if (back(1) && back(1).med.st === 'skipped') bad += 0.9;
    if (back(1) && back(1).tags.includes('alcohol')) bad += 0.7;
    bad += Math.max(0, d.since - 3) * 0.35;
    if (d.cycle >= 23) bad += 0.8;
    const lvl = x => clamp(Math.round(x + (rnd() - 0.5) * 1.2), 0, 3);
    d.e.sym = { fatigue: lvl(bad * 0.75), fog: lvl(bad * 0.6), mood: lvl(bad * 0.45), cold: lvl(0.8 + (rnd() - 0.3)), pain: lvl(bad * 0.35), palp: lvl(rnd() < 0.1 ? 1.5 : 0.2) };
    d.e.mood = clamp(Math.round(9.2 - bad * 1.25 + (rnd() - 0.5) * 1.5), 0, 10);
    if (i === 30) d.e.note = 'Termin Endokrinologie, Dosis wird erhöht';
    if (i === 77) d.e.note = 'Erkältung, viel geschlafen';
    if (i < N - 1) db.entries[d.k] = d.e;
  });
  db.labs = [
    { id: 'l1', date: addDays(start, 10), values: { tsh: 5.8, ft4: 11.4, ft3: 3.6, tpo: 612, vitd: 18, ferritin: 31 }, note: '' },
    { id: 'l2', date: addDays(start, 38), values: { tsh: 4.9, ft4: 12.0, tpo: 580 }, note: '' },
    { id: 'l3', date: addDays(start, 86), values: { tsh: 2.4, ft4: 15.3, ft3: 4.4, tpo: 455, vitd: 29 }, note: '' },
    { id: 'l4', date: addDays(start, 115), values: { tsh: 1.9, ft4: 15.9, ft3: 4.6, tpo: 412, vitd: 36, ferritin: 48 }, note: '' },
  ];
  return db;
}

// ---------- Start ----------
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
render();
