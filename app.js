(window.RF_BUILD = window.RF_BUILD || {}).app = 85;
/* RINGFORM – App-Logik */
(function () {
'use strict';
const { EX, CHAINS, WORKOUTS, EQUIPMENT, LEVELS } = window.RF_DATA;
const { art, exArt, seqHTML, poseFor, muscleMap, I } = window.RF_ART;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = s => esc(JSON.stringify(s));
const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const DAYL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const fmtKg = k => (k < 0 ? '−' : '') + (Math.round(Math.abs(k) * 10) / 10).toString().replace('.', ',');
const dkey = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const today = () => dkey(Date.now());
const uidg = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const stamp = d => { const x = new Date(d); return dkey(x) + '_' + String(x.getHours()).padStart(2, '0') + '-' + String(x.getMinutes()).padStart(2, '0'); };

/* ---------- Speicher ---------- */
const KEY = 'ringform_v1';
const DEF = () => ({
  v: 2, user: { name: 'Sportskanone' },
  settings: { rest: 90, sound: true, warmup: true, assess: true, live: true, autoShare: true, rests: { max: 180, kraft: 120, std: 90, core: 60, mob: 30 } },
  plan: { 0: [], 1: ['calisthenics'], 2: ['mobility'], 3: ['beine-gewichte'], 4: ['front-lever'], 5: ['ringtraining'], 6: [] },
  equipment: ['Turnringe', 'Fußschlaufen', 'Handgelenksbandagen', 'Band', 'Matte', 'Langhantel', 'Rack', 'Bank', 'Kurzhanteln', 'Gewichtsweste'],
  custom: {}, mine: [], prog: {}, sessions: [], pain: [], bw: [], sync: { token: '', gist: '', last: 0 }, created: Date.now(),
});
let S;
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = DEF(); }
S.settings = Object.assign(DEF().settings, S.settings); S.settings.rests = Object.assign(DEF().settings.rests, S.settings.rests || {}); S.sync = Object.assign(DEF().sync, S.sync || {}); S.bw = S.bw || []; S.pain = S.pain || []; window.RF_MMSTYLE = S.settings.mm || 'glow'; if (!S.user || !S.user.name || S.user.name === 'Athlet') S.user = { ...(S.user || {}), name: 'Sportskanone' };
// Umbenannte Übungen übernehmen (Fortschritt, eigene Workouts, Verlauf)
(() => {
  const R = window.RF_RENAMED || {}; let n = 0;
  const hk = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36) + '.' + s.length; };
  const ms = s => s.split('|').map(p => { const r = R[hk(p)]; if (r) { n++; return r; } return p; }).join('|');
  const walk = v => { if (typeof v === 'string') return ms(v); if (Array.isArray(v)) return v.map(walk); if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[ms(k)] = walk(v[k]); }); return o; } return v; };
  ['prog', 'custom', 'sessions', 'plan', 'mine'].forEach(k => { if (S[k]) S[k] = walk(S[k]); });
  if (n) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
})();
// Umbenannte Workouts aus Version 1 übernehmen
const REN = { armkiller: 'arm-pump', 'dicker-bizeps': 'bizeps-fokus' };
Object.keys(S.plan).forEach(d => S.plan[d] = (S.plan[d] || []).map(x => REN[x] || x));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Speichern fehlgeschlagen'); } };
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
const exportJSON = () => { const c = JSON.parse(JSON.stringify(S)); c.sync = { gist: S.sync.gist }; c.exported = new Date().toISOString(); return JSON.stringify(c, null, 1); };

/* ---------- Körpergewicht ---------- */
const curBW = () => S.bw.length ? S.bw[S.bw.length - 1].kg : 0;
// "plus": Zusatzgewicht zum eigenen Körper (Klimmzug, Dip, Liegestütz) – sonst freies Gewicht (Bankdrücken, Kniebeuge)
function loadType(n) { const ex = EX[n]; if (!ex || !ex.weighted) return null; if (ex.eq.includes('Gewichtsweste') || ex.eq.includes('Hangboard') || /Klimmz|Dips|Liegestütz|Muscle Up|Beugehang|Hang/.test(n)) return 'plus'; return 'ext'; }
function bwTxt(n, kg, bw = curBW()) { const t = loadType(n); if (!t || !kg || !bw) return ''; const p = Math.round(kg / bw * 100); return t === 'plus' ? `${p > 0 ? '+' : '−'}${Math.abs(p)}% BW` : `${p}% BW`; }

