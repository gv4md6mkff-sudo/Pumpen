(window.RF_BUILD = window.RF_BUILD || {}).figure = 82;
/* RINGFORM – zentrale Figurenbibliothek
   Eine Person, feste Proportionen, wiederverwendbare Körperteile, Skelett mit Gelenkwinkeln (FK) und Bodenkontakt (IK).
   Koordinaten: Einheiten ≈ cm/2, y wächst nach unten, Boden der Referenzübungen bei y = 97. */
(function () {
/* ---------- 1. Design-Tokens ---------- */
const T = {
  bone: { torso: 26, neck: 3.4, head: 7.6, upper: 14.5, fore: 13, thigh: 20, shin: 19.5, foot: 8.4, ankleH: 2.8, shoulderW: 8.6, hipW: 4.6 },
  width: { chest: 13.2, waist: 11, hip: 11.4, chestF: 21, waistF: 17, hipF: 19, neck: 4.4, upperA: 5.8, upperB: 4.6, foreA: 4.6, foreB: 3.6, thighA: 8.6, thighB: 6.4, shinA: 6.2, shinB: 4.2 },
  col: {
    skin: '#F2BC90', skinShade: '#D99B6E', skinFar: '#DDA67B',
    shirt: '#A3A6AB', shirtFar: '#8C9096', shorts: '#2C2D33', shortsFar: '#1F2024',
    shoe: '#2C2D33', sole: '#55575F', hair: '#6A4026', hairHi: '#8A5634',
    line: '#24252B', eye: '#24252B', floor: '#D9DBE0', shadow: 'rgba(20,22,40,.13)',
  },
  stroke: .95,          // Konturstärke (Einheiten)
  innerShade: .16,      // Deckkraft des dezenten Eigenschattens
};

/* ---------- 2. Mathe-Helfer ---------- */
const rad = d => d * Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = a => Math.hypot(a[0], a[1]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const f = v => (Math.round(v * 100) / 100).toString();
// Richtung eines Segments: Winkel 0 = senkrecht nach unten, positiv = in Blickrichtung (face = ±1)
const down = (a, face) => [Math.sin(rad(a)) * face, Math.cos(rad(a))];
// Rumpf: 0 = aufrecht, positiv = nach vorne geneigt
const up = (a, face) => [Math.sin(rad(a)) * face, -Math.cos(rad(a))];

/* Zwei-Glied-IK: von A nach Ziel Z mit Längen l1, l2; bend = +1/-1 wählt die Knickrichtung */
function ik2(A, Z, l1, l2, bend) {
  const d0 = sub(Z, A); let d = len(d0);
  d = Math.max(Math.abs(l1 - l2) + .01, Math.min(l1 + l2 - .001, d));
  const base = Math.atan2(d0[1], d0[0]);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const mid = add(A, [Math.cos(base + bend * a) * l1, Math.sin(base + bend * a) * l1]);
  const end = add(mid, mul(norm(sub(add(A, mul(norm(d0), d)), mid)), l2));
  return [mid, end];
}

/* ---------- 3. Skelett: Pose → Gelenkpunkte ----------
   Pose (Seitansicht): { face:±1, root:[x,y] Becken, t: Rumpfneigung°, h: Kopfneigung°,
     aN/aF: {sh, el} Schulter- und Ellenbogenwinkel  ODER  {to:[x,y], bend} Hand-Ziel (IK),
     lN/lF: {hip, knee, foot} Hüft-/Knie-/Fußwinkel ODER  {to:[x,y], bend, foot} Knöchel-Ziel (IK) } */
function solve(P) {
  const B = T.bone; const face = P.face || 1;
  const hip = P.root;
  const sh = add(hip, mul(up(P.t || 0, face), B.torso));
  const hd = up((P.t || 0) + (P.h || 0), face);
  const neckTop = add(sh, mul(hd, B.neck));
  const head = add(neckTop, mul(hd, B.head * .92));
  const arm = a => {
    if (a.to) { const [e, h] = ik2(sh, a.to, B.upper, B.fore, (a.bend || 1) * face); return [e, h]; }
    const e = add(sh, mul(down(a.sh, face), B.upper));
    return [e, add(e, mul(down(a.sh + (a.el || 0), face), B.fore))];
  };
  const leg = l => {
    let k, an;
    if (l.to) [k, an] = ik2(hip, l.to, B.thigh, B.shin, (l.bend || 1) * -face);
    else { k = add(hip, mul(down(l.hip, face), B.thigh)); an = add(k, mul(down(l.hip - (l.knee || 0), face), B.shin)); }
    const shinA = Math.atan2(an[0] - k[0], an[1] - k[1]) * face * 180 / Math.PI;
    const fa = l.foot != null ? l.foot : shinA + 90;   // absoluter Fußwinkel (90 = waagerecht nach vorne)
    const toe = add(an, mul(down(fa, face), B.foot));
    return [k, an, toe];
  };
  return { f: face > 0 ? 'R' : 'L', p: hip, n: sh, nt: neckTop, h: head, hd, aN: arm(P.aN), aF: arm(P.aF), lN: leg(P.lN), lF: leg(P.lF), fk: true };
}
/* Alte Punkt-Posen ergänzen (Fußspitze, Kopfrichtung), damit dieselben Bauteile sie zeichnen können */
function adapt(q) {
  if (q.fk) return q;
  const face = q.f === 'L' ? -1 : 1; const B = T.bone;
  const hd = norm(sub(q.h, q.n));
  const leg = l => { const [k, an] = l; const s = norm(sub(an, k)); const fd = q.f === 'F' ? [0, 1] : [-s[1] * face, s[0] * face]; return [k, an, add(an, mul(norm(add(mul(fd, .92), mul(s, .25))), q.f === 'F' ? 3.4 : B.foot))]; };
  return { ...q, hd, nt: add(q.n, mul(hd, B.neck)), lN: leg(q.lN), lF: leg(q.lF) };
}

/* ---------- 4. Körperkomponenten ---------- */
// Glied mit Muskelform: Breite wA → wB, Bauch (bul) an der Außenseite; runde Enden
function limb(A, B, wA, wB, bul = .4, side = 1) {
  const d = sub(B, A); const L = len(d) || 1; const n = [-d[1] / L, d[0] / L];
  const M = lp(A, B, .46); const wm = (wA + wB) / 2;
  const a1 = add(A, mul(n, wA / 2)), a2 = add(A, mul(n, -wA / 2)), b1 = add(B, mul(n, wB / 2)), b2 = add(B, mul(n, -wB / 2));
  const c1 = add(M, mul(n, (wm / 2 + (side > 0 ? bul : bul * .3)) * 1.22)), c2 = add(M, mul(n, -(wm / 2 + (side > 0 ? bul * .3 : bul)) * 1.22));
  const circ = (C, r) => `M${f(C[0] - r)} ${f(C[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  return `M${f(a1[0])} ${f(a1[1])}Q${f(c1[0])} ${f(c1[1])} ${f(b1[0])} ${f(b1[1])}L${f(b2[0])} ${f(b2[1])}Q${f(c2[0])} ${f(c2[1])} ${f(a2[0])} ${f(a2[1])}Z` + circ(A, wA / 2) + circ(B, wB / 2);
}
const P_ = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const ellipse = (c, dir, l, w, fill) => `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(l / 2)}" ry="${f(w / 2)}" fill="${fill}" transform="rotate(${f(Math.atan2(dir[1], dir[0]) * 180 / Math.PI)} ${f(c[0])} ${f(c[1])})"/>`;

const C = T.col, W = T.width;
function armParts(q, a, far) {
  const [e, h] = a; const sk = far ? C.skinFar : C.skin;
  const root = q.f === 'F' ? q._shoulder(a) : q.n;
  let s = P_(limb(root, e, W.upperA, W.upperB, .8), sk) + P_(limb(e, h, W.foreA, W.foreB, .45), sk);
  s += P_(limb(root, lp(root, e, .46), W.upperA + 1.4, W.upperA + .4, .3), far ? C.shirtFar : C.shirt);   // Ärmel
  const dir = norm(sub(h, e)); s += ellipse(add(h, mul(dir, 1.7)), dir, 4.8, 3.6, sk);                  // Hand
  return s;
}
function legParts(q, l, far) {
  const [k, an, toe] = l; const sk = far ? C.skinFar : C.skin; const face = q.f === 'L' ? -1 : 1;
  const root = q.f === 'F' ? q._hip(l) : q.p;
  let s = P_(limb(root, k, W.thighA, W.thighB, .7, -face), sk) + P_(limb(k, an, W.shinA, W.shinB, 1.1, q.f === 'F' ? 1 : -face), sk);
  s += P_(limb(lp(root, k, .1), lp(root, k, .52), W.thighA + .5, W.thighB + 1.4, .2), far ? C.shortsFar : C.shorts); // Hose
  // Schuh: Ferse am Knöchel, Spitze vorne, flache Sohle
  const fd = norm(sub(toe, an)); const nrm = [-fd[1], fd[0]];
  const up_ = q.f === 'F' ? [0, -1] : mul(nrm, -face);
  const heel = add(an, mul(fd, -1.6)), tip = add(toe, mul(fd, .6));
  const top1 = add(heel, mul(up_, 2.6)), top2 = add(lp(heel, tip, .55), mul(up_, 2.4)), bot1 = add(heel, mul(up_, -1.6)), bot2 = add(tip, mul(up_, -1.6));
  s += `<path d="M${f(top1[0])} ${f(top1[1])}L${f(top2[0])} ${f(top2[1])}Q${f(tip[0] + up_[0] * 1.6)} ${f(tip[1] + up_[1] * 1.6)} ${f(tip[0])} ${f(tip[1])}Q${f(tip[0] - up_[0] * 1.8)} ${f(tip[1] - up_[1] * 1.8)} ${f(bot2[0])} ${f(bot2[1])}L${f(bot1[0])} ${f(bot1[1])}Q${f(heel[0] - fd[0] * 1.8)} ${f(heel[1] - fd[1] * 1.8)} ${f(top1[0])} ${f(top1[1])}Z" fill="${C.shoe}"/>`;
  s += `<path d="M${f(bot1[0] + up_[0] * .6)} ${f(bot1[1] + up_[1] * .6)}L${f(bot2[0] + up_[0] * .6)} ${f(bot2[1] + up_[1] * .6)}" stroke="${C.sole}" stroke-width=".9" stroke-linecap="round"/>`;
  return s;
}
function torsoParts(q) {
  const front = q.f === 'F';
  const mid = lp(q.n, q.p, .55);
  let s = P_(limb(q.n, q.nt, W.neck, W.neck, 0), C.skin);
  s += P_(limb(q.n, mid, front ? W.chestF : W.chest, front ? W.waistF : W.waist, front ? .2 : .7), C.shirt);
  s += P_(limb(mid, lp(q.n, q.p, .86), front ? W.waistF : W.waist, front ? W.hipF : W.hip, .2), C.shirt);
  s += P_(limb(lp(q.n, q.p, .8), q.p, front ? W.hipF : W.hip, front ? W.hipF : W.hip, .1), C.shorts);
  return s;
}
function headParts(q) {
  const u = q.hd; const c = q.h; const R = T.bone.head; const face = q.f === 'L' ? -1 : 1;
  const ang = Math.atan2(u[1], u[0]) * 180 / Math.PI + 90;
  const rot = `transform="rotate(${f(ang)} ${f(c[0])} ${f(c[1])})"`;
  if (q.f === 'F') {
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(R * .9)}" ry="${f(R)}" fill="${C.skin}" ${rot}/>`;
    s += `<g ${rot}>`;
    s += `<ellipse cx="${f(c[0] - R * .9)}" cy="${f(c[1] + .6)}" rx="1.5" ry="2.2" fill="${C.skin}"/><ellipse cx="${f(c[0] + R * .9)}" cy="${f(c[1] + .6)}" rx="1.5" ry="2.2" fill="${C.skin}"/>`;
    s += `<path d="M${f(c[0] - R * .95)} ${f(c[1] - .4)}Q${f(c[0] - R * 1.05)} ${f(c[1] - R * 1.15)} ${f(c[0])} ${f(c[1] - R * 1.08)}Q${f(c[0] + R * 1.05)} ${f(c[1] - R * 1.15)} ${f(c[0] + R * .95)} ${f(c[1] - .4)}Q${f(c[0] + R * .6)} ${f(c[1] - R * .55)} ${f(c[0])} ${f(c[1] - R * .5)}Q${f(c[0] - R * .6)} ${f(c[1] - R * .55)} ${f(c[0] - R * .95)} ${f(c[1] - .4)}Z" fill="${C.hair}"/>`;
    s += `</g>`;
    return s;
  }
  // Profil: Kopf leicht oval, Haar über Oberkopf und Hinterkopf mit Stirnlocke, Ohr, Nase
  let s = `<g ${rot}>`;
  const cx = c[0], cy = c[1], fx = face;
  s += `<path d="M${f(cx - R * .95 * fx)} ${f(cy + R * .1)}Q${f(cx - R * 1.02 * fx)} ${f(cy - R * 1.02)} ${f(cx + R * .05 * fx)} ${f(cy - R * 1.02)}Q${f(cx + R * .98 * fx)} ${f(cy - R * .9)} ${f(cx + R * .98 * fx)} ${f(cy + R * .05)}L${f(cx + R * 1.12 * fx)} ${f(cy + R * .32)}L${f(cx + R * .96 * fx)} ${f(cy + R * .42)}Q${f(cx + R * .92 * fx)} ${f(cy + R * .98)} ${f(cx + R * .1 * fx)} ${f(cy + R * .98)}Q${f(cx - R * .7 * fx)} ${f(cy + R * .9)} ${f(cx - R * .95 * fx)} ${f(cy + R * .1)}Z" fill="${C.skin}"/>`;
  s += `<path d="M${f(cx - R * 1.0 * fx)} ${f(cy + R * .35)}Q${f(cx - R * 1.12 * fx)} ${f(cy - R * 1.12)} ${f(cx + R * .25 * fx)} ${f(cy - R * 1.06)}Q${f(cx + R * 1.02 * fx)} ${f(cy - R * .9)} ${f(cx + R * .9 * fx)} ${f(cy - R * .28)}Q${f(cx + R * .55 * fx)} ${f(cy - R * .62)} ${f(cx + R * .05 * fx)} ${f(cy - R * .5)}Q${f(cx - R * .12 * fx)} ${f(cy - R * .05)} ${f(cx - R * .38 * fx)} ${f(cy + R * .4)}Q${f(cx - R * .7 * fx)} ${f(cy + R * .55)} ${f(cx - R * 1.0 * fx)} ${f(cy + R * .35)}Z" fill="${C.hair}"/>`;
  s += `<ellipse cx="${f(cx - R * .18 * fx)}" cy="${f(cy + R * .18)}" rx="1.45" ry="2.1" fill="${C.skin}"/>`;
  s += `</g>`;
  return s;
}
// Gesichtsdetails (ohne Kontur-Filter, sonst würden sie verdickt)
function faceDetails(q) {
  const u = q.hd; const c = q.h; const R = T.bone.head; const face = q.f === 'L' ? -1 : 1;
  const ang = Math.atan2(u[1], u[0]) * 180 / Math.PI + 90;
  const rot = `transform="rotate(${f(ang)} ${f(c[0])} ${f(c[1])})"`;
  if (q.f === 'F') return `<g ${rot}><circle cx="${f(c[0] - 2.4)}" cy="${f(c[1] + .4)}" r=".72" fill="${C.eye}"/><circle cx="${f(c[0] + 2.4)}" cy="${f(c[1] + .4)}" r=".72" fill="${C.eye}"/><path d="M${f(c[0] - 1.3)} ${f(c[1] + 3.6)}q1.3 .9 2.6 0" fill="none" stroke="${C.eye}" stroke-width=".55" stroke-linecap="round"/></g>`;
  const cx = c[0], cy = c[1];
  return `<g ${rot}><circle cx="${f(cx + R * .52 * face)}" cy="${f(cy - R * .02)}" r=".72" fill="${C.eye}"/><path d="M${f(cx + R * .35 * face)} ${f(cy - R * .3)}l${f(1.6 * face)} -.25" stroke="${C.hair}" stroke-width=".65" stroke-linecap="round"/><path d="M${f(cx + R * .5 * face)} ${f(cy + R * .58)}q${f(.9 * face)} .35 ${f(1.6 * face)} -.15" fill="none" stroke="${C.eye}" stroke-width=".5" stroke-linecap="round"/><path d="M${f(cx - R * .23 * face)} ${f(cy + R * .1)}q${f(-.5 * face)} .5 0 1" fill="none" stroke="${C.skinShade}" stroke-width=".45"/></g>`;
}

/* ---------- 5. Zeichnen ---------- */
let uid = 0;
function defs(id) {
  const s = T.stroke;
  return `<defs><filter id="${id}o" x="-15%" y="-15%" width="130%" height="130%">
<feMorphology in="SourceAlpha" operator="dilate" radius="${s}" result="d"/><feFlood flood-color="${C.line}"/><feComposite in2="d" operator="in" result="o"/>
<feOffset in="SourceAlpha" dx="-1.1" dy="-1.1" result="of"/><feComposite in="SourceAlpha" in2="of" operator="out" result="sh"/><feFlood flood-color="#3A2010" flood-opacity="${T.innerShade}"/><feComposite in2="sh" operator="in" result="sh2"/>
<feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sh2"/></feMerge></filter></defs>`;
}
function draw(q0, opts = {}) {
  const q = adapt(q0); const id = 'fg' + (++uid);
  if (q.f === 'F') {
    const ax = norm(sub(q.p, q.n)); const side = [-ax[1], ax[0]];
    const sideOf = pt => Math.sign((pt[0] - q.n[0]) * side[0] + (pt[1] - q.n[1]) * side[1]) || 1;
    q._shoulder = a => add(q.n, add(mul(side, T.bone.shoulderW * sideOf(a[0]) * .92), mul(ax, 2.2)));
    q._hip = l => add(q.p, mul(side, T.bone.hipW * sideOf(l[0])));
  }
  const g = body => `<g filter="url(#${id}o)">${body}</g>`;
  let s = defs(id);
  if (opts.shadow !== false) { const xs = [q.lN[2][0], q.lF[2][0], q.lN[1][0], q.p[0]]; const fy = opts.floor != null ? opts.floor : Math.max(q.lN[2][1], q.lF[2][1]) + 1.8; s += `<ellipse cx="${f(xs.reduce((a, v) => a + v, 0) / xs.length)}" cy="${f(fy)}" rx="${f(Math.max(14, Math.abs(q.lN[2][0] - q.p[0]) + 10))}" ry="2.3" fill="${C.shadow}"/>`; }
  const behindHead = q.f !== 'F' && q.hd[1] > .2;   // Kopf nach unten (z. B. Stütz): Kopf vor dem Rumpf zeichnen ist dann richtig
  s += g(legParts(q, q.lF, true) + armParts(q, q.aF, true));
  s += g(torsoParts(q) + (behindHead ? '' : ''));
  s += g(headParts(q)) + faceDetails(q);
  s += g(legParts(q, q.lN, false));
  s += g(armParts(q, q.aN, false));
  return s;
}

/* ---------- 6. Bewegungsbibliothek ---------- */
const EASE = { inOut: t => .5 - Math.cos(Math.PI * t) / 2, inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const TIMING = { move: 1000, hold: 700, slow: 1500, ease: 'inOut' };   // wiederverwendbare Animationsparameter

// Grundposen (Seitansicht, Blick rechts). Füße stehen bei y = 97 (Sohle), Knöchel bei 97 − 2.8.
const FY = 97, AY = FY - T.bone.ankleH;
const POSES = {
  stand:      { root: [50, AY - T.bone.thigh - T.bone.shin + .2], t: 2, h: 0, aN: { sh: 6, el: 10 }, aF: { sh: -2, el: 12 }, lN: { to: [52, AY], bend: 1, foot: 90 }, lF: { to: [48.5, AY], bend: 1, foot: 90 } },
  squatMid:   { root: [45, 66], t: 20, h: -4, aN: { sh: 52, el: 8 }, aF: { sh: 48, el: 10 }, lN: { to: [52, AY], bend: 1, foot: 90 }, lF: { to: [48.5, AY], bend: 1, foot: 90 } },
  squatDeep:  { root: [39, 75.5], t: 36, h: -14, aN: { sh: 86, el: 2 }, aF: { sh: 82, el: 4 }, lN: { to: [52, AY], bend: 1, foot: 90 }, lF: { to: [48.5, AY], bend: 1, foot: 90 } },
  // Plank: Hände fest bei x=72, Fußspitzen fest; Rumpf und Hüfte bewegen sich, Beine per IK
  plankKnee:  { root: [49.1, 82.5], t: 56.1, h: 6, aN: { to: [72, 95.3], bend: -1 }, aF: { to: [70, 95.3], bend: -1 }, lN: { to: [13, 93], bend: 1, foot: -40 }, lF: { to: [13, 93], bend: 1, foot: -40 } },
  plankHigh:  { root: [49.46, 77.93], t: 67.5, h: 3, aN: { to: [72, 95.3], bend: -1 }, aF: { to: [70, 95.3], bend: -1 }, lN: { to: [13, 93], bend: 1, foot: -40 }, lF: { to: [13, 93], bend: 1, foot: -40 } },
  // Einbeinstand: Standbein (fern) fest, Spielbein (nah) per Gelenkwinkel
  balance0:   { root: [50, AY - T.bone.thigh - T.bone.shin + .2], t: 1, h: 0, aN: { sh: 8, el: 14 }, aF: { sh: -4, el: 14 }, lN: { hip: 0, knee: 0, foot: 90 }, lF: { to: [49.5, AY], bend: 1, foot: 90 } },
  balanceMid: { root: [50.2, AY - T.bone.thigh - T.bone.shin + .4], t: 0, h: 0, aN: { sh: 24, el: 30 }, aF: { sh: 14, el: 28 }, lN: { hip: 48, knee: 62, foot: 108 }, lF: { to: [49.5, AY], bend: 1, foot: 90 } },
  balanceUp:  { root: [50.4, AY - T.bone.thigh - T.bone.shin + .6], t: -1, h: -2, aN: { sh: 32, el: 52 }, aF: { sh: 26, el: 48 }, lN: { hip: 92, knee: 96, foot: 112 }, lF: { to: [49.5, AY], bend: 1, foot: 90 } },
};
POSES.stand.lN.hip = 0;

// Bewegungsabläufe: Schritte = Pose, Dauer, Halten, Beschriftung; optional kleine Atem-/Balancebewegung beim Halten
const M = (view, floor, steps, extra = {}) => ({ view, floor, steps, ...extra });
const MOTIONS = {
  squat: M('R', FY, [
    ['stand', TIMING.move, 700, '1 · Ausgangsposition'],
    ['squatMid', 900, 150, '2 · Abwärtsbewegung'],
    ['squatDeep', 800, 900, '3 · Endposition'],
    ['squatMid', 800, 0, '4 · Kraftvoll aufrichten'],
    ['stand', 700, 300, '4 · Kraftvoll aufrichten'],
  ]),
  plank: M('R', FY, [
    ['plankKnee', 900, 900, '1 · Ausgangsposition'],
    ['plankHigh', 1300, 0, '2 · Knie lösen, Körper strecken'],
    ['plankHigh', 10, 2600, '3 · Endposition: halten'],
    ['plankKnee', 1100, 300, '1 · Ausgangsposition'],
  ], { breathe: 'plankHigh' }),
  balance: M('R', FY, [
    ['balance0', 900, 700, '1 · Stand'],
    ['balanceMid', 900, 100, '2 · Bein heben'],
    ['balanceUp', 700, 2600, '3 · Balance halten'],
    ['balance0', 1100, 300, '1 · Stand'],
  ], { sway: 'balanceUp' }),
};
// Zuordnung Übung → Bewegungsablauf (weitere Übungen hier ergänzen)
const ASSIGN = [
  [/^Kniebeuge Körpergewicht$|^Unterstützte Kniebeugen$|^Goblet Kniebeugen$|^Sit Downs$/, 'squat'],
  [/^Brett$|^Plank$/, 'plank'],
  [/^Einbeinstand$|^Kniehub$/, 'balance'],
];
function motionFor(ex) { const n = ex.name || ex; for (const [re, k] of ASSIGN) if (re.test(n)) return k; return null; }

/* Interpolation zweier Posen in Gelenkwinkeln bzw. Zielpunkten */
function mixP(A, B, t) {
  const o = { face: B.face || A.face || 1 };
  const num = (a, b) => (a == null ? b : b == null ? a : lerp(a, b, t));
  const pt = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  o.root = pt(A.root, B.root); o.t = num(A.t, B.t); o.h = num(A.h, B.h);
  for (const k of ['aN', 'aF', 'lN', 'lF']) {
    const a = A[k], b = B[k];
    if (a.to && b.to) o[k] = { to: pt(a.to, b.to), bend: b.bend, foot: num(a.foot, b.foot) };
    else if (!a.to && !b.to) o[k] = { sh: num(a.sh, b.sh), el: num(a.el, b.el), hip: num(a.hip, b.hip), knee: num(a.knee, b.knee), foot: num(a.foot, b.foot) };
    else o[k] = t < .5 ? a : b;
  }
  // Mischung FK/IK beim Bein (z. B. Spielbein): über die gelösten Winkel gehen
  for (const k of ['lN', 'lF']) {
    const a = A[k], b = B[k];
    if (!!a.to !== !!b.to) { const sa = solve({ ...A }), sb = solve({ ...B }); const ang = (q, kk) => { const [kn, an] = q[kk]; const face = 1; const th = Math.atan2(kn[0] - q.p[0], kn[1] - q.p[1]) * 180 / Math.PI * face; const sn = Math.atan2(an[0] - kn[0], an[1] - kn[1]) * 180 / Math.PI * face; return { hip: th, knee: th - sn }; };
      const x = ang(sa, k), y = ang(sb, k); o[k] = { hip: lerp(x.hip, y.hip, t), knee: lerp(x.knee, y.knee, t), foot: num(a.foot, b.foot) }; }
  }
  return o;
}
function poseAt(motion, ms) {
  const mo = MOTIONS[motion]; const st = mo.steps; const total = st.reduce((a, s) => a + s[1] + s[2], 0);
  let t = ms % total, acc = 0;
  for (let i = 0; i < st.length; i++) {
    const [to, mv, hold, txt] = st[i]; const from = st[(i - 1 + st.length) % st.length][0];
    if (t < acc + mv) { const k = EASE[TIMING.ease]((t - acc) / mv); return { pose: mixP(POSES[from], POSES[to], k), txt, i }; }
    acc += mv;
    if (t < acc + hold) {
      const P = JSON.parse(JSON.stringify(POSES[to])); const ph = (t - acc) / 1000;
      if (mo.breathe === to) { P.root = [P.root[0], P.root[1] + Math.sin(ph * 2.6) * .35]; }
      if (mo.sway === to) { P.t += Math.sin(ph * 1.9) * 1.1; P.root = [P.root[0] + Math.sin(ph * 1.9 + .6) * .25, P.root[1]]; P.aN.sh += Math.sin(ph * 2.3) * 2; }
      return { pose: P, txt, i, hold: true };
    }
    acc += hold;
  }
  return { pose: POSES[st[0][0]], txt: st[0][3], i: 0 };
}
function totalMs(motion) { return MOTIONS[motion].steps.reduce((a, s) => a + s[1] + s[2], 0); }
function frame(motion, ms) { const r = poseAt(motion, ms); return { q: solve(r.pose), txt: r.txt, i: r.i }; }
// Ausschnitt: alle Gelenke über den Ablauf abtasten
function bounds(motion) {
  const pts = []; const tot = totalMs(motion);
  for (let ms = 0; ms < tot; ms += 60) { const q = frame(motion, ms).q; pts.push(q.h, q.n, q.p, ...q.aN, ...q.aF, ...q.lN, ...q.lF); }
  return pts;
}

window.FIGURE = { T, solve, adapt, draw, limb, ik2, POSES, MOTIONS, TIMING, ASSIGN, motionFor, frame, totalMs, bounds, poseAt };
})();
