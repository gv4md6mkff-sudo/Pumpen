/* RINGFORM – eigene Illustrationen (Platzhalter, bis eigene Fotos/Animationen im Ordner media/ liegen) */
(function () {
/* Posen als Gelenkpunkte: h=Kopf, n=Schulter/Nacken, p=Becken, aN/aF = Ellenbogen+Hand (nah/fern), lN/lF = Knie+Fuß */
const P = {
  stand:    { h: [50, 15], n: [50, 24], p: [50, 52], aN: [[56, 38], [58, 52]], aF: [[44, 38], [42, 52]], lN: [[53, 71], [54, 90]], lF: [[47, 71], [46, 90]] },
  squat:    { h: [45, 35], n: [46, 42], p: [37, 62], aN: [[55, 46], [50, 41]], aF: [[53, 47], [48, 42]], lN: [[58, 64], [55, 89]], lF: [[56, 66], [51, 89]], barBack: [39, 45] },
  hinge:    { h: [71, 38], n: [65, 43], p: [42, 48], aN: [[64, 55], [63, 66]], aF: [[62, 55], [61, 66]], lN: [[45, 68], [46, 90]], lF: [[42, 68], [42, 90]], plates: [62, 67] },
  pistol:   { h: [42, 29], n: [43, 36], p: [40, 58], aN: [[57, 40], [73, 42]], aF: [[55, 42], [71, 44]], lN: [[56, 64], [50, 89]], lF: [[62, 58], [85, 57]] },
  pull:     { h: [50, 23], n: [50, 31], p: [50, 59], aN: [[61, 26], [58, 11]], aF: [[39, 26], [42, 11]], lN: [[52, 75], [51, 91]], lF: [[48, 75], [48, 91]], rings: [[58, 11], [42, 11]] },
  hang:     { h: [50, 30], n: [50, 37], p: [50, 65], aN: [[55, 24], [57, 11]], aF: [[45, 24], [43, 11]], lN: [[52, 79], [51, 93]], lF: [[48, 79], [48, 93]], rings: [[57, 11], [43, 11]] },
  support:  { h: [50, 16], n: [50, 24], p: [50, 54], aN: [[61, 33], [61, 47]], aF: [[39, 33], [39, 47]], lN: [[52, 72], [51, 90]], lF: [[48, 72], [48, 90]], rings: [[61, 49], [39, 49]] },
  dip:      { h: [52, 34], n: [51, 41], p: [47, 65], aN: [[63, 38], [63, 55]], aF: [[39, 38], [39, 55]], lN: [[55, 78], [47, 90]], lF: [[51, 80], [43, 90]], rings: [[63, 57], [39, 57]] },
  lsit:     { h: [50, 16], n: [50, 24], p: [50, 54], aN: [[61, 33], [61, 47]], aF: [[39, 33], [39, 47]], lN: [[67, 55], [86, 55]], lF: [[67, 57], [86, 57]], rings: [[61, 49], [39, 49]] },
  lever:    { h: [25, 43], n: [34, 40], p: [62, 41], aN: [[34, 27], [34, 13]], aF: [[35, 27], [35, 13]], lN: [[77, 41], [93, 42]], lF: [[77, 43], [93, 44]], rings: [[34, 13]] },
  planche:  { h: [31, 58], n: [40, 61], p: [67, 59], aN: [[40, 72], [40, 84]], aF: [[42, 72], [42, 84]], lN: [[80, 58], [94, 57]], lF: [[80, 60], [94, 59]], floor: 85 },
  push:     { h: [23, 61], n: [31, 64], p: [61, 72], aN: [[31, 74], [31, 85]], aF: [[33, 74], [33, 85]], lN: [[76, 77], [91, 83]], lF: [[76, 79], [91, 84]], floor: 85 },
  handstand:{ h: [50, 74], n: [50, 66], p: [50, 38], aN: [[54, 78], [54, 91]], aF: [[46, 78], [46, 91]], lN: [[52, 22], [52, 7]], lF: [[48, 22], [48, 7]], floor: 92 },
  split:    { h: [50, 31], n: [50, 39], p: [50, 68], aN: [[60, 30], [66, 20]], aF: [[40, 30], [34, 20]], lN: [[31, 75], [11, 84]], lF: [[69, 75], [89, 84]], floor: 86 },
  stretch:  { h: [40, 27], n: [42, 35], p: [48, 60], aN: [[38, 22], [32, 10]], aF: [[40, 48], [34, 63]], lN: [[32, 64], [30, 86]], lF: [[65, 74], [83, 86]], floor: 88 },
  flag:     { h: [33, 31], n: [30, 40], p: [60, 41], aN: [[25, 32], [21, 24]], aF: [[25, 49], [21, 57]], lN: [[76, 40], [93, 39]], lF: [[76, 42], [93, 42]], pole: 21 },
  curl:     { h: [50, 15], n: [50, 24], p: [50, 52], aN: [[57, 38], [61, 28]], aF: [[43, 38], [39, 28]], lN: [[53, 71], [54, 90]], lF: [[47, 71], [46, 90]], db: [[61, 28], [39, 28]] },
  core:     { h: [23, 67], n: [30, 70], p: [54, 74], aN: [[39, 60], [47, 54]], aF: [[38, 62], [46, 56]], lN: [[66, 60], [84, 51]], lF: [[66, 62], [84, 53]], floor: 78 },
  hangboard:{ h: [50, 31], n: [50, 38], p: [50, 65], aN: [[54, 25], [56, 13]], aF: [[46, 25], [44, 13]], lN: [[53, 79], [55, 93]], lF: [[48, 79], [46, 93]], board: true },
  lift:     { h: [50, 15], n: [50, 24], p: [50, 52], aN: [[58, 38], [59, 53]], aF: [[44, 38], [42, 52]], lN: [[54, 70], [55, 90]], lF: [[46, 70], [45, 90]], block: [59, 53] },
  campus:   { h: [41, 30], n: [44, 36], p: [40, 63], aN: [[52, 24], [56, 10]], aF: [[45, 30], [51, 23]], lN: [[44, 78], [38, 91]], lF: [[42, 77], [34, 89]], campus: true },
  wall:     { h: [44, 29], n: [46, 36], p: [49, 61], aN: [[55, 24], [59, 11]], aF: [[37, 42], [33, 50]], lN: [[58, 73], [64, 80]], lF: [[43, 76], [41, 90]], wall: true },
};
function poseFor(ex) {
  const n = ex.name || ex;
  const t = [
    [/Campus/, 'campus'], [/Bouldern|Boulder|Board-Klettern|ARC/, 'wall'], [/Block Lift|Finger Curls am Block/, 'lift'],
    [/Hangs|Hängen am Henkel|Repeaters|Abrahangs|Hangboard/, 'hangboard'],
    [/Planche|Lean/, 'planche'], [/Front Lever|Back Lever|Skin The Cat/, 'lever'], [/Flag(?! Raises| Gehockt)|Dragon Flag/, 'flag'],
    [/Handstand|Wall Walks|Pike/, 'handstand'], [/Spagat|Pancake|Butterfly|Frosch|Kniesitz|90 90/, 'split'],
    [/L-Sitz|V-Sitz|Compressions|Stütz|Dips|Muscle Up|Transition|Aufschwünge/, /Dips/.test(n) ? 'dip' : /L-Sitz|V-Sitz|Compress/.test(n) ? 'lsit' : 'support'],
    [/Klimmz|Rudern|Pulls|Beugehang|Winkelhang|Aufzüge|Blockieren|Frenchies/, 'pull'], [/Hang|Hängen|Knieheben|Beinheben|Scheibenwischer/, 'hang'],
    [/Liegestütz|Plank|Mountain/, 'push'], [/Kreuzheben|Good Morning|Jefferson|Bein Curls|Ham Curls/, 'hinge'],
    [/Einbeinig.*Kniebeug|Dragon.*Kniebeug|Shrimp|Pistol|Kosaken|Skater|Sissy/, 'pistol'], [/Kniebeug|Hocke|Squat|Ausfallschritt|Wadenheben|Hip Thrust|Horse/, 'squat'],
    [/Bizeps|Trizeps|Skull|Curl|Seitheben|Schulter Drücken|Press|Wrist|Pronation|Finger/, 'curl'],
    [/Stretch|Hund|CARs|kreise|Kreise|Rotation|Brücke|Vorbeuge|Rückbeuge/, 'stretch'],
    [/Dragon|Sit Ups|Crunch|Boat|Rollout|Hollow|Scissor|Superman|Bird|Raises/, 'core'],
  ];
  for (const [re, p] of t) if (re.test(n)) return p;
  return 'stand';
}
const CATBG = { Beine: '#EAE7E3', Zug: '#E6E9EC', Druck: '#E9E7EC', Core: '#E5EAE8', Mobility: '#ECE8E6', Ganzkörper: '#E8E8E8', Klettern: '#ECE6DF', hero: '#E7E8EB' };
const COL = { skin: '#E3B191', skinF: '#C99877', shirt: '#9298A2', shirtF: '#7C838E', shorts: '#2B2E35', shortsF: '#1E2026', hair: '#5B4231' };
let uid = 0;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const L = (a, b, c, w) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
function figure(p) {
  let s = '';
  const arm = (a, far) => { const [e, h] = a; const sk = far ? COL.skinF : COL.skin; return L(p.n, e, sk, 5) + L(e, h, sk, 4.2) + `<circle cx="${h[0]}" cy="${h[1]}" r="2.1" fill="${sk}"/>` + L(p.n, lerp(p.n, e, .42), far ? COL.shirtF : COL.shirt, 6.2); };
  const leg = (l, far) => { const [k, f] = l; const sk = far ? COL.skinF : COL.skin; const dir = [f[0] - k[0], f[1] - k[1]]; const len = Math.hypot(dir[0], dir[1]) || 1; const foot = [f[0] + dir[1] / len * 0 + dir[0] / len * 2.5, f[1] + dir[1] / len * 2.5];
    return L(p.p, k, sk, 6.4) + L(k, f, sk, 4.8) + L(f, foot, sk, 3.6) + L(p.p, lerp(p.p, k, .55), far ? COL.shortsF : COL.shorts, 7.6); };
  s += arm(p.aF, true) + leg(p.lF, true);
  // Rumpf: Shirt + Hose, leichtes Glanzlicht
  s += L(p.n, p.p, COL.shirt, 12.5) + L(lerp(p.n, p.p, .78), p.p, COL.shorts, 12.8);
  s += `<line x1="${p.n[0]}" y1="${p.n[1]}" x2="${lerp(p.n, p.p, .7)[0]}" y2="${lerp(p.n, p.p, .7)[1]}" stroke="#fff" stroke-opacity=".14" stroke-width="4" stroke-linecap="round" transform="translate(-1.6,-1.2)"/>`;
  s += leg(p.lN, false);
  // Hals + Kopf (Haare auf der vom Hals abgewandten Seite)
  s += L(p.n, lerp(p.n, p.h, .55), COL.skin, 4.2);
  const v = [p.h[0] - p.n[0], p.h[1] - p.n[1]]; const vl = Math.hypot(v[0], v[1]) || 1; const u = [v[0] / vl, v[1] / vl];
  s += `<circle cx="${(p.h[0] + u[0] * 1.3).toFixed(1)}" cy="${(p.h[1] + u[1] * 1.3).toFixed(1)}" r="5.9" fill="${COL.hair}"/><circle cx="${(p.h[0] - u[0] * .6).toFixed(1)}" cy="${(p.h[1] - u[1] * .6).toFixed(1)}" r="5.3" fill="${COL.skin}"/>`;
  s += arm(p.aN, false);
  return s;
}
function scene(p, id) {
  const fy = p.floor || 92;
  let s = '';
  // Raum: helle Wand, Fenster-Licht, Betonboden
  s += `<rect x="-300" y="-300" width="700" height="${fy + 300}" fill="url(#${id}w)"/><rect x="-300" y="${fy}" width="700" height="300" fill="url(#${id}f)"/>`;
  s += `<rect x="-300" y="${fy - .6}" width="700" height="1.2" fill="#fff" opacity=".5"/>`;
  s += `<rect x="70" y="-40" width="40" height="${fy + 30}" fill="#fff" opacity=".22"/><rect x="88" y="-40" width="1.2" height="${fy + 30}" fill="#d4d7dc" opacity=".6"/>`;
  if (p.wall) { s += `<path d="M20 -300 L80 -300 L72 ${fy} L28 ${fy} Z" fill="#C9CDD3"/>`; [[60, 8, '#E07A3F'], [36, 48, '#3F7FE0'], [63, 80, '#E0B33F'], [40, 90, '#47A36B'], [52, 30, '#B14FD6'], [30, 22, '#E07A3F']].forEach(([x, y, c]) => { s += `<ellipse cx="${x}" cy="${y}" rx="3" ry="2.2" fill="${c}"/>`; }); }
  if (p.campus) { s += `<path d="M48 -300 L74 -300 L66 ${fy} L40 ${fy} Z" fill="#B88A5A"/>`; for (let y = -10; y < fy; y += 12) s += `<rect x="${44 + (fy - y) * .03}" y="${y}" width="24" height="2.2" rx="1" fill="#8C6239"/>`; }
  if (p.pole) { s += `<rect x="${p.pole - 2}" y="-300" width="4" height="${fy + 300}" fill="#8B9098"/>`; for (let y = 6; y < fy; y += 11) s += `<rect x="${p.pole - 2}" y="${y}" width="16" height="2" rx="1" fill="#8B9098"/>`; s += `<rect x="${p.pole + 12}" y="-300" width="3.5" height="${fy + 300}" fill="#9AA0A8"/>`; }
  if (p.board) s += `<rect x="30" y="-300" width="40" height="300" fill="#262A30" opacity="0"/><rect x="33" y="5" width="34" height="9" rx="2.5" fill="#C9A273"/><rect x="33" y="12.5" width="34" height="2" fill="#A8835A"/><rect x="38" y="-300" width="2" height="305" fill="#888"/><rect x="60" y="-300" width="2" height="305" fill="#888"/>`;
  if (p.rings) p.rings.forEach(([x, y]) => { s += `<rect x="${x - 1.1}" y="-300" width="2.2" height="${300 + y - 3.6}" fill="#1E1F23"/><circle cx="${x}" cy="${y}" r="3.8" fill="none" stroke="#C9A273" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="3.8" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width=".6"/>`; });
  if (p.barBack) s += `<line x1="${p.barBack[0] - 14}" y1="${p.barBack[1]}" x2="${p.barBack[0] + 14}" y2="${p.barBack[1]}" stroke="#8B9098" stroke-width="1.6"/><circle cx="${p.barBack[0]}" cy="${p.barBack[1]}" r="10.5" fill="#2A2C31"/><circle cx="${p.barBack[0]}" cy="${p.barBack[1]}" r="2" fill="#8B9098"/>`;
  // Bodenschatten
  const sx = (p.lN[1][0] + p.lF[1][0] + (p.aN[1][1] > fy - 8 ? p.aN[1][0] : p.p[0])) / 3;
  s += `<ellipse cx="${sx}" cy="${fy + 1.5}" rx="${p.floor ? 26 : 16}" ry="2.6" fill="#000" opacity=".12" filter="url(#${id}b)"/>`;
  return s;
}
function extras(p) {
  let s = '';
  if (p.bar) s += `<line x1="${p.bar[0]}" y1="${p.bar[1]}" x2="${p.bar[2]}" y2="${p.bar[3]}" stroke="#8B9098" stroke-width="1.8"/><rect x="${p.bar[0] - 2.5}" y="${p.bar[1] - 9}" width="5" height="18" rx="1.5" fill="#2A2C31"/><rect x="${p.bar[2] - 2.5}" y="${p.bar[3] - 9}" width="5" height="18" rx="1.5" fill="#2A2C31"/>`;
  if (p.plates) s += `<circle cx="${p.plates[0]}" cy="${p.plates[1]}" r="10" fill="#2A2C31"/><circle cx="${p.plates[0]}" cy="${p.plates[1]}" r="2" fill="#8B9098"/>`;
  if (p.db) p.db.forEach(([x, y]) => { s += `<rect x="${x - 5}" y="${y - 1.6}" width="10" height="3.2" rx="1" fill="#2A2C31"/>`; });
  if (p.block) { const [x, y] = p.block; s += `<rect x="${x - 3}" y="${y}" width="6" height="5" rx="1" fill="#C9A273"/><line x1="${x}" y1="${y + 5}" x2="${x}" y2="${y + 22}" stroke="#333" stroke-width=".8"/><rect x="${x - 7}" y="${y + 22}" width="14" height="4.5" rx="2" fill="#2A2C31"/><rect x="${x - 6}" y="${y + 26.5}" width="12" height="3.5" rx="1.5" fill="#3A3D44"/>`; }
  return s;
}
function art(pose, opts = {}) {
  const p = P[pose] || P.stand; const id = 'g' + (++uid);
  const bg = opts.bg || CATBG.hero;
  // Ausschnitt automatisch auf die Pose zuschneiden (Figur groß, etwas Raum und Boden sichtbar)
  let vb = opts.vb;
  if (!vb) {
    const pts = [p.h, p.n, p.p, ...p.aN, ...p.aF, ...p.lN, ...p.lF]; const fy = p.floor || 92;
    let x0 = Math.min(...pts.map(q => q[0])) - 9, x1 = Math.max(...pts.map(q => q[0])) + 9, y0 = Math.min(...pts.map(q => q[1])) - 9, y1 = Math.max(fy + 4, Math.max(...pts.map(q => q[1])) + 6);
    if (p.rings || p.board) y0 = Math.min(y0, 2);
    const w = Math.max(x1 - x0, (y1 - y0) * .72), h = Math.max(y1 - y0, w * .72), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    vb = `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }
  return `<svg class="art" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F5F6"/><stop offset="1" stop-color="${bg}"/></linearGradient>
<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9CCD1"/><stop offset="1" stop-color="#B4B8BE"/></linearGradient>
<radialGradient id="${id}l" cx=".85" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="${id}b" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
<rect width="100%" height="100%" fill="${bg}"/><svg width="100%" height="100%" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" style="overflow:visible" opacity="${opts.op || 1}">${scene(p, id)}${figure(p)}${extras(p)}</svg><rect width="100%" height="100%" fill="url(#${id}l)"/></svg>`;
}
function exArt(ex, light = false, mode = 'thumb') {
  const base = art(poseFor(ex), { bg: CATBG[ex.cat] || CATBG.hero });
  const C = window.RF_CONFIG || {}; const MI = window.RF_MEDIA;
  if (!ex.slug || !MI) return base;
  const dir = C.mediaDir || 'media/';
  let s = base;
  if (C.images && MI.img.has(ex.slug)) s += `<img src="${dir}${ex.slug}.${C.imageExt || 'jpg'}" loading="lazy" alt="" onerror="this.remove()">`;
  if (mode === 'video' && C.videos && MI.vid.has(ex.slug)) s += `<video src="${dir}${ex.slug}.${C.videoExt || 'mp4'}" autoplay muted loop playsinline preload="metadata" onerror="this.remove()"></video>`;
  return s;
}

/* Equipment-Icons */
const EQI = {};
const eqIcon = n => `<svg viewBox="0 0 100 100">${EQI[n] || ''}</svg>`;

/* Muskelkarte: weiche Körperform, Muskeln als Ellipsen mit Verlauf, aktive Muskeln pulsieren sanft */
const BODY = `<g fill="#E6E9F0" stroke="#E6E9F0" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="50" cy="15" rx="8.5" ry="10.5" stroke="none"/><rect x="46" y="23" width="8" height="8" rx="3" stroke="none"/>
<path d="M33 34 Q50 29 67 34 Q72 37 71 46 Q70 64 65 80 Q62 92 63 104 L37 104 Q38 92 35 80 Q30 64 29 46 Q28 37 33 34Z" stroke="none"/>
<path d="M31 38 L25 70 L21 100" fill="none" stroke-width="10"/><path d="M69 38 L75 70 L79 100" fill="none" stroke-width="10"/>
<path d="M43 102 L41 150 L41 196" fill="none" stroke-width="14"/><path d="M57 102 L59 150 L59 196" fill="none" stroke-width="14"/></g>`;
const M = {
  f: [['Nacken', 50, 30, 5, 2.6, 0], ['Schultern', 31, 41, 5.6, 6.6, -12], ['Schultern', 69, 41, 5.6, 6.6, 12], ['Brust', 42.5, 50, 8, 5.8, -6], ['Brust', 57.5, 50, 8, 5.8, 6], ['Bizeps', 26, 58, 3.6, 8.5, 10], ['Bizeps', 74, 58, 3.6, 8.5, -10],
    ['Unterarme', 22.6, 85, 3.3, 10, 6], ['Unterarme', 77.4, 85, 3.3, 10, -6], ['Bauch', 50, 74, 6.6, 14, 0], ['Seitliche Bauchmuskeln', 39.5, 77, 3.2, 10, -8], ['Seitliche Bauchmuskeln', 60.5, 77, 3.2, 10, 8],
    ['Hüftbeuger', 44, 99, 3.6, 5, 25], ['Hüftbeuger', 56, 99, 3.6, 5, -25], ['Hüfte', 44, 99, 3.6, 5, 25], ['Hüfte', 56, 99, 3.6, 5, -25], ['Beinstrecker', 41.5, 128, 6, 17, 3], ['Beinstrecker', 58.5, 128, 6, 17, -3],
    ['Adduktoren', 46.8, 121, 2.4, 11, -4], ['Adduktoren', 53.2, 121, 2.4, 11, 4], ['Schienbein', 40.6, 170, 3.2, 13, 1], ['Schienbein', 59.4, 170, 3.2, 13, -1]],
  b: [['Nacken', 50, 33, 11, 5, 0], ['Oberer Rücken', 50, 45, 13, 7.5, 0], ['Schultern', 31, 41, 5.6, 6.6, -12], ['Schultern', 69, 41, 5.6, 6.6, 12], ['Trizeps', 26, 59, 3.6, 8.5, 10], ['Trizeps', 74, 59, 3.6, 8.5, -10],
    ['Latissimus', 39.5, 63, 5.4, 13, 14], ['Latissimus', 60.5, 63, 5.4, 13, -14], ['Unterer Rücken', 50, 87, 6.5, 7, 0], ['Unterarme', 22.6, 85, 3.3, 10, 6], ['Unterarme', 77.4, 85, 3.3, 10, -6],
    ['Gesäß', 44, 107, 7, 7.6, 0], ['Gesäß', 56, 107, 7, 7.6, 0], ['Beinbeuger', 41.5, 134, 5.8, 16, 3], ['Beinbeuger', 58.5, 134, 5.8, 16, -3], ['Waden', 40.6, 167, 4.6, 12, 2], ['Waden', 59.4, 167, 4.6, 12, -2]],
};
function muscleMap(list) {
  const id = 'mm' + (++uid);
  const side = (k, label) => {
    let i = 0;
    const els = M[k].map(([n, x, y, rx, ry, r]) => { const on = list.includes(n); if (n === 'Hüfte' && !on) return ''; if (n === 'Hüftbeuger' && !on && list.includes('Hüfte')) return '';
      return `<ellipse class="${on ? 'mm-on' : ''}" style="${on ? `animation-delay:${(i++) * .18}s` : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="${on ? `url(#${id}g)` : '#D4DAE6'}"/>`; }).join('');
    return `<figure><svg viewBox="12 0 76 204"><defs><radialGradient id="${id}g" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#6E7CFF"/><stop offset="1" stop-color="#3A4BFF"/></radialGradient><filter id="${id}f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>${BODY}<g class="mm-glow" filter="url(#${id}f)">${M[k].filter(m => list.includes(m[0])).map(([n, x, y, rx, ry, r]) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 1.5}" ry="${ry + 1.5}" transform="rotate(${r} ${x} ${y})" fill="#3A4BFF"/>`).join('')}</g>${els}</svg><figcaption>${label}</figcaption></figure>`;
  };
  return `<div class="body-map">${side('f', 'Vorne')}${side('b', 'Hinten')}</div>`;
}

/* UI-Icons */
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z"/></svg>',
  lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.3 2.7-.7.7 2.7 2.6 1.1-.7 2.7 1.6 2.4-2.3 1.6.3 2.8-2.8.4-1.3 2.5-2.5-1.2-2.5 1.2-1.3-2.5-2.8-.4.3-2.8L3 13l1.6-2.4L3.9 8l2.6-1.1.7-2.7 2.7.7z"/></svg>',
  tune: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12l6-6 6 6M6 18l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l6 6 6-6M6 12l6 6 6-6"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.8"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
};
window.RF_ART = { art, exArt, poseFor, eqIcon, muscleMap, I, CATBG };
})();