/* ---------- Workouts ---------- */
const tpl = id => WORKOUTS.find(w => w.id === id);
function getW(id) { return S.custom[id] || tpl(id); }
function allW() { return [...WORKOUTS.map(w => getW(w.id)), ...S.mine.map(id => S.custom[id]).filter(Boolean)]; }
function editable(id) { if (!S.custom[id]) S.custom[id] = JSON.parse(JSON.stringify(tpl(id))); return S.custom[id]; }
const pkey = (wid, ex) => wid + '|' + ex;
function presc(wid, it) { const p = S.prog[pkey(wid, it.ex)]; return p ? { ...it, kg: p.kg, max: p.max, min: p.min } : { ...it }; }
function wSessions(wid) { return S.sessions.filter(s => s.wid === wid && !s.assess); }
function wPct(wid) { const n = wSessions(wid).length; return n === 0 ? 0 : Math.max(4, Math.round(((n % 12) || 12) / 12 * 100)); }
function reps(e, mx, mn) { const ex = EX[e]; const r = mx === mn ? mx : mx + '–' + mn; if (ex && ex.iv) return `${r} × ${ex.iv.on}/${ex.iv.off} s`; if (ex && ex.timed) return r >= 600 || mx >= 600 ? `${Math.round(mx / 60)}${mx !== mn ? '–' + Math.round(mn / 60) : ''} min` : r + ' s'; return r + ' Wdh.'; }
function exChips(wid, it) {
  const p = presc(wid, it); const ex = EX[it.ex] || {}; const b = bwTxt(it.ex, p.kg);
  return `<div class="chips"><span class="chip">${p.sets} × ${reps(it.ex, p.max, p.min)}${ex.unilateral ? ' /Seite' : ''}</span><span class="chip">Pause ${fmtRest(restSec(it.ex, p))}</span>${p.kg ? `<span class="chip">${fmtKg(p.kg)} kg</span>` : ''}${b ? `<span class="chip bw">${b}</span>` : ''}${it.note ? `<span class="chip">${esc(it.note)}</span>` : ''}</div>`;
}
function wMuscles(w) { const m = {}; w.ex.forEach(i => (EX[i.ex]?.muscles || []).forEach(x => m[x] = (m[x] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
function wEquip(w) { return [...new Set(w.ex.flatMap(i => EX[i.ex]?.eq || []))]; }
function chainOf(n) { return CHAINS.find(c => c.includes(n)); }
function variant(n, d) { const c = chainOf(n); if (!c) return null; const i = c.indexOf(n) + d; return c[i] || null; }

/* ---------- Pausen nach Belastung ---------- */
const TIERS = [['max', 'Maximalkraft', 'Skills (Lever, Planche, Flag, Muscle Up, Iron Cross), alle Übungen mit Zusatzgewicht oder Langhantel, sonst ≤ 6 Wdh.'], ['kraft', 'Kraft', 'Grundübungen mit ≤ 10 Wdh.'], ['std', 'Muskelaufbau', 'mehr als 10 Wdh.'], ['core', 'Core', 'Bauch- und Rumpfübungen'], ['mob', 'Mobility', 'Dehnen und Mobilisieren']];
const MAXRE = /Iron Cross|Max Hangs|Minimum Edge|7\/53|Block Lift|Zweifinger|Campus(?! mit Füßen)|Einarmiges Blockieren|Einarmige Negativ|Limit-Bouldern|Board-Klettern|Front Lever|Back Lever|Planche|Human Flag|45 Grad Flag|Tiefe Flag|Muscle Up|Einarmige Klimmzüge|Einarmiger Beugehang|Einarmige Liegestütze|Bogenschütze Klimmzüge|Typewriter|Handstand Liegestütze|Handstand Ups|Dragon Flag(?! Raises Gehockt| Gehockt)|Straddle Ups|Skin The Cat|Wiener Handstand|Explosive Klimmzüge/;
function restTier(n, p) {
  const ex = EX[n] || {};
  if (ex.cat === 'Mobility') return 'mob';
  if (MAXRE.test(n)) return 'max';
  // Maximalkraft mit Zusatzlast (Langhantel, Klimmzüge/Dips mit Gewicht …) immer 3 min – unabhängig von der Wdh.-Zahl
  if (ex.cat === 'Core' && !(p.max <= 6 && !ex.timed)) return 'core';
  // Zusatzlast (Langhantel, Klimmzüge/Dips mit Gewicht …): bis 8 Wdh. 3 min, darüber 2 min
  const loaded = ((ex.eq || []).includes('Langhantel') || /mit Gewicht/.test(n)) && !/Good Mornings|Jefferson|Carry/.test(n);
  if (loaded && (p.max <= 8 || ex.timed)) return 'max';
  if (loaded && !ISO.test(n)) return 'kraft';
  if (!ex.timed && p.max <= 6) return 'max';
  if (ex.cat === 'Core') return 'core';
  if (!ex.timed && p.max <= 10) return 'kraft';
  if (ex.timed && p.max <= 20 && ex.cat !== 'Core') return 'kraft';
  return 'std';
}
/* Klimmzüge im Minutentakt: Pause = Rest der Minute (ca. 3 s pro Wdh.); mit Gewicht oder über 10 Wdh. volle 3 min */
function emomRest(n, p) { if (!/jede Minute/.test(n)) return 0; const r = p.max || 0; return (p.kg > 0 || r > 10) ? (S.settings.rests.max || 180) : Math.max(20, 60 - r * 3); }
function restSec(n, p) { return emomRest(n, p) || p.rest || S.settings.rests[restTier(n, p)]; }
const fmtRest = s => s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' min' : s + ' s';

/* ---------- Aufwärmen passend zum Workout ---------- */
const WU = {
  pulse: [['Jumping Jacks', 40]],
  pull: [['Schulterkreise Vorwärts', 30], ['Schulterblatt Klimmzüge – Füße unterstützt', 40], ['Passiver Hang', 30], ['Außenrotation mit Band', 30]],
  push: [['Armkreise Rückwärts', 30], ['Schulterblatt Liegestütze – auf den Knien', 40], ['Protraktion Retraktion', 30]],
  wrist: [['Handgelenk Kreise Vorne', 30], ['Unterarmstretch Extension', 30], ['Handgelenk Liegestütze – Finger vorne', 30]],
  legs: [['Hüftkreise', 30], ['Kosaken Kniebeugen', 40], ['Knie CARs', 30], ['Beinschwünge Frontal', 30], ['Wadenheben', 30]],
  hinge: [['Jefferson Curl + Tiefe Hocke', 45], ['Worlds Greatest Stretch', 40]],
  core: [['Katze Kuh', 30], ['Bird Dog', 30]],
  finger: [['Fingerstrecker mit Gummiband', 30], ['Handgelenk Kreise Vorne', 30], ['Hängen am Henkel (Jug Hang)', 20]],
};
const RNAME = { finger: 'Finger & Unterarme', pull: 'Schultern & Zug', push: 'Schultern & Druck', wrist: 'Handgelenke', legs: 'Beine & Hüfte', hinge: 'Hüftstreckung', core: 'Rumpf' };
function buildWarmup(w) {
  const sc = {};
  const add = (k, v = 1) => sc[k] = (sc[k] || 0) + v;
  w.ex.forEach((it, i) => {
    const ex = EX[it.ex] || {}; const n = it.ex; const wgt = i < 2 ? 2 : 1; // erste Übungen zählen doppelt
    if (ex.cat === 'Klettern') { add('finger', wgt * 1.5); if (!/Curl|Wrist|Pronation|Liegestütz/.test(n)) add('pull', wgt); }
    if (ex.cat === 'Zug') add('pull', wgt); if (ex.cat === 'Druck') add('push', wgt); if (ex.cat === 'Core') add('core', wgt); if (ex.cat === 'Beine') add('legs', wgt);
    if (/Planche|Handstand|Handgelenk|Pike|Lean|Flag/.test(n)) add('wrist', wgt); else if (/Liegestütz|L-Sitz|Stütz|Dips/.test(n)) add('wrist', .5);
    if (/Kreuzheben|Good Morning|Bein Curls|Ham Curls|Hip Thrust|Jefferson|Pancake|Dragon Flag/.test(n)) add('hinge', wgt);
    if (/Front Lever|Back Lever|Skin The Cat|Muscle Up/.test(n)) { add('pull', 1); add('core', 1); }
    if (/Planche|Human Flag/.test(n)) { add('push', 1); add('wrist', 1); }
  });
  const owned = d => (EX[d[0]]?.eq || []).every(e => S.equipment.includes(e) || e === 'Matte');
  const out = WU.pulse.map(([n, s]) => ({ n, s, tag: 'Puls hochfahren' }));
  const regions = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 3);
  regions.forEach(([r], i) => WU[r].filter(owned).slice(0, i === 0 ? 2 : i === 1 ? 2 : 1).forEach(([n, s]) => { if (!out.some(o => o.n === n)) out.push({ n, s, tag: 'Mobilisieren: ' + RNAME[r] }); }));
  // spezifisch: leichtere Variante der ersten Hauptübungen, locker
  const spec = []; for (const it of w.ex) { if (spec.length >= 2) break; if (restTier(it.ex, presc(w.id, it)) === 'max') continue; let n = variant(it.ex, -1) || it.ex;
    if (EX[n] && EX[n].weighted) { const bw = n.replace(/ mit Gewicht$/, ''); n = EX[bw] ? bw : EX[bw.replace(/^(Ristgriff|Kammgriff) /, '')] ? bw.replace(/^(Ristgriff|Kammgriff) /, '') : null; }
    if (!n || !EX[n] || EX[n].weighted || spec.includes(n) || out.some(o => o.n === n)) continue; spec.push(n); }
  spec.forEach(n => out.push({ n, s: EX[n].timed ? 20 : 30, tag: 'Spezifisch – locker, ca. 50 %' }));
  const ok = out.filter(o => !painFor(o.n)); return ok.length ? ok : out.slice(0, 1);
}

/* ---------- Navigation ---------- */
let stack = [{ t: 'tabs' }]; let tab = 'home'; let selDay = 0;
function push(s) { const sc = document.querySelector('#app .scroll'); if (sc) stack[stack.length - 1]._sc = sc.scrollTop; stack.push(s); render(); history.pushState({ d: stack.length }, ''); }
function pop() { if (stack.length > 1) { stack.pop(); render(true); } }
window.addEventListener('popstate', () => { if ($('.ov')) { closeOv(); return; } if (stack.length > 1 && stack[stack.length - 1].t !== 'player') { stack.pop(); render(true); } else history.pushState({}, ''); });
function render(back) {
  const s = stack[stack.length - 1];
  const app = $('#app');
  const keep = s._keep && app.querySelector('.scroll') ? app.querySelector('.scroll').scrollTop : null;
  app.innerHTML = `<div class="screen ${stack.length === 1 ? 'root' : ''} ${back || s._keep ? 'fade' : ''} ${s.t === 'player' ? 'pl' : ''}">${V[s.t](s)}</div>`;
  if (s._keep) app.querySelector('.screen').style.animation = 'none';
  if (keep != null && app.querySelector('.scroll')) app.querySelector('.scroll').scrollTop = keep;
  if (back && s._sc != null && app.querySelector('.scroll')) { app.querySelector('.scroll').scrollTop = s._sc; }
  s._keep = false;
  (M[s.t] || (() => {}))(s);
}
function rerender() { stack[stack.length - 1]._keep = true; render(); }
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
function ov(inner, bottom) { closeOv(); const d = document.createElement('div'); d.className = 'ov' + (bottom ? ' bottom' : ''); d.innerHTML = inner; d.addEventListener('click', e => { if (e.target === d) closeOv(); }); document.body.appendChild(d); return d; }
function closeOv() { document.querySelectorAll('.ov').forEach(o => o.remove()); }
function dialog(title, text, btns) { ov(`<div class="dlg"><h3>${title}</h3><p>${text}</p>${btns.map((b, i) => `<button class="btn ${b.c || ''}" data-i="${i}">${b.l}</button>`).join('')}</div>`).querySelectorAll('[data-i]').forEach(el => el.onclick = () => { closeOv(); btns[+el.dataset.i].f && btns[+el.dataset.i].f(); }); }
function inputDialog(title, val, type, cb, hint = '') {
  const o = ov(`<div class="dlg"><h3>${title}</h3>${hint ? `<p>${hint}</p>` : ''}<input class="field" id="dv" ${type === 'num' ? 'inputmode="decimal"' : ''} value="${esc(val)}"><button class="btn" id="dok" style="margin-top:12px">Speichern</button><button class="btn ghost" onclick="A.closeOv()">Abbrechen</button></div>`);
  const i = o.querySelector('#dv'); setTimeout(() => { i.focus(); i.select(); }, 50);
  const ok = () => { const v = i.value.trim(); closeOv(); cb(v); };
  o.querySelector('#dok').onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
}

/* ---------- Bausteine ---------- */
const tabbar = () => `<div class="tabbar">${[['home', 'Heute', I.home], ['lib', 'Bibliothek', I.lib], ['stats', 'Fortschritt', I.chart]].map(([k, l, ic]) => `<button class="${tab === k ? 'on' : ''}" onclick="A.tab('${k}')">${ic}${l}</button>`).join('')}</div>`;
const backBar = (title, right = '') => `<div class="topbar"><button class="iconbtn" onclick="A.pop()">${I.back}</button><div class="grow ttl">${title || ''}</div>${right}</div>`;
const wMeta = w => `${w.min} min · ${w.level}`;
// Workout-Bild: erstes vorhandenes Übungsbild, sonst Illustration
const wArt = w => { const MI = window.RF_MEDIA; const hp = sl => MI && (MI.img.has(sl) || !!(MI.steps && MI.steps[sl])); if (w.cover && hp(w.cover)) return exArt({ slug: w.cover, name: w.name, cat: 'Klettern' }); const own = EX[w.name] && hp(EX[w.name].slug) ? EX[w.name] : null; const e = own || MI && (w.ex || []).map(i => EX[i.ex]).find(x => x && hp(x.slug)); const f = (w.ex || []).map(i => EX[i.ex]).find(Boolean); return e ? exArt(e) : f ? exArt(f) : art(w.pose || 'stand'); };
function wCard(w) {
  const pct = wPct(w.id);
  return `<button class="wcard" onclick="A.openW('${w.id}')"><div class="art-wrap">${wArt(w)}${w.group === 'mine' ? `<span class="kebab" onclick="event.stopPropagation();A.mineMenu('${w.id}')">${I.dots}</span>` : ''}${pct ? `<span class="pr">${pct}%</span>` : ''}</div><b>${esc(w.name)}</b><span>${wMeta(w)}</span></button>`;
}
function wRow(w, status, act) {
  const b = status === 'done' ? '<span class="badge ok">Erledigt</span>' : status === 'missed' ? '<span class="badge bad">Verpasst</span>' : status === 'extra' ? '<span class="badge ok">Extra</span>' : '';
  return `<button class="wrow" onclick="${act || `A.openW('${w.id}')`}"><div class="th">${wArt(w)}</div><div class="nm"><b>${esc(w.name)}</b><span>${wMeta(w)}</span></div>${b}${status === 'done' || status === 'extra' ? '' : `<span class="go">${I.play}</span>`}</button>`;
}
function pickRow(n) { const ex = EX[n]; return `<div class="row prow"><button class="rowmain" onclick="A.exInfo(${q(n)},1)"><div class="th">${exArt(ex, true)}</div><div class="nm">${esc(n)}<div class="small muted">${ex.cat}${ex.timed ? ' · Halten' : ''}${ex.eq.length ? ' · ' + ex.eq.slice(0, 2).join(', ') : ''}</div></div></button><button class="padd" aria-label="Hinzufügen" onclick="A.picked(${q(n)})">${I.plus}</button></div>`; }
function exRow(n, act) { const ex = EX[n]; return `<button class="row" onclick="${act}"><div class="th">${exArt(ex, true)}</div><div class="nm">${esc(n)}<div class="small muted">${ex.cat}${ex.timed ? ' · Halten' : ''}${ex.eq.length ? ' · ' + ex.eq.slice(0, 2).join(', ') : ''}</div></div></button>`; }

/* ---------- Views ---------- */
const V = {}, M = {};
V.tabs = () => (tab === 'home' ? home() : tab === 'lib' ? library() : stats()) + tabbar();

function doneOn(date, wid) { return S.sessions.some(s => dkey(s.date) === date && s.wid === wid); }
function dayInfo(o) {
  const d = new Date(); d.setDate(d.getDate() + o); const k = dkey(d);
  const planned = (S.plan[d.getDay()] || []).map(getW).filter(Boolean);
  const items = planned.map(w => ({ w, st: doneOn(k, w.id) ? 'done' : o < 0 ? 'missed' : 'open' }));
  S.sessions.filter(s => dkey(s.date) === k && !planned.some(p => p.id === s.wid)).forEach(s => items.push({ w: getW(s.wid) || { id: s.wid, name: s.name, min: Math.round(s.dur / 60), level: '', pose: 'stand' }, st: 'extra', sid: s.id }));
  return { d, k, items };
}
function home() {
  const now = new Date();
  const strip = []; for (let o = -3; o <= 3; o++) {
    const { d, items } = dayInfo(o);
    strip.push(`<button class="wd ${o === 0 ? 'today' : ''} ${o === selDay ? 'sel' : ''}" onclick="A.selDay(${o})"><small>${DAYS[d.getDay()]}</small><b>${d.getDate()}</b><span class="dots">${items.slice(0, 3).map(i => `<i class="${i.st === 'done' || i.st === 'extra' ? 'ok' : i.st === 'missed' ? 'bad' : ''}"></i>`).join('')}</span></button>`);
  }
  const di = dayInfo(selDay);
  const lbl = selDay === 0 ? 'Heute' : selDay === -1 ? 'Gestern' : selDay === 1 ? 'Morgen' : DAYL[di.d.getDay()];
  let feature = '';
  const nextOpen = dayInfo(0).items.find(i => i.st === 'open');
  if (selDay === 0) {
    const w = nextOpen ? nextOpen.w : getW('mobility');
    feature = `<button class="feature" onclick="A.openW('${w.id}')">${wArt(w)}<div class="in"><span class="lbl">${nextOpen ? 'Heute geplant' : dayInfo(0).items.length ? 'Alles erledigt – Bonus?' : 'Ruhetag – lockere Einheit?'}</span><h3>${esc(w.name)}</h3><p>${wMeta(w)} · ${w.ex.length} Übungen</p><span class="pill" onclick="event.stopPropagation();A.start('${w.id}')">${I.play.replace('<svg', '<svg width="14" height="14"')} Starten</span></div></button>`;
  }
  const list = di.items.length ? di.items.filter(i => !(selDay === 0 && nextOpen && i.w.id === nextOpen.w.id)).map(i => wRow(i.w, i.st, i.st === 'missed' ? `A.catchUp('${i.w.id}')` : i.sid ? `A.push({t:'session',id:'${i.sid}'})` : null)).join('') : `<div class="card" style="display:flex;gap:12px;align-items:center"><span style="width:22px;color:var(--muted)">${I.moon}</span><span class="muted">Ruhetag – Regeneration gehört zum Training.</span></div>`;
  const bw = curBW();
  return `<div class="topbar" style="padding-bottom:0"><div class="grow"></div><button class="iconbtn" onclick="A.push({t:'settings'})">${I.gear}</button></div><div class="scroll">
  <div class="hello"><small>${DAYL[now.getDay()]}, ${now.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}</small><h1 class="h1">Hallo ${esc(S.user.name)}</h1></div>
  <div class="sec" style="margin-top:18px"><h2>Wochenplan</h2><button class="link" onclick="A.planEdit()">Bearbeiten</button></div>
  <div class="week">${strip.join('')}</div>
  ${painCard()}
  <div class="sec" style="margin-top:20px"><h2>${lbl}</h2></div>
  ${feature}${feature && list ? '<div style="height:12px"></div>' : ''}${list}
  ${!bw ? `<div class="card" style="margin-top:18px"><b>Körpergewicht eintragen</b><p class="small muted" style="margin:4px 0 10px">Damit zeigt die App bei Gewichtsübungen den Anteil deines Körpergewichts (z. B. +50% BW bei Klimmzügen).</p><button class="btn sm" onclick="A.addBW()">Jetzt eintragen</button></div>` : ''}
  ${S.sessions.length ? `<div class="sec"><h2>Zuletzt</h2><button class="link" onclick="A.tab('stats')">Alle</button></div>${S.sessions.slice(-3).reverse().map(sessRow).join('')}` : `<div class="card" style="margin-top:18px"><b>So passt sich dein Training an</b><p class="small muted" style="margin:6px 0 0">Nach jedem Satz trägst du ein, was du geschafft hast. Erreichst du alle Ziele, steigen Gewicht, Wiederholungen oder die Übungsstufe. Klappt es nicht, wird das Ziel angepasst.</p></div>`}
  </div>`;
}
function sessRow(s) {
  const d = new Date(s.date); const n = s.ex.reduce((a, e) => a + e.sets.filter(x => !x.wu).length, 0);
  return `<button class="wrow" onclick="A.push({t:'session',id:'${s.id}'})"><div class="nm"><b>${esc(s.name)}</b><span>${DAYS[d.getDay()]}, ${d.toLocaleDateString('de-DE')} · ${Math.round(s.dur / 60)} min · ${n} ${s.assess ? (n === 1 ? 'Test' : 'Tests') : 'Sätze'}</span></div>${I.chev}</button>`;
}

const ATHL = /^kl-(athletik|rumpf|huefte|handgelenk|haende|dehnen|antagonist)/;
const KGUIDE = [
  'Fingerkraft das ganze Jahr trainieren: eine Fingerboard-Einheit pro Woche über ein Jahr bringt mehr als drei pro Woche für zwölf Wochen. Sehnen und Bänder passen sich über Monate an.',
  'Hartes Krafttraining (Fingerboard, Limit-Bouldern, Board) nur ausgeruht und frisch – nie nach Ausdauertraining.',
  'Kraft wächst nur im trainierten Gelenkwinkel (etwa ±15°). Wähle die Griffart bewusst; ein Satz ist vorbei, sobald die Fingerhaltung bricht – nicht erst beim Abrutschen.',
  'Hängezeiten: 5–12 s maximal fürs Nervensystem, ca. 20 s für Muskelaufbau, 30–45 s für Sehnen und Kontaktkraft.',
  'Problemlänge: 1–5 harte Züge trainieren Maximalkraft, 5–15 Kraftausdauer, mehr als 15 Ausdauer.',
  'Langzeitausdauer: Pump höchstens 3/10, Arbeit zu Pause 1 : 1, mindestens 8 Wochen à ca. 2 Stunden. Kurzzeitausdauer: ca. 70 %, Arbeit zu Pause 1 : 3, 4–5 Runden, mindestens 6 Wochen, danach Ruhetag.',
  'Vor einem Trip oder Wettkampf etwa zwei Wochen „tapern“: Umfang auf rund 40 % senken, Intensität halten.',
  'Einarmig hängen erst, wenn einarmiges Blockieren so lange klappt wie der Hang. Ohne Füße klettern erst ab etwa 10 Klimmzügen.',
  'Kletterathletik: Koordination vor Stabilität vor Kraft. Einsteiger 2–3× pro Woche (30–45 min), Fortgeschrittene 3–4× (45–75 min), Profis öfter. Ohne Pausentag dazwischen die Intensität senken.',
  'Schmerzfrei trainieren und täglich ein paar Minuten dehnen; Unterarmstrecker und kleine Handmuskeln regelmäßig mittrainieren.',
];
function library() {
  const g = k => allW().filter(w => w.group === k);
  return `<div class="topbar" style="padding-bottom:0"><h1 class="h1 grow" style="padding-left:4px">Bibliothek</h1><button class="iconbtn" onclick="A.push({t:'settings'})">${I.gear}</button></div><div class="scroll">
  <button class="search" onclick="A.push({t:'lib'})">${I.search}<span class="muted" style="flex:1;text-align:left">${Object.keys(EX).length} Übungen durchsuchen</span></button>
  <div class="sec"><h2>Skills</h2></div><div class="hscroll">${g('skill').map(wCard).join('')}</div>
  <div class="sec"><h2>Klettern & Bouldern</h2></div><div class="hscroll">${g('climb').filter(w => !ATHL.test(w.id)).map(wCard).join('')}</div>
  <div class="sec"><h2>Kletterathletik & Prävention</h2></div><div class="hscroll">${g('climb').filter(w => ATHL.test(w.id)).map(wCard).join('')}</div>
  <details class="card kguide" style="margin:12px 16px 0"><summary><b>Klettertraining: Grundsätze</b></summary><ul class="small" style="margin:8px 0 0;padding-left:18px;line-height:1.45">${KGUIDE.map(t => `<li style="margin-bottom:6px">${esc(t)}</li>`).join('')}</ul></details>
  <div class="sec"><h2>Meine Workouts</h2><button class="link" onclick="A.newW()">+ Neu</button></div><div class="hscroll">${g('mine').map(wCard).join('')}<button class="wcard add" onclick="A.newW()"><div class="art-wrap">${I.plus}</div><b>Eigenes Workout</b><span>zusammenstellen</span></button></div>
  <div class="sec"><h2>Trainingsstile</h2></div>
  <div class="grid2">${g('style').map(w => `<button class="gcard" onclick="A.openW('${w.id}')">${wArt(w)}<div class="in"><b>${esc(w.name)}</b><span>${wMeta(w)}</span></div></button>`).join('')}</div>
  <div class="sec"><h2>Zusatz-Einheiten</h2></div><div class="hscroll">${g('extra').map(wCard).join('')}</div>
  </div>`;
}

function stats() {
  const ss = S.sessions; const now = Date.now();
  const wk = ss.filter(s => now - s.date < 7 * 864e5).length;
  const vol = ss.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.filter(x => !x.wu).reduce((c, x) => c + (x.kg || 0) * (x.reps || 0), 0), 0), 0);
  const weeks = []; for (let i = 11; i >= 0; i--) { const a = now - (i + 1) * 7 * 864e5, b = now - i * 7 * 864e5; weeks.push(ss.filter(s => s.date > a && s.date <= b).length); }
  const mx = Math.max(3, ...weeks);
  const bars = `<svg viewBox="0 0 240 80" style="width:100%;height:96px">${weeks.map((v, i) => `<rect x="${i * 20 + 3}" y="${70 - v / mx * 62}" width="14" height="${Math.max(1.5, v / mx * 62)}" rx="4" fill="${i === 11 ? '#3A4BFF' : '#C9CFF8'}"/>`).join('')}<text x="0" y="79" font-size="7" fill="#6B7088">vor 12 Wochen</text><text x="240" y="79" font-size="7" fill="#6B7088" text-anchor="end">diese Woche</text></svg>`;
  const rec = {};
  ss.forEach(s => s.ex.forEach(e => e.sets.filter(x => histSet(e.ex, x)).forEach(x => { const v = x.kg ? x.kg : x.reps; const r = rec[e.ex]; if (!r || v > r.v || (v === r.v && x.reps > r.reps)) rec[e.ex] = { v, kg: x.kg, reps: x.reps, timed: EX[e.ex]?.timed, date: s.date, bw: s.bw }; })));
  const recs = Object.entries(rec).sort((a, b) => b[1].date - a[1].date).slice(0, 8);
  const bw = curBW();
  return `<div class="topbar" style="padding-bottom:0"><h1 class="h1 grow" style="padding-left:4px">Fortschritt</h1><button class="iconbtn" onclick="A.push({t:'settings'})">${I.gear}</button></div><div class="scroll">
  <div class="stats" style="margin-top:8px"><div class="stat"><b>${ss.length}</b><span>Trainings gesamt</span></div><div class="stat"><b>${wk}</b><span>letzte 7 Tage</span></div><div class="stat"><b>${vol >= 1000 ? fmtKg(vol / 1000) + ' t' : Math.round(vol) + ' kg'}</b><span>bewegtes Zusatzgewicht</span></div><button class="stat" style="text-align:left" onclick="A.push({t:'bw'})"><b>${bw ? fmtKg(bw) + ' kg' : '–'}</b><span>Körpergewicht ›</span></button></div>
  <div class="sec"><h2>Aktivität</h2></div><div class="card">${bars}</div>
  ${recs.length ? `<div class="sec"><h2>Bestleistungen</h2></div><div class="list">${recs.map(([n, r]) => `<button class="lrow" onclick="A.openEx(${q(n)})"><span>${esc(n)}</span><span style="text-align:right"><b style="font-weight:600">${r.kg ? r.reps + ' × ' + fmtKg(r.kg) + ' kg' : r.reps + (r.timed ? ' s' : ' Wdh.')}</b>${r.kg && bwTxt(n, r.kg, r.bw || bw) ? `<br><span class="small" style="color:var(--pri)">${bwTxt(n, r.kg, r.bw || bw)}</span>` : ''}</span></button>`).join('')}</div>` : ''}
  <div class="sec"><h2>Verlauf</h2><span class="small muted">${ss.length} Einträge</span></div>
  ${ss.length ? ss.slice().reverse().slice(0, 80).map(sessRow).join('') : '<div class="empty">Noch keine Trainings. Starte dein erstes Workout unter „Heute“.</div>'}
  <div class="sec"><h2>Sicherung</h2></div>
  <div class="list"><button class="lrow" onclick="A.push({t:'backup'})"><span>Backup & Synchronisierung</span>${I.chev}</button></div>
  </div>`;
}

/* Körpergewicht */
V.bw = () => {
  const L = S.bw.slice().reverse();
  const pts = S.bw.map(b => ({ date: b.date, sets: [{ reps: b.kg, kg: b.kg }] }));
  return `${backBar('Körpergewicht')}<div class="scroll"><div class="pad">
  <div class="card" style="margin:0 0 12px"><div class="legend"><i></i>Körpergewicht (kg)</div>${chartSVG(pts, 'max', { weighted: true })}</div>
  <button class="btn" onclick="A.addBW()">+ Neuer Eintrag</button></div>
  <div class="sec"><h2>Einträge</h2></div>
  ${L.length ? `<div class="list">${L.map((b, i) => `<div class="lrow"><span>${new Date(b.date).toLocaleDateString('de-DE')}</span><span style="display:flex;gap:12px;align-items:center"><b style="font-weight:600">${fmtKg(b.kg)} kg</b><button style="color:var(--bad);width:20px" onclick="A.delBW(${S.bw.length - 1 - i})">${I.trash}</button></span></div>`).join('')}</div>` : '<div class="empty">Noch keine Einträge</div>'}
  <p class="small muted pad" style="margin-top:14px">Bei Übungen mit Zusatzgewicht (Klimmzüge, Dips) zeigt die App „+X% BW“, weil du Zusatzgewicht plus deinen Körper bewegst. Bei freien Gewichten (Bankdrücken, Kniebeugen) steht „X% BW“.</p></div>`;
};

/* Workout-Detail */
V.workout = s => {
  const w = getW(s.id); if (!w) return backBar('Nicht gefunden');
  const pct = wPct(w.id); const eq = wEquip(w); const mus = wMuscles(w); const missing = eq.filter(e => !S.equipment.includes(e));
  return `${backBar('', `<button class="iconbtn" onclick="A.push({t:'custom',id:'${w.id}'})">${I.tune}</button>`)}<div class="scroll" style="padding-bottom:100px">
  <div class="whead">${wArt(w)}</div>
  <div class="pad" style="margin-top:16px"><h1 class="h1">${esc(w.name)}</h1>${w.sub ? `<p class="muted" style="margin:4px 0 0">${esc(w.sub)}</p>` : ''}</div>
  <div class="meta"><span>⏱ ${w.min} min</span><span>${w.level}</span><span>${w.ex.length} Übungen</span>${wSessions(w.id).length ? `<span>${wSessions(w.id).length}× trainiert</span>` : ''}</div>
  ${pct ? `<div class="prog"><i style="width:${pct}%"></i></div><div class="small muted pad" style="margin-top:6px">Phase ${pct}% abgeschlossen</div>` : ''}
  ${(() => { const a = assessPlan(w); if (!a.auto && a.n < 2) return ''; const na = needsAssess(w.id); return `<button class="acard${na ? ' rec' : ''}" onclick="A.assess('${w.id}')"><span class="aic">${GAUGE}</span><span class="grow"><b>${na ? 'Einstufung empfohlen' : 'Einstufung'}</b><span class="s">${na ? (na.first ? 'Vor dem ersten Training: ' : `Seit ${na.weeks} Wochen nicht trainiert: `) : ''}${a.n} kurze ${a.n === 1 ? 'Test' : 'Tests'} · ca. ${a.min} min · stellt Gewichte und Wiederholungen ein</span></span>${I.chev}</button>`; })()}
  ${painCard(w)}
  <div class="sec"><h2>Übungen</h2><button class="link" onclick="A.push({t:'custom',id:'${w.id}'})">Anpassen</button></div>
  ${(pp => w.ex.map((it, i) => `<div class="ex"><span class="no">${i + 1}</span><button class="th" onclick="A.openEx(${q(it.ex)},'${w.id}')">${exArt(EX[it.ex] || { name: it.ex })}</button><button class="bd" onclick="A.openEx(${q(it.ex)},'${w.id}')"><b>${esc(it.ex)}</b>${exChips(w.id, it)}${pp[i].h ? `<div class="phint">${esc(painHint(pp[i]))}</div>` : ''}</button><button class="more" onclick="A.exMenu('${w.id}',${i})">${I.dots}</button></div>`).join(''))(painPlan(w.ex.map(it => presc(w.id, it))))}
  ${w.group === 'mine' ? `<div class="pad"><button class="btn sec2 sm" onclick="A.push({t:'builder',id:'${w.id}'})">Workout bearbeiten</button></div>` : ''}
  <div class="pad"><h3 class="t">Muskelgruppen</h3><div class="chips">${mus.map(m => `<span class="chip big">${m}</span>`).join('')}</div>
  <h3 class="t">Equipment</h3><div class="chips">${eq.length ? eq.map(e => `<span class="chip big ${S.equipment.includes(e) ? '' : 'sel'}">${e}</span>`).join('') : '<span class="small muted">Kein Equipment nötig</span>'}</div>
  ${missing.length ? `<p class="small" style="color:var(--bad)">Nicht in deinem Equipment: ${missing.join(', ')}. Unter „Anpassen“ kannst du Übungen ersetzen lassen.</p>` : ''}</div></div>
  <div class="footer" style="position:absolute;left:0;right:0;bottom:0"><button class="btn" onclick="A.start('${w.id}')">${I.play.replace('<svg', '<svg width="16" height="16"')} Training starten</button></div>`;
};

/* Übungs-Detail */
V.exercise = s => {
  const ex = EX[s.ex]; if (!ex) return backBar('Unbekannt');
  const hist = exHistory(s.ex); const range = s.range || 'max'; const ch = chainOf(s.ex);
  const metric = s.metric || (ex.weighted ? 'kg' : 'reps');
  return `${backBar(esc(ex.name))}<div class="scroll"><div class="pad">
  <div class="media" style="height:340px">${exArt(ex, false, 'video')}</div>${seqHTML(ex)}
  <div class="card" style="margin:14px 0 0">${ex.weighted && curBW() ? `<div class="seg" style="margin-top:0">${[['kg', 'Gewicht'], ['bw', '% Körpergewicht'], ['reps', 'Wdh.']].map(([k, l]) => `<button class="${metric === k ? 'on' : ''}" onclick="A.setMetric('${k}')">${l}</button>`).join('')}</div>` : ''}
  <div class="legend"><i></i>${metric === 'kg' ? 'Gewicht (kg) im besten Satz' : metric === 'bw' ? `% Körpergewicht im besten Satz${loadType(ex.name) === 'plus' ? ' (Zusatz)' : ''}` : ex.timed ? 'Sekunden im besten Satz' : 'Wiederholungen im besten Satz'}</div>${chartSVG(hist, range, ex, metric)}
  <div class="seg" style="margin-bottom:0">${[['3m', '3 Monate'], ['1y', '1 Jahr'], ['max', 'Gesamt']].map(([k, l]) => `<button class="${range === k ? 'on' : ''}" onclick="A.setRange('${k}')">${l}</button>`).join('')}</div></div>
  ${descHTML(ex)}
  ${ch ? `<h3 class="t">Progression</h3><div class="chips">${ch.map(n => `<button class="chip big ${n === ex.name ? 'sel' : ''}" onclick="A.openEx(${q(n)})">${esc(n)}</button>`).join('')}</div>` : ''}
  <h3 class="t">Equipment</h3><div class="chips">${ex.eq.length ? ex.eq.map(e => `<span class="chip big">${e}</span>`).join('') : '<span class="small muted">Keins</span>'}</div>
  <h3 class="t">Muskulatur</h3>${muscleMap(ex.muscles)}<div class="chips" style="justify-content:center">${ex.muscles.map(m => `<span class="chip">${m}</span>`).join('')}</div>
  ${hist.length ? `<h3 class="t">Letzte Einheiten</h3><div class="list" style="margin:0">${hist.slice(-6).reverse().map(h => `<div class="lrow"><span class="small">${new Date(h.date).toLocaleDateString('de-DE')}</span><span class="small">${h.sets.map(x => x.reps + (x.kg ? '×' + fmtKg(x.kg) : '')).join(' · ')}${ex.timed ? ' s' : ''}</span></div>`).join('')}</div>` : ''}
  <p class="small muted" style="margin-top:16px">Dateiname für eigene Animation: <b>${ex.slug}</b></p>
  ${s.inPlayer ? '' : `<button class="btn sec2" style="margin-top:12px" onclick="A.addToMine(${q(ex.name)})">Zu „Meine Workouts“ hinzufügen</button>`}
  </div></div>`;
};
function exHistory(n) { const out = []; S.sessions.forEach(s => s.ex.forEach(e => { if (e.ex === n) { const sets = e.sets.filter(x => histSet(n, x)); if (sets.length) out.push({ date: s.date, sets, bw: s.bw }); } })); return out; }
function chartSVG(hist, range, ex, metric) {
  metric = metric || (ex.weighted ? 'kg' : 'reps');
  const now = Date.now(); const lim = range === '3m' ? now - 91 * 864e5 : range === '1y' ? now - 365 * 864e5 : 0;
  const val = (h) => Math.max(...h.sets.map(x => metric === 'kg' ? (x.kg || 0) : metric === 'bw' ? ((x.kg || 0) / (h.bw || curBW() || 1) * 100) : x.reps));
  const pts = hist.filter(h => h.date >= lim).map(h => ({ t: h.date, v: val(h) }));
  const W = 300, H = 130, L = 28, B = 18;
  if (!pts.length) return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="11" fill="#6B7088">Noch keine Daten</text></svg>`;
  if (pts.length === 1) pts.unshift({ t: pts[0].t - 864e5 * 7, v: pts[0].v });
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t; let v0 = Math.min(...pts.map(p => p.v)), v1 = Math.max(...pts.map(p => p.v));
  if (v1 - v0 < 4) { v0 = Math.max(0, v0 - 2); v1 = v1 + 2; }
  const x = t => L + (t - t0) / ((t1 - t0) || 1) * (W - L - 8), y = v => 8 + (1 - (v - v0) / (v1 - v0)) * (H - B - 12);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  const ticks = [0, .5, 1].map(f => v0 + (v1 - v0) * f);
  const months = []; const d = new Date(t0); d.setDate(1); while (d.getTime() <= t1) { if (d.getTime() >= t0) months.push(d.getTime()); d.setMonth(d.getMonth() + 1); }
  const step = Math.ceil(months.length / 4) || 1;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A4BFF" stop-opacity=".28"/><stop offset="1" stop-color="#3A4BFF" stop-opacity="0"/></linearGradient></defs>
  ${ticks.map(v => `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#E3E6EF"/><text x="${L - 5}" y="${y(v) + 3}" font-size="8" fill="#6B7088" text-anchor="end">${Math.round(v * 10) / 10}</text>`).join('')}
  <path d="${line} L${x(t1)} ${H - B} L${x(t0)} ${H - B}Z" fill="url(#cg)"/><path d="${line}" fill="none" stroke="#3A4BFF" stroke-width="2" stroke-linejoin="round"/>
  ${pts.map(p => `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="2.6" fill="#fff" stroke="#3A4BFF" stroke-width="1.6"/>`).join('')}
  ${months.filter((_, i) => i % step === 0).map(m => `<text x="${x(m)}" y="${H - 4}" font-size="8" fill="#6B7088" text-anchor="middle">${new Date(m).toLocaleDateString('de-DE', { month: 'short', year: '2-digit' })}</text>`).join('')}</svg>`;
}

const GOALTXT = {
  max: ['Maximalkraft / Skill', ['3–5 Sätze', '3–6 saubere Wdh., 1–2 Wdh. vor dem Muskelversagen'], ['3–5 Sätze', '5–15 s in perfekter Form'], 'Kurze, sehr intensive Sätze brauchen volle Erholung, sonst sinkt die Qualität der nächsten Sätze.'],
  kraft: ['Kraft', ['3–4 Sätze', '6–12 Wdh.'], ['3–4 Sätze', '15–30 s'], 'Genug Pause, damit jeder Satz wieder nahe an die Zielvorgabe kommt.'],
  std: ['Muskelaufbau / Kraftausdauer', ['2–4 Sätze', '10–20 Wdh., die letzten 2–3 Wdh. sind schwer'], ['2–3 Sätze', '30–45 s'], 'Mehr als 60–90 s Pause bringen hier kaum zusätzlichen Nutzen.'],
  core: ['Rumpfkraft', ['2–3 Sätze', '10–20 Wdh.'], ['2–3 Sätze', '20–60 s'], 'Rumpfübungen erholen sich schnell.'],
  mob: ['Beweglichkeit', ['1–3 Durchgänge', '5–10 langsame Wdh. pro Seite'], ['1–3 Durchgänge', '30–60 s pro Seite'], 'Nur kurz umsetzen – Mobility darf täglich trainiert werden.'],
};
function restTxt(s) { return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`; }
function recHTML(ex) {
  const n = ex.name; const g = exGoal(n); const R = S.settings.rests || {}; let rows;
  const climb = /Max Hangs|Minimum Edge|Zweifinger|Sloper|Block Lift/.test(n) ? ['Maximale Fingerkraft', '3–5 Sätze à ca. 10 s (bzw. 5 Wdh. beim Block)', 'Gewicht/Leiste so wählen, dass 2–3 s Reserve bleiben', '2–3 min (Einsteiger mit Fußentlastung 2 min)'] :
    /Langzeitausdauer/.test(n) ? ['Langzeitausdauer der Finger', '10 Sätze à 1 min (6 × 7 s/3 s), bis zu 3 Runden', 'Pump höchstens 3 von 10', '1 min zwischen den Sätzen, 10 min zwischen den Runden'] :
    /Kurzzeitausdauer/.test(n) ? ['Kurzzeitausdauer der Finger', '6 Sätze à 6 × 7 s/3 s', 'In den letzten Sätzen darfst du scheitern', '3 min (Verhältnis 1 : 3)'] :
    /7\/53/.test(n) ? ['Maximale Fingerkraft', '3 Sätze à 3 Hänge (7 s hängen, 53 s Pause)', 'Last, die du 10 s halten könntest', '3–5 min zwischen den Sätzen'] :
    /Intermittent/.test(n) ? ['Kraftausdauer der Finger', '3–4 Sätze à 4 × 10 s/20 s', 'Letzter Hang schwer, aber machbar', '2 min zwischen den Sätzen'] :
    /Density|Sehnen-Hangs/.test(n) ? ['Belastbarkeit von Sehnen und Bindegewebe', '3–5 lange Hänge à 20–45 s', 'Moderate Last, nicht bis zum Versagen', '2–5 min (je länger der Hang, desto länger die Pause)'] :
    /Lange Max Hangs/.test(n) ? ['Fingerkraft und Muskelaufbau im Unterarm', '3–5 Hänge à ca. 20 s', 'Last, die du gerade 20 s hältst', '3–5 min'] :
    /Repeaters/.test(n) ? ['Kraftausdauer der Finger', '4–6 Sätze à 6 × 7 s/3 s', 'Letzter Satz knapp vor dem Abrutschen', '3 min zwischen den Sätzen'] :
    /Campus|Limit-Bouldern|Board-Klettern|4x4/.test(n) ? ['Maximal- und Schnellkraft', 'Wenige, maximal explosive Versuche', 'Abbrechen, sobald die Bewegung langsamer wird', '3–5 min'] :
    /ARC/.test(n) ? ['Grundlagenausdauer', '2 × 15–20 min durchgehend leicht klettern', 'Leichter Pump erlaubt, nie dicke Unterarme', '5 min'] :
    /Abrahangs/.test(n) ? ['Fingerkraft mit niedriger Intensität', 'ca. 10 min, viele kurze leichte Hangs', 'Gewicht über Zug am Seilzug steuern, sehr locker', 'kurz zwischen den Hangs'] : null;
  if (/jede Minute/.test(n)) rows = [['Ziel', 'Zugkraft-Ausdauer im Minutentakt'], ['Umfang', '10 Runden: zu Beginn jeder Minute eine feste Zahl Klimmzüge'], ['Pause', 'Rest der Minute (bei 3 Wdh. ca. 50 s, bei 10 Wdh. ca. 30 s) – mit Zusatzgewicht oder über 10 Wdh. ' + restTxt(R.max || 180)], ['Steigern', 'Mehr Klimmzüge pro Runde; ab über 10 Wdh. oder mit Gewicht als normale Sätze mit 3 min Pause']];
  else if (climb) { const nx = variant(n, 1), pv = variant(n, -1); rows = [['Ziel', climb[0]], ['Umfang', climb[1]], ['Intensität', climb[2]], ['Pause', climb[3]]]; if (ex.loadProg && (nx || pv)) rows.push(['Stufe', `${nx ? `Ab ca. +50 % Körpergewicht weiter zu „${nx}“` : ''}${nx && pv ? ' · ' : ''}${pv ? `zu schwer an der Untergrenze → „${pv}“` : ''}`]); }
  else {
    const T = GOALTXT[g]; const v = ex.timed ? T[2] : T[1];
    const capv = CAPS[g][ex.timed ? 1 : 0]; const nx = variant(n, 1);
    const weighted = ex.weighted || (ex.eq || []).some(e => /hantel|Kettlebell|Gewichtsweste/.test(e));
    const prog = g === 'mob' ? 'Bewegungsumfang langsam vergrößern' : weighted ? `Alle Sätze geschafft: mehr Gewicht${nx ? ` – ab ca. ${loadType(n) === 'plus' ? '+50' : '40'} % Körpergewicht weiter zu „${nx}“` : ''}. Zu schwer: weniger Gewicht${variant(n, -1) ? `, an der Untergrenze oder beim 3. Mal zurück zu „${variant(n, -1)}“` : ''}` : nx ? `Ab ${capv}${ex.timed ? ' s' : ' Wdh.'} in allen Sätzen geht es weiter zu „${nx}“` : `Ab ${capv}${ex.timed ? ' s' : ' Wdh.'} in allen Sätzen: langsamer ausführen, Zusatzgewicht oder schwerere Variante`;
    const rest = g === 'max' ? (R.max || 180) : g === 'kraft' ? (R.kraft || 120) : g === 'std' ? (R.std || 90) : g === 'core' ? (R.core || 60) : (R.mob || 30);
    rows = [['Ziel', T[0]], ['Umfang', v[0] + ' · ' + v[1]], ['Pause', restTxt(rest) + (g === 'kraft' && !ex.timed ? ' (bei ≤ 6 Wdh. ' + restTxt(R.max || 180) + ', über 10 Wdh. ' + restTxt(R.std || 90) + ')' : g === 'max' && !ex.timed && !MAXRE.test(n) ? ' (über 8 Wdh. ' + restTxt(R.kraft || 120) + ')' : '') + ' – ' + T[3]], ['Steigern', prog]];
  }
  return `<h3 class="t">Trainingsempfehlung</h3><div class="rec">${rows.map(r => `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('')}</div>`;
}
function descHTML(ex) {
  if (!ex.steps) return `<h3 class="t">Ausführung</h3><ul class="cues">${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>${recHTML(ex)}`;
  return `${ex.vnote ? `<div class="varnote"><b>Diese Variante</b>${esc(ex.vnote)}</div>` : ''}${ex.setup ? `<h3 class="t">Ausgangsposition</h3><p class="setup">${esc(ex.setup)}</p>` : ''}<h3 class="t">Bewegungsablauf</h3><ol class="steps">${ex.steps.map(c => `<li>${esc(c)}</li>`).join('')}</ol>${ex.tips && ex.tips.length ? `<h3 class="t">Darauf achten</h3><ul class="cues tips">${ex.tips.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}${recHTML(ex)}`;
}
/* Übungs-Infos (aus Workout-Erstellung) */
V.exinfo = s => {
  const ex = EX[s.ex]; if (!ex) return backBar('Unbekannt');
  return `<div class="topbar"><div class="grow ttl" style="text-align:left;padding-left:4px">${esc(ex.name)}</div><button class="iconbtn" aria-label="Schließen" onclick="A.pop()">${I.close}</button></div><div class="scroll" style="padding-bottom:${s.pick ? 110 : 30}px"><div class="pad">
  <div class="media" style="height:340px">${exArt(ex, false, 'video')}</div>${seqHTML(ex)}
  <div class="chips" style="margin-top:12px"><span class="chip big">${ex.cat}</span>${ex.timed ? '<span class="chip big">Halten</span>' : ''}${ex.weighted ? '<span class="chip big">Mit Gewicht</span>' : ''}${ex.unilateral ? '<span class="chip big">Pro Seite</span>' : ''}</div>
  ${descHTML(ex)}
  <h3 class="t">Equipment</h3><div class="chips">${ex.eq.length ? ex.eq.map(e => `<span class="chip big">${e}</span>`).join('') : '<span class="small muted">Keins</span>'}</div>
  <h3 class="t">Muskulatur</h3>${muscleMap(ex.muscles)}<div class="chips" style="justify-content:center">${ex.muscles.map(m => `<span class="chip">${m}</span>`).join('')}</div>
  ${(() => { const ch = chainOf(s.ex); return ch ? `<h3 class="t">Progression</h3><div class="chips">${ch.map(n => `<button class="chip big ${n === ex.name ? 'sel' : ''}" onclick="A.exInfoSwap(${q(n)})">${esc(n)}</button>`).join('')}</div>` : ''; })()}
  </div></div>
  ${s.pick ? `<div class="footer"><button class="btn" onclick="A.pickFromInfo(${q(ex.name)})">${I.plus.replace('<svg', '<svg width="16" height="16"')} Zum Workout hinzufügen</button></div>` : ''}`;
};

/* Suche */
function libList(s) {
  const qv = (s.q || '').toLowerCase(); const cat = s.cat || 'Alle';
  const list = Object.values(EX).filter(e => (cat === 'Alle' || e.cat === cat) && (!qv || e.name.toLowerCase().includes(qv)) && (!s.own || e.eq.every(x => S.equipment.includes(x)))).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return `<div class="small muted pad" style="margin:4px 0">${list.length} Übungen</div>` + (list.map(e => s.pick ? pickRow(e.name) : exRow(e.name, `A.openEx(${q(e.name)})`)).join('') || '<div class="empty">Keine Übung gefunden</div>');
}
V.lib = s => {
  const cat = s.cat || 'Alle';
  return `<div class="topbar" style="gap:8px"><button class="iconbtn" onclick="A.pop()">${I.back}</button><div class="search" style="margin:0;flex:1;width:auto">${I.search}<input id="libq" placeholder="Übung suchen" value="${esc(s.q || '')}" oninput="A.libQ(this.value)"></div></div>
  <div class="hscroll" style="padding-bottom:8px;gap:6px">${['Alle', 'Klettern', 'Zug', 'Druck', 'Beine', 'Core', 'Mobility', 'Ganzkörper'].map(c => `<button class="chip big ${c === cat ? 'sel' : ''}" onclick="A.libCat('${c}')">${c}</button>`).join('')}<button class="chip big ${s.own ? 'sel' : ''}" onclick="A.libOwn()">Mein Equipment</button></div>
  ${s.pick ? '<div class="small pad" style="color:var(--pri);margin-bottom:4px">Tippe eine Übung für Infos, + zum Hinzufügen</div>' : ''}
  <div class="scroll" id="liblist">${libList(s)}</div>`;
};

/* Anpassen */
function canEasier(wid, it) { return it.kg > 0 || it.max > 1; }
function exChipsDraft(wid, it) { const p = presc(wid, it); const kg = it._kg ?? p.kg; return `<div class="chips"><span class="chip">${it.sets} × ${reps(it.ex, it._max ?? p.max, it._min ?? p.min)}</span>${kg ? `<span class="chip">${fmtKg(kg)} kg</span>` : ''}${bwTxt(it.ex, kg) ? `<span class="chip bw">${bwTxt(it.ex, kg)}</span>` : ''}</div>`; }
V.custom = s => {
  if (!s.d) s.d = JSON.parse(JSON.stringify(getW(s.id)));
  const d = s.d; const base = tpl(s.id) || getW(s.id);
  const eqAll = [...new Set([...wEquip(base), ...wEquip(d)])];
  if (!s.eq) s.eq = eqAll.filter(e => S.equipment.includes(e) || wEquip(d).includes(e));
  if (s.view === 'ex') {
    return `${backBar('Übungen anpassen')}<div class="scroll"><p class="small muted pad" style="margin:0 0 12px">Gilt für dieses und alle zukünftigen Trainings. ↑ schwerere Variante bzw. mehr Wdh./Gewicht, ↓ leichter.</p>
    ${d.ex.map((it, i) => { const e = variant(it.ex, -1); return `<div class="ex"><div class="th">${exArt(EX[it.ex] || { name: it.ex })}</div><div class="bd"><b>${esc(it.ex)}</b>${exChipsDraft(s.id, it)}</div><div style="display:flex;flex-direction:column;gap:6px"><button class="arr" onclick="A.cx(${i},1)">${I.up}</button><button class="arr ${e || canEasier(s.id, it) ? '' : 'dis'}" onclick="A.cx(${i},-1)">${I.down}</button></div></div>`; }).join('')}</div>
    <div class="footer"><div class="btnrow"><button class="btn sec2" onclick="A.cxDiscard()">Verwerfen</button><button class="btn" onclick="A.cxSave()">Speichern</button></div></div>`;
  }
  return `${backBar('Workout anpassen')}<div class="scroll"><div class="pad"><h1 class="h2">${esc(d.name)}</h1>
  <h3 class="t">Gesamtes Workout</h3><div class="btnrow"><button class="btn sec2 sm" onclick="A.cAll(-1)">${I.down} Leichter</button><button class="btn sec2 sm" onclick="A.cAll(1)">${I.up} Schwerer</button></div>
  <h3 class="t">Dauer (Minuten)</h3><div class="chips">${[10, 15, 20, 30, 40, 50, 60, 70].map(m => `<button class="chip big ${d.min === m ? 'sel' : ''}" onclick="A.cDur(${m})">${m}</button>`).join('')}</div>
  <h3 class="t">Verfügbares Equipment</h3><div class="chips">${eqAll.map(e => `<button class="chip big ${s.eq.includes(e) ? 'sel' : ''}" onclick="A.cEq(${q(e)})">${e}</button>`).join('') || '<span class="small muted">Kein Equipment</span>'}</div>
  <h3 class="t">Muskelgruppen</h3><div class="chips">${wMuscles(d).map(m => `<span class="chip">${m}</span>`).join('')}</div></div>
  <div class="list" style="margin-top:22px"><button class="lrow" onclick="A.cView('ex')"><div><div>Übungen einzeln anpassen</div><div class="small muted">Schwerer oder leichter, auch für zukünftige Trainings</div></div>${I.chev}</button>
  ${(a => a.auto || a.n > 1)(assessPlan(getW(s.id))) ? `<button class="lrow" onclick="A.assess('${s.id}')"><div><div>Einstufung machen</div><div class="small muted">Kurzer Test pro Übung – stellt Gewichte und Wiederholungen neu ein</div></div>${I.chev}</button>` : ''}
  <button class="lrow" onclick="A.cReset()"><div><div>Auf Standard zurücksetzen</div><div class="small muted">Gelernte Werte und Übungsauswahl dieses Workouts</div></div>${I.chev}</button></div></div>
  <div class="footer"><button class="btn" onclick="A.cxSave()">Speichern</button></div>`;
};

/* Eigenes Workout */
V.builder = s => {
  if (!s.d) s.d = s.id ? JSON.parse(JSON.stringify(S.custom[s.id])) : { id: 'my-' + uidg(), name: '', sub: '', group: 'mine', level: 'Fortgeschritten', min: 30, pose: 'stand', ex: [] };
  const d = s.d;
  return `${backBar(s.id ? 'Workout bearbeiten' : 'Neues Workout', s.id ? `<button class="iconbtn" style="color:var(--bad)" onclick="A.delMine('${s.id}')">${I.trash}</button>` : '')}<div class="scroll"><div class="pad">
  <input class="field" placeholder="Name, z. B. Oberkörper Push" value="${esc(d.name)}" oninput="A.bName(this.value)">
  <div style="display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap"><span class="small">Dauer</span><input class="num-in" type="number" inputmode="numeric" value="${d.min}" onchange="A.bMin(this.value)"><span class="small">min</span><select class="field" style="height:36px;width:auto" onchange="A.bLevel(this.value)">${LEVELS.map(l => `<option ${l === d.level ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <div class="sec"><h2>Übungen</h2><span class="small muted">${d.ex.length}</span></div>
  ${d.ex.map((it, i) => { const ex = EX[it.ex] || {}; return `<div class="ex"><button class="th" onclick="A.exInfo(${q(it.ex)})">${exArt(ex)}</button><div class="bd"><button class="exname" onclick="A.exInfo(${q(it.ex)})"><b>${esc(it.ex)}</b> <span class="ib">${I.info}</span></button>
    <div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap;font-size:12px">Sätze<input class="num-in" type="number" inputmode="numeric" value="${it.sets}" onchange="A.bSet(${i},'sets',this.value)">${ex.timed ? 'Sek.' : 'Wdh.'}<input class="num-in" type="number" inputmode="numeric" value="${it.max}" onchange="A.bSet(${i},'max',this.value)">–<input class="num-in" type="number" inputmode="numeric" value="${it.min}" onchange="A.bSet(${i},'min',this.value)">${ex.weighted || it.kg ? `kg<input class="num-in" type="number" inputmode="decimal" step="0.5" value="${it.kg}" onchange="A.bSet(${i},'kg',this.value)">` : ''}</div></div>
    <div style="display:flex;flex-direction:column;gap:4px"><button class="arr" onclick="A.bMove(${i},-1)">${I.up}</button><button class="arr" style="color:var(--bad);background:var(--bad-l)" onclick="A.bDel(${i})">${I.trash}</button></div></div>`; }).join('')}
  <div class="pad"><button class="btn sec2 sm" onclick="A.pickEx(n=>A.bAdd(n))">+ Übung hinzufügen</button></div></div>
  <div class="footer"><button class="btn" onclick="A.bSave()">Speichern</button></div>`;
};

/* Trainings-Detail */
V.session = s => {
  const ss = S.sessions.find(x => x.id === s.id); if (!ss) return backBar('');
  const d = new Date(ss.date);
  return `${backBar('', `<button class="iconbtn" style="color:var(--bad)" onclick="A.delSession('${ss.id}')">${I.trash}</button>`)}<div class="scroll"><div class="pad" style="margin-bottom:12px"><h1 class="h2">${esc(ss.name)}</h1><p class="small muted" style="margin:6px 0 0">${DAYL[d.getDay()]}, ${d.toLocaleDateString('de-DE')} ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · ${Math.round(ss.dur / 60)} min${ss.bw ? ' · ' + fmtKg(ss.bw) + ' kg Körpergewicht' : ''}${ss.feel ? ' · ' + { easy: 'zu leicht', ok: 'passend', hard: 'zu schwer' }[ss.feel] : ''}</p></div>
  ${ss.ex.map(e => `<div class="card"><button style="display:flex;width:100%;justify-content:space-between;font-weight:600;text-align:left" onclick="A.openEx(${q(e.ex)})"><span>${esc(e.ex)}${e.hurt ? ` <span class="chip" style="font-weight:500">geschont · ${AREAS[e.hurt] || ''}</span>` : ''}</span> <span style="width:18px;color:var(--muted)">${I.chev}</span></button>${e.sets.map((x, i) => `<div class="small" style="display:flex;justify-content:space-between;padding:6px 0;border-top:${i ? '1px solid var(--line)' : '0'}"><span class="${x.wu ? 'muted' : ''}">${x.wu ? (x.ex ? 'Vorübung: ' + esc(x.ex) : 'Aufwärmen') : x.test ? (WHY[x.why] || 'Test') : 'Satz ' + (x.si != null ? x.si + 1 : e.sets.filter(y => !y.wu).indexOf(x) + 1)}${x.side ? (x.side === 'L' ? ' links' : ' rechts') : ''}</span><span>${x.reps ?? '–'}${x.mode === 'hold' || (!x.mode && EX[e.ex]?.timed) ? ' s' : ' Wdh.'}${x.kg ? ' · ' + fmtKg(x.kg) + ' kg' : ''}${x.kg && bwTxt(e.ex, x.kg, ss.bw) ? ` <span style="color:var(--pri)">(${bwTxt(e.ex, x.kg, ss.bw)})</span>` : ''}${x.test ? '' : ` <span class="muted">Ziel ${x.t}</span>`}</span></div>`).join('')}</div>`).join('')}
  ${ss.changes && ss.changes.length ? `<div class="sec"><h2>${ss.assess ? 'Neue Vorgaben' : 'Anpassungen danach'}</h2></div><div class="card">${ss.changes.map(chgRow).join('')}</div>` : ''}</div>`;
};
const chgRow = c => `<div class="chg"><i class="${c.k || ''}">${c.k === 'dn' ? '↓' : c.k === 'lv' ? '★' : c.k === 'eq' ? '=' : c.k === 'st' ? '↻' : c.k === 'sh' ? '⇄' : c.k === 'hu' ? '–' : '↑'}</i><span>${esc(c.t)}</span></div>`;

/* Einstellungen */
V.settings = () => `${backBar('Einstellungen')}<div class="scroll">
  <div class="list"><button class="lrow" onclick="A.rename()"><span>Name</span><span class="muted">${esc(S.user.name)}</span></button>
  <button class="lrow" onclick="A.push({t:'bw'})"><span>Körpergewicht</span><span class="muted">${curBW() ? fmtKg(curBW()) + ' kg' : 'eintragen'}</span></button></div>
  <div class="sec"><h2>Training</h2></div><div class="list">
  ${TIERS.map(([k, l, d]) => `<div class="lrow"><div><div>Pause ${l}</div><div class="small muted">${d}</div></div><span style="display:flex;gap:8px;align-items:center;flex:none"><button class="stp" onclick="A.setRest('${k}',-15)">−</button><b style="min-width:58px;text-align:center">${fmtRest(S.settings.rests[k])}</b><button class="stp" onclick="A.setRest('${k}',15)">+</button></span></div>`).join('')}
  <div class="lrow" style="display:block"><div>Muskel-Darstellung</div><div class="small muted" style="margin:2px 0 8px">So werden die beanspruchten Muskelgruppen angezeigt.</div><div class="chips">${[['flat', 'Flach'], ['glow', 'Leuchtend'], ['plastic', 'Plastisch'], ['outline', 'Kontur']].map(([k, l]) => `<button class="chip big ${(S.settings.mm || 'glow') === k ? 'sel' : ''}" onclick="A.setMM('${k}')">${l}</button>`).join('')}</div><div style="margin-top:10px">${muscleMap(['Brust', 'Bauch', 'Latissimus', 'Beinstrecker'])}</div></div>
  <button class="lrow" onclick="A.tgl('sound')"><span>Countdown-Töne</span><span class="switch ${S.settings.sound ? 'on' : ''}"></span></button>
  <button class="lrow" onclick="A.testSound()"><span>Töne testen (3 · 2 · 1 · Start)</span>${I.sound.replace('<svg', '<svg style="width:20px;color:var(--pri)"')}</button>
  <button class="lrow" onclick="A.tgl('warmup')"><span>Aufwärmen anbieten</span><span class="switch ${S.settings.warmup ? 'on' : ''}"></span></button>
  <button class="lrow" onclick="A.tgl('assess')"><div><div>Einstufung anbieten</div><div class="small muted">Kurzer Test vor dem ersten Training eines Workouts und nach über 4 Wochen Pause</div></div><span class="switch ${S.settings.assess !== false ? 'on' : ''}"></span></button>
  <button class="lrow" onclick="A.tgl('live')"><div><div>Folgesätze live anpassen</div><div class="small muted">Ziele der nächsten Sätze richten sich nach dem, was du gerade geschafft hast</div></div><span class="switch ${S.settings.live !== false ? 'on' : ''}"></span></button>
  <button class="lrow" onclick="A.push({t:'pain'})"><div><div>Beschwerden</div><div class="small muted">Schmerz melden – Übungen werden geschont oder ersetzt</div></div><span class="muted">${painOn().length ? painNames(painOn()) : ''}</span></button>
  <button class="lrow" onclick="A.planEdit()"><span>Wochenplan</span>${I.chev}</button></div>
  <div class="sec"><h2>Mein Equipment</h2></div>
  <div class="chips pad" style="margin:0">${EQUIPMENT.map(e => `<button class="chip big ${S.equipment.includes(e) ? 'sel' : ''}" onclick="A.toggleEq(${q(e)})">${e}</button>`).join('')}</div>
  <p class="small muted pad">Wird beim Anpassen von Workouts und für den Filter „Mein Equipment“ genutzt.</p>
  <div class="sec"><h2>Daten</h2></div><div class="list">
  <button class="lrow" onclick="A.push({t:'backup'})"><span>Backup & Synchronisierung</span>${I.chev}</button>
  <button class="lrow" onclick="A.wipe()" style="color:var(--bad)"><span>Alle Daten löschen</span>${I.chev}</button></div>
  <div class="sec"><h2>Installation prüfen</h2></div><div class="list">
  <button class="lrow" onclick="A.check()"><div><div>Dateien auf dem Server prüfen</div><div class="small muted">Version ${(window.RF_CONFIG || {}).build || '–'} · zeigt fehlende oder veraltete Dateien</div></div>${I.chev}</button></div>
  <div id="chk" class="pad small" style="white-space:pre-line"></div>
  <p class="small muted pad" style="margin-top:16px">Tipp: In Safari „Teilen → Zum Home-Bildschirm“ – dann läuft die App im Vollbild, offline und die Daten bleiben dauerhaft. Ist das iPhone stumm geschaltet, können die Töne fehlen.</p></div>`;

/* Backup */
V.backup = () => {
  const sy = S.sync;
  return `${backBar('Backup & Sync')}<div class="scroll"><div class="pad">
  <div class="card" style="margin:0 0 12px"><b>1 · Backup-Datei nach jedem Training</b><p class="small muted" style="margin:6px 0 10px">Nach „Speichern“ öffnet sich automatisch das Teilen-Menü mit der Datei <i>ringform_DATUM_UHRZEIT.json</i>. Wähle einmal „In Dateien sichern“ (z. B. iCloud Drive › RINGFORM) – danach landet jedes Backup mit zwei Taps dort.</p>
  <button class="lrow" style="padding:6px 0" onclick="A.tgl('autoShare')"><span>Backup-Datei nach Training anbieten</span><span class="switch ${S.settings.autoShare ? 'on' : ''}"></span></button>
  <div class="btnrow" style="margin-top:10px"><button class="btn sec2 sm" onclick="A.exportData()">Jetzt exportieren</button><button class="btn sm" onclick="document.getElementById('imp').click()">Datei laden</button></div>
  <input type="file" id="imp" accept="application/json,.json" style="display:none" onchange="A.importData(this)">
  <p class="small muted" style="margin:8px 0 0">„Datei laden“: In der Dateien-App den Ordner öffnen und die neueste Datei (nach Datum sortiert) wählen.</p></div>
  <div class="card" style="margin:0 0 12px"><b>2 · Vollautomatisch über GitHub (Gist)</b><p class="small muted" style="margin:6px 0 10px">Nach jedem Training wird der komplette Stand automatisch in einen privaten Gist geschrieben (jede Version bleibt in der Gist-Historie). Mit einem Tipp lädst du den letzten Stand – auch auf einem neuen Gerät.</p>
  <div class="list" style="margin:0;box-shadow:none;border:1.5px solid var(--line)">
  <button class="lrow" onclick="A.setToken()"><span>GitHub-Token</span><span class="muted small">${sy.token ? '••••' + esc(sy.token.slice(-4)) : 'nicht gesetzt'}</span></button>
  <button class="lrow" onclick="A.setGist()"><span>Gist-ID</span><span class="muted small">${sy.gist ? esc(sy.gist.slice(0, 10)) + '…' : 'wird automatisch erstellt'}</span></button>
  <div class="lrow"><span>Letzte Sicherung</span><span class="muted small">${sy.last ? new Date(sy.last).toLocaleString('de-DE') : '–'}</span></div></div>
  <div class="btnrow" style="margin-top:10px"><button class="btn sec2 sm" onclick="A.syncUp(true)">Jetzt sichern</button><button class="btn sm" onclick="A.syncDown()">Letzten Stand laden</button></div>
  <p class="small muted" style="margin:8px 0 0">Token erstellen: github.com › Settings › Developer settings › Personal access tokens › Tokens (classic) › nur Haken bei „gist“. Der Token bleibt nur auf diesem Gerät und wird nicht mit exportiert.</p></div>
  </div></div>`;
};

/* ---------- Player ---------- */
let P = null, tick = null, audio = null, wakeLock = null;
const PKEY = 'ringform_player';
const savePlayer = () => { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) {} };
/* Töne: als WAV über <audio> (läuft auf dem iPhone auch im Stumm-Modus), Web Audio nur als Rückfall */
const SR = 44100;
function synth(kind) {
  // Nach Vorlage: 3 runde Sinus-Pieptöne à 0,15 s, leicht ansteigend (403 → 432 → 463 Hz).
  // Start: statt Pfiff ein Doppelschlag mit hellem Glockenton eine Oktave höher.
  if (kind === 'stop') { // Loslassen: zwei kurze, fallende Töne
    const n = Math.floor(.32 * SR), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; const f = t < .14 ? 392 : 294; const tt = t < .14 ? t : t - .16; const d = .14; const env = tt < 0 ? 0 : Math.min(1, tt / .005) * Math.min(1, (d - tt) / .03); out[i] = .7 * Math.max(0, env) * Math.sin(2 * Math.PI * f * t); }
    return out;
  }
  const T = { 3: 403, 2: 432, 1: 463 };
  if (T[kind]) {
    const f = T[kind], dur = .15, n = Math.floor(dur * SR), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; const env = Math.min(1, t / .005) * Math.min(1, (dur - t) / .025);
      out[i] = .8 * env * (Math.sin(2 * Math.PI * f * t) + .12 * Math.sin(4 * Math.PI * f * t)); }
    return out;
  }
  // Start: Doppelschlag „da-DIIING“ – kurzer Auftakt (604 Hz) + langer, heller Glockenton eine Oktave über der „3“ (806 Hz)
  const dur = 1.15, n = Math.floor(dur * SR), out = new Float32Array(n);
  const notes = [{ f: 604, at: 0, len: .09, a: .55, d: 0 }, { f: 806, at: .11, len: 1.04, a: 1, d: 3.2 }];
  const parts = [[1, 1], [2, .42], [3, .22], [4.2, .08]]; // Obertöne = heller, glockiger als die Pieptöne
  notes.forEach(nt => {
    const st = Math.floor(nt.at * SR), m = Math.floor(nt.len * SR);
    for (let i = 0; i < m && st + i < n; i++) {
      const t = i / SR; const env = Math.min(1, t / .004) * (nt.d ? (t < .25 ? 1 : Math.exp(-(t - .25) * nt.d)) : Math.min(1, (nt.len - t) / .02));
      let v = 0; parts.forEach(([mm, aa], k) => { v += aa * Math.exp(-t * k * 1.5) * Math.sin(2 * Math.PI * nt.f * mm * t); });
      out[st + i] += nt.a * env * v;
    }
  });
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  const fade = Math.floor(.04 * SR); for (let i = 0; i < n; i++) { out[i] = out[i] / peak * .98; if (i > n - fade) out[i] *= (n - i) / fade; }
  return out;
}
function wavBytes(smp) {
  const n = smp.length; const buf = new ArrayBuffer(44 + n * 2); const v = new DataView(buf); let o = 0;
  const str = t => { for (let i = 0; i < t.length; i++) v.setUint8(o++, t.charCodeAt(i)); };
  str('RIFF'); v.setUint32(o, 36 + n * 2, true); o += 4; str('WAVEfmt '); v.setUint32(o, 16, true); o += 4; v.setUint16(o, 1, true); o += 2; v.setUint16(o, 1, true); o += 2;
  v.setUint32(o, SR, true); o += 4; v.setUint32(o, SR * 2, true); o += 4; v.setUint16(o, 2, true); o += 2; v.setUint16(o, 16, true); o += 2; str('data'); v.setUint32(o, n * 2, true); o += 4;
  for (let i = 0; i < n; i++) { v.setInt16(o, Math.max(-1, Math.min(1, smp[i])) * 32767, true); o += 2; }
  return buf;
}
const makeWav = kind => URL.createObjectURL(new Blob([wavBytes(synth(kind))], { type: 'audio/wav' }));
const SND = {}; let sndUnlocked = false;
function sndInit() {
  if (SND.tick) return;
  try {
    [3, 2, 1].forEach(k => SND['t' + k] = new Audio(makeWav(k))); SND.go = new Audio(makeWav('go')); SND.stop = new Audio(makeWav('stop'));
    Object.values(SND).forEach(a => { a.preload = 'auto'; a.setAttribute('playsinline', ''); });
  } catch (e) {}
}
function initAudio() { // bei jeder Nutzer-Geste aufrufen: entsperrt die Wiedergabe für später
  sndInit();
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} // mischt sich mit Musik (Spotify o. ä.), statt sie zu unterbrechen
  if (!sndUnlocked) Object.values(SND).forEach(a => { try { a.muted = true; const p = a.play(); if (p) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; sndUnlocked = true; }).catch(() => { a.muted = false; }); } catch (e) {} });
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (e) {}
}
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
// Ton wird erst beim Start eines Trainings aktiviert – das bloße Öffnen der App unterbricht keine andere Wiedergabe
function tone(f, d, vol = .35, type = 'sine') {
  if (!audio) return;
  try { if (audio.state !== 'running') audio.resume(); const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(audio.destination); const t = audio.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d + .03); } catch (e) {}
}
function playSnd(k, fb) {
  if (!S.settings.sound) return;
  const a = SND[k];
  if (a) { try { a.muted = false; a.currentTime = 0; const p = a.play(); if (p) p.catch(fb); return; } catch (e) {} }
  fb();
}
const TF = { 3: 403, 2: 432, 1: 463 }, TV = { 3: .35, 2: .35, 1: .35 };
const tick321 = (k = 3) => playSnd('t' + k, () => tone(TF[k], .15, TV[k]));            // 3 · 2 · 1
const stopTone = () => playSnd('stop', () => { tone(392, .12, .3); setTimeout(() => tone(294, .14, .3), 150); });
const goTone = () => playSnd('go', () => { tone(604, .09, .3); setTimeout(() => { tone(806, 1, .45); tone(1612, .7, .15); }, 110); }); // Start der neuen Einheit
async function lockWake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {} }
const SIDES = n => /Einbeinig|Einbeinige|Einarmig|Einarmige|Bulgarian|Skater|Suitcase|Überkopf Carry|Frontrack Carry Einarmig/.test(n) && !/Wechselnd|Alternierend/.test(n);
// Vorübung: leichtere Stufe locker vor der ersten Maximalkraft-Übung einer Familie
function preSet(it) {
  const ex = EX[it.ex] || { eq: [] }; const JUG = 'Hängen am Henkel (Jug Hang)';
  const v = (ex.eq || []).includes('Hangboard') && it.ex !== JUG ? (ex.iv ? JUG : variant(it.ex, -1) || JUG) : variant(it.ex, -1);
  if (v && EX[v] && (!EX[v].weighted || EX[v].loadProg) && !EX[v].iv) return { o: { wu: true, ex: v, t: v === JUG ? 15 : EX[v].timed ? Math.max(5, Math.round(it.max * 1.4)) : Math.max(3, it.max), kg: 0 }, n: v };
  if (it.kg) return { o: { wu: true, t: it.max, kg: loadType(it.ex) === 'ext' ? Math.round(it.kg * .5 / 2.5) * 2.5 : 0 }, n: it.ex };
  return null;
}
function itemQueue(it, ei, fams) {
  const qd = []; const push = (o, name) => (SIDES(name) ? ['L', 'R'] : [null]).forEach(side => qd.push(side ? { ...o, side } : { ...o }));
    const ex = EX[it.ex] || { name: it.ex }; const fam = it.ex.split(' ').slice(0, 2).join(' ');
    if (ex.eq && ex.eq.includes('Langhantel') && it.kg >= 30) [[10, 20], [8, Math.max(20, Math.round(it.kg * .55 / 2.5) * 2.5)], [3, Math.round(it.kg * .8 / 2.5) * 2.5]].forEach(([r, k]) => qd.push({ ei, wu: true, t: r, kg: k }));
    else if (restTier(it.ex, it) === 'max' && !fams.has(fam)) { const pv = preSet(it); if (pv && !painFor(pv.n)) push({ ei, ...pv.o }, pv.n); }
    fams.add(fam);
    for (let si = 0; si < it.sets; si++) push({ ei, si, t: it.sets === 1 ? it.max : Math.round(it.max - (it.max - it.min) * si / (it.sets - 1)), kg: it.kg || 0 }, it.ex);
  return qd;
}
function buildQueue(w) {
  const items = painPlan(w.ex.map(it => presc(w.id, it))).map(o => o.it).filter(Boolean); const fams = new Set();
  return { items, qd: items.flatMap((it, ei) => itemQueue(it, ei, fams)) };
}
function startPlayer(wid) {
  const w = getW(wid); const { items, qd } = buildQueue(w);
  if (!qd.length) return dialog('Heute lieber schonen', `Jede Übung in „${esc(w.name)}“ belastet gerade: ${painNames(painOn())}. Wähle ein anderes Workout oder ändere die Meldung unter „Beschwerden“.`, [{ l: 'OK' }]);
  P = { wid, name: w.name, pose: w.pose, items, qd, qi: 0, log: items.map(it => ({ ex: it.ex, sets: [] })), start: Date.now(), bw: curBW(),
    warm: buildWarmup(w), phase: (S.settings.warmup && !w.noWarmup) ? 'intro' : 'set', wi: 0, wp: 'start', tEnd: 0, tot: 0, val: null, confirmed: false };
  savePlayer(); lockWake(); stack.push({ t: 'player' }); history.pushState({}, ''); render();
}
function setTimer(sec) { P.tEnd = Date.now() + sec * 1000; P.tot = sec; lastBeep = -1; }
function startTick() { clearInterval(tick); tick = setInterval(onTick, 100); }
function remain() { return Math.max(0, Math.ceil((P.tEnd - Date.now()) / 1000)); }
let lastBeep = -1, lastLead = 0;
function onTick() {
  if (!P) return clearInterval(tick);
  if (P.phase === 'iv') return ivTick();
  // Vorlauf vor Halteübungen: 3-2-1, dann Start-Ton
  if (P.phase === 'hold' && P.holdStart && Date.now() < P.holdStart) {
    const r0 = Math.ceil((P.holdStart - Date.now()) / 1000); const el0 = $('#tv'), tl = $('#tl');
    if (el0) el0.textContent = r0; if (tl) tl.textContent = 'Los in';
    if (r0 !== lastLead) { lastLead = r0; tick321(r0); }
    return;
  }
  if (P.phase === 'hold' && lastLead > 0) { lastLead = 0; goTone(); const tl = $('#tl'); if (tl) tl.textContent = 'Halten'; const c0 = cur(); const sec = c0.test ? c0.cap : c0.t; P.tEnd = Date.now() + sec * 1000; P.tot = sec; }
  if (P.phase === 'hold' && cur().test) {
    // Test: Stoppuhr zählt hoch, der Ring füllt sich bis zum Richtwert
    const c0 = cur(); const el = Math.max(0, Math.floor((Date.now() - P.holdStart) / 1000)); const ref = Math.max(1, aRef(c0, c0.ex || P.items[c0.ei].ex, P.items[c0.ei].sets));
    const tv = $('#tv'); if (tv) tv.textContent = el >= 60 ? mmss(el) : el;
    const arc = $('#arc'); if (arc) { arc.style.strokeDashoffset = (+arc.dataset.len * (1 - Math.min(1, el / ref))).toFixed(1); if (el >= ref) arc.setAttribute('stroke', '#16A34A'); }
    if (P.tEnd && Date.now() >= P.tEnd) { P.tEnd = 0; goTone(); timerDone(); }
    return;
  }
  const r = remain(); const el = $('#tv'); if (el) el.textContent = P.tot >= 60 ? mmss(r) : r;
  const arc = $('#arc'); if (arc) { const f = P.tot ? (P.tEnd - Date.now()) / (P.tot * 1000) : 0; arc.style.strokeDashoffset = (+arc.dataset.len * (1 - Math.max(0, f))).toFixed(1); }
  if (P.tEnd && r <= 3 && r >= 1 && r !== lastBeep) { lastBeep = r; tick321(r); }
  if (P.tEnd && Date.now() >= P.tEnd) { P.tEnd = 0; lastBeep = -1; goTone(); timerDone(); }
}
const ivLbl = () => P.iv.seg === 'lead' ? 'Los in' : P.iv.seg === 'on' ? 'Hängen / Halten' : 'Pause';
const ivCol = () => P.iv.seg === 'on' ? '#3A4BFF' : P.iv.seg === 'lead' ? '#16A34A' : '#A9B2FF';
const ivCnt = () => (P.qd[P.qi] || {}).test ? `Wdh. ${P.iv.i + 1}` : `Wdh. ${Math.min(P.iv.i + 1, P.iv.n)} / ${P.iv.n}`;
function ivTick() {
  const iv = P.iv; const r = remain();
  const el = $('#tv'); if (el) el.textContent = r;
  const arc = $('#arc'); if (arc) { const f = P.tot ? (P.tEnd - Date.now()) / (P.tot * 1000) : 0; arc.style.strokeDashoffset = (+arc.dataset.len * (1 - Math.max(0, f))).toFixed(1); }
  // 3-2-1 nur vor dem Hängen (Vorlauf und Pausen > 4 s)
  if (iv.seg !== 'on' && (iv.seg === 'lead' || iv.off > 4) && r <= 3 && r >= 1 && r !== lastBeep) { lastBeep = r; tick321(r); }
  if (Date.now() < P.tEnd) return;
  lastBeep = -1;
  if (iv.seg === 'on') {
    iv.i++; stopTone();
    if (iv.i >= iv.n) { P.phase = 'rest'; P.val = iv.n; setRest(); savePlayer(); rerender(); return; }
    iv.seg = 'off'; setTimer(iv.off);
  } else { iv.seg = 'on'; setTimer(iv.on); goTone(); }
  const tl = $('#tl'); if (tl) tl.textContent = ivLbl(); const ic = $('#ivc'); if (ic) ic.textContent = ivCnt(); if (arc) arc.setAttribute('stroke', ivCol());
  savePlayer();
}
const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function timerDone() {
  if (P.phase === 'warm') {
    if (P.wp === 'start') { P.wp = 'work'; setTimer(P.warm[P.wi].s); }
    else if (P.wp === 'work') { if (P.wi >= P.warm.length - 1) P.phase = 'warmdone'; else { P.wp = 'pause'; setTimer(10); } }
    else { P.wi++; P.wp = 'work'; setTimer(P.warm[P.wi].s); }
    savePlayer(); rerender(); return;
  }
  if (P.phase === 'hold') { P.phase = 'rest'; P.val = cur().test ? cur().cap : cur().t; setRest(); savePlayer(); rerender(); return; }
  if (P.phase === 'rest') { if (P.confirmed) nextSet(); else { savePlayer(); rerender(); } }
}
const cur = () => P.qd[P.qi];
function setRest() {
  const c = cur(); const ex = EX[P.items[c.ei].ex] || {}; const last = P.qi >= P.qd.length - 1;
  const nx = P.qd[P.qi + 1]; const sw = c.side === 'L' && nx && nx.side === 'R' && nx.ei === c.ei && nx.si === c.si && !!nx.wu === !!c.wu;
  const sec = sw ? 20 : c.wu ? (c.ex && !P.assess ? S.settings.rests.kraft : 60) : P.assess ? aRest(P.items[c.ei].ex, P.items[c.ei]) : restSec(P.items[c.ei].ex, P.items[c.ei]); P.sw = sw;
  P.confirmed = false; P.setEnd = Date.now(); if (last) { P.tEnd = 0; P.tot = 0; } else setTimer(sec);
  if (P.val == null) P.val = c.t;
}
function nextSet() { P.qi++; P.val = null; P.confirmed = false; P.tEnd = 0; P.phase = 'set'; savePlayer(); rerender(); }
const ringSVG = (col, len = 2 * Math.PI * 45) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="#E3E6EF" stroke-width="6"/><circle id="arc" data-len="${len}" cx="50" cy="50" r="45" fill="none" stroke="${col}" stroke-width="6" stroke-dasharray="${len}" stroke-linecap="round"/></svg>`;

V.player = () => {
  if (!P) return backBar('');
  const doneN = P.qi; const pct = Math.round(doneN / P.qd.length * 100);
  const hd = (t) => `<div class="phd"><button class="iconbtn" onclick="A.pBack()">${I.back}</button><div class="grow">${t}</div><button class="iconbtn" onclick="A.tgl('sound')">${S.settings.sound ? I.sound : I.mute}</button><button class="iconbtn" onclick="A.pQuit()">${I.close}</button></div>`;
  if (P.phase === 'intro' && P.assess) return assessIntro(hd);
  if (P.phase === 'intro') { const tot = P.warm.reduce((a, x) => a + x.s + 10, 0); return `${hd('Aufwärmen')}<div class="scroll" style="padding-bottom:0"><div class="pad" style="margin-top:6px"><h1 class="h2">Aufwärmen für ${esc(P.name)}</h1><p class="muted small" style="margin:6px 0 14px">Zusammengestellt aus den Übungen dieses Workouts · ca. ${Math.round(tot / 60)} min</p></div>${P.warm.map((x, i) => `<div class="ex"><span class="no">${i + 1}</span><div class="th">${exArt(EX[x.n] || { name: x.n, cat: 'Mobility' })}</div><div class="bd"><b>${esc(x.n)}</b><div class="chips"><span class="chip">${x.s} s</span><span class="chip ${x.tag.startsWith('Spez') ? 'bw' : ''}">${esc(x.tag)}</span></div></div></div>`).join('')}</div><div class="footer"><button class="btn" onclick="A.pWarm()">Aufwärmen starten</button><button class="btn ghost" style="margin-top:4px" onclick="A.pSkipWarm()">Direkt zum Training</button></div>`; }
  if (P.phase === 'warm') {
    const n = P.warm[P.wi].n; const st = P.wp;
    const col = st === 'start' ? '#16A34A' : st === 'pause' ? '#8E9BFF' : '#3A4BFF';
    const shown = st === 'pause' ? P.warm[P.wi + 1].n : n; const wtag = (st === 'pause' ? P.warm[P.wi + 1] : P.warm[P.wi]).tag;
    return `${hd(`Aufwärmen ${P.wi + 1}/${P.warm.length}`)}<div class="pbar"><i style="width:${P.wi / P.warm.length * 100}%"></i></div><div class="media">${exArt(EX[shown] || { name: shown, cat: 'Mobility' }, false, 'video')}</div>
    <div class="body"><div class="ring" style="width:min(40vw,160px)">${ringSVG(col)}<div class="num"><small>${st === 'start' ? 'Los in' : st === 'pause' ? 'Pause' : 'Noch'}</small><span id="tv">${remain()}</span></div></div><div class="exname" style="margin-top:8px">${st === 'pause' ? '<span class="small muted" style="display:block;font-family:Inter">Als Nächstes</span>' : ''}${esc(shown)}</div><div class="chips" style="justify-content:center"><span class="chip">${esc(wtag)}</span></div></div>
    <div class="footer"><button class="btn sec2" onclick="A.pWarmSkip()">${st === 'start' ? 'Sofort starten' : st === 'pause' ? 'Pause überspringen' : 'Weiter'}</button></div>`;
  }
  if (P.phase === 'warmdone') return `${hd('')}<div class="body" style="justify-content:center"><div class="done-ic">${I.ok}</div><h1 class="h2" style="margin-top:16px">Aufgewärmt!</h1><p class="muted">Bereit für ${P.assess ? 'den ersten Test' : 'die erste Übung'}.</p></div><div class="footer"><button class="btn" onclick="A.pGo()">${P.assess ? 'Ersten Test starten' : 'Training beginnen'}</button></div>`;
  if (P.phase === 'done') return finishView();
  const c = cur(); const it = P.items[c.ei]; const nm = c.ex || it.ex; const ex = EX[nm] || { name: nm, eq: [] }; const sideTxt = c.side ? (c.side === 'L' ? 'Links' : 'Rechts') : '';
  const exIdx = c.ei + 1; const title = P.assess ? `Test ${P.tests.indexOf(c.ei) + 1}/${P.tests.length}` : `Übung ${exIdx}/${P.items.length}`;
  const tags = `<div class="chips" style="justify-content:center">${!c.wu && !c.ex && it.note ? `<span class="chip">${esc(it.note)}</span>` : ''}${c.wu ? `<span class="chip bw">${c.ex ? 'Vorübung – locker' : 'Aufwärmsatz'}</span>` : c.test ? `<span class="chip bw">${WHY[c.why] || 'Einstufung'}</span>` : `<span class="chip">Satz ${c.si + 1} von ${it.sets}</span>${it.hurt ? `<span class="chip pn">Geschont: ${AREAS[it.hurt.area]}</span>` : ''}${c.ak != null || c.t !== goalOf(c) ? '<span class="chip bw">Live angepasst</span>' : ''}`}${sideTxt ? `<span class="chip bw">${sideTxt}</span>` : ''}${(ex.eq || []).map(e => `<span class="chip">${e}</span>`).join('')}</div>`;
  if (P.phase === 'set' && c.test) {
    const wt = !!(c.kg || ex.weighted); const ref = aRef(c, nm, it.sets); const b = bwTxt(nm, c.kg, P.bw);
    const how = emomEx(nm) ? 'So viele saubere Klimmzüge am Stück wie möglich – daraus berechnet die App die Zahl pro Minute.'
      : c.mode === 'hold' ? `Halten, solange die Form sauber bleibt – dann Stopp tippen.${wt ? ` Last so wählen, dass etwa ${ref} s drin sind.` : ''}`
      : c.mode === 'iv' ? `${ex.iv.on} s hängen, ${ex.iv.off} s Pause – so lange, bis der nächste Hang nicht mehr sauber klappt.${wt ? (/Langzeit|Kurzzeit/.test(nm) ? ' Zum Testen mit Körpergewicht oder deiner üblichen Last – die App rechnet auf die Intensität des Protokolls um.' : ` Last so wählen, dass etwa ${ref} Hänge drin sind.`) : ''}`
      : `So viele saubere Wiederholungen wie möglich – Schluss, wenn die nächste nicht mehr sauber klappt.${wt ? ` Gewicht so wählen, dass etwa ${ref} Wdh. drin sind.` : ''}`;
    const PL = I.play.replace('<svg', '<svg width="16" height="16"');
    return `${hd(title)}<div class="pbar"><i style="width:${pct}%"></i></div><div class="media" style="height:32vh">${exArt(ex, false, 'video')}</div>
    <div class="body"><div class="exname">${esc(nm)}${sideTxt ? ' · ' + sideTxt : ''}</div>${tags}<p class="how">${how}</p>
    <div class="stats2"><div class="sbox"><small>Richtwert</small><b>${ref}${c.mode === 'hold' ? ' s' : ''}</b></div>${wt ? `<div class="sbox"><small>${ex.loadProg && c.kg < 0 ? 'Entlastung' : 'Gewicht'} (kg)</small><div class="adj"><button class="stp" onclick="A.pKg(-1)">−</button><button class="kgnum" onclick="A.pKgSet()">${fmtKg(c.kg)}</button><button class="stp" onclick="A.pKg(1)">+</button></div><div class="bwp">${b || (P.bw ? '' : 'Körpergewicht fehlt')}</div></div>` : `<button class="sbox" onclick="A.pDetails()"><small>Technik</small><b style="font-size:16px;padding:9px 0">Ansehen ›</b></button>`}</div></div>
    <div class="footer">${c.mode === 'iv' ? `<button class="btn" onclick="A.pIv()">${PL} Test starten</button>` : c.mode === 'hold' ? `<button class="btn" onclick="A.pHold()">${PL} Stoppuhr starten</button>` : `<button class="btn" onclick="A.pDone()">${I.ok.replace('<svg', '<svg width="18" height="18"')} Fertig – eintragen</button>`}<div class="btnrow" style="margin-top:2px">${c.mode !== 'reps' ? `<button class="btn ghost sm" onclick="A.pDone()">Ohne Uhr eintragen</button>` : ''}<button class="btn ghost sm" onclick="A.pSkipTest()">Test überspringen</button><button class="btn ghost sm" onclick="A.painNew()">Zwickt etwas?</button></div></div>`;
  }
  if (P.phase === 'set') {
    const b = bwTxt(it.ex, c.kg, P.bw);
    return `${hd(title)}<div class="pbar"><i style="width:${pct}%"></i></div><div class="media">${exArt(ex, false, 'video')}</div>
    <div class="body"><div class="exname">${esc(nm)}${sideTxt ? ' · ' + sideTxt : ''}</div>${tags}
    <div class="stats2">${(c.kg || ex.weighted) && !ex.timed && !ex.iv ? `<div class="sbox"><small>Wdh. · Ziel ${c.t}</small><div class="adj"><button class="stp" onclick="A.pRep(-1)">−</button><b id="prv">${P.val ?? c.t}</b><button class="stp" onclick="A.pRep(1)">+</button></div></div>` : `<div class="sbox"><small>${ex.iv ? `Wdh. à ${ex.iv.on}/${ex.iv.off} s` : ex.timed ? (c.t >= 600 ? 'Ziel (Minuten)' : 'Ziel (Sekunden)') : 'Ziel (Wdh.)'}</small><b>${ex.timed && c.t >= 600 ? Math.round(c.t / 60) : c.t}</b></div>`}${c.kg || ex.weighted ? `<div class="sbox"><small>${ex.loadProg && c.kg < 0 ? 'Entlastung' : 'Gewicht'} (kg)</small><div class="adj"><button class="stp" onclick="A.pKg(-1)">−</button><button class="kgnum" onclick="A.pKgSet()">${fmtKg(c.kg)}</button><button class="stp" onclick="A.pKg(1)">+</button></div><div class="bwp">${b || (P.bw ? '' : 'Körpergewicht fehlt')}</div></div>` : `<button class="sbox" onclick="A.pDetails()"><small>Technik</small><b style="font-size:16px;padding:9px 0">Ansehen ›</b></button>`}</div>
    <div class="plinks">${c.kg || ex.weighted ? `<button onclick="A.pDetails()">Technik & Verlauf</button>` : ''}<button onclick="A.painNew()">Zwickt etwas?</button></div></div>
    <div class="footer">${ex.iv ? `<button class="btn" onclick="A.pIv()">${I.play.replace('<svg', '<svg width="16" height="16"')} Intervall starten (${c.t} × ${ex.iv.on}/${ex.iv.off} s)</button><button class="btn ghost" onclick="A.pDone()">Ohne Timer erledigt</button>` : ex.timed ? `<button class="btn" onclick="A.pHold()">${I.play.replace('<svg', '<svg width="16" height="16"')} ${c.t} s Timer starten</button><button class="btn ghost" onclick="A.pDone()">Ohne Timer erledigt</button>` : `<button class="btn" onclick="A.pDone()">${I.ok.replace('<svg', '<svg width="18" height="18"')} Satz erledigt</button>`}</div>`;
  }
  if (P.phase === 'iv') return `${hd(title)}<div class="pbar"><i style="width:${pct}%"></i></div><div class="body" style="justify-content:center"><div class="exname">${esc(nm)}${sideTxt ? ' · ' + sideTxt : ''}</div><div class="ring" style="width:min(64vw,250px);margin-top:20px">${ringSVG(ivCol())}<div class="num"><small id="tl">${ivLbl()}</small><span id="tv">${remain()}</span><small id="ivc">${ivCnt()}</small></div></div>${tags}</div><div class="footer"><button class="btn sec2" onclick="A.pIvStop()">${c.test ? 'Test beenden' : 'Satz beenden'}</button></div>`;
  if (P.phase === 'hold') return `${hd(title)}<div class="pbar"><i style="width:${pct}%"></i></div><div class="body" style="justify-content:center"><div class="exname">${esc(nm)}${sideTxt ? ' · ' + sideTxt : ''}</div><div class="ring" style="width:min(64vw,250px);margin-top:20px">${ringSVG('#3A4BFF')}<div class="num"><small id="tl">Los in</small><span id="tv">3</span>${c.test ? `<small>Richtwert ${aRef(c, nm, it.sets)} s</small>` : ''}</div></div>${tags}</div><div class="footer"><button class="btn sec2" onclick="A.pHoldStop()">Stopp – jetzt fertig</button></div>`;
  // Pause / Eintragen
  const last = P.qi >= P.qd.length - 1; const unit = ex.timed ? 'Sekunden' : 'Wiederholungen';
  const qlbl = c.test ? (c.mode === 'hold' ? 'Gehaltene Sekunden' : c.mode === 'iv' ? 'Geschaffte Hänge' : 'Geschaffte Wiederholungen') : 'Geschaffte ' + unit;
  const u = c.test ? aUnit(c.mode).trim() : ex.timed ? 's' : 'Wdh.';
  const qc = c.test ? (P.val ?? c.t) : c.t; const quick = []; for (let v = Math.max(0, qc - 3); v <= Math.max(0, qc - 3) + 6; v++) quick.push(v);
  // Als Nächstes: alle restlichen Sätze, gleiche Übung hintereinander zusammengefasst
  const grp = []; P.qd.slice(P.qi + 1).forEach(x => { const ii = P.items[x.ei]; const n2 = x.ex || ii.ex; const g = grp[grp.length - 1]; if (g && g.n === n2 && !!g.side === !!x.side) { g.sets.push(x); if (x.side && x.side !== g.side) g.both = true; } else grp.push({ n: n2, side: x.side, ii, sets: [x] }); });
  const rng = (a, f) => { const v = a.map(f).filter(z => z != null && z !== 0); if (!v.length) return ''; const lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? fmtKg(lo) : fmtKg(lo) + '–' + fmtKg(hi); };
  const nexts = grp.map((g, gi) => { const e2 = EX[g.n] || { eq: [] }; const n = g.both ? Math.ceil(g.sets.length / 2) : g.sets.length; const wu = g.sets.filter(x => x.wu).length; const reps = rng(g.sets, x => x.t); const kg = rng(g.sets, x => x.kg); const tst = g.sets.find(x => x.test); return `<div class="ex tap${gi === 0 ? '' : ' later'}" role="button" onclick="A.exInfo(${q(g.n)})"><div class="th">${exArt(e2)}</div><div class="bd"><b>${esc(g.n)}${g.both ? ' · Links & Rechts' : g.side ? (g.side === 'L' ? ' · Links' : ' · Rechts') : ''} <span class="ib">${I.info}</span></b><div class="chips"><span class="chip">${tst ? (tst.mode === 'hold' ? 'Test: Haltezeit' : tst.mode === 'iv' ? 'Test: Hänge' : 'Test: Wdh.') + (g.both ? ' je Seite' : '') : `${n > 1 ? n + ' × ' : ''}${reps}${e2.timed ? ' s' : ' Wdh.'}${g.both ? ' je Seite' : ''}`}</span>${kg ? `<span class="chip">${kg} kg</span>` : ''}${n === 1 && g.sets[0].kg && bwTxt(g.ii.ex, g.sets[0].kg, P.bw) ? `<span class="chip bw">${bwTxt(g.ii.ex, g.sets[0].kg, P.bw)}</span>` : ''}${wu ? `<span class="chip">${wu === g.sets.length ? (g.sets.length > 1 ? 'Aufwärmsätze' : 'Aufwärmsatz') : wu + ' Aufwärmsatz' + (wu > 1 ? 'e' : '')}</span>` : ''}</div></div></div>`; }).join('');
  return `${hd(last ? (P.assess ? 'Letzter Test' : 'Letzter Satz') : 'Pause')}<div class="pbar"><i style="width:${pct}%"></i></div><div class="scroll" style="padding-bottom:0"><div class="body" style="padding-top:6px">
  ${last ? '' : `<div class="ring">${ringSVG('#3A4BFF')}<div class="num"><small>${P.sw ? 'Seitenwechsel' : c.wu ? 'Pause' : TIERS.find(t => t[0] === (P.items[c.ei].rest ? '' : restTier(it.ex, P.items[c.ei])))?.[1] || 'Pause'}</small><span id="tv">${mmss(remain())}</span></div></div><div style="display:flex;gap:8px;margin-top:8px"><button class="chip big" onclick="A.pRest(-15)">−15 s</button><button class="chip big" onclick="A.pRest(15)">+15 s</button></div>`}
  ${P.confirmed ? `<div class="card" style="margin:18px 0 0;width:100%;display:flex;align-items:center;gap:10px"><span class="done-ic" style="width:34px;height:34px;border-radius:10px;margin:0">${I.ok.replace('<svg', '<svg style="width:18px;height:18px"')}</span><span style="flex:1;text-align:left">${P.val} ${u}${c.kg ? ' · ' + fmtKg(c.kg) + ' kg' : ''} gespeichert</span><button class="link" onclick="A.pEdit()">Ändern</button></div>${liveNote(c)}${last ? '' : '<div class="plinks"><button onclick="A.painNew()">Zwickt etwas?</button></div>'}`
    : `<div class="q">${qlbl}</div><div class="stepper"><button class="stp big" onclick="A.pVal(-1)">−</button><button class="v" id="pv" onclick="A.pValSet()">${P.val}<small>${c.test ? 'Richtwert ' + aRef(c, nm, it.sets) : 'Ziel ' + c.t}</small></button><button class="stp big" onclick="A.pVal(1)">+</button></div><div class="quick">${quick.map(v => `<button class="${v === P.val ? 'on' : ''}" onclick="A.pSetVal(${v})">${v}</button>`).join('')}</div>${c.kg || ex.weighted ? `<div class="q" style="margin-top:14px">Gewicht</div><div class="stepper"><button class="stp big" onclick="A.pKg(-1)">−</button><button class="v kgnum" onclick="A.pKgSet()">${fmtKg(c.kg)}<small>kg${bwTxt(it.ex, c.kg, P.bw) ? ' · ' + bwTxt(it.ex, c.kg, P.bw) : ''}</small></button><button class="stp big" onclick="A.pKg(1)">+</button></div>` : ''}`}
  </div>${!last && nexts ? `<div class="nextl"><h4>Als Nächstes <span class="small muted" style="font-family:Inter;font-weight:500">· noch ${P.qd.length - P.qi - 1} Sätze</span></h4>${nexts}</div>` : ''}</div>
  <div class="footer">${P.confirmed ? `<button class="btn ${last ? '' : 'sec2'}" onclick="A.pNext()">${last ? (P.assess ? 'Einstufung abschließen' : 'Training abschließen') : 'Pause beenden'}</button>` : `<button class="btn" onclick="A.pConfirm()">Eintragen</button>`}</div>`;
};
M.player = () => startTick();

function finishView() {
  if (P.assess && !P.changes) return assessFinish();
  const done = P.log.reduce((a, e) => a + e.sets.filter(x => !x.wu).length, 0);
  const vol = P.log.reduce((a, e) => a + e.sets.filter(x => !x.wu).reduce((b, x) => b + (x.kg || 0) * x.reps, 0), 0);
  if (P.changes) return `<div class="scroll" style="padding-top:calc(var(--st) + 40px)"><div class="body"><div class="done-ic">${I.ok}</div><h1 class="h2" style="margin:14px 0 4px">Gespeichert</h1><p class="small muted">${P.backupNote || ''}${P.assess ? (P.changes.length ? 'Deine neuen Vorgaben:' : '') : 'So geht es beim nächsten Mal weiter:'}</p></div><div class="card" style="margin-top:10px">${P.changes.length ? P.changes.map(chgRow).join('') : `<div class="small muted">${P.assess ? 'Die Testergebnisse stehen im Verlauf – die Vorgaben bleiben unverändert.' : 'Keine Änderungen – bleib auf diesem Niveau und schaffe die Ziele sauber.'}</div>`}</div></div><div class="footer"><button class="btn" onclick="A.pClose()">Fertig</button></div>`;
  return `<div class="scroll" style="padding-top:calc(var(--st) + 40px)"><div class="body"><div class="done-ic">${I.ok}</div><h1 class="h2" style="margin:14px 0 4px">Training geschafft!</h1><p class="muted">${esc(P.name)}</p></div>
  <div class="stats" style="margin-top:12px"><div class="stat"><b>${Math.max(1, Math.round((Date.now() - P.start) / 60000))}</b><span>Minuten</span></div><div class="stat"><b>${done}</b><span>Sätze</span></div>${vol ? `<div class="stat"><b>${Math.round(vol)} kg</b><span>Zusatzgewicht bewegt</span></div>` : ''}</div>
  <div class="body" style="margin-top:14px"><div class="q">Wie war die Belastung?</div><div class="btnrow" style="width:100%">${[['easy', 'Zu leicht'], ['ok', 'Passend'], ['hard', 'Zu schwer']].map(([k, l]) => `<button class="chip big ${P.feel === k ? 'sel' : ''}" style="flex:1;padding:13px 4px" onclick="A.pFeel('${k}')">${l}</button>`).join('')}</div></div></div>
  <div class="footer"><button class="btn" onclick="A.pSave()">Speichern</button></div>`;
}

/* Trainingsziel je Übung (für Stufenwechsel und Empfehlung) */
const ISO = /Curls|Seitheben|Raises|Extensions|Wadenheben|Shrugs|mit Band|Tib Raises|Fingerstrecker|Wrist|Pronation|rotation mit Band|Hugs|Hip Thrusts|Bein Curls|Kniehub|Mountain|Jumping|Superman|Bird Dog|Schwimmer/;
function exGoal(n) {
  const ex = EX[n] || {};
  if (ex.cat === 'Mobility') return 'mob';
  if (MAXRE.test(n)) return 'max';
  if (ex.cat === 'Core') return 'core';
  if (((ex.eq || []).includes('Langhantel') || /mit Gewicht/.test(n)) && !/Good Mornings|Jefferson|Carry/.test(n)) return 'max';
  if (ISO.test(n)) return 'std';
  return 'kraft';
}
/* Ab dieser Vorgabe geht es zur nächsten Stufe: Kraft und Skills nicht ins Ausdauertraining abrutschen lassen */
const CAPS = { max: [8, 20], kraft: [12, 30], std: [20, 45], core: [20, 60], mob: [15, 90] };

/* ---------- Lernlogik ---------- */
function learn(sess, w) {
  const changes = []; const feel = sess.feel || 'ok'; const shared = {};
  sess.ex.forEach(e => {
    if (e.hurt) return; // wegen Beschwerden geschont: weder Fortschritt noch Misserfolg
    const sets = e.sets.filter(x => !x.wu && x.reps != null); if (!sets.length) return;
    const it = w.ex.find(x => x.ex === e.ex); if (!it) return;
    const ex = EX[e.ex] || { timed: false, eq: [] };
    const p = presc(w.id, it); const key = pkey(w.id, e.ex);
    const prev = S.prog[key] || {}; const st = { ...prev, kg: p.kg || 0, max: p.max, min: p.min, ok: prev.ok || 0, fail: prev.fail || 0, at: Date.now() }; const old = { kg: st.kg, max: st.max, min: st.min };
    const hitAll = sets.length >= p.sets && sets.every(x => x.reps >= goalOf(x));
    const crushed = hitAll && sets.every(x => x.reps >= goalOf(x) + (ex.timed ? 5 : 2));
    const ratio = sets.reduce((a, x) => a + x.reps / Math.max(1, goalOf(x)), 0) / sets.length; const auto = sets.some(x => x.ak != null); // Gewicht wurde schon im Training gesenkt
    const failed = ratio < .8 || sets.some(x => x.reps < Math.max(1, p.min - (ex.timed ? 5 : 2)));
    const lastKg = Math.max(...sets.map(x => x.kg || 0));
    const usedKg = sets[sets.length - 1].kg; if (usedKg != null && usedKg !== p.kg && (usedKg || ex.loadProg)) st.kg = usedKg;
    const inc = (ex.eq || []).includes('Langhantel') ? (ex.cat === 'Beine' ? 5 : 2.5) : ex.eq.includes('Gewichtsweste') || ex.loadProg ? 2.5 : 1;
    const step = ex.timed ? 5 : 1; const cap = CAPS[exGoal(e.ex)][ex.timed ? 1 : 0];
    const byLoad = st.kg !== 0 || ex.loadProg || (ex.weighted && st.max >= cap);
    /* Stufenwechsel – gilt jetzt auch für Übungen mit Gewicht */
    const swap = (nx, prog, msg) => { const ni = w.ex.indexOf(it); const ew = editable(w.id); ew.ex[ni] = { ...ew.ex[ni], ex: nx }; S.prog[pkey(w.id, nx)] = { ok: 0, fail: 0, ...prog, ...(knownPresc(nx, w.id) || {}), at: Date.now() }; changes.push(msg); delete S.prog[key]; };
    const startIn = (nx, fromKg) => { const nex = EX[nx] || {}; const ncap = CAPS[exGoal(nx)][nex.timed ? 1 : 0]; const tm = nex.timed;
      const nmax = tm ? (byLoad ? Math.min(ncap, Math.max(7, st.max)) : nx === 'Iron Cross' ? 5 : 10) : Math.max(3, Math.min(Math.round(ncap * .6), byLoad ? st.max : Math.round(st.max / 2)));
      const pinc = loadType(nx) === 'plus' ? Math.max(2.5, inc) : inc; const nkg = !nex.weighted ? 0 : nex.unilateral && !ex.unilateral ? -Math.round((curBW() || 75) * .25 / 2.5) * 2.5 : nex.loadProg ? Math.round(fromKg / 2 / 2.5) * 2.5 : (fromKg > 0 ? Math.max(pinc, Math.round(fromKg / 2 / pinc) * pinc) : pinc);
      return { kg: nkg, max: nmax, min: Math.max(1, nmax - (tm ? 3 : 2)) }; };
    const bw = curBW(); const lt = loadType(e.ex);
    const kgCap = bw ? bw * (lt === 'plus' ? .5 : .4) : (lt === 'plus' ? 35 : 30);
    const floorKg = ex.loadProg ? -(bw ? Math.round(bw * .4) : 30) : 0;
    const good = hitAll && feel !== 'hard';
    if (!good && !(failed && st.fail >= 1) && isStuck(w.id, e, sess, st.rst)) { const o = breakStuck(w, it, st, changes); S.prog[key] = st; if (o) shareProg(w.id, e.ex, o, st, -1, shared); return; }
    if (good) {
      st.ok++; st.fail = 0; const big = crushed || feel === 'easy';
      if (byLoad) {
        const add = big ? inc * 2 : inc;
        if (st.kg + add >= kgCap && variant(e.ex, 1)) { shareProg(w.id, e.ex, old, { kg: st.kg, max: st.max }, 1, shared); const nx = variant(e.ex, 1); swap(nx, startIn(nx, st.kg), { k: 'lv', t: `Neue Stufe: ${e.ex} (${fmtKg(st.kg)} kg geschafft) → ${nx}` }); return; }
        changes.push({ t: `${e.ex}: ${fmtKg(st.kg)} → ${fmtKg(st.kg + add)} kg` }); st.kg += add;
      }
      else {
        const add = big ? step * 2 : step;
        if (st.max + add > cap && variant(e.ex, 1)) { shareProg(w.id, e.ex, old, { kg: st.kg, max: Math.max(st.max, cap) }, 1, shared); const nx = variant(e.ex, 1); swap(nx, startIn(nx, 0), { k: 'lv', t: `Neue Stufe: ${e.ex} → ${nx}` }); return; }
        changes.push({ t: `${e.ex}: ${reps(e.ex, st.max, st.min)} → ${reps(e.ex, st.max + add, st.min + add)}` }); st.max += add; st.min += add;
      }
    } else if (failed || (feel === 'hard' && !hitAll)) {
      st.fail++; st.ok = 0;
      const pv = variant(e.ex, -1);
      // Mit Gewicht: erst Last senken; ist die Untergrenze erreicht oder klappt es dreimal in Folge nicht → leichtere Stufe
      if (pv && (!byLoad ? st.fail >= 2 : (st.fail >= 3 || (st.fail >= 2 && st.kg - inc <= floorKg)))) {
        const pex = EX[pv] || {};
        const prog = pex.weighted ? { kg: Math.max(pex.loadProg ? floorKg : 0, st.kg), max: st.max, min: st.min }
          : { kg: 0, max: byLoad ? Math.max(st.max + 2, Math.round(CAPS[exGoal(pv)][pex.timed ? 1 : 0] * .7)) : st.max + (ex.timed ? 5 : 2), min: 0 };
        if (!pex.weighted) prog.min = Math.max(1, prog.max - (pex.timed ? 5 : 2)); else if (byLoad) prog.min = st.min;
        swap(pv, prog, { k: 'dn', t: `${e.ex} ${st.fail}× zu schwer → zurück zu ${pv}` }); return;
      }
      if (byLoad) { const nk = auto && st.kg < old.kg ? st.kg : Math.max(floorKg, st.kg - (st.fail >= 2 ? inc * 2 : inc)); changes.push({ k: 'dn', t: `${e.ex}: ${fmtKg(auto ? old.kg : st.kg)} → ${fmtKg(nk)} kg` }); st.kg = nk; }
      else if (st.min > step) { changes.push({ k: 'dn', t: `${e.ex}: ${reps(e.ex, st.max, st.min)} → ${reps(e.ex, st.max - step, st.min - step)}` }); st.max -= step; st.min -= step; }
    } else { st.ok = 0; if (auto && st.kg < old.kg) changes.push({ k: 'dn', t: `${e.ex}: ${fmtKg(old.kg)} → ${fmtKg(st.kg)} kg` }); }
    S.prog[key] = st;
    const dir = st.kg !== old.kg ? Math.sign(st.kg - old.kg) : Math.sign(st.max - old.max); if (dir) shareProg(w.id, e.ex, old, st, dir, shared);
  });
  changes.push(...shareRow(shared));
  const hu = sess.ex.filter(e => e.hurt); if (hu.length) changes.push({ k: 'hu', t: `Geschont (${[...new Set(hu.map(e => AREAS[e.hurt]))].join(', ')}): Vorgaben bleiben unverändert` });
  return changes;
}

/* ---------- Einstufung ---------- */
// Pro Übung ein kurzer Testsatz bis kurz vor dem Muskelversagen. Daraus werden Gewicht und Wiederholungen so eingestellt,
// dass die letzte Wiederholung im ersten Satz knapp klappt und jeder weitere Satz etwas weniger verlangt.
const ASSESS_GAP = 30 * 864e5;
const NOTEST = /ARC|Bouldern|Board|Campus|Klettermeter|Aufwärmzirkel|ohne Füße|Dynos|Füße an der Wand|Füße lösen|Fußspaziergang|4x4|Abrahangs|Gewöhnung|gleiten|Fingerschere|Balldrücken|Fingerstrecker|Stretch|Dehnung|CARs|Katze Kuh|Kobra|Roadkill|Klatschen|Balancieren|Liftfahren|Armkreisen|Handgelenk|Gegendruck|Rückenputzen|[Rr]otation|Pronation|Jug Hang|Deadhang|Schulterblatt|Wadenpumpe|Sprunggelenk|Hüftrollen|Aufrollen|Sumo Hocke|Überkreuzen|Turkish Get Up|Bird Dog|Mountain Climbers|Jumping Jacks|Gesprungene|Sprung|Körperdruck/;
// Darunter ist die Übung zu schwer für sinnvolles Training (Wdh. / Sekunden)
const FLOOR = { max: [2, 4], kraft: [4, 8], std: [6, 12], core: [5, 10], mob: [1, 5] };
// Pause zwischen den Tests verschiedener Übungen (kürzer als im Training – es folgt jeweils nur ein Satz)
const AREST = { max: 90, kraft: 75, std: 60, core: 45, mob: 30 };
const WHY = { ctl: 'Kontrolltest', light: 'Mit weniger Gewicht', easy: 'Leichtere Stufe', hard: 'Schwerere Stufe' };
const GAUGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>';
function testMode(n) { const ex = EX[n]; if (!ex || ex.cat === 'Mobility' || NOTEST.test(n)) return null; if (ex.iv) return ex.weighted ? (/7\/53/.test(n) ? 'hold' : 'iv') : null; return ex.timed ? 'hold' : 'reps'; }
const emomEx = n => /jede Minute/.test(n);
const aRest = (n, p) => Math.min(restSec(n, p), AREST[restTier(n, p)] || 90);
function incOf(n) { const ex = EX[n] || {}; const eq = ex.eq || []; if (eq.includes('Kettlebell')) return 4; if (eq.includes('Gewichtsmanschetten')) return .5; if (eq.includes('Langhantel') || eq.includes('Gewichtsweste') || eq.includes('Lift-Block') || ex.loadProg) return 2.5; return 1; }
// Anteil des Körpergewichts, der mitbewegt wird – nötig, um ein anderes Testgewicht richtig umzurechnen
function bwFrac(n) { const t = loadType(n); if (t === 'plus') return /Liegestütz/.test(n) ? .65 : 1; const ex = EX[n] || {}; return ex.cat === 'Beine' && !(ex.eq || []).includes('Langhantel') && /Kniebeug|Split|Ausfallschritt|Step/.test(n) ? .8 : 0; }
// Auf die Gewichtsstufe runden, im Zweifel leichter
const rndKg = (x, inc) => Math.round(Math.floor(x / inc + .25) * inc * 100) / 100;
// Haltekurve nach Rohmert: wie lange lässt sich ein Anteil f der Maximalkraft halten (s) – und umgekehrt
const rohT = f => 60 * (-1.5 + 2.1 / f - .6 / (f * f) + .1 / (f * f * f));
function rohF(t) { if (t <= 6) return 1; let lo = .16, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (rohT(m) > t) lo = m; else hi = m; } return (lo + hi) / 2; }
// Haltezeit bis zum Versagen, auf die die Last ausgelegt wird (Max Hangs: Zielzeit + 2–3 s Reserve)
function holdDesign(n, t) { if (/7\/53/.test(n)) return 10; if (/Lange Max Hangs|Sehnen/.test(n)) return t; if (/Density/.test(n)) return Math.round(t * 1.5); if (MAXRE.test(n)) return t + 3; return Math.round(t * 1.3); }
// Hänge bis zum Versagen (ausgeruht), auf die die Intervall-Last ausgelegt wird
function ivDesign(n, T, sets) { if (/Langzeit/.test(n)) return T * 2; if (/Kurzzeit/.test(n)) return T * 1.3; if (/Intermittent/.test(n)) return T * 1.25; return T * (1 + .08 * (sets - 1)); }
// Intervall-Hänge: Anteil der Maximalkraft, bei dem r Hänge bis zum Versagen gehen (etwa 10 % weniger Last ≈ doppelt so viele Hänge)
const ivPct = r => (80 - 10 * Math.log2(Math.max(.5, r) / 5)) / 100;
// Folgesätze: Verhältnis der Vorlage (z. B. 8–6), aber mindestens ~10 % weniger als im ersten Satz
function minFor(sp, mx) { if (sp.sets <= 1) return mx; let mn = Math.round(mx * Math.min(1, sp.ratio)); const d = Math.max(1, Math.round(mx * .1)); if (mn > mx - d) mn = mx - d; return Math.max(1, mn); }
function startKg(n, it) { const ex = EX[n] || {}; if (!ex.weighted) return 0; if ((EX[it.ex] || {}).weighted && loadType(n) === loadType(it.ex)) return it.kg || 0; return /mit Gewicht/.test(n) ? Math.max(2.5, rndKg((curBW() || 75) * .1, 2.5)) : 0; }
// Testvorgabe für die Übung des Workouts (n leer) oder für eine andere Stufe n
function aSpec(it, n) {
  n = n || it.ex; const own = n === it.ex; const ex = EX[n] || {}; const tm = !!ex.timed; const g = exGoal(n); const cap = CAPS[g][tm ? 1 : 0]; const fl = FLOOR[g][tm ? 1 : 0];
  const ratio = Math.min(1, it.min / Math.max(1, it.max));
  let T = it.max; if (!own) { T = tm === !!(EX[it.ex] || {}).timed ? Math.min(it.max, cap) : Math.round(cap * .6); T = Math.max(T, fl + 1); }
  return { n, own, mode: testMode(n), T, min: own ? it.min : Math.max(1, Math.round(T * ratio)), sets: it.sets, ratio, kg: own ? (it.kg || 0) : startKg(n, it), cap: Math.max(cap, own ? it.max : 0), fl };
}
// Obergrenze der Stoppuhr bzw. der Intervall-Wdh. im Test
const tcap = sp => sp.mode === 'hold' ? Math.max(sp.T * 3, sp.T + 30) : sp.mode === 'iv' ? Math.min(30, Math.max(Math.ceil(ivDesign(sp.n, sp.T, sp.sets) * 2), sp.T + 6)) : 0;
// Richtwert für den Test: bisherige Vorgabe bzw. die Zeit/Hängezahl, auf die die Last ausgelegt ist
function aRef(c, n, sets) { const ex = EX[n] || {}; if (emomEx(n)) return Math.round(c.t / .4); if (c.mode === 'hold' && ex.weighted && (ex.loadProg || c.kg)) return holdDesign(n, c.t); if (c.mode === 'iv') return Math.round(ivDesign(n, c.t, sets)); return c.t; }
function aDur(items, qd) {
  let s = 0;
  qd.forEach((c, i) => {
    const it = items[c.ei]; const n = c.ex || it.ex; const ex = EX[n] || {};
    s += c.wu ? 40 : c.mode === 'hold' ? 15 + aRef(c, n, it.sets) * 1.2 : c.mode === 'iv' ? 15 + (ex.iv.on + ex.iv.off) * aRef(c, n, it.sets) : 15 + c.t * 3.5;
    const nx = qd[i + 1]; if (!nx) return;
    s += c.side === 'L' && nx.side === 'R' && nx.ei === c.ei ? 20 : c.wu ? 60 : aRest(it.ex, it);
  });
  return s;
}
function assessPlan(w) {
  const items = w.ex.map(it => presc(w.id, it)); const tests = [], skip = [];
  items.forEach((it, ei) => (testMode(it.ex) && !painFor(it.ex) ? tests : skip).push(ei));
  const qd = []; const fams = new Set(); let id = 0;
  const add = (o, name) => (SIDES(name) ? ['L', 'R'] : [null]).forEach(side => qd.push({ ...o, id: ++id, ...(side ? { side } : {}) }));
  tests.forEach(ei => {
    const it = items[ei]; const ex = EX[it.ex] || { eq: [] }; const fam = it.ex.split(' ').slice(0, 2).join(' '); const sp = aSpec(it);
    // Aufwärmen wie im Training, aber knapper: Langhantel 2 Sätze, sonst Vorübung vor der ersten Maximalkraft-Übung einer Familie
    if ((ex.eq || []).includes('Langhantel') && it.kg >= 30) [[8, Math.max(20, rndKg(it.kg * .5, 2.5))], [3, rndKg(it.kg * .75, 2.5)]].forEach(([r, k]) => qd.push({ ei, wu: true, t: r, kg: k, id: ++id }));
    else if (restTier(it.ex, it) === 'max' && !fams.has(fam)) { const pv = preSet(it); if (pv) add({ ei, ...pv.o }, pv.n); }
    fams.add(fam);
    add({ ei, test: true, mode: sp.mode, t: sp.T, kg: sp.kg, cap: tcap(sp), k: 0 }, it.ex);
  });
  const warm = buildWarmup(w); const wOn = !!(S.settings.warmup && !w.noWarmup);
  return { items, qd, tests, skip, warm, wOn, seq: id, n: tests.length, min: Math.max(3, Math.round(aDur(items, qd) / 60)), wmin: Math.round(warm.reduce((a, x) => a + x.s + 10, 0) / 60),
    auto: tests.length > 0 && tests.length >= items.length * .4 && !ATHL.test(w.id) };
}
function lastDone(wid) { let t = 0; S.sessions.forEach(s => { if (s.wid === wid && s.date > t) t = s.date; }); return t; }
// Einstufung anbieten: Workout zum ersten Mal oder seit über 4 Wochen nicht mehr gemacht
function needsAssess(wid) {
  if (S.settings.assess === false) return null; const w = getW(wid); if (!w || !w.ex.length) return null;
  const a = assessPlan(w); if (!a.auto) return null;
  // Alle Übungen in den letzten 4 Wochen schon in anderen Workouts eingestellt → kein Test nötig
  if (a.tests.every(ei => { const p = S.prog[pkey(wid, a.items[ei].ex)]; return p && Math.max(p.cal || 0, p.syn || 0) > Date.now() - ASSESS_GAP; })) return null;
  const t = lastDone(wid); if (!t) return { a, first: true };
  return Date.now() - t > ASSESS_GAP ? { a, weeks: Math.floor((Date.now() - t) / (7 * 864e5)) } : null;
}
function startAssess(wid) {
  const w = getW(wid); const a = assessPlan(w); if (!a.n) return toast('In diesem Workout gibt es nichts zu testen');
  P = { wid, name: w.name, pose: w.pose, items: a.items, qd: a.qd, qi: 0, log: a.items.map(it => ({ ex: it.ex, sets: [] })), start: Date.now(), bw: curBW(),
    warm: a.warm, phase: 'intro', wi: 0, wp: 'start', tEnd: 0, tot: 0, val: null, confirmed: false, assess: true, cal: {}, tests: a.tests, skip: a.skip, seq: a.seq, amin: a.min, wmin: a.wmin, noWarm: !a.wOn };
  savePlayer(); lockWake(); stack.push({ t: 'player' }); history.pushState({}, ''); render();
}
// Versuche einer Übung (beide Seiten zusammengefasst: die schwächere zählt)
function aAttempts(ei) {
  const at = [];
  P.log[ei].sets.forEach(x => { if (!x.test) return; let a = at.find(y => y.k === x.k); if (!a) at.push(a = { k: x.k, ex: x.ex || P.items[ei].ex, why: x.why, kg: x.kg || 0, R: x.reps || 0 }); else if ((x.reps || 0) < a.R) { a.R = x.reps || 0; a.kg = x.kg || 0; } });
  return at.sort((a, b) => a.k - b.k);
}
// Testergebnis → neue Vorgabe. q: ok | low (zu schwer) | high (zu leicht) | none (kein Ergebnis); next: Folgetest
function calib(it, a) {
  const n = a.ex; const sp = aSpec(it, n); const ex = EX[n] || {}; const R = Math.max(0, a.R || 0); const kg0 = a.kg || 0;
  const out = { ex: n, R, kg0, mode: sp.mode };
  if (emomEx(n)) { const m = Math.max(1, Math.round(R * .4)); return { ...out, kg: 0, max: m, min: m, q: R ? 'ok' : 'none' }; }
  const byLoad = sp.mode === 'reps' ? ex.cat !== 'Core' && (kg0 !== 0 || !!ex.loadProg || /mit Gewicht/.test(n)) : !!ex.weighted && (kg0 !== 0 || !!ex.loadProg);
  if (!byLoad) {
    // Körpergewicht: erster Satz knapp unter dem Testergebnis, Folgesätze etwas weniger
    const m = sp.mode === 'hold' ? (R < 8 ? R : Math.round(R * .9)) : R <= 8 ? R : R <= 20 ? R - 1 : Math.round(R * .95);
    const mx = Math.max(1, m);
    return { ...out, kg: kg0, max: mx, min: minFor(sp, mx), q: m < 1 ? 'none' : m < sp.fl ? 'low' : m > sp.cap ? 'high' : 'ok' };
  }
  // Mit Last: Wiederholungen bleiben, das Gewicht wird so gewählt, dass Satz 1 gerade aufgeht
  const bw = P.bw || curBW() || 75; const inc = incOf(n); const base = bwFrac(n) * bw; const tot = base + kg0;
  const minKg = ex.loadProg && loadType(n) === 'plus' ? -rndKg(bw * .6, inc) : base ? 0 : inc;
  const lighter = () => { const nk = Math.max(minKg, rndKg(tot * .8 - base, inc)); return { ...out, kg: kg0, max: sp.T, min: sp.min, q: 'none', next: nk < kg0 ? { kg: nk, why: 'light' } : null }; };
  let f, far, free = false;
  if (sp.mode === 'reps') { if (R < 1) return lighter(); f = (1 + R / 30) / (1 + sp.T / 30); far = R > Math.max(2 * sp.T, sp.T + 8) || R < Math.max(2, sp.T / 2); }
  else if (sp.mode === 'hold') {
    if (R < 2) return lighter(); const Td = holdDesign(n, sp.T); f = rohF(Td) / rohF(R); far = R >= tcap(sp) || R > 2.5 * Td || R < Td / 2;
    if (f > 1) f = Math.pow(f, .75); // Finger und Sehnen: Steigerungen vorsichtig, den Rest erledigt die Progression
  } else {
    if (R < 1) return lighter(); const Rd = ivDesign(n, sp.T, sp.sets);
    // Ausdauer-Protokolle mit fester Intensität (Langzeit 30–40 %, Kurzzeit 70–80 % der Maximalkraft)
    const tgt = /Langzeit/.test(n) ? .35 : /Kurzzeit/.test(n) ? .75 : ivPct(Rd); free = /Langzeit/.test(n);
    f = tgt / ivPct(R); far = R >= tcap(sp) || (!/Langzeit|Kurzzeit/.test(n) && (R > 2 * Rd || R < Rd / 2));
  }
  const fc = free ? f : Math.min(1.4, Math.max(.6, f)); if (fc !== f) far = true;
  let kg = rndKg(tot * fc - base, inc);
  if (sp.mode === 'reps' && kg < 0 && base && !ex.loadProg) {
    // Selbst ohne Zusatzgewicht kaum machbar → wie eine Körpergewichtsübung einstufen
    const Rbw = Math.max(0, Math.floor(30 * (tot * (1 + R / 30) / base - 1))); const mx = Math.min(sp.T, Math.max(1, Rbw <= 8 ? Rbw : Rbw - 1));
    return { ...out, kg: 0, max: mx, min: minFor(sp, mx), q: Rbw < sp.fl ? 'low' : 'ok' };
  }
  kg = Math.max(minKg, kg);
  const mn = sp.mode === 'reps' && sp.min >= sp.T ? minFor({ ...sp, ratio: 1 }, sp.T) : sp.min;
  return { ...out, kg, max: sp.T, min: mn, q: 'ok', next: far && Math.abs(kg - kg0) >= inc ? { kg, why: 'ctl' } : null };
}
function okVar(v, ei) { const ex = EX[v]; if (!v || !ex || !testMode(v) || P.items.some((x, j) => j !== ei && x.ex === v)) return false; const own = (EX[P.items[ei].ex] || {}).eq || []; return (ex.eq || []).every(e => S.equipment.includes(e) || own.includes(e)); }
// Ergebnis der Übung festlegen (P.cal) und ggf. einen Folgetest vorschlagen (max. 3 Versuche)
function assessEval(ei, allowNext) {
  const it = P.items[ei]; const at = aAttempts(ei); if (!at.length) { delete P.cal[ei]; return null; }
  const res = at.map(a => ({ ...calib(it, a), why: a.why, k: a.k })); const last = res[res.length - 1];
  let fin = last;
  // Schwerere Stufe zu schwer oder kein Ergebnis → der Versuch davor gilt
  if (last.q === 'none' || (last.q === 'low' && last.why === 'hard')) { const pv = res.slice(0, -1).reverse().find(r => r.q !== 'none'); if (pv) fin = pv; }
  P.cal[ei] = fin;
  if (!allowNext || at.length >= 3) return null;
  if (last.next) return last.next;
  const moved = at.some(x => x.why === 'easy') ? -1 : at.some(x => x.why === 'hard') ? 1 : 0;
  const dir = last.q === 'low' || last.q === 'none' ? -1 : last.q === 'high' ? 1 : 0;
  if (!dir || moved === -dir) return null;
  const v = variant(last.ex, dir);
  return okVar(v, ei) ? { n: v, why: dir < 0 ? 'easy' : 'hard' } : null;
}
function assessStep(c) {
  const nx = P.qd[P.qi + 1]; if (c.side === 'L' && nx && nx.ei === c.ei && nx.test && nx.k === c.k && nx.side === 'R') return;
  const f = assessEval(c.ei, true); if (!f) return;
  const it = P.items[c.ei]; const sp = aSpec(it, f.n || c.ex || it.ex);
  const o = { ei: c.ei, test: true, mode: sp.mode, t: sp.T, kg: f.kg != null ? f.kg : sp.kg, cap: tcap(sp), k: c.k + 1, why: f.why, from: c.id, ...(sp.own ? {} : { ex: sp.n }) };
  P.qd.splice(P.qi + 1, 0, ...(SIDES(sp.n) ? ['L', 'R'] : [null]).map(side => ({ ...o, id: ++P.seq, ...(side ? { side } : {}) })));
  // Vor einem erneuten Test derselben Übung die volle Pause
  const rem = Math.round(((P.setEnd || Date.now()) + restSec(it.ex, it) * 1000 - Date.now()) / 1000); if (rem > 2) setTimer(rem);
}
// Eintrag zurückgenommen: daraus entstandene Folgetests entfernen und neu bewerten
function aUndo(c) {
  const drop = new Set([c.id]); let more = true;
  while (more) { more = false; P.qd.forEach(x => { if (x.from != null && drop.has(x.from) && !drop.has(x.id)) { drop.add(x.id); more = true; } }); }
  drop.delete(c.id); P.qd = P.qd.filter((x, i) => i <= P.qi || !drop.has(x.id));
  assessEval(c.ei, false);
}
const aFmt = (it, n, max, min, kg) => `${it.sets} × ${reps(n, max, min)}${kg ? ' · ' + fmtKg(kg) + ' kg' : ''}`;
const aUnit = m => m === 'hold' ? ' s' : m === 'iv' ? ' Hänge' : ' Wdh.';
function assessIntro(hd) {
  const rows = P.tests.map((ei, i) => { const it = P.items[ei]; const n = it.ex; const ex = EX[n] || { name: n, eq: [] }; const m = testMode(n);
    const lbl = emomEx(n) ? 'Max. Wdh. am Stück' : m === 'hold' ? (ex.weighted ? 'Max. Haltezeit mit Last' : 'Max. Haltezeit') : m === 'iv' ? 'Hänge bis zum Versagen' : 'Max. Wdh.';
    return `<div class="ex"><span class="no">${i + 1}</span><div class="th">${exArt(ex)}</div><div class="bd"><b>${esc(n)}</b><div class="chips"><span class="chip bw">${lbl}</span>${SIDES(n) ? '<span class="chip">je Seite</span>' : ''}${it.kg ? `<span class="chip">${fmtKg(it.kg)} kg</span>` : ''}</div></div></div>`; }).join('');
  const needBW = !P.bw && P.tests.some(ei => { const n = P.items[ei].ex; return (EX[n] || {}).weighted && bwFrac(n) > 0; });
  return `${hd('Einstufung')}<div class="scroll" style="padding-bottom:0"><div class="pad" style="margin-top:6px"><h1 class="h2">Einstufung: ${esc(P.name)}</h1><p class="muted small" style="margin:6px 0 12px">${P.tests.length} ${P.tests.length === 1 ? 'Test' : 'Tests'} · ca. ${P.amin} min${P.noWarm ? '' : ` + ca. ${P.wmin} min Aufwärmen`}</p>
  <div class="card" style="margin:0 0 12px"><b>So funktioniert's</b><p class="small" style="margin:6px 0 0;line-height:1.45">Pro Übung ein Testsatz: so viele saubere Wiederholungen bzw. so lange halten wie möglich. Daraus stellt die App Gewicht und Wiederholungen so ein, dass die letzte Wiederholung im ersten Satz knapp klappt und jeder weitere Satz etwas weniger verlangt. Ist eine Übung deutlich zu leicht oder zu schwer, folgt ein kurzer Test mit der passenden Stufe.</p></div>
  ${needBW ? `<div class="card" style="margin:0 0 12px"><b>Körpergewicht fehlt</b><p class="small muted" style="margin:4px 0 10px">Wird für die Umrechnung bei Übungen mit Zusatzgewicht gebraucht.</p><button class="btn sm" onclick="A.addBW()">Jetzt eintragen</button></div>` : ''}</div>
  ${rows}${P.skip.length ? `<p class="small muted pad" style="margin-top:10px">Ohne Test (bleiben wie bisher): ${P.skip.map(ei => esc(P.items[ei].ex)).join(', ')}</p>` : ''}</div>
  <div class="footer">${P.noWarm ? `<button class="btn" onclick="A.pGo()">Ersten Test starten</button>` : `<button class="btn" onclick="A.pWarm()">Aufwärmen starten</button><button class="btn ghost" style="margin-top:4px" onclick="A.pSkipWarm()">Schon aufgewärmt – direkt testen</button>`}</div>`;
}
function assessFinish() {
  const rows = P.tests.map(ei => {
    const it = P.items[ei]; const r = P.cal[ei]; const old = aFmt(it, it.ex, it.max, it.min, it.kg);
    if (!r) return `<div class="arow"><b>${esc(it.ex)}</b><div class="small muted">Nicht getestet – bleibt bei ${old}</div></div>`;
    const at = aAttempts(ei); const test = `<div class="small">${at.length > 1 ? 'Tests' : 'Test'}: ${at.map(a => `${a.R}${aUnit(testMode(a.ex))}${a.kg ? ' mit ' + fmtKg(a.kg) + ' kg' : ''}${a.ex !== r.ex ? ` (${esc(a.ex)})` : ''}`).join(' → ')}</div>`;
    if (r.q === 'none') return `<div class="arow"><b>${esc(it.ex)}</b>${test}<div class="small" style="color:var(--bad)">Noch zu schwer – die Vorgabe bleibt. Unter „Anpassen“ kannst du eine leichtere Variante wählen.</div></div>`;
    const sw = r.ex !== it.ex; const now = aFmt(it, r.ex, r.max, r.min, r.kg);
    return `<div class="arow"><b>${esc(r.ex)}</b>${sw ? `<div class="small muted">${WHY[r.why] || 'Andere Stufe'} statt ${esc(it.ex)}</div>` : ''}${test}<div class="small">${sw ? '' : now === old ? '<span class="muted">passt: </span>' : `<span class="muted">${old} → </span>`}<span class="nv">${now}</span></div></div>`;
  }).join('');
  const any = Object.values(P.cal).some(r => r && r.q !== 'none');
  return `<div class="scroll" style="padding-top:calc(var(--st) + 40px)"><div class="body"><div class="done-ic">${I.ok}</div><h1 class="h2" style="margin:14px 0 4px">Einstufung fertig</h1><p class="muted">${esc(P.name)}</p></div>
  <div class="card" style="margin-top:12px">${rows}</div>
  ${P.skip.length ? `<p class="small muted pad">Ohne Test (bleiben wie bisher): ${P.skip.map(ei => esc(P.items[ei].ex)).join(', ')}</p>` : ''}
  <p class="small muted pad">Satz 1 ist so gewählt, dass die letzte Wiederholung knapp klappt – jeder weitere Satz verlangt etwas weniger.</p></div>
  <div class="footer">${any ? `<button class="btn" onclick="A.aApply()">Übernehmen</button><button class="btn ghost" style="margin-top:4px" onclick="A.aKeep()">Nicht übernehmen</button>` : `<button class="btn" onclick="A.pClose()">Schließen</button>`}</div>`;
}
function applyAssess() {
  const w = getW(P.wid); const ch = []; if (!w) return ch;
  Object.keys(P.cal).forEach(k => {
    const ei = +k; const r = P.cal[ei]; const it = P.items[ei]; if (!r || r.q === 'none' || !it) return;
    const old = it.ex;
    if (r.ex !== old) { const ew = editable(w.id); const i = ew.ex[ei] && ew.ex[ei].ex === old ? ei : ew.ex.findIndex(x => x.ex === old); if (i < 0) return; ew.ex[i] = { ...ew.ex[i], ex: r.ex }; delete S.prog[pkey(w.id, old)]; }
    S.prog[pkey(w.id, r.ex)] = { kg: r.kg || 0, max: r.max, min: r.min, ok: 0, fail: 0, cal: Date.now(), rst: Date.now(), at: Date.now() };
    const was = aFmt(it, old, it.max, it.min, it.kg), now = aFmt(it, r.ex, r.max, r.min, r.kg);
    if (r.ex !== old) { const c = chainOf(old) || []; ch.push({ k: c.indexOf(r.ex) > c.indexOf(old) ? 'lv' : 'dn', t: `${old} → ${r.ex}: ${now}` }); }
    else if (was === now) ch.push({ k: 'eq', t: `${old}: passt (${now})` });
    else ch.push({ k: (r.kg || 0) > (it.kg || 0) || ((r.kg || 0) === (it.kg || 0) && r.max > it.max) ? '' : 'dn', t: `${old}: ${was} → ${now}` });
  });
  // Dieselben Testergebnisse für andere Workouts mit diesen Übungen nutzen
  const shared = {};
  P.tests.forEach(ei => { const by = {}; aAttempts(ei).forEach(a => { by[a.ex] = a; }); Object.values(by).forEach(a => otherItems(P.wid, a.ex).forEach(({ v, it }) => {
    const p = presc(v.id, it); const r = calib(p, a); if (r.q === 'none') return; const sp = aSpec(p);
    if (r.q === 'high' && variant(a.ex, 1)) { r.max = Math.min(r.max, sp.cap); r.min = minFor(sp, r.max); }
    S.prog[pkey(v.id, a.ex)] = { kg: r.kg || 0, max: r.max, min: r.min, ok: 0, fail: 0, cal: Date.now(), rst: Date.now(), at: Date.now() };
    if (usedW(v.id) && ((r.kg || 0) !== (p.kg || 0) || r.max !== p.max || r.min !== p.min)) (shared[v.name] = shared[v.name] || []).push(a.ex);
  })); });
  ch.push(...shareRow(shared));
  save(); return ch;
}
function persistAssess(ch) {
  const ex = [];
  P.log.forEach(e => {
    const own = e.sets.filter(x => !(x.test && x.ex)); if (own.length) ex.push({ ex: e.ex, sets: own });
    // Tests einer anderen Stufe als eigene Übung speichern (Verlauf und Bestleistungen stimmen dann)
    e.sets.filter(x => x.test && x.ex).forEach(x => { const { ex: v, ...s } = x; let g = ex.find(y => y.ex === v && y.v); if (!g) ex.push(g = { ex: v, sets: [], v: 1 }); g.sets.push(s); });
  });
  ex.forEach(e => delete e.v);
  S.sessions.push({ id: uidg(), date: P.start, wid: P.wid, name: 'Einstufung · ' + P.name, dur: Math.round((Date.now() - P.start) / 1000), bw: P.bw || curBW() || null, ex, feel: null, partial: false, assess: true, changes: ch });
  save();
}
function afterSave() {
  P.backupNote = '';
  if (S.settings.autoShare) { if (shareBackup(true)) P.backupNote = 'Backup-Datei wurde zum Sichern angeboten. '; }
  if (S.sync.token) { P.backupNote += 'GitHub-Sicherung läuft. '; syncUp(false).then(ok => { if (ok) toast('Automatisch in GitHub gesichert'); }); }
}
// Testsätze, die in einer anderen Einheit gemessen wurden (7/53 als Dauerhang in Sekunden), nicht in Verlauf/Bestleistung mischen
const histSet = (n, x) => !x.wu && x.reps != null && !(x.mode === 'hold' && !(EX[n] || {}).timed);

/* ---------- Folgesätze live anpassen ---------- */
// Nach jedem Satz zählt, was wirklich ging: Die nächsten Ziele werden daraus neu berechnet (Abstufung der Vorlage, mind. ~10 % weniger),
// damit die letzte Wiederholung wieder knapp klappt. Bricht die Leistung mit Last ein, sinkt das Gewicht statt der Wiederholungen.
const goalOf = x => x.t0 ?? x.t;
const loadF = (mode, r) => mode === 'hold' ? rohF(r) : mode === 'iv' ? ivPct(r) : 1 / (1 + r / 30); // Anteil der Maximalkraft bei r Wdh./s/Hängen
function minLoad(n, bw) { const ex = EX[n] || {}; return ex.loadProg && loadType(n) === 'plus' ? -rndKg(bw * .6, incOf(n)) : 0; }
function dropKg(n, kg, R, T) {
  const ex = EX[n] || {}; if (!ex.weighted || !(kg || ex.loadProg) || R >= T * .7) return null;
  const bw = P.bw || curBW() || 75; const inc = incOf(n); const base = bwFrac(n) * bw; const lo = Math.max(minLoad(n, bw), base ? -Infinity : inc);
  const m = testMode(n) || 'reps'; const f = Math.max(.7, R < 1 ? .7 : loadF(m, T) / loadF(m, R));
  const nk = Math.max(lo, Math.min(kg - inc, rndKg((base + kg) * f - base, inc)));
  return nk < kg ? nk : null;
}
function liveAdapt(ei) {
  const it = P.items[ei]; const n = it.ex; if (P.assess || S.settings.live === false || it.max >= 600) return; const em = emomEx(n); if (!em && !testMode(n)) return;
  const work = P.qd.map((x, i) => ({ x, i })).filter(o => o.x.ei === ei && !o.x.wu && !o.x.test); const t0 = []; work.forEach(({ x }) => { t0[x.si] = goalOf(x); });
  const T = t0.slice(); const logs = P.log[ei].sets.filter(z => !z.wu); const sides = SIDES(n) ? 2 : 1; let last = -1, nk = null;
  for (let s = 0; s < t0.length; s++) {
    const L = logs.filter(z => z.si === s); if (L.length < sides) break;
    const R = Math.min(...L.map(z => z.reps || 0)); last = s; nk = null;
    if (R === T[s]) continue;
    if (em) { if (R < T[s]) for (let k = s + 1; k < T.length; k++) T[k] = Math.max(1, R); continue; }
    nk = R < T[s] ? dropKg(n, Math.min(...L.map(z => z.kg || 0)), R, T[s]) : null;
    if (nk != null) { for (let k = s + 1; k < T.length; k++) T[k] = t0[k]; continue; }
    let prev = R - Math.max(1, Math.round(R * .1));
    for (let k = s + 1; k < T.length; k++) { let v = Math.min(prev, Math.round(R * t0[k] / t0[s])); if (R > T[s]) v = Math.max(v, t0[k]); T[k] = prev = Math.max(1, v); }
  }
  work.forEach(({ x, i }) => {
    if (i < P.qi || x.si <= last) return;
    x.t0 = t0[x.si]; x.t = T[x.si];
    if (x.ak != null && x.ak > last) { x.kg = x.kgPrev; delete x.ak; delete x.kgPrev; }
    if (nk != null && x.ak !== last) { x.kgPrev = x.kg; x.kg = nk; x.ak = last; }
  });
}
const uShort = n => (EX[n] || {}).iv ? ' Hänge' : (EX[n] || {}).timed ? ' s' : ' Wdh.';
// Hinweis in der Pause: was sich am nächsten Satz geändert hat
function liveNote(c) {
  const nx = P.qd.slice(P.qi + 1).find(x => x.ei === c.ei && !x.wu && x.si > c.si); if (!nx || c.wu || c.test) return '';
  const n = P.items[c.ei].ex; const kg = nx.ak === c.si; if (!kg && nx.t === goalOf(nx)) return '';
  return `<p class="live">Nächster Satz angepasst: ${kg ? `${fmtKg(nx.kgPrev)} → <b>${fmtKg(nx.kg)} kg</b>, Ziel ${nx.t}${uShort(n)}` : `${goalOf(nx)} → <b>${nx.t}${uShort(n)}</b>`}</p>`;
}

/* ---------- Fortschritt gilt für die Übung, nicht nur für ein Workout ---------- */
const usedW = id => S.mine.includes(id) || Object.values(S.plan).some(l => (l || []).includes(id)) || S.sessions.some(s => s.wid === id);
function otherItems(wid, n) { return allW().filter(v => v && v.id !== wid).map(v => ({ v, it: v.ex.find(x => x.ex === n) })).filter(o => o.it); }
const rawMax = (wid, n) => { const t = tpl(wid); const i = t && t.ex.find(x => x.ex === n); return i ? i.max : 0; };
// Last auf eine andere Wiederholungszahl umrechnen
function convKg(n, kg, Ta, Tb) { if (Ta === Tb) return kg; const bw = curBW() || 75; const base = bwFrac(n) * bw; const m = testMode(n) || ((EX[n] || {}).timed ? 'hold' : 'reps'); return Math.max(minLoad(n, bw), rndKg((base + kg) * loadF(m, Tb) / loadF(m, Ta) - base, incOf(n))); }
// Bereits gelernte Vorgabe derselben Übung aus einem anderen Workout (zuletzt geändert)
function knownPresc(n, not) { let best = null; otherItems(not, n).forEach(({ v, it }) => { const p = S.prog[pkey(v.id, n)]; if (p && (!best || (p.at || 0) > (best.at || 0))) best = { kg: p.kg, max: p.max, min: p.min, at: p.at }; }); return best; }
function shareProg(wid, n, old, st, dir, out) {
  const ex = EX[n] || {}; const loaded = !!(old.kg || st.kg || ex.loadProg) && !!ex.weighted; const ra = rawMax(wid, n);
  otherItems(wid, n).forEach(({ v, it }) => {
    const key = pkey(v.id, n); const p = presc(v.id, it); let kg = p.kg || 0, mx = p.max, mn = p.min;
    if (loaded) { const k = convKg(n, st.kg, st.max, p.max); if (dir > 0) kg = Math.max(kg, k); else if (kg > k) kg = Math.max(k, kg - Math.max(incOf(n), old.kg - st.kg)); }
    else {
      let m = mx;
      if (dir > 0) { if (mx < st.max) { const rb = rawMax(v.id, n); m = Math.min(st.max, Math.max(mx + Math.max(1, st.max - old.max), ra && rb ? Math.round(st.max * Math.min(1, rb / ra)) : st.max)); } }
      else if (mx > st.max) m = Math.max(st.max, mx - Math.max(1, old.max - st.max));
      mn = Math.max(1, mn + m - mx); mx = m;
    }
    if (kg === (p.kg || 0) && mx === p.max) { if (S.prog[key]) S.prog[key].syn = Date.now(); return; }
    S.prog[key] = { ok: 0, fail: 0, ...(S.prog[key] || {}), kg, max: mx, min: mn, syn: Date.now(), at: Date.now() };
    if (usedW(v.id)) (out[v.name] = out[v.name] || []).push(n);
  });
}
const shareRow = out => { const l = Object.entries(out); return l.length ? [{ k: 'sh', t: 'Auch angepasst: ' + l.map(([w, ns]) => `${w} (${[...new Set(ns)].join(', ')})`).join(' · ') }] : []; };

/* ---------- Stillstand erkennen ---------- */
// Vergleichswert einer Einheit: mit Last geschätzte Maximalkraft, sonst Wdh./s – Mittel über alle Sätze
function exScore(n, sets, bw) {
  const m = testMode(n); const ws = sets.filter(x => !x.wu && !x.test && x.reps != null); if (!m || !ws.length) return null;
  const ex = EX[n]; const loaded = !!ex.weighted && (!!ex.loadProg || ws.some(x => x.kg)); const base = bwFrac(n) * (bw || curBW() || 75);
  return { loaded, v: ws.reduce((a, x) => a + (loaded ? (base + (x.kg || 0)) / (x.reps ? loadF(m, x.reps) : 1.2) : x.reps), 0) / ws.length };
}
const PLAT_N = 3;
// 3 Einheiten in Folge ohne neuen Bestwert (nur dieses Workout, ohne Test-, Abbruch- und Schon-Einheiten; lange Pausen beginnen neu)
function isStuck(wid, e, sess, since) {
  const all = S.sessions.filter(s => s.wid === wid && !s.assess && !s.partial && s.date > sess.date - 150 * 864e5 && s.date < sess.date).concat(sess).sort((a, b) => a.date - b.date);
  let L = []; all.forEach(s => { const y = s.ex.find(x => x.ex === e.ex); if (!y || y.hurt) return; const r = exScore(e.ex, y.sets, s.bw); if (!r) return; if (L.length && (s.date - L[L.length - 1].d > 28 * 864e5 || r.loaded !== L[L.length - 1].loaded)) L = []; L.push({ ...r, d: s.date }); });
  if (L.length <= PLAT_N || L.filter(x => x.d > (since || 0)).length <= PLAT_N) return false;
  return Math.max(...L.slice(-PLAT_N).map(x => x.v)) <= Math.max(...L.slice(0, -PLAT_N).map(x => x.v)) * 1.005;
}
// 1. Mal: ~10 % zurück und neu aufbauen · erneut: neuer Reiz (anderer Wdh.-Bereich bzw. ein Satz mehr)
function breakStuck(w, it, st, changes) {
  const n = it.ex; const ex = EX[n]; const u = ex.timed; const bw = curBW() || 75; const inc = incOf(n); const base = bwFrac(n) * bw; const loaded = !!ex.weighted && (st.kg !== 0 || !!ex.loadProg);
  const stage = st.stg && Date.now() - (st.rst || 0) < 84 * 864e5 ? st.stg + 1 : 1; const old = { ...st }; const txt = () => `${it2().sets} × ${reps(n, st.max, st.min)}${st.kg ? ' · ' + fmtKg(st.kg) + ' kg' : ''}`; const it2 = () => getW(w.id).ex.find(x => x.ex === n) || it;
  const was = txt(); let how; const maxSets = u || ex.iv ? 6 : 5;
  if (stage > 1 && loaded && testMode(n) === 'reps') {
    const T2 = st.max >= 6 ? Math.max(3, st.max - 3) : st.max + 4; const gap = st.max - st.min;
    st.kg = Math.max(minLoad(n, bw), base ? 0 : inc, convKg(n, st.kg, st.max, T2)); st.max = T2; st.min = Math.max(1, T2 - gap); how = T2 < old.max ? 'neuer Reiz: schwerer mit weniger Wdh.' : 'neuer Reiz: leichter mit mehr Wdh.';
  } else if (stage > 1 && it2().sets < maxSets) {
    const ew = editable(w.id); const i = ew.ex.findIndex(x => x.ex === n); ew.ex[i] = { ...ew.ex[i], sets: ew.ex[i].sets + 1 };
    if (!loaded) { const d = Math.max(1, Math.round(st.max * .1)); st.max = Math.max(1, st.max - d); st.min = Math.max(1, st.min - d); } how = 'neuer Reiz: ein Satz mehr';
  } else {
    const nk = loaded ? Math.max(ex.loadProg ? minLoad(n, bw) : inc, Math.min(st.kg - inc, rndKg((base + st.kg) * .9 - base, inc))) : null;
    if (nk != null && nk < st.kg) st.kg = nk; else { const d = Math.max(u ? 2 : 1, Math.round(st.max * .15)); st.max = Math.max(1, st.max - d); st.min = Math.max(1, st.min - d); }
    how = 'etwas zurück und neu aufbauen';
  }
  st.rst = Date.now(); st.stg = stage; st.ok = 0; st.fail = 0;
  changes.push({ k: 'st', t: `${n}: ${PLAT_N} Einheiten ohne Fortschritt – ${how}: ${was} → ${txt()}` });
  return stage === 1 || how.startsWith('etwas') ? old : null;
}

/* ---------- Beschwerden (Schmerz melden) ---------- */
const AREAS = { finger: 'Finger', wrist: 'Handgelenk', elbow: 'Ellbogen', shoulder: 'Schulter', back: 'Unterer Rücken', hip: 'Hüfte', knee: 'Knie', foot: 'Fuß & Wade' };
const SEVS = { 1: ['Leicht', 'zwickt etwas'], 2: ['Deutlich', 'stört beim Training'], 3: ['Stark', 'auch im Alltag spürbar'] };
const PREV = /Reverse Wrist|Pronation|Fingerstrecker|Fingerschere|Balldrücken|Fingergleiten|Sehnengleiten|Armkreis|Klatschen|Handgelenk(neigen|kippen)|Unterarmstrecker|Kettlebell Balancieren/;
const STR = {
  finger: [/Finger Curls|Zweifinger|Drei-Finger|Plattenzange|Kugeln|Liftfahren/, /Klimmz|Rudern|Häng|[Hh]ang|Toes to Bar|Bar Muscle|Kreuzheben|Carry|Scheibenwischer|False Grip|Blockieren|Frenchies|Affe|Aufzüge|Commando/],
  wrist: [/Handstand|Planche|Handgelenk|Frosch$|Frosch zu|Ellbogenhebel|Hase|Wall Walks|False Grip|Table Rocks|Frontrack|Clean|Straddle Ups|Krabbe|Elbow Press|Dragon Press|Pike (Lieg|Schulter)|Wiener|Anristen|Tisch$|Muscle Up|Transition/, /Liegestütz|Stütz|stütz|L-Sitz|Dips|Schulter Tippen|V-Sitz|Vierfüßler|Curls|Bankdrücken|Floor Press|Skull|Mountain|auf der Hand|Reverse Wrist|Pronation|Brücke|Bridge|Crimp|Block Lift|Raupe|Turkish|Drücken|Finger|Plank Switches/],
  elbow: [/(Bizeps|Hammer|Pelikan|Finger) ?.*Curls|Skull|Trizeps Ext|Klimmzüge|Klimmzug|Einarmiger Beuge|Einarmiges Block|Muscle Up|Transition|Campus|Frenchies|Blockieren|Beugehang|Ellenbogen Lieg|Elbow Press|Dragon Press|Tiefe Dips|Lever Pulls|Korean|ufzüge|High Pulls|Back Lever|Iron Cross|Planche|Hugs|Dynos|ohne Füße|Liegestütz Rücklings/, /Rudern|Dips|[Ll]iegestütz|Front Lever|Bankdrücken|Drücken|Press|Hang|Häng|Stütz|Handstand|Board|Boulder|Skin The Cat|Reverse Wrist|Pronation|Repeaters|Block Lift|Klettern|Anristen|Flag/],
  shoulder: [/Dips|Muscle Up|Transition|Skin The Cat|Back Lever|Planche|Human Flag|45 Grad Flag|Tiefe Flag|Flag Kick|Handstand|Drücken|Bankdrücken|Floor Press|[ZH] Press|Arnold|Push Press|Iron Cross|Einarmig|Typewriter|Bogenschütze|Rücklings|Sturzhang|Überkopf|über Kopf|Halo|Turkish|Seitheben|Campus|Schweizer|RTO|Bulgarische (Lieg|Dips)|Lever Pulls|Affe|Rad$|High Pulls|Clean|Dynos|Limit-Boulder|Board-Klettern|Wall Walks|Pike (Lieg|Schulter)|Rollout|Aufschwünge|Ice Cream|Ring Kobra|360|Ringstütz|Korean|Windmill|ohne Füße/, /Hang|Häng|häng|Stütz|stütz|L-Sitz|Carry|Dragon (Flag|Leg)|Board|Boulder|Raises|Toes to Bar|Scheibenwischer|Schwimmer|Repeaters|Klettern|Ringen|auf der Hand|V-Sitz/],
  back: [/Kreuzheben|Good Morning|Jefferson|Vorgebeugt|Superman|Back Lever|Clean|Push Press|Brücke|Bridge|Dragon (Flag|Leg)|Front Lever|Rad$|Rückbeuge|^Kniebeugen$|Kniebeugen mit Gewicht|Sitzende Vorbeuge|Rollout|Klappmesser|V Up|Sit Ups|LWS|Raupe/, /Kniebeug|Hip Thrust|Carry|Ausfallschritt|Handstand|Planche|Flag|Rudern|Muscle Up|[Ll]iegestütz|Boulder|Board|Split Squats|Block Lift|Turkish/],
  hip: [/Kosaken|Horse Stance|Pancake|Spagat|Straddle|Compressions|Kopenhagen|Adduktion|Hüft(beug|abspreiz|e öffnen)|V-Sitz|Beinheben|Knieheben|Pike Ups|Sumo|Dragon (Skater|Kniebeugen)|Shrimp|Scissor|Frosch(d| Sitz)|Hip Plane|Kniehub|Toes to Bar|Unterstützte Dragon/, /L-Sitz|Dragon Leg|Klappmesser|V Up|Sit Ups|Mountain|Boat|Scheibenwischer|Füße (lösen|an der)|Boulder|Winkelhang/],
  knee: [/Kniebeug|Ausfallschritt|Split Squat|Step Ups|Box Jump|[Ss]prung|Gesprungen|Sissy|Nordic|Skater|Wandsitz|Horse Stance|Kosaken|Jumping|Kniesitz|Sit Downs|Hocke|(Ham|Bein) Curls|Kniehub|Pigeon|Taube/, /Kniend|im Kniestand|auf den Knien|Carry|Fersensitz|Kopenhagen|Boulder|Board|Dynos|Turkish/],
  foot: [/Wadenheben|[Ss]prung|Gesprungen|Jump|Einbeinstand|Hamstring Walk|Toe Walk|Wadenpumpe|Wadenstretch|Limit-Boulder|4x4|Board|Dynos/, /Kniebeug|Ausfallschritt|Step|Carry|Tib Raises|Split Squat|Einbeiniges Kreuz|Hip Plane|Hüft CARs|ARC|Klettern|Fuß/],
};
// Wie stark fordert die Übung eine Körperstelle? 0 kaum · 1 etwas · 2 stark (Dehnen/Mobilisieren höchstens 1)
function strain(n, area) {
  const ex = EX[n]; if (!ex || !STR[area]) return 0; const [hi, lo] = STR[area]; const eq = ex.eq || []; let s = 0;
  if (PREV.test(n)) s = area === 'wrist' || area === 'elbow' || area === 'finger' ? 1 : 0;
  else if (hi.test(n)) s = 2; else if (lo.test(n)) s = 1;
  if (!PREV.test(n)) {
    if (area === 'finger' && (eq.includes('Hangboard') || eq.includes('Lift-Block') || (ex.cat === 'Klettern' && !lo.test(n)))) s = 2;
    if (area === 'finger' && /Jug Hang/.test(n)) s = 1;
    if (area === 'shoulder' && !s && /^(Zug|Druck)$/.test(ex.cat) && !/Curls|Trizeps|Skull|Hugs|Handgelenk/.test(n)) s = 1;
    if ((area === 'shoulder' || area === 'elbow') && !s && ex.cat === 'Klettern' && !/Füße (an der|lösen)|Fußspaz/.test(n)) s = 1;
    if (area === 'shoulder' && /Bizeps|Hugs/.test(n)) s = 0;
    if (area === 'elbow' && /Schulterblatt|Schulter Tippen/.test(n)) s = 1;
    if (area === 'back' && !s && ex.cat === 'Core' && !/Dead Bug|Bird Dog|Side Plank|L-Sitz|Unterarmstütz$|Crunch|Heel Touches|Fersentipp/.test(n)) s = 1;
    if ((area === 'hip' || area === 'knee') && !s && ex.cat === 'Beine' && !/Waden|Tib Raises/.test(n)) s = 1;
    if (area === 'shoulder' && ex.cat === 'Beine') s = 0;
    if (area === 'elbow' && ex.cat === 'Beine') s = 0;
    if (area === 'wrist' && (/Faustliegestütze|Dragon (Flag|Leg)|Halber Handstand.*Ring/.test(n) || (ex.cat === 'Beine' && !/Clean/.test(n)))) s = 0;
    if (/Liegender Handstand/.test(n)) s = area === 'shoulder' ? 1 : 0;
  }
  return ex.cat === 'Mobility' ? Math.min(1, s) : s;
}
const painOn = () => (S.pain || []).filter(p => !p.end && (!p.back || p.back > Date.now()));
const painDays = p => Math.floor((Date.now() - p.since) / 864e5);
const painNames = l => l.map(p => AREAS[p.area]).join(', ');
// Was tun: null | light (leichter) | swap (ersetzen oder weglassen)
const painAct = (s, sev) => s >= 2 ? (sev >= 2 ? 'swap' : 'light') : s === 1 ? (sev >= 3 ? 'swap' : sev === 2 ? 'light' : null) : null;
function painFor(n, list = painOn()) { let r = null; list.forEach(p => { const a = painAct(strain(n, p.area), p.sev); if (a && (!r || (a === 'swap' && r.act !== 'swap'))) r = { act: a, area: p.area }; }); return r; }
// Leichtere Fassung: mit Last ~20 % weniger, sonst leichtere Stufe oder ~30 % weniger Wdh./Sekunden
function lightItem(it, area, inPlace) {
  const n = it.ex; const ex = EX[n] || {}; const bw = curBW() || 75; const hurt = { area, act: 'light', from: n };
  if (ex.weighted && (it.kg || ex.loadProg)) { const base = bwFrac(n) * bw; const inc = incOf(n); const nk = Math.max(ex.loadProg ? minLoad(n, bw) : 0, Math.min((it.kg || 0) - inc, rndKg((base + (it.kg || 0)) * .8 - base, inc))); if (nk < (it.kg || 0)) return { ...it, kg: nk, hurt }; }
  // Negative und explosive Stufen belasten Sehnen stärker – die nächste ruhige Stufe nehmen
  const pv = !inPlace && !ex.weighted ? [variant(n, -1), variant(n, -2)].find(v => v && !/Negativ|Explosiv|Gesprungen|Schwung/.test(v)) : null; const own = ex.eq || [];
  if (pv && EX[pv] && !EX[pv].weighted && !!EX[pv].timed === !!ex.timed && !EX[pv].iv && !ex.iv && !EX[pv].unilateral === !ex.unilateral && painOn().every(p => strain(pv, p.area) <= strain(n, p.area)) && EX[pv].eq.every(e => S.equipment.includes(e) || own.includes(e))) return { ...it, ex: pv, hurt };
  return { ...it, max: Math.max(1, Math.round(it.max * .7)), min: Math.max(1, Math.round(it.min * .7)), hurt };
}
const ALT = {
  Zug: ['Rudern', 'Liegende Klimmzüge', 'Schulterblatt Rudern', 'Klimmzüge', 'Unterstützte Klimmzüge'], Druck: ['Liegestütze', 'Faustliegestütze Geöffnet', 'Kniende Liegestütze', 'Dips'],
  Beine: ['Hip Thrusts', 'Hip Raises', 'Kniebeuge Körpergewicht', 'Wadenheben', 'Einbeiniges Kreuzheben – ohne Gewicht'], Core: ['Dead Bug', 'Unterarmstütz', 'Crunches', 'Side Plank – auf dem Unterarm', 'Bird Dog', 'Schiffchen – Arme am Körper', 'Heel Touches'],
};
function altFor(it, area, taken, fill) {
  const ex = EX[it.ex] || {}; const cat = ex.cat === 'Klettern' || ex.cat === 'Ganzkörper' ? 'Zug' : ex.cat; if (cat === 'Mobility') return null;
  const ok = (n, lim = 0) => EX[n] && !taken.has(n) && painOn().every(p => strain(n, p.area) <= (p.sev >= 3 ? 0 : lim)) && (EX[n].eq || []).every(e => S.equipment.includes(e) || e === 'Matte');
  let soft = 1; let n = (ALT[cat] || []).find(x => ok(x)); if (!n && (n = (ALT[cat] || []).find(x => x !== it.ex && ok(x, 1)))) soft = .7; if (!n && fill.n < 2) { n = [...ALT.Core, ...ALT.Beine].find(x => ok(x)); if (n) fill.n++; }
  if (!n) return null;
  const k = knownPresc(n, null) || {}; const t = allW().map(w => w.ex.find(x => x.ex === n)).find(Boolean); const tm = EX[n].timed;
  return { ex: n, sets: Math.min(3, it.sets), max: Math.max(1, Math.round((k.max || (t && t.max) || (tm ? 30 : 12)) * soft)), min: Math.max(1, Math.round((k.min || (t && t.min) || (tm ? 25 : 10)) * soft)), kg: 0, hurt: { area, act: 'swap', from: it.ex } };
}
// Übungen eines Trainings an die gemeldeten Beschwerden anpassen (nur für heute – gespeicherte Vorgaben bleiben)
function painPlan(items) {
  const L = painOn(); if (!L.length) return items.map((it, i) => ({ i, it })); const taken = new Set(items.map(x => x.ex)); const fill = { n: 0 };
  return items.map((it, i) => { const h = painFor(it.ex, L); if (!h) return { i, it }; if (h.act === 'light') return { i, it: lightItem(it, h.area), h }; const a = altFor(it, h.area, taken, fill); if (a) taken.add(a.ex); return { i, it: a, h }; });
}
const painHint = o => !o.h ? '' : !o.it ? `Heute weglassen (${AREAS[o.h.area]})` : o.h.act === 'swap' ? `Heute stattdessen: ${o.it.ex}` : o.it.ex !== o.it.hurt.from ? `Heute leichter: ${o.it.ex}` : `Heute leichter: ${o.it.kg ? fmtKg(o.it.kg) + ' kg' : reps(o.it.ex, o.it.max, o.it.min)}`;
const PAINIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-5 4 11 2.5-6H21"/></svg>';
function painCard(w) {
  const L = painOn(); if (!L.length) return '';
  const pl = w ? painPlan(w.ex.map(it => presc(w.id, it))).filter(o => o.h) : []; const c = k => pl.filter(k).length;
  const li = c(o => o.it && o.h.act === 'light'), sw = c(o => o.it && o.h.act === 'swap'), dr = c(o => !o.it);
  const t = w ? (pl.length ? 'Heute: ' + [li && `${li} leichter`, sw && `${sw} ersetzt`, dr && `${dr} weggelassen`].filter(Boolean).join(' · ') : 'Dieses Workout belastet die Stelle kaum') : L.some(p => p.back) && L.every(p => p.back) ? 'Leichter Wiedereinstieg läuft' : 'Workouts werden automatisch angepasst';
  return `<button class="acard pain" onclick="A.push({t:'pain'})"><span class="aic">${PAINIC}</span><span class="grow"><b>Beschwerden: ${painNames(L)}</b><span class="s">${t}</span></span>${I.chev}</button>`;
}
function painAdvice(p) {
  const warn = p.sev >= 3 || painDays(p) >= 14;
  return `${warn ? (p.sev >= 3 ? 'Starke Schmerzen' : 'Schon über 2 Wochen') + ': bitte ärztlich oder physiotherapeutisch abklären lassen. ' : ''}${p.area === 'finger' ? 'Nach einem Knacks oder bei Schwellung und Bluterguss am Finger nicht weiterklettern, sondern abklären lassen.' : 'Bei Schwellung, Taubheit, Kraftverlust oder nach einem Unfall nicht weitertrainieren, sondern abklären lassen.'}`;
}
V.pain = () => {
  const L = painOn(), old = (S.pain || []).filter(p => !L.includes(p)).slice(-10).reverse(); const dt = d => new Date(d).toLocaleDateString('de-DE');
  return `${backBar('Beschwerden')}<div class="scroll"><p class="small muted pad" style="margin:0 0 12px">Melde, was zwickt. Solange es aktiv ist, macht die App belastende Übungen leichter, ersetzt sie oder lässt sie weg. Das zählt nicht als Misserfolg – deine Vorgaben bleiben gespeichert.</p>
  ${L.map(p => `<div class="card"><b>${AREAS[p.area]}</b> <span class="small muted">· ${p.back ? 'Wiedereinstieg bis ' + dt(p.back) : SEVS[p.sev][0].toLowerCase() + ' · seit ' + dt(p.since)}</span><p class="small muted" style="margin:6px 0 10px;line-height:1.45">${painAdvice(p)}</p>
  <div class="btnrow">${p.back ? `<button class="btn sec2 sm" onclick="A.painUp('${p.area}','end')">Sofort normal</button><button class="btn sec2 sm" onclick="A.painUp('${p.area}','worse')">Zwickt wieder</button>` : `<button class="btn sec2 sm" onclick="A.painUp('${p.area}','gone')">Wieder gut</button><button class="btn sec2 sm" onclick="A.painNew('${p.area}')">Ändern</button>`}</div></div>`).join('') || '<div class="card"><span class="muted">Keine aktiven Beschwerden.</span></div>'}
  <div class="pad" style="margin-top:12px"><button class="btn" onclick="A.painNew()">+ Beschwerden melden</button></div>
  ${old.length ? `<div class="sec"><h2>Früher</h2></div><div class="list">${old.map(p => `<div class="lrow"><span>${AREAS[p.area]}</span><span class="small muted">${dt(p.since)} – ${dt(p.end || p.back)}</span></div>`).join('')}</div>` : ''}
  <p class="small muted pad" style="margin-top:12px">Die App stellt keine Diagnose. Die Zuordnung der Übungen zu Körperstellen ist eine grobe Einteilung – höre im Zweifel auf deinen Körper.</p></div>`;
};
function painSet(area, sev) {
  S.pain = S.pain || []; let p = painOn().find(x => x.area === area); const now = Date.now();
  if (p) { delete p.back; p.sev = sev; p.last = now; } else S.pain.push(p = { area, sev, since: now, last: now }); save(); return p;
}
let PN = null;
function painSheet() {
  ov(`<div class="bs"><div class="grab"></div><div class="bh"><h3>Wo zwickt es?</h3><button class="iconbtn flat" onclick="A.closeOv()">${I.close}</button></div><div class="scroll" style="padding:0 18px 20px"><div class="chips">${Object.entries(AREAS).map(([k, l]) => `<button class="chip big ${PN.area === k ? 'sel' : ''}" onclick="A.pnSet('area','${k}')">${l}</button>`).join('')}</div>
  <h3 class="t">Wie stark?</h3><div class="sevs">${Object.entries(SEVS).map(([k, l]) => `<button class="${PN.sev === +k ? 'on' : ''}" onclick="A.pnSet('sev',${k})"><b>${l[0]}</b><span>${l[1]}</span></button>`).join('')}</div>
  <p class="small muted" style="line-height:1.45;margin:12px 0">${PN.sev === 3 ? 'Alles, was die Stelle belastet, wird ersetzt oder weggelassen. Bitte ärztlich oder physiotherapeutisch abklären lassen.' : PN.sev === 2 ? 'Stark belastende Übungen werden ersetzt oder weggelassen, leicht belastende werden leichter.' : 'Stark belastende Übungen werden leichter.'}${P ? ' Gilt sofort für den Rest dieses Trainings und zählt nicht als Misserfolg.' : ''}</p>
  <button class="btn ${PN.area ? '' : 'dis'}" ${PN.area ? '' : 'disabled'} onclick="A.pnSave()">${P ? 'Training anpassen' : 'Speichern'}</button></div></div>`, true);
}
// Rest des laufenden Trainings anpassen
function painInPlayer(area, sev) {
  const c = cur(); const from = P.phase === 'rest' ? P.qi + 1 : P.qi; const past = P.qd.slice(0, from), fut = P.qd.slice(from); const done = { light: [], swap: [], drop: [] };
  // Aktuelle Übung: eine Stufe strenger bewerten – dort ist es ja gerade aufgefallen
  const str = ei => { const s = strain(P.items[ei].ex, area); return ei === c.ei && s ? 2 : s; };
  if (painAct(str(c.ei), sev)) P.items[c.ei].hurt = P.items[c.ei].hurt || { area, act: 'light', from: P.items[c.ei].ex };
  const taken = new Set(P.items.map(x => x.ex)); const fill = { n: 0 }; const fams = new Set(); const out = [];
  [...new Set(fut.map(x => x.ei))].forEach(ei => {
    const it = P.items[ei]; const mine = fut.filter(x => x.ei === ei); const started = past.some(x => x.ei === ei); const worked = P.log[ei].sets.some(x => !x.wu);
    const act = painAct(str(ei), sev); if (!act) { out.push(...mine); return; }
    if (P.assess) { done.drop.push(it.ex); it.hurt = it.hurt || { area, act: 'swap', from: it.ex }; return; }
    if (act === 'light' && started) { const l = lightItem(it, area, true); it.hurt = l.hurt; mine.forEach(x => { if (x.wu) return; if (l.kg !== it.kg) x.kg = Math.min(x.kg, l.kg); else { x.t = Math.max(1, Math.round(x.t * .7)); x.t0 = x.t; } }); out.push(...mine); done.light.push(it.ex); return; }
    const nu = act === 'light' ? lightItem(it, area) : worked ? null : altFor(it, area, taken, fill); it.hurt = it.hurt || { area, act, from: it.ex };
    if (!nu) { done.drop.push(it.ex); return; }
    taken.add(nu.ex); let k = ei; if (started) { k = P.items.length; P.items.push(nu); P.log.push({ ex: nu.ex, sets: [] }); } else { P.items[ei] = nu; P.log[ei] = { ex: nu.ex, sets: [] }; }
    out.push(...itemQueue(nu, k, fams)); done[act === 'light' ? 'light' : 'swap'].push(nu.ex);
  });
  if (P.assess) { P.qd = past.concat(out); P.tests.forEach(ei => { if (P.log[ei].sets.some(x => x.test)) assessEval(ei, false); }); } else P.qd = past.concat(out);
  if (from >= P.qd.length) {
    P.tEnd = 0; P.tot = 0;
    if (!P.log.some(e => e.sets.some(x => !x.wu))) { endPlayer(); return dialog('Heute lieber schonen', `Von diesem Training bleibt nichts übrig, das die Stelle nicht belastet. Beschwerden sind gemerkt.`, [{ l: 'OK' }]); }
    if (P.phase !== 'rest') { P.qi = Math.max(0, P.qd.length - 1); P.phase = 'done'; }
  } else if (P.phase !== 'rest') { P.val = null; P.confirmed = false; P.tEnd = 0; P.phase = 'set'; }
  savePlayer(); rerender();
  const s = [done.light.length && `${done.light.length} leichter`, done.swap.length && `${done.swap.length} ersetzt`, done.drop.length && `${done.drop.length} weggelassen`].filter(Boolean).join(' · ');
  toast(s ? 'Angepasst: ' + s : 'Gemerkt – der Rest belastet die Stelle kaum');
}
// Beim Start nachfragen, wie es der gemeldeten Stelle geht (einmal pro Tag)
function painCheck(next) {
  const p = painOn().find(x => !x.back && dkey(x.last) !== today()); if (!p) return next(); const go = k => () => A.painUp(p.area, k, () => painCheck(next));
  dialog(`${AREAS[p.area]}: Wie geht es heute?`, `Gemeldet: ${SEVS[p.sev][0].toLowerCase()}, vor ${painDays(p) || 'weniger als 1'} ${painDays(p) > 1 ? 'Tagen' : 'Tag'}.${painDays(p) >= 14 ? ' Nach über 2 Wochen bitte ärztlich oder physiotherapeutisch abklären lassen.' : ''}`, [{ l: 'Wieder gut', f: go('gone') }, { l: 'Besser', c: 'sec2', f: go('better') }, { l: 'Gleich', c: 'sec2', f: go('same') }, { l: 'Schlimmer', c: 'sec2', f: go('worse') }]);
}

/* ---------- Backup / Sync ---------- */
function shareBackup(silentFallback) {
  const name = `ringform_${stamp(Date.now())}.json`;
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  let file; try { file = new File([blob], name, { type: 'application/json' }); } catch (e) {}
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'RINGFORM Backup' }).catch(() => {}); return true; }
  if (silentFallback) return false;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return true;
}
async function gh(path, opt = {}) {
  const r = await fetch('https://api.github.com' + path, { ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + S.sync.token, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error('GitHub ' + r.status); return r.json();
}
async function syncUp(manual) {
  if (!S.sync.token) { if (manual) toast('Bitte zuerst einen GitHub-Token eintragen'); return false; }
  const files = { 'ringform-backup.json': { content: exportJSON() } };
  try {
    if (S.sync.gist) await gh('/gists/' + S.sync.gist, { method: 'PATCH', body: JSON.stringify({ files }) });
    else { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'RINGFORM Trainings-Backup', public: false, files }) }); S.sync.gist = g.id; }
    S.sync.last = Date.now(); save(); if (manual) { toast('In GitHub gesichert'); if (stack[stack.length - 1].t === 'backup') rerender(); } return true;
  } catch (e) { toast('GitHub-Sicherung fehlgeschlagen (' + e.message + ')'); return false; }
}
async function syncDown() {
  if (!S.sync.token || !S.sync.gist) return toast('Token und Gist-ID nötig');
  try {
    const g = await gh('/gists/' + S.sync.gist); const f = g.files['ringform-backup.json']; if (!f) throw new Error('Datei fehlt');
    let txt = f.content; if (f.truncated) txt = await (await fetch(f.raw_url)).text();
    applyImport(JSON.parse(txt), 'GitHub');
  } catch (e) { toast('Laden fehlgeschlagen (' + e.message + ')'); }
}
function applyImport(d, src) {
  if (!d || !Array.isArray(d.sessions)) return toast('Ungültige Datei');
  const when = d.exported ? new Date(d.exported).toLocaleString('de-DE') : 'unbekannt';
  dialog('Stand laden?', `Quelle: ${src}<br>Stand vom ${when}<br>${d.sessions.length} Trainings. Die Daten auf diesem Gerät werden ersetzt.`, [{ l: 'Laden', f: () => { const sync = S.sync; S = Object.assign(DEF(), d); S.sync = Object.assign(DEF().sync, d.sync || {}, { token: sync.token, gist: sync.gist || (d.sync && d.sync.gist) || '' }); S.settings = Object.assign(DEF().settings, S.settings); save(); stack = [{ t: 'tabs' }]; render(true); toast('Stand geladen'); } }, { l: 'Abbrechen', c: 'sec2' }]);
}

