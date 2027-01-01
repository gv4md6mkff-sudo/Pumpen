(window.RF_BUILD = window.RF_BUILD || {}).art = 85;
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
    [/Iron Cross|L-Sitz|V-Sitz|Compressions|Stütz|Dips|Muscle Up|Transition|Aufschwünge/, /Dips/.test(n) ? 'dip' : /L-Sitz|V-Sitz|Compress/.test(n) ? 'lsit' : 'support'],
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
let flowSlow = false; const flowBad = new Set();
function exArt(ex, light = false, mode = 'thumb') {
  const C = window.RF_CONFIG || {}; const MI = window.RF_MEDIA;
  // Großansicht (Detail & Training): 3D-Animation; bis sie geladen ist, die gezeichnete Animation
  const v = C.mediaV ? '?v=' + C.mediaV : '';
  // Eigener Clip nur, wenn es keine Einzelbild-Animation gibt
  if (mode === 'video' && C.videos && ex && ex.slug && MI && MI.vid && MI.vid.has(ex.slug) && !(MI.steps && MI.steps[ex.slug] && MI.steps[ex.slug].a)) return `<video class="clip" src="${C.mediaDir || 'media/'}${ex.slug}.${C.videoExt || 'mp4'}${v}" poster="${MI.img.has(ex.slug) ? (C.mediaDir || 'media/') + ex.slug + '.jpg' + v : ''}" autoplay muted loop playsinline preload="auto"></video>`;
  // Bildfolgen liegen gesammelt in Sammelbildern (steps/sheetN.jpg); y = Zeile im Sammelbild
  const sqImg = (Q, slug, d, v) => Q.s != null ? { y: Q.y || 0, img: `<image href="${d}steps/sheet${Q.s}.jpg${v}" width="${Q.sw}" height="${Q.sh}"/>` } : { y: 0, img: `<image href="${d}steps/${slug}.jpg${v}" width="${Q.n * (Q.w || 1000)}" height="${Q.h || 800}"/>` };
  // Bildfolge vorhanden: Schritt-Animation (Einzelbilder weich überblendet)
  const SQ = MI && MI.steps && ex && ex.slug && MI.steps[ex.slug];
  // Flüssige Bewegung: viele Einzelbilder, hart umgeschaltet (kein Überblenden, Geräte bleiben fix)
  if (mode === 'video' && SQ && SQ.a && !flowBad.has(ex.slug)) return `<div class="flow" data-s="${ex.slug}"><canvas width="${SQ.a.w}" height="${SQ.a.h}"></canvas><div class="lbl">1 · ${(SQ.labels || [''])[0] || ''}</div><div class="dots">${'<i class="on"></i>' + '<i></i>'.repeat(SQ.n - 1)}</div><button class="slow${flowSlow ? ' on' : ''}" onclick="event.stopPropagation();RF_FLOW.slow()">Zeitlupe</button></div>`;
  if (mode === 'video' && SQ) { const d = C.mediaDir || 'media/'; let s = '';
    // Eine Datei je Übung (Bildstreifen); jedes Feld wird per SVG-Ausschnitt gezeigt
    const W = SQ.w || 1000, H = SQ.h || 800, G = sqImg(SQ, ex.slug, d, v);
    for (let k = 0; k < SQ.n; k++) s += `<svg class="fr${k === 0 ? ' on' : ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><svg width="${W}" height="${H}" viewBox="${k * W} ${G.y} ${W} ${H}">${G.img}</svg></svg>`;
    const L = (SQ.labels || []).map(x => String(x).replace(/"/g, '&quot;')).join('|');
    return `<div class="stepani" data-labels="${L}">${s}<div class="lbl">1 · ${(SQ.labels || [''])[0] || ''}</div><div class="dots">${'<i class="on"></i>' + '<i></i>'.repeat(SQ.n - 1)}</div></div>`; }
  // Vorschau einer Übung mit Bildfolge: mittleres Bild des Streifens
  if (mode !== 'video' && SQ) { const d = C.mediaDir || 'media/', W = SQ.w || 1000, H = SQ.h || 800, k = Math.floor(SQ.n / 2);
    return `<svg class="sqthumb" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="position:absolute;inset:0;width:100%;height:100%;background:#EFEFEF"><svg width="${W}" height="${H}" viewBox="${k * W} ${sqImg(SQ, ex.slug, d, v).y} ${W} ${H}">${sqImg(SQ, ex.slug, d, v).img}</svg></svg>`; }
  const hasImg = ex.slug && MI && C.images && MI.img.has(ex.slug);
  // Ohne Foto: gezeichneter Bewegungsablauf (groß animiert, klein als Standbild)
  const base = !hasImg && window.RF_ANIM && ex.name ? window.RF_ANIM.svg(ex, mode === 'video') : art(poseFor(ex), { bg: CATBG[ex.cat] || CATBG.hero });
  if (!ex.slug || !MI) return base;
  const dir = C.mediaDir || 'media/';
  let s = base;
  if (C.images && MI.img.has(ex.slug)) s += `<img src="${dir}${ex.slug}.${C.imageExt || 'jpg'}${C.mediaV ? '?v=' + C.mediaV : ''}" loading="lazy" alt="" onerror="this.remove()">`;
  if (mode === 'video' && C.videos && MI.vid.has(ex.slug)) s += `<video src="${dir}${ex.slug}.${C.videoExt || 'mp4'}" autoplay muted loop playsinline preload="metadata" onerror="this.remove()"></video>`;
  return s;
}

/* Schritt-Animation: alle sichtbaren Bildfolgen gemeinsam weiterschalten (zügig: 0,25 s Überblendung, 0,9 s Halten) */
(function () {
  if (typeof document === 'undefined' || typeof setInterval === 'undefined') return;
  setInterval(() => {
    if (document.hidden) return;
    document.querySelectorAll('.stepani').forEach(el => {
      const imgs = el.querySelectorAll('.fr'), n = imgs.length; if (!n) return;
      const i = ((+el.dataset.i || 0) + 1) % n; el.dataset.i = i;
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      el.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
      const L = (el.dataset.labels || '').split('|'); const lb = el.querySelector('.lbl'); if (lb) lb.textContent = L[i] ? (i + 1) + ' · ' + L[i] : '';
    });
  }, 1150);
})();

/* Flüssige Bewegung: Einzelbilder aus media/anim/ abspielen.
   index.json → steps[slug].a = { f: Datei, o, l: Byte-Lage darin, w, h: Bildgröße, c: Spalten, k: Schritt je Einzelbild (positiv = Schlüsselbild), lp: Endlosschleife, ow: nur vorwärts (Negative) }
   Anfang und Ende werden gehalten, dazwischen 90 ms je Bild; Schritte ohne Zwischenbilder stehen 750 ms. Ohne Schleife läuft die Folge vorwärts und wieder zurück. */
window.RF_FLOW = (function () {
  const imgs = new Map(), live = new WeakMap(); const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  const files = new Map();
  // Datei holen (mehrere WebP-Bilder hintereinander) und nur das Bild dieser Übung dekodieren
  function load(src, a) {
    const key = src + '#' + a.o; let o = imgs.get(key); if (o) return o;
    o = { im: new Image(), ok: false, bad: false }; imgs.set(key, o); if (imgs.size > 5) { const [k0, v0] = imgs.entries().next().value; imgs.delete(k0); if (v0.url) URL.revokeObjectURL(v0.url); }
    let f = files.get(src); if (!f) { f = fetch(src).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); files.set(src, f); f.catch(() => files.delete(src)); if (files.size > 4) files.delete(files.keys().next().value); }
    f.then(b => { o.im.onload = () => { o.ok = true; }; o.im.onerror = () => { o.bad = true; }; o.url = URL.createObjectURL(new Blob([b.slice(a.o, a.o + a.l)], { type: 'image/webp' })); o.im.src = o.url; }).catch(() => { o.bad = true; }); return o;
  }
  // Abspielliste [Bild, Dauer ms, Schritt]
  function plan(a, n) {
    const K = a.k, N = K.length, step = K.map(Math.abs), key = K.map(v => v > 0), L = [], T = 90;
    const cut = i => (i > 0 && key[i - 1]) || (i < N - 1 && key[i + 1]);   // harter Schnitt zum Nachbarbild: länger zeigen
    const dur = i => key[i] ? (i === 0 ? 900 : i === N - 1 && !a.lp ? 1300 : a.lp && n === 3 ? 500 : cut(i) ? 750 : 180) : T;
    for (let i = 0; i < N; i++) if (!calm || key[i]) L.push([i, calm ? 1400 : dur(i), step[i] - 1]);
    if (!a.lp && !a.ow) for (let i = N - 2; i > 0; i--) if (!calm || key[i]) { let b = i; while (!key[b]) b--; L.push([i, calm ? 1400 : key[i] ? (cut(i) ? 750 : 120) : T, step[b] - 1]); }
    return L;
  }
  function tick() {
    if (document.hidden) return; const now = performance.now(); const C = window.RF_CONFIG || {}, MI = window.RF_MEDIA; if (!MI || !MI.steps) return;
    for (const el of document.getElementsByClassName('flow')) {
      let st = live.get(el);
      if (!st) { const SQ = MI.steps[el.dataset.s]; if (!SQ || !SQ.a) continue; st = { a: SQ.a, lab: SQ.labels || [], pl: plan(SQ.a, SQ.n), i: -1, at: 0, ln: -1, o: load((C.mediaDir || 'media/') + 'anim/a' + SQ.a.f + '.webp' + (C.mediaV ? '?v=' + C.mediaV : ''), SQ.a) }; live.set(el, st); }
      if (st.o.bad) { flowBad.add(el.dataset.s); const h = document.createElement('div'); h.innerHTML = exArt({ slug: el.dataset.s, name: '' }, false, 'video'); if (h.firstChild) el.replaceWith(h.firstChild); return; }
      if (!st.o.ok || now < st.at) continue;
      st.i = (st.i + 1) % st.pl.length; const [f, d, l] = st.pl[st.i], a = st.a; st.at = (now - st.at < 60 ? st.at : now) + d * (flowSlow ? 4 : 1);
      const cv = el.firstChild, g = cv.getContext('2d'); g.drawImage(st.o.im, (f % a.c) * a.w, Math.floor(f / a.c) * a.h, a.w, a.h, 0, 0, a.w, a.h);
      if (l !== st.ln) { st.ln = l; const b = el.querySelector('.lbl'); if (b) b.textContent = st.lab[l] ? (l + 1) + ' · ' + st.lab[l] : ''; el.querySelectorAll('.dots i').forEach((x, k) => x.classList.toggle('on', k === l)); }
    }
  }
  if (typeof document !== 'undefined' && typeof setInterval !== 'undefined') setInterval(tick, 30);
  return { slow() { flowSlow = !flowSlow; document.querySelectorAll('.flow .slow').forEach(b => b.classList.toggle('on', flowSlow)); } };
})();

/* Bildfolge (Ablauf in Einzelbildern), falls vorhanden */
function seqHTML(ex) {
  const C = window.RF_CONFIG || {}, MI = window.RF_MEDIA;
  if (!ex || !ex.slug || !MI || !MI.seq || !MI.seq.has(ex.slug)) return '';
  return `<h3 class="t">Ablauf in Bildern</h3><div class="seqimg"><img src="${C.mediaDir || 'media/'}seq/${ex.slug}.jpg${C.mediaV ? '?v=' + C.mediaV : ''}" loading="lazy" alt="Bildfolge ${ex.name}"></div>`;
}

/* Equipment-Icons */
const EQI = {};
const eqIcon = n => `<svg viewBox="0 0 100 100">${EQI[n] || ''}</svg>`;

/* Muskelkarte: anatomische Figur (vorne/hinten), beanspruchte Muskeln blau – 4 Stile (flach, leuchtend, plastisch, kontur) */
// Rechte Körperhälfte (x ≥ 50), wird gespiegelt
const SIL = 'M50 22 L54 22 L54.5 27 Q60 29 66 31 Q71.5 33 72.5 39 Q74 47 74.5 56 Q76 63 77.5 70 Q80.5 80 82 91 Q85.5 95 86 100 Q85.5 105 82.5 107 Q80.5 106 80.5 103 Q78.5 99 78 94 Q74 84 71 74 Q69 67 68.5 61 Q66.5 53 65 47 Q64 55 63 61 Q61.5 69 62 76 Q65 84 65.5 92 Q66 108 63.5 124 Q62 130 61.5 134 Q63 146 61 160 Q59 171 58.5 179 Q61 186 61.5 191 Q57 194 52.5 193 Q51.8 186 52.5 179 Q52 168 52 158 Q51.6 146 52.3 134 Q51.5 126 51.5 118 Q51 108 50 100 Z';
const MUS = {
  f: [
    ['Nacken', 'M54.3 25.5 Q59 28.5 64 30.8 Q58.5 31.5 54.6 30.2 Z'],
    ['Schultern', 'M64.2 31.2 Q70.8 31.6 72.3 38.5 Q72.2 44.5 68.4 47.2 Q65.6 41 63.2 35.4 Z'],
    ['Brust', 'M50.8 33 Q58 30.6 63.4 33.8 Q66.4 39 66 43.6 Q61.5 48.2 55.5 48.4 Q51.8 47.6 50.8 45 Z'],
    ['Bizeps', 'M66.3 46.5 Q70.6 46.6 72.3 52.8 Q72.6 58.6 70.2 62.2 Q67.4 59 66.4 53.5 Z'],
    ['Unterarme', 'M69.6 63.2 Q74.6 64.4 77.4 72.6 Q79.8 81.5 80.6 89.2 Q77.6 86 75 79.8 Q71.4 71.5 69.6 63.2 Z'],
    ['Bauch', 'M51 49.5 Q55.8 49 57.4 50.4 L57.6 83 Q55 87.5 51 88.5 Z'],
    ['Seitliche Bauchmuskeln', 'M57.9 50.8 Q61.6 51.6 62.4 58 Q61.3 66 61.6 74.4 Q60 80.2 58 82.8 Z'],
    ['Hüftbeuger', 'M54.2 90.5 Q58.6 87.6 62.6 89.4 Q60.4 95 56.2 99.4 Q54.6 95 54.2 90.5 Z'],
    ['Adduktoren', 'M50.6 99.6 Q53.8 99 55.4 102.5 Q55.1 111 53 119.5 Q51.4 112 50.6 99.6 Z'],
    ['Beinstrecker', 'M55.9 100.5 Q61.5 92.5 64.8 99.5 Q65.4 112 61.8 126.2 Q58.3 129.6 54.5 127 Q53.4 121 54.2 114 Q54.4 106 55.9 100.5 Z'],
    ['Schienbein', 'M54.1 136 Q57.8 135.2 58.6 141 Q58.4 156 56.2 170.5 Q54.6 160 54.1 136 Z'],
    ['Waden', 'M58.9 137 Q61.6 139 61.4 147 Q60.4 156 58.9 160 Q59.6 148 58.9 137 Z'],
  ],
  b: [
    ['Nacken', 'M50.2 23.5 L54.2 23.5 L54.6 28.6 Q52 31 50.2 31.5 Z'],
    ['Oberer Rücken', 'M50.2 32 Q55.5 28.6 64 30.6 Q61.5 35.6 57.8 40.2 Q54.5 45.5 50.2 50 Z'],
    ['Schultern', 'M64.4 31.2 Q71 32 72.4 39 Q71.4 44.8 67.8 46 Q66 40 63.4 35.2 Z'],
    ['Trizeps', 'M66.6 46.6 Q71.6 47.4 72.8 54 Q72.4 60 69.9 62.4 Q67.2 57.8 66.6 46.6 Z'],
    ['Unterarme', 'M69.8 63.4 Q75 64.6 77.6 73 Q79.8 81.8 80.5 89 Q77.4 85.8 74.8 79.6 Q71.4 71.2 69.8 63.4 Z'],
    ['Latissimus', 'M58.4 41.4 Q62.6 38.4 64.6 44.5 Q63.6 55 61.2 64.5 Q58.4 71.6 54 76.6 Q51.6 66 52.6 55 Q55.2 46.4 58.4 41.4 Z'],
    ['Unterer Rücken', 'M50.4 66 Q53.4 70 55 78 Q56.2 83.5 54.6 87.6 Q52.2 87.8 50.4 87 Z'],
    ['Gesäß', 'M50.6 88.6 Q57.4 84.2 63.6 88.2 Q66.2 94.6 63.6 100.4 Q57.6 103.6 51.4 101.6 Q50.4 95 50.6 88.6 Z'],
    ['Beinbeuger', 'M52.4 104 Q58.4 101.8 63.2 105.4 Q63.4 116 60.4 128.4 Q57 130.6 53.6 127.6 Q52 116 52.4 104 Z'],
    ['Waden', 'M52.9 135.6 Q58.6 133 61.2 140 Q61.4 151 58.4 160.4 Q55.2 160.8 53.6 155 Q52.4 145 52.9 135.6 Z'],
  ],
};
// Muskelfaser-Linien (Detail, nur dekorativ)
const FIB = {
  f: 'M52 40 Q57 37 62 38 M52 44 Q57 42 63 41 M51.2 57 L57.2 57 M51.2 65 L57.3 65 M51.2 73 L57.4 73 M59.6 100 Q59.4 112 58.2 124 M62.4 102 Q62.2 112 60.6 122 M67.4 50 Q69 55 69.6 60 M71.6 67 Q74.4 74 77 82',
  b: 'M55 33 Q57.4 38 54 46 M60 46 Q60 56 57 66 M57.4 87.6 Q58.4 94 57 101 M57.8 105 Q57.6 116 56.8 127 M57 137 Q57.6 147 56.4 158 M68.8 50 Q70 55 70 60',
};
function muscleMap(list) {
  const id = 'mm' + (++uid); const st = window.RF_MMSTYLE || 'glow';
  const hasAny = n => list.includes(n) || (n === 'Hüftbeuger' && list.includes('Hüfte'));
  const activeFill = { flat: '#3A5BEF', glow: '#3A55F2', plastic: `url(#${id}p)`, outline: 'rgba(80,120,255,.32)' }[st];
  const side = (k, label) => {
    let i = 0;
    const mus = MUS[k].map(([n, d]) => { const on = hasAny(n); const dl = on ? `animation-delay:${(i++) * .15}s` : '';
      return on ? `<path d="${d}" fill="${activeFill}" stroke="${st === 'outline' ? '#3A5BEF' : st === 'plastic' ? '#2440C8' : 'none'}" stroke-width="${st === 'outline' ? .55 : .3}" class="${st === 'glow' ? 'mm-on' : ''}" style="${dl}" ${st === 'glow' ? `filter="url(#${id}g)"` : ''}/>`
        : `<path d="${d}" fill="url(#${id}m)" stroke="#C8C9CF" stroke-width=".35"/>`; }).join('');
    const glowUnder = st === 'glow' ? MUS[k].filter(([n]) => hasAny(n)).map(([, d], j) => `<path d="${d}" fill="#4A6BFF" class="mm-glow" style="animation-delay:${j * .15}s" filter="url(#${id}b)"/>`).join('') : '';
    const half = `<path d="${SIL}" fill="#E6E6EA" stroke="#CBCBD1" stroke-width=".5" stroke-linejoin="round"/>${glowUnder}${mus}<path d="${FIB[k]}" fill="none" stroke="#B9BAC2" stroke-width=".25" opacity=".55"/>`;
    return `<figure><svg viewBox="18 2 64 196"><defs>
<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7F7F9"/><stop offset="1" stop-color="#E3E3E8"/></linearGradient>
<radialGradient id="${id}p" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#7C97FF"/><stop offset=".55" stop-color="#3556F0"/><stop offset="1" stop-color="#1B33B8"/></radialGradient>
<filter id="${id}g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".4"/></filter>
<filter id="${id}b" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>
<g id="${id}H${k}">${half}</g><use href="#${id}H${k}" transform="translate(100 0) scale(-1 1)"/>
<path d="M50 22 L50 100" stroke="#D2D3D8" stroke-width=".3" opacity="${k === 'b' ? .8 : .4}"/>
<ellipse cx="50" cy="12.5" rx="6.6" ry="8.6" fill="#CDCDD2"/><path d="M47 20 Q50 23.5 53 20 L53.6 24 L46.4 24 Z" fill="#CDCDD2"/>
${st === 'plastic' ? '' : ''}</svg><figcaption>${label}</figcaption></figure>`;
  };
  return `<div class="body-map mmst-${st}">${side('f', 'Vorne')}${side('b', 'Hinten')}</div>`;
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
window.RF_ART = { art, exArt, seqHTML, poseFor, eqIcon, muscleMap, I, CATBG };
})();