/* ---------- Aktionen ---------- */
const A = window.A = {
  push, pop, closeOv,
  tab(k) { tab = k; stack = [{ t: 'tabs' }]; render(); },
  selDay(o) { selDay = o; rerender(); },
  openW(id) { push({ t: 'workout', id }); },
  exInfo(n, pick) { push({ t: 'exinfo', ex: n, pick: !!pick }); },
  exInfoSwap(n) { const s = stack[stack.length - 1]; s.ex = n; s._sc = 0; render(true); },
  pickFromInfo(n) { stack.pop(); A.picked(n); },
  openEx(n, wid) { push({ t: 'exercise', ex: n, wid, inPlayer: !!P }); },
  setRange(r) { stack[stack.length - 1].range = r; rerender(); },
  setMetric(m) { stack[stack.length - 1].metric = m; rerender(); },
  rename() { inputDialog('Dein Name', S.user.name, 'txt', v => { if (v) { S.user.name = v.slice(0, 30); save(); rerender(); } }); },
  addBW() { inputDialog('Körpergewicht (kg)', curBW() ? fmtKg(curBW()) : '', 'num', v => { const kg = parseFloat(v.replace(',', '.')); if (kg > 25 && kg < 300) { const t = today(); S.bw = S.bw.filter(b => dkey(b.date) !== t); S.bw.push({ date: Date.now(), kg }); S.bw.sort((a, b) => a.date - b.date); if (P) P.bw = kg; save(); rerender(); toast('Gespeichert'); } else if (v) toast('Bitte ein Gewicht zwischen 25 und 300 kg eingeben'); }, 'Ein Eintrag pro Tag – ein neuer Wert für heute ersetzt den alten.'); },
  delBW(i) { S.bw.splice(i, 1); save(); rerender(); },
  toggleEq(e) { const i = S.equipment.indexOf(e); i < 0 ? S.equipment.push(e) : S.equipment.splice(i, 1); save(); rerender(); },
  async check() {
    const el = document.getElementById('chk'); if (!el) return; el.textContent = 'Prüfe …';
    const C = window.RF_CONFIG || {}, want = C.build, out = [], bad = [];
    const B = window.RF_BUILD || {};
    ['data', 'desc', 'figure', 'anim', 'art', 'app'].forEach(k => { if (B[k] !== want) bad.push(k + '.js (Version ' + (B[k] || 'alt') + ')'); });
    const get = async (u, kind) => { try { const r = await fetch(u + (u.includes('?') ? '&' : '?') + 'chk=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; return kind === 'json' ? r.json() : kind === 'text' ? r.text() : true; } catch (e) { return null; } };
    const mi = await get((C.mediaDir || 'media/') + 'index.json', 'json');
    if (!mi) bad.push('media/index.json fehlt → keine Fotos');
    else { const imgs = mi.images || []; let miss = 0; const smp = imgs.filter((_, i) => i % Math.max(1, Math.floor(imgs.length / 12)) === 0);
      for (const sl of smp) if (!(await get((C.mediaDir || 'media/') + sl + '.' + (C.imageExt || 'jpg')))) miss++;
      out.push('Fotos: ' + imgs.length + ' gelistet' + (miss ? ', ' + miss + ' von ' + smp.length + ' Stichproben fehlen' : ', Stichprobe ok'));
      if (miss) bad.push('Fotos im Ordner media/ fehlen teilweise');
      const an = [...new Set(Object.values(mi.steps || {}).filter(x => x.a).map(x => x.a.f))]; let am = 0; const as = an.filter((_, i) => i % Math.max(1, Math.floor(an.length / 8)) === 0);
      for (const f of as) if (!(await get((C.mediaDir || 'media/') + 'anim/a' + f + '.webp'))) am++;
      out.push('Animationen: ' + Object.values(mi.steps || {}).filter(x => x.a).length + ' Übungen' + (am ? ', ' + am + ' von ' + as.length + ' Stichproben fehlen' : ', Stichprobe ok'));
      if (am) bad.push('Ordner media/anim/ fehlt oder ist unvollständig'); }
    el.innerHTML = (bad.length ? '<b style="color:var(--bad)">Probleme gefunden:</b>\n• ' + bad.map(esc).join('\n• ') + '\n\nLade den kompletten Inhalt des App-Ordners erneut hoch (alle Unterordner) und öffne die App danach neu.' : '<b style="color:var(--ok,#1a7f37)">Alles aktuell (Version ' + want + ').</b>') + '\n\n' + out.map(esc).join('\n');
  },
  testSound() { initAudio(); const was = S.settings.sound; S.settings.sound = true; [3, 2, 1].forEach((k, i) => setTimeout(() => tick321(k), i * 1000)); setTimeout(() => { goTone(); S.settings.sound = was; }, 3000); },
  setMM(k) { S.settings.mm = k; window.RF_MMSTYLE = k; save(); rerender(); },
  tgl(k) { S.settings[k] = !S.settings[k]; save(); if (k === 'sound' && S.settings.sound) { initAudio(); tick321(); } rerender(); },
  setRest(k, d) { S.settings.rests[k] = Math.min(600, Math.max(15, S.settings.rests[k] + d)); save(); rerender(); },
  catchUp(id) { dialog('Training nachholen?', `${esc(getW(id).name)} war geplant, wurde aber nicht gemacht. Jetzt nachholen?`, [{ l: 'Ansehen & starten', f: () => A.openW(id) }, { l: 'Später', c: 'sec2' }]); },
  planEdit() {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const html = () => `<div class="bs"><div class="grab"></div><div class="bh"><h3>Wochenplan</h3><button class="iconbtn flat" onclick="A.closeOv()">${I.close}</button></div><div class="scroll" style="padding:0 18px 20px">${order.map(d => `<div style="padding:12px 0;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-weight:600">${DAYL[d]}</b><button class="link" onclick="A.planAdd(${d})">+ Hinzufügen</button></div><div class="chips">${(S.plan[d] || []).length ? S.plan[d].map((id, i) => `<button class="chip big sel" onclick="A.planDel(${d},${i})">${esc(getW(id)?.name || id)} ✕</button>`).join('') : '<span class="small muted">Ruhetag</span>'}</div></div>`).join('')}</div></div>`;
    A._planRefresh = () => { const o = $('.ov'); if (o) o.innerHTML = html(); };
    ov(html(), true);
  },
  planAdd(d) { ov(`<div class="bs"><div class="grab"></div><div class="bh"><h3>${DAYL[d]}</h3><button class="iconbtn flat" onclick="A.planEdit()">${I.back}</button></div><div class="scroll"><div class="menu">${allW().map(w => `<button onclick="A.planPick(${d},'${w.id}')">${esc(w.name)}<span class="muted small" style="margin-left:auto">${w.min} min</span></button>`).join('')}</div></div></div>`, true); },
  planPick(d, id) { (S.plan[d] = S.plan[d] || []).push(id); save(); A.planEdit(); rerender(); },
  planDel(d, i) { S.plan[d].splice(i, 1); save(); A._planRefresh(); rerender(); },
  exMenu(wid, i) {
    const w = getW(wid); const it = w.ex[i]; const h = variant(it.ex, 1), e = variant(it.ex, -1);
    const o = ov(`<div class="bs"><div class="grab"></div><div class="bh"><h3>${esc(it.ex)}</h3></div><div class="menu"><button data-a="d">Technik & Verlauf</button>${h ? `<button data-a="h">Schwerer: ${esc(h)}</button>` : ''}${e ? `<button data-a="e">Leichter: ${esc(e)}</button>` : ''}<button data-a="p">Pause festlegen… (${fmtRest(restSec(it.ex, presc(wid, it)))})</button><button data-a="r">Übung ersetzen…</button><button data-a="x" class="danger">Entfernen</button></div><div class="menu"><button data-a="c">Abbrechen</button></div></div>`, true);
    o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      closeOv(); const a = b.dataset.a;
      if (a === 'd') A.openEx(it.ex, wid);
      if (a === 'h' || a === 'e') { const ew = editable(wid); ew.ex[i] = { ...ew.ex[i], ex: a === 'h' ? h : e }; save(); rerender(); toast('Übung angepasst'); }
      if (a === 'r') A.pickEx(n => { const ew = editable(wid); ew.ex[i] = { ...ew.ex[i], ex: n, kg: EX[n].weighted ? (ew.ex[i].kg || 10) : 0 }; if (EX[n].timed !== EX[it.ex].timed) Object.assign(ew.ex[i], EX[n].timed ? { max: 20, min: 15 } : { max: 10, min: 8 }); save(); });
      if (a === 'x') { const ew = editable(wid); ew.ex.splice(i, 1); save(); rerender(); }
      if (a === 'p') inputDialog('Pause nach jedem Satz (Sekunden)', String(it.rest || ''), 'num', v => { const ew = editable(wid); const n = parseInt(v, 10); if (n >= 10 && n <= 600) ew.ex[i].rest = n; else delete ew.ex[i].rest; save(); rerender(); toast(ew.ex[i].rest ? 'Pause: ' + fmtRest(n) : 'Automatische Pause'); }, 'Leer lassen = automatisch nach Belastung (' + TIERS.find(t => t[0] === restTier(it.ex, presc(wid, it)))[1] + ': ' + fmtRest(S.settings.rests[restTier(it.ex, presc(wid, it))]) + ').');
    });
  },
  pickEx(cb) { A._pick = cb; push({ t: 'lib', pick: true }); },
  picked(n) { const cb = A._pick; A._pick = null; stack.pop(); cb && cb(n); render(true); },
  libQ(v) { const s = stack[stack.length - 1]; s.q = v; $('#liblist').innerHTML = libList(s); $('#liblist').scrollTop = 0; },
  libCat(c) { stack[stack.length - 1].cat = c; rerender(); },
  libOwn() { const s = stack[stack.length - 1]; s.own = !s.own; rerender(); },
  cView(v) { stack[stack.length - 1].view = v; rerender(); },
  cx(i, dir) {
    const s = stack[stack.length - 1]; const it = s.d.ex[i]; const nv = variant(it.ex, dir); const p = presc(s.id, it);
    if (nv) { it.ex = nv; delete it._kg; delete it._max; delete it._min; }
    else if (p.kg) it._kg = Math.max(0, (it._kg ?? p.kg) + dir * 2.5);
    else { const st = EX[it.ex]?.timed ? 5 : 1; it._max = Math.max(1, (it._max ?? p.max) + dir * st); it._min = Math.max(1, (it._min ?? p.min) + dir * st); }
    rerender();
  },
  cAll(dir) { const s = stack[stack.length - 1]; s.d.ex.forEach((_, i) => A.cx(i, dir)); toast(dir > 0 ? 'Workout schwerer gemacht' : 'Workout leichter gemacht'); },
  cDur(m) { const s = stack[stack.length - 1]; const base = tpl(s.id) || getW(s.id); const f = m / base.min; s.d.min = m; s.d.ex.forEach(it => { const b = base.ex.find(x => x.ex === it.ex) || it; it.sets = Math.max(1, Math.round((b.sets || it.sets) * f)); }); rerender(); },
  cEq(e) {
    const s = stack[stack.length - 1]; const i = s.eq.indexOf(e);
    if (i >= 0) { s.eq.splice(i, 1); s.d.ex.forEach(it => { const ex = EX[it.ex]; if (ex && ex.eq.includes(e)) { const alt = Object.values(EX).find(x => x.cat === ex.cat && x.timed === ex.timed && x.name !== ex.name && x.muscles[0] === ex.muscles[0] && x.eq.every(q2 => s.eq.includes(q2) || q2 === 'Matte') && !s.d.ex.some(y => y.ex === x.name)); if (alt) { toast(`${it.ex} → ${alt.name}`); it.ex = alt.name; if (!alt.weighted) it.kg = 0; } } }); }
    else s.eq.push(e);
    rerender();
  },
  cReset() { const s = stack[stack.length - 1]; dialog('Zurücksetzen?', 'Gelernte Werte und Übungsauswahl dieses Workouts gehen auf den Standard zurück. Der Verlauf bleibt.', [{ l: 'Zurücksetzen', c: 'danger', f: () => { Object.keys(S.prog).forEach(k => k.startsWith(s.id + '|') && delete S.prog[k]); if (tpl(s.id)) delete S.custom[s.id]; save(); stack.pop(); render(true); toast('Zurückgesetzt'); } }, { l: 'Abbrechen', c: 'sec2' }]); },
  cxDiscard() { const s = stack[stack.length - 1]; s.d = null; s.view = null; rerender(); },
  cxSave() {
    const s = stack[stack.length - 1]; const w = editable(s.id); const d = s.d;
    d.ex.forEach(it => { if (it._kg != null || it._max != null) { const p = presc(s.id, it); S.prog[pkey(s.id, it.ex)] = { ...(S.prog[pkey(s.id, it.ex)] || {}), kg: it._kg ?? p.kg, max: it._max ?? p.max, min: it._min ?? p.min, rst: Date.now(), at: Date.now() }; } delete it._kg; delete it._max; delete it._min; });
    Object.assign(w, { ex: d.ex, min: d.min }); save();
    if (s.view === 'ex') { s.view = null; s.d = null; toast('Gespeichert'); rerender(); } else { stack.pop(); render(true); toast('Gespeichert'); }
  },
  newW() { push({ t: 'builder' }); },
  addToMine(n) {
    const mine = S.mine.map(id => S.custom[id]).filter(Boolean);
    const o = ov(`<div class="bs"><div class="grab"></div><div class="bh"><h3>Zu welchem Workout?</h3></div><div class="menu">${mine.map(w => `<button data-id="${w.id}">${esc(w.name)}</button>`).join('')}<button data-id="" style="color:var(--pri)">+ Neues Workout</button></div></div>`, true);
    o.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { closeOv(); const ex = EX[n]; const it = { ex: n, sets: 3, max: ex.timed ? 20 : 10, min: ex.timed ? 15 : 8, kg: ex.weighted ? 10 : 0 }; if (b.dataset.id) { S.custom[b.dataset.id].ex.push(it); save(); toast('Hinzugefügt'); } else push({ t: 'builder', d: { id: 'my-' + uidg(), name: '', group: 'mine', level: 'Fortgeschritten', min: 30, pose: poseFor(ex), ex: [it] } }); });
  },
  bName(v) { stack[stack.length - 1].d.name = v; },
  bMin(v) { stack[stack.length - 1].d.min = Math.max(5, +v || 30); },
  bLevel(v) { stack[stack.length - 1].d.level = v; },
  bSet(i, k, v) { const it = stack[stack.length - 1].d.ex[i]; it[k] = Math.max(k === 'kg' ? 0 : 1, parseFloat(String(v).replace(',', '.')) || 0); if (k === 'max' && it.min > it.max) it.min = it.max; if (k === 'min' && it.min > it.max) it.max = it.min; rerender(); },
  bMove(i, d) { const a = stack[stack.length - 1].d.ex; if (i + d < 0) return; [a[i], a[i + d]] = [a[i + d], a[i]]; rerender(); },
  bDel(i) { stack[stack.length - 1].d.ex.splice(i, 1); rerender(); },
  bAdd(n) { const s = stack[stack.length - 1]; const ex = EX[n]; s.d.ex.push({ ex: n, sets: 3, max: ex.timed ? 20 : 10, min: ex.timed ? 15 : 8, kg: ex.weighted ? 10 : 0 }); if (s.d.ex.length === 1) s.d.pose = poseFor(ex); },
  bSave() {
    const s = stack[stack.length - 1]; const d = s.d;
    if (!d.name.trim()) return toast('Bitte gib einen Namen ein');
    if (!d.ex.length) return toast('Füge mindestens eine Übung hinzu');
    d.ex.forEach(it => delete S.prog[pkey(d.id, it.ex)]);
    S.custom[d.id] = d; if (!S.mine.includes(d.id)) S.mine.push(d.id); save(); stack.pop(); render(true); toast('Workout gespeichert');
  },
  delMine(id) { dialog('Workout löschen?', 'Der Trainingsverlauf bleibt erhalten.', [{ l: 'Löschen', c: 'danger', f: () => { S.mine = S.mine.filter(x => x !== id); delete S.custom[id]; Object.keys(S.plan).forEach(d => S.plan[d] = S.plan[d].filter(x => x !== id)); save(); stack = [{ t: 'tabs' }]; render(true); } }, { l: 'Abbrechen', c: 'sec2' }]); },
  mineMenu(id) { const o = ov(`<div class="bs"><div class="grab"></div><div class="bh"><h3>${esc(S.custom[id].name)}</h3></div><div class="menu"><button data-a="o">Öffnen</button><button data-a="e">Bearbeiten</button><button data-a="x" class="danger">Löschen</button></div></div>`, true); o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { closeOv(); const a = b.dataset.a; if (a === 'o') A.openW(id); if (a === 'e') push({ t: 'builder', id }); if (a === 'x') A.delMine(id); }); },
  delSession(id) { dialog('Eintrag löschen?', 'Das Training wird aus dem Verlauf entfernt.', [{ l: 'Löschen', c: 'danger', f: () => { S.sessions = S.sessions.filter(s => s.id !== id); save(); pop(); } }, { l: 'Abbrechen', c: 'sec2' }]); },
  exportData() { shareBackup(false); },
  importData(inp) { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { applyImport(JSON.parse(r.result), f.name); } catch (e) { toast('Ungültige Datei'); } }; r.readAsText(f); inp.value = ''; },
  setToken() { inputDialog('GitHub-Token', S.sync.token, 'txt', v => { S.sync.token = v; save(); rerender(); }, 'Personal access token (classic) mit Berechtigung „gist“.'); },
  setGist() { inputDialog('Gist-ID', S.sync.gist, 'txt', v => { S.sync.gist = v.replace(/.*\//, ''); save(); rerender(); }, 'Leer lassen: wird bei der ersten Sicherung automatisch angelegt. Auf einem neuen Gerät hier die ID des bestehenden Gists eintragen.'); },
  syncUp: m => syncUp(m), syncDown: () => syncDown(),
  wipe() { dialog('Alles löschen?', 'Alle Trainings, Workouts, Körpergewichte und gelernten Werte werden gelöscht.', [{ l: 'Endgültig löschen', c: 'danger', f: () => { localStorage.removeItem(KEY); S = DEF(); save(); A.tab('home'); } }, { l: 'Abbrechen', c: 'sec2' }]); },
  // Player
  start(wid) {
    const w = getW(wid); if (!w.ex.length) return toast('Dieses Workout hat keine Übungen'); initAudio(); painCheck(() => A.start2(wid));
  },
  start2(wid) {
    const w = getW(wid); const na = needsAssess(wid); if (!na) return startPlayer(wid);
    dialog(na.first ? 'Erst einstufen?' : 'Länger nicht trainiert', `${na.first ? `„${esc(w.name)}“ ist neu für dich.` : `Dein letztes „${esc(w.name)}“ ist ${na.weeks} Wochen her.`} Eine kurze Einstufung (${na.a.n} ${na.a.n === 1 ? 'Test' : 'Tests'}, ca. ${na.a.min} min statt ${w.min} min) misst, was du gerade schaffst, und stellt Gewichte und Wiederholungen so ein, dass die letzte Wiederholung knapp klappt.`,
      [{ l: 'Einstufung starten', f: () => { initAudio(); startAssess(wid); } }, { l: 'Direkt trainieren', c: 'sec2', f: () => startPlayer(wid) }, { l: 'Abbrechen', c: 'ghost' }]);
  },
  assess(wid) { initAudio(); painCheck(() => startAssess(wid)); },
  painNew(area) { const p = painOn().find(x => x.area === area); PN = { area: area || null, sev: p ? p.sev : 1 }; painSheet(); },
  pnSet(k, v) { PN[k] = v; painSheet(); },
  pnSave() { const { area, sev } = PN; if (!area) return; closeOv(); painSet(area, sev); if (P && stack[stack.length - 1].t === 'player') painInPlayer(area, sev); else { rerender(); toast('Gemerkt – Workouts werden angepasst'); } },
  painUp(area, k, next) {
    const p = painOn().find(x => x.area === area); const fin = () => { save(); if (next) next(); else rerender(); }; if (!p) return fin(); p.last = Date.now();
    if (k === 'better') p.sev = Math.max(1, p.sev - 1);
    if (k === 'worse') { p.sev = p.back ? 1 : Math.min(3, p.sev + 1); delete p.back; }
    if (k === 'end') p.end = Date.now();
    if (k === 'gone') {
      if (p.sev < 2 && painDays(p) < 7) p.end = Date.now();
      else return dialog('Wieder gut – wie weiter?', `Nach einer Pause verträgt die Stelle oft noch nicht gleich die volle Last.`, [{ l: '1 Woche leichter einsteigen', f: () => { p.sev = 1; p.back = Date.now() + 7 * 864e5; fin(); } }, { l: 'Sofort normal', c: 'sec2', f: () => { p.end = Date.now(); fin(); } }]);
    }
    fin();
  },
  pWarm() { initAudio(); P.phase = 'warm'; P.wi = 0; P.wp = 'start'; setTimer(5); savePlayer(); rerender(); },
  pSkipWarm() { P.phase = 'set'; P.tEnd = 0; savePlayer(); rerender(); },
  pWarmSkip() { P.tEnd = Date.now(); },
  pGo() { P.phase = 'set'; savePlayer(); rerender(); },
  pKgSet() { const c = cur(); const ex = EX[c.ex || P.items[c.ei].ex] || { eq: [] }; inputDialog('Gewicht in kg', String(c.kg).replace('.', ','), 'num', v => { const n = parseFloat(String(v).replace(',', '.')); if (isNaN(n)) return; c.kg = Math.round(Math.max(ex.loadProg && loadType(ex.name) === 'plus' ? -150 : 0, n) * 4) / 4; if (!c.wu) P.qd.forEach((x, i) => { if (i > P.qi && x.ei === c.ei && !x.wu) x.kg = c.kg; }); savePlayer(); rerender(); }, P.bw ? `Körpergewicht: ${fmtKg(P.bw)} kg – der Anteil in % wird automatisch angezeigt.` : 'Trage im Tab „Fortschritt“ dein Körpergewicht ein, um den Anteil in % BW zu sehen.'); },
  pKg(d) { const c = cur(); const ex = EX[c.ex || P.items[c.ei].ex] || { eq: [] }; const st = ex.eq.includes('Langhantel') || ex.eq.includes('Gewichtsweste') || ex.loadProg ? 2.5 : 1; c.kg = Math.max(ex.loadProg && loadType(ex.name) === 'plus' ? -60 : 0, c.kg + d * st); if (!c.wu) P.qd.forEach((x, i) => { if (i > P.qi && x.ei === c.ei && !x.wu) x.kg = c.kg; }); savePlayer(); rerender(); },
  pDone() { P.phase = 'rest'; setRest(); savePlayer(); rerender(); },
  pHold() { initAudio(); const c = cur(); P.phase = 'hold'; P.holdStart = Date.now() + 3000; lastLead = -1; setTimer((c.test ? c.cap : c.t) + 3); savePlayer(); rerender(); },
  pIv() { initAudio(); const c = cur(); const ex = EX[c.ex || P.items[c.ei].ex]; P.phase = 'iv'; P.iv = { on: ex.iv.on, off: ex.iv.off, n: c.test ? c.cap : c.t, i: 0, seg: 'lead' }; setTimer(3); savePlayer(); rerender(); },
  pIvStop() { P.tEnd = 0; P.phase = 'rest'; P.val = P.iv.i; setRest(); savePlayer(); rerender(); },
  pHoldStop() { const held = Math.max(0, Math.round((Date.now() - P.holdStart) / 1000)); P.tEnd = 0; P.phase = 'rest'; P.val = Math.min(held, cur().test ? cur().cap : cur().t * 2); setRest(); savePlayer(); rerender(); },
  pRest(d) { if (!P.tEnd) return; P.tEnd += d * 1000; P.tot = Math.max(5, P.tot + d); if (P.tEnd < Date.now()) P.tEnd = Date.now() + 1000; lastBeep = -1; savePlayer(); onTick(); },
  pRep(d) { if (P.val == null) P.val = cur().t; P.val = Math.max(0, P.val + d); savePlayer(); const e = $('#prv'); if (e) e.textContent = P.val; },
  pVal(d) { P.val = Math.max(0, (P.val || 0) + d); savePlayer(); rerender(); },
  pSetVal(v) { P.val = v; savePlayer(); rerender(); },
  pValSet() { const c = cur(); inputDialog(c.test && c.mode === 'hold' ? 'Gehaltene Sekunden' : c.test && c.mode === 'iv' ? 'Geschaffte Hänge' : (EX[c.ex || P.items[c.ei].ex] || {}).timed ? 'Sekunden' : 'Wiederholungen', String(P.val ?? ''), 'num', v => { const n = parseInt(v, 10); if (isNaN(n) || n < 0) return; P.val = Math.min(n, 3600); savePlayer(); rerender(); }); },
  pSkipTest() {
    const c = cur(); P.qd = P.qd.filter((x, i) => i < P.qi || x.ei !== c.ei || !x.test); assessEval(c.ei, false);
    if (P.qi >= P.qd.length) { P.qi = Math.max(0, P.qd.length - 1); P.phase = 'done'; } else { P.val = null; P.confirmed = false; P.tEnd = 0; P.phase = 'set'; }
    savePlayer(); rerender();
  },
  aApply() { const ch = applyAssess(); persistAssess(ch); P.changes = ch; afterSave(); savePlayer(); rerender(); },
  aKeep() { persistAssess([]); P.changes = []; afterSave(); savePlayer(); rerender(); },
  pConfirm() {
    const c = cur(); P.log[c.ei].sets.push({ t: c.t, reps: P.val, kg: c.kg, wu: !!c.wu, si: c.si, ...(c.t0 != null && c.t0 !== c.t ? { t0: c.t0 } : {}), ...(c.ak != null ? { ak: c.ak } : {}), ...(c.ex ? { ex: c.ex } : {}), ...(c.side ? { side: c.side } : {}), ...(c.test ? { test: true, k: c.k, mode: c.mode, ...(c.why ? { why: c.why } : {}) } : {}) });
    P.confirmed = true; if (c.test) assessStep(c); else if (!c.wu) liveAdapt(c.ei);
    if (P.qi >= P.qd.length - 1) { P.phase = 'done'; savePlayer(); rerender(); return; }
    if (!P.tEnd) { nextSet(); return; }
    savePlayer(); rerender();
  },
  pEdit() { const c = cur(); P.log[c.ei].sets.pop(); P.confirmed = false; if (c.test) aUndo(c); else if (!c.wu) liveAdapt(c.ei); savePlayer(); rerender(); },
  pNext() { if (P.qi >= P.qd.length - 1) { P.phase = 'done'; savePlayer(); rerender(); } else nextSet(); },
  pBack() {
    if (P.phase === 'rest' && !P.confirmed) { P.phase = 'set'; P.tEnd = 0; savePlayer(); rerender(); return; }
    if (P.phase === 'hold' || P.phase === 'iv') { P.phase = 'set'; P.tEnd = 0; savePlayer(); rerender(); return; }
    if (P.phase === 'set' && P.qi > 0) { P.qi--; const c = cur(); const l = P.log[c.ei].sets; if (l.length) l.pop(); if (c.test) aUndo(c); else if (!c.wu) liveAdapt(c.ei); savePlayer(); rerender(); return; }
    A.pQuit();
  },
  pDetails() { A.openEx(cur().ex || P.items[cur().ei].ex); },
  pQuit() {
    if (P.assess) { const has = Object.keys(P.cal || {}).length; return dialog('Einstufung beenden?', has ? 'Die bisher getesteten Übungen kannst du noch übernehmen.' : 'Es wurde noch nichts getestet.', [{ l: 'Weiter testen' }, ...(has ? [{ l: 'Ergebnisse ansehen', c: 'sec2', f: () => { P.phase = 'done'; P.tEnd = 0; savePlayer(); rerender(); } }] : []), { l: 'Ohne Speichern beenden', c: 'ghost', f: () => endPlayer() }]); }
    const has = P.log.some(e => e.sets.some(x => !x.wu)); dialog('Training beenden?', has ? 'Bereits erledigte Sätze werden im Verlauf gespeichert (ohne Anpassung der Ziele).' : 'Es wurde noch kein Satz eingetragen.', [{ l: 'Weiter trainieren' }, { l: 'Beenden', c: 'sec2', f: () => A.pAbort() }]); },
  pAbort() { if (P.log.some(e => e.sets.some(x => !x.wu))) persistSession(false); endPlayer(); },
  pFeel(k) { P.feel = k; rerender(); },
  pSave() { const ch = persistSession(true); P.changes = ch; afterSave(); savePlayer(); rerender(); },
  pClose() { endPlayer(); tab = 'home'; selDay = 0; render(); },
};
function persistSession(doLearn) {
  const w = getW(P.wid);
  const sess = { id: uidg(), date: P.start, wid: P.wid, name: P.name, dur: Math.round((Date.now() - P.start) / 1000), bw: P.bw || curBW() || null, ex: P.log.map((e, i) => ({ ex: e.ex, sets: e.sets, ...(P.items[i] && P.items[i].hurt ? { hurt: P.items[i].hurt.area } : {}) })).filter(e => e.sets.length), feel: P.feel || null, partial: !doLearn };
  let ch = []; if (doLearn && w) ch = learn(sess, w);
  sess.changes = ch; S.sessions.push(sess); save(); return ch;
}
function endPlayer() { P = null; clearInterval(tick); try { localStorage.removeItem(PKEY); } catch (e) {} try { wakeLock && wakeLock.release(); } catch (e) {} stack = [{ t: 'tabs' }]; render(true); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && P) { lockWake(); initAudio(); onTick(); } });

/* ---------- Start ---------- */
history.replaceState({}, ''); render();
// Liste vorhandener Bilder/Videos laden (verhindert Anfragen nach fehlenden Dateien)
try { const C = window.RF_CONFIG || {}; if (C.images || C.videos) fetch((C.mediaDir || 'media/') + 'index.json?v=' + (C.mediaV || 0), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; window.RF_MEDIA = Object.assign(window.RF_MEDIA || {}, { img: new Set(j.images || []), vid: new Set(j.videos || []), seq: new Set(j.seqs || []), steps: j.steps || {} }); if (!P) rerender(); }).catch(() => {}); } catch (e) {}
try {
  const saved = JSON.parse(localStorage.getItem(PKEY) || 'null');
  if (saved && Date.now() - saved.start < 4 * 3600e3) dialog(saved.assess ? 'Einstufung fortsetzen?' : 'Training fortsetzen?', `Du warst mitten in ${saved.assess ? 'der Einstufung für ' : ''}„${esc(saved.name)}“.`, [{ l: 'Fortsetzen', f: () => { P = saved; initAudio(); if (P.tEnd && P.tEnd < Date.now()) P.tEnd = Date.now() + 1000; stack.push({ t: 'player' }); render(); lockWake(); } }, { l: 'Verwerfen', c: 'sec2', f: () => localStorage.removeItem(PKEY) }]);
  else localStorage.removeItem(PKEY);
} catch (e) {}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
