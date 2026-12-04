/* Luray Caverns walking map — prototype.
   All coordinates are pixels on map.webp (2000 x 1002).
   Add ?debug to the URL to see the path network and to read coordinates by tapping. */

const IMG = { w: 2000, h: 1002 };
const BOUNDS = { x0: 24, y0: 30, x1: 1960, y1: 956 };   // art inside the screenshot border

// ---- Path network: points the walker may pass through -----------------------
const NODES = {
  // stops (numbers are the brochure key)
  welcome:  [982, 479],    // 1 Welcome Center / Ticketing
  entrance: [381, 664],    // 2 Luray Caverns Entrance
  toytown:  [668, 404],    // 5 Toy Town Junction
  cars:     [790, 365],    // 7 Car and Carriage Caravan Museum
  ropes:    [960, 254],    // 8 Ropes Adventure Park
  maze:     [1084, 366],   // 9 The Garden Maze
  village:  [1478, 224],   // 21 Burner Barn / 17 Heartpine Café
  sluice:   [1462, 338],   // 12 Stonyman Mining Co Gem Sluice
  tower:    [1528, 786],   // 10 Luray Singing Tower
  // path joints (traced against the 20px grid in ?debug&view=x,y,scale)
  wA: [936, 470], wB: [880, 458], wC: [806, 454], gate: [779, 442], gB: [780, 410], j1: [784, 386],
  l1: [722, 390], l2: [672, 424], l3: [652, 468], l4: [668, 520], l5: [640, 560], l6: [556, 568], l7: [484, 563],
  c1: [412, 563], c2: [389, 572], c3: [381, 602],
  mA: [1040, 478], m1: [1061, 452], m2: [1061, 398],
  p1: [1048, 338], p2: [1022, 294], p3: [992, 263],
  e1: [1200, 386], r1: [1372, 388],
  r0: [1338, 298], v1: [1396, 272], v2: [1444, 242], g1: [1418, 300], g2: [1436, 326],
  r2: [1408, 540], r3: [1440, 676], t1: [1492, 726],
};
const EDGES = [
  // Welcome Center steps, along the edge of the parking lot, in through the gate
  ['welcome', 'wA'], ['wA', 'wB'], ['wB', 'wC'], ['wC', 'gate'], ['gate', 'gB'], ['gB', 'j1'], ['j1', 'cars'],
  ['j1', 'l1'], ['l1', 'l2'], ['l2', 'toytown'], ['l2', 'l3'], ['l3', 'l4'], ['l4', 'l5'], ['l5', 'l6'], ['l6', 'l7'],
  ['l7', 'c1'], ['c1', 'c2'], ['c2', 'c3'], ['c3', 'entrance'],
  ['welcome', 'mA'], ['mA', 'm1'], ['m1', 'm2'], ['m2', 'maze'],
  ['maze', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'ropes'],
  ['maze', 'e1'], ['e1', 'r1'], ['r1', 'r0'], ['r0', 'v1'], ['v1', 'v2'], ['v2', 'village'],
  ['v1', 'g1'], ['g1', 'g2'], ['g2', 'sluice'],
  ['r1', 'r2'], ['r2', 'r3'], ['r3', 't1'], ['t1', 'tower'],
];

// ---- Stops (labels follow the brochure key; copy adapted from the brochure) --
// tag: 'included' | 'extra' | 'none'
const STOPS = [
  { id: 'welcome', name: 'Welcome Center', label: [0, -92], tag: 'none', badge: 'Start here', slug: '',
    blurb: 'Tickets, a map, and no need to rush. One admission covers the caverns and most of what you can see from here.' },
  { id: 'entrance', name: 'Luray Caverns Entrance', label: [-60, -66], tag: 'included', slug: '',
    blurb: 'The reason you came. Down the covered walk and into a mile and a quarter of Dream Lake, Titania’s Veil and the Great Stalacpipe Organ.' },
  { id: 'toytown', name: 'Toy Town Junction', label: [-30, -96], tag: 'included', slug: 'toy-town-junction/',
    blurb: 'More than 30 trains and several thousand toys, all running on their own timetable. The Stalactite Café is next door.' },
  { id: 'cars', name: 'Car & Carriage Caravan', label: [0, -120], tag: 'included', slug: 'car-carriage-caravan-museum/',
    blurb: 'Over 140 cars, carriages and coaches from the 1760s to the 20th century. None of them in any hurry.' },
  { id: 'ropes', egg: 'jump', name: 'Rope Adventure Park', label: [-52, -92], tag: 'extra', slug: 'rope-adventure-park/',
    blurb: 'A three-level ropes course above the treeline. The only place on the grounds where your pulse is meant to go up.' },
  { id: 'maze', egg: 'lost', name: 'Garden Maze', label: [70, -150], tag: 'extra', slug: 'garden-maze/',
    blurb: 'An acre of hedge, one of the largest mazes in the Mid-Atlantic. Getting lost is the point.' },
  { id: 'village', name: 'Shenandoah Heritage Village', label: [10, -90], tag: 'included', slug: 'shenandoah-heritage-village/',
    blurb: 'A 19th-century farming community of restored buildings, with the Luray Valley Museum, the Heartpine Café and a vineyard.' },
  { id: 'sluice', egg: 'gem', name: 'Gem Sluice', label: [0, -64], tag: 'extra', slug: 'gem-sluice/',
    blurb: 'The Stonyman Mining Co, a working mining station. Pan for gems at whatever speed the water runs.' },
  { id: 'tower', egg: 'bells', name: 'Singing Tower', label: [112, -180], look: [46, -46], tag: 'none', badge: 'Across the road', slug: 'singing-tower/',
    blurb: 'A stone carillon beside the fountain. Sit on the grass and let the bells do the work.' },
];

const STROLL_LINES = [
  'No rush. The cave grows about an inch every 120 years.',
  'Nobody here is late for anything.',
  'Good things take time. So does the walk.',
  'The city can wait.',
  'Slow is the fastest way to see it.',
  'Drip by drip. Step by step.',
];

// ---- Pace --------------------------------------------------------------------
// An unhurried stroll, but no walk shorter than MIN or longer than MAX seconds.
const PACE = { pxPerSec: 78, min: 3.2, max: 7.5 };

// ---- Setup -------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const stage = $('#stage'), world = $('#world');
const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};

const state = {
  mode: 'intro',               // intro | idle | walking
  at: 'welcome', stopIndex: 0, visited: new Set(),
  pos: { x: NODES.welcome[0], y: NODES.welcome[1] },
  facing: 1, phase: 0, wave: 0,
  cam: { x: 700, y: 480, s: 1 },
  walk: null, t0: performance.now(),
};

// ---- Routing -----------------------------------------------------------------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ADJ = {};
for (const [a, b] of EDGES) { (ADJ[a] ||= []).push(b); (ADJ[b] ||= []).push(a); }

function route(from, to) {
  const best = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let cur = null;
    for (const n of open) if (cur === null || best[n] < best[cur]) cur = n;
    if (cur === to) break;
    open.delete(cur);
    for (const nb of ADJ[cur] || []) {
      const d = best[cur] + dist(NODES[cur], NODES[nb]);
      if (best[nb] === undefined || d < best[nb]) { best[nb] = d; prev[nb] = cur; open.add(nb); }
    }
  }
  const ids = [to];
  while (ids[0] !== from) ids.unshift(prev[ids[0]]);
  return ids.map((id) => NODES[id]);
}

// Round the corners: Catmull-Rom through the joints, resampled every few pixels.
function smooth(pts) {
  const out = [];
  const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const steps = Math.max(2, Math.ceil(dist(p1, p2) / 6));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t +
        (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - 3 * p2[a] + p3[a] - p0[a]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  const cum = [0];
  for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + dist(out[i - 1], out[i]));
  return { pts: out, cum, len: cum[cum.length - 1] };
}

function pointAt(path, d) {
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < d) i++;
  const span = path.cum[i] - path.cum[i - 1] || 1, f = (d - path.cum[i - 1]) / span;
  const a = path.pts[i - 1], b = path.pts[i];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], tx: b[0] - a[0], ty: b[1] - a[1] };
}

// ---- Walking -----------------------------------------------------------------
function walkTo(stopIndex) {
  const stop = STOPS[stopIndex];
  if (state.mode === 'walking' || stop.id === state.at) return;
  const path = smooth(route(state.at, stop.id));
  const dur = reduceMotion ? 0.01 : Math.min(PACE.max, Math.max(PACE.min, path.len / PACE.pxPerSec));
  state.walk = { path, dur, start: performance.now(), stopIndex, lastD: 0 };
  state.mode = 'walking';
  showStrolling();
  renderMarkers();
}

function arrive() {
  const w = state.walk;
  const end = pointAt(w.path, w.path.len);
  state.pos = { x: end.x, y: end.y };
  state.stopIndex = w.stopIndex;
  state.at = STOPS[w.stopIndex].id;
  state.visited.add(state.at);
  state.walk = null; state.mode = 'idle'; state.wave = performance.now(); state.egg = true;
  showStop(); renderMarkers();
}

// Where the camera looks at a stop: a little way from the walker toward the attraction.
const lookOf = (stop) => stop.look || [stop.label[0] * 0.3, stop.label[1] * 0.3];

// ---- Camera ------------------------------------------------------------------
function view() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const cardH = $('#card').hidden ? 0 : $('#card').offsetHeight;
  const wide = w >= 760;
  return { w, h, usableH: wide ? h : h - cardH, wide };
}
function coverScale(v) {
  return Math.max(v.w / (BOUNDS.x1 - BOUNDS.x0), v.h / (BOUNDS.y1 - BOUNDS.y0));
}
function followScale(v) {
  const want = v.wide ? Math.max(v.w / 900, v.h / 540) : Math.max(v.w / 240, v.usableH / 340);
  return Math.max(want, v.w / (BOUNDS.x1 - BOUNDS.x0), v.usableH / (BOUNDS.y1 - BOUNDS.y0));
}
function applyCamera() {
  const v = view(), c = state.cam;
  // keep the focus point centred in the part of the stage the card does not cover
  let tx = v.w / 2 - c.x * c.s, ty = v.usableH / 2 - c.y * c.s;
  tx = Math.min(-BOUNDS.x0 * c.s, Math.max(v.w - BOUNDS.x1 * c.s, tx));
  const floor = state.mode === 'intro' ? v.h : v.usableH;
  ty = Math.min(-BOUNDS.y0 * c.s, Math.max(floor - BOUNDS.y1 * c.s, ty));
  world.style.transform = `translate(${tx}px, ${ty}px) scale(${c.s})`;
}

// ---- The walker ----------------------------------------------------------------
// Drawn the way the map is drawn: a thin sepia ink line, flat washes from the map's
// own palette, a few hatch strokes for shade, and a paper-coloured gap around the
// figure where an engraver would leave the plate clean. About 27 map pixels tall.
const INK = '#4b3b2b', PAPER = '#f6ead0';
const walkerG = $('#walker'), trailG = $('#trail');
walkerG.innerHTML = `
  <g class="ground"><path d="M-4.5 .6 H3.5 M-2.5 1.9 H5.5 M0 3.1 H6.5"/></g>
  <g id="figure" filter="url(#handDrawn)">
    <g class="gap"><path id="gLegs"/><path id="gCoat"/><path id="gArms"/><circle id="gHead" r="2.5"/><path id="gHat"/></g>
    <path id="legB" class="leg"/><path id="armB" class="arm"/>
    <path id="coat" class="coat"/><path id="hatch" class="hatch"/>
    <path id="legF" class="leg"/><path id="armF" class="arm"/>
    <circle id="head" class="face" r="2.5"/>
    <path id="hat" class="hat"/>
  </g>
  <g id="props"></g>`;

// Arrival moves. The default is a tip of the hat; a few stops have their own.
// Each returns pose overrides for time t (seconds since arriving) and may draw props.
const NOTE = 'm-1.3 0 a1.3 .95 -20 1 0 2.6 0 a1.3 .95 -20 1 0 -2.6 0 m2.55 -.2 v-5 q1.4 .6 1.8 2';
const EGGS = {
  // Rope Adventure Park: two hops with both arms in the air
  jump(t) {
    if (t > 1.3) return null;
    const air = Math.abs(Math.sin(Math.PI * t / 0.65));
    return { lift: air * 5.5, tuck: air * 2.2, hands: [[3.6, -6.5], [-3.6, -6.5]] };
  },
  // Garden Maze: looks one way, then the other, scratching his head under a question mark
  lost(t, f) {
    if (t > 3.2) return null;
    const look = [1, -1, 1, -1, 1, 1, 1][Math.floor(t / 0.5)] || 1;
    const fade = Math.min(1, t / 0.3, (3.2 - t) / 0.4);
    return { face: f * look, scratch: Math.sin(t * 16) * 0.5,
      props: `<g transform="translate(6.5 ${-33 - Math.sin(t * 3) * 0.8})" opacity="${fade.toFixed(2)}">
        <path class="p-gap" d="M-1.7 -3 Q-1.7 -5.7 .1 -5.7 Q1.9 -5.7 1.9 -4 Q1.9 -2.7 .1 -2 L.1 -.9"/>
        <path class="p-ink" d="M-1.7 -3 Q-1.7 -5.7 .1 -5.7 Q1.9 -5.7 1.9 -4 Q1.9 -2.7 .1 -2 L.1 -.9"/>
        <circle class="p-fill" cx=".1" cy=".9" r=".55"/></g>` };
  },
  // Singing Tower: turns to the tower, cups an ear and sways while notes drift up from the belfry
  bells(t) {
    if (t > 6) return null;
    let notes = '';
    for (let i = 0; i < 5; i++) {
      const u = (t - i * 0.9) / 2.6;
      if (u <= 0 || u >= 1) continue;
      const x = 104 + i % 2 * 14 + Math.sin(u * 6 + i) * 4, y = -112 - u * 34;
      notes += `<path class="p-fill" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.5)" opacity="${Math.sin(u * Math.PI).toFixed(2)}" d="M0 0 ${NOTE}"/>`;
    }
    return { face: 1, lean: Math.sin(t * 2.6) * 5, ear: true, props: notes };
  },
  // Gem Sluice: stoops, then holds up what he found
  gem(t, f) {
    if (t > 3.6) return null;
    if (t < 1.1) { const d = Math.sin(Math.PI * t / 1.1); return { crouch: d * 4.2, lean: f * d * 20, hands: [[2 + 2 * d, 7.6], null] }; }
    const up = Math.min(1, (t - 1.1) / 0.35), down = Math.min(1, (3.6 - t) / 0.3), k = Math.min(up, down);
    const hx = 3.8, hy = -18.6 + 6 - k * 12.5, tw = 0.6 + 0.4 * Math.abs(Math.sin((t - 1.1) * 5));
    return { hands: [[hx, hy + 18.6], null], headTilt: -k,
      props: `<g transform="translate(${f * hx} ${hy - 1.6})" opacity="${k.toFixed(2)}">
        <path class="p-gem" d="M0 -1.9 L1.5 -.3 L0 1.6 L-1.5 -.3 Z"/>
        <path class="p-ink" opacity="${tw.toFixed(2)}" d="M0 -5.2 V-3.4 M3.6 -1.8 L2.4 -1.2 M-3.6 -1.8 L-2.4 -1.2 M2.6 -4.4 L1.8 -3.4 M-2.6 -4.4 L-1.8 -3.4"/></g>` };
  },
};

let lastProps = '';
function drawFigure(now) {
  const walking = state.mode === 'walking';
  // Hold each pose for a beat, like hand-drawn animation, rather than gliding.
  const ph = walking ? Math.round(state.phase / (Math.PI / 4)) * (Math.PI / 4) : 0;
  const swing = Math.sin(ph);
  const bob = walking ? Math.abs(Math.cos(ph)) * 0.7 : 0;

  // arrival move for this stop, if it has one and it is still playing
  const since = (now - state.wave) / 1000;
  const eggName = state.mode === 'idle' && state.egg ? STOPS[state.stopIndex].egg : null;
  const egg = (eggName && EGGS[eggName](since, state.facing)) || {};
  const crouch = egg.crouch || 0, face = egg.face || state.facing;

  const hip = -10 - bob + crouch, sh = -18.6 - bob + crouch, headY = -21.8 - bob + crouch;
  const tip = !walking && !eggName ? Math.max(0, Math.sin(Math.min(1, since / 1.1) * Math.PI)) : 0;   // default: tips the hat
  const hatY = headY - 2 - tip * 2.4;

  // Two-jointed limbs: place the foot or hand, then solve for the knee or elbow.
  // bend = 1 pushes the joint forward (knees), -1 pushes it back (elbows).
  const limb = (x0, y0, x1, y1, len, bend) => {
    const dx = x1 - x0, dy = y1 - y0, d = Math.min(Math.hypot(dx, dy), len * 2 - 0.01) || 0.01;
    const h = Math.sqrt(len * len - d * d / 4);
    let px = -dy / d, py = dx / d;
    if (px * bend < 0) { px = -px; py = -py; }
    const jx = x0 + dx / 2 + px * h, jy = y0 + dy / 2 + py * h;
    return `M${x0} ${y0} L${jx.toFixed(2)} ${jy.toFixed(2)} L${x1} ${y1}`;
  };
  const fwd = Math.cos(ph);                                  // >0 while the front leg swings forward
  const stride = walking ? 4.4 * swing : 0;
  const bent = crouch > 0.2 || egg.tuck;
  const legF = walking ? limb(.6, hip, stride, -Math.max(0, fwd) * 2.6, 5.3, 1)
    : bent ? limb(.6, hip, 1.5, -(egg.tuck || 0), 5.3, 1) : `M.6 ${hip} L.9 0`;
  const legB = walking ? limb(-.6, hip, -stride, -Math.max(0, -fwd) * 2.6, 5.3, 1)
    : bent ? limb(-.6, hip, -1.1, -(egg.tuck || 0), 5.3, 1) : `M-.6 ${hip} L-.9 0`;
  const reach = walking ? 3.3 * swing : 0, handY = sh + (walking ? 7.4 : 8.7);
  const hand = (i) => egg.hands && egg.hands[i];             // [x, y] measured from the shoulder line
  const armB = hand(1) ? limb(-.4, sh + 1, hand(1)[0], sh + hand(1)[1], 3.9, -1)
    : limb(-.4, sh + 1, -.6 + reach, handY - Math.max(0, reach) * .5, 3.9, -1);
  const armF = tip > 0.05 ? `M.6 ${sh + 1} L3.4 ${sh - 1} L2.2 ${hatY + 1}`
    : egg.scratch !== undefined ? `M.6 ${sh + 1} L3.6 ${sh - 1.4} L${1.6 + egg.scratch} ${hatY - .6}`
    : egg.ear ? `M.6 ${sh + 1} L4 ${sh - .6} L2.9 ${headY - .4}`
    : hand(0) ? limb(.6, sh + 1, hand(0)[0], sh + hand(0)[1], 3.9, -1)
    : limb(.6, sh + 1, .6 - reach, handY - Math.max(0, -reach) * .5, 3.9, -1);
  const coat = `M-2.5 ${sh} Q0 ${sh - 1.1} 2.5 ${sh} L2.1 ${hip - .2} Q0 ${hip + .9} -2.3 ${hip - .2} Z`;
  const hatch = `M-1.7 ${sh + 2} L-.5 ${sh + 3.6} M-1.8 ${sh + 4.2} L-.5 ${sh + 5.9} M-1.8 ${sh + 6.4} L-.6 ${sh + 8}`;
  const hat = `M-4.3 ${hatY + .7} Q0 ${hatY + 2} 4.3 ${hatY + .7} Q2.4 ${hatY - .2} 2 ${hatY - .5} Q1.6 ${hatY - 3} 0 ${hatY - 3} Q-1.6 ${hatY - 3} -2 ${hatY - .5} Q-2.4 ${hatY - .2} -4.3 ${hatY + .7} Z`;

  const set = (id, d) => $(id).setAttribute('d', d);
  set('#legF', legF); set('#legB', legB); set('#armF', armF); set('#armB', armB);
  set('#coat', coat); set('#hatch', hatch); set('#hat', hat);
  set('#gLegs', legF + ' ' + legB); set('#gArms', armF + ' ' + armB); set('#gCoat', coat); set('#gHat', hat);
  $('#head').setAttribute('cy', headY); $('#gHead').setAttribute('cy', headY);
  $('#figure').setAttribute('transform', `translate(0 ${-(egg.lift || 0)}) rotate(${egg.lean || 0}) scale(${face} 1)`);
  const props = egg.props || '';
  if (props !== lastProps) { $('#props').innerHTML = props; lastProps = props; }
  walkerG.setAttribute('transform', `translate(${state.pos.x} ${state.pos.y})`);
}
// Tap the walker to see the move again.
walkerG.addEventListener('click', () => { if (state.mode === 'idle') { state.egg = true; state.wave = performance.now(); } });

// Footprints: a short dotted trail that fades, so a small figure is easy to follow.
let stepSide = 1, sinceStep = 0;
function leaveTrail(p, moved) {
  if (reduceMotion || moved > 20) return;          // no trail when skipping ahead
  sinceStep += moved;
  if (sinceStep < 6.5) return;
  sinceStep = 0; stepSide = -stepSide;
  const n = Math.hypot(p.tx, p.ty) || 1;
  const print = el('ellipse', { class: 'print', rx: 1.25, ry: .7,
    cx: p.x - (p.ty / n) * 1.5 * stepSide, cy: p.y + (p.tx / n) * 1.5 * stepSide * .6 }, trailG);
  setTimeout(() => print.remove(), 9000);
}

// ---- Markers -----------------------------------------------------------------
function renderMarkers() {
  const g = $('#markers'); g.textContent = '';
  const mk = Math.min(1, 1.2 / followScale(view()));   // shrink labels as the map zooms in
  STOPS.forEach((stop, i) => {
    const [x, y] = NODES[stop.id], [lx, ly] = stop.label;
    const cls = ['marker', stop.id === state.at && state.mode !== 'walking' ? 'current' : '',
      state.visited.has(stop.id) ? 'visited' : ''].join(' ');
    const m = el('g', { class: cls, transform: `translate(${x + lx} ${y + ly + 29}) scale(${mk}) translate(${-lx} ${-ly - 29})`, role: 'button', tabindex: 0, 'aria-label': `Walk to ${stop.name}` }, g);
    const w = stop.name.length * 7.4 + 22;
    el('line', { x1: lx, y1: ly + 12, x2: lx, y2: ly + 26 }, m);
    el('circle', { cx: lx, cy: ly + 29, r: 3.5 }, m);
    el('rect', { x: lx - w / 2, y: ly - 12, width: w, height: 24, rx: 12 }, m);
    el('text', { x: lx, y: ly + 1 }, m).textContent = stop.name;
    const go = () => { if (state.mode === 'idle') walkTo(i); };
    m.addEventListener('click', go);
    m.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); });
  });
}

// ---- Card --------------------------------------------------------------------
function showStop() {
  const stop = STOPS[state.stopIndex];
  $('#strolling').hidden = true; $('#stopInfo').hidden = false;
  $('#badge').textContent = stop.badge || (stop.tag === 'extra' ? 'Extra fee' : 'Included with admission');
  $('#badge').classList.toggle('extra', stop.tag === 'extra');
  $('#stopName').textContent = stop.name;
  $('#stopBlurb').textContent = stop.blurb;
  $('#more').href = 'https://luraycaverns.com/explore/' + stop.slug;
  $('#prev').disabled = state.stopIndex === 0;
  const last = state.stopIndex === STOPS.length - 1;
  $('#next').textContent = last ? 'Buy tickets' : 'Walk on →';
  $('#dots').innerHTML = STOPS.map((s) => `<li class="${state.visited.has(s.id) ? 'on' : ''}"></li>`).join('');
}
let lineIndex = 0;
function showStrolling(keepLine) {
  $('#stopInfo').hidden = true; $('#strolling').hidden = false;
  if (keepLine) return;
  const line = $('#strollLine');
  line.textContent = STROLL_LINES[lineIndex++ % STROLL_LINES.length];
  line.style.animation = 'none'; void line.offsetWidth; line.style.animation = '';
}

// ---- Loop --------------------------------------------------------------------
function frame(now) {
  const v = view();
  if (state.mode === 'intro') {
    // a slow drift across the whole grounds
    const s = coverScale(v) * (v.wide ? 1 : 1.0), t = (now - state.t0) / 1000;
    const half = v.w / 2 / s, lo = BOUNDS.x0 + half, hi = BOUNDS.x1 - half;
    state.cam = { s, x: lo + (hi - lo) * (0.5 - 0.5 * Math.cos(t / 14)), y: 480 };
  } else {
    if (state.mode === 'walking') {
      const w = state.walk, u = Math.min(1, (now - w.start) / (w.dur * 1000));
      w.u = u;
      const eased = 0.75 * u + 0.25 * (u * u * (3 - 2 * u));   // gentle start and stop
      const d = w.path.len * eased, p = pointAt(w.path, d);
      state.phase += (d - w.lastD) / 4.4; leaveTrail(p, d - w.lastD); w.lastD = d;
      if (Math.abs(p.dx) > 0.05) state.facing = p.dx > 0 ? 1 : -1;
      state.pos = { x: p.x, y: p.y };
      if (u >= 1) arrive();
    }
    // the camera trails the walker
    const dt = Math.min(0.25, (now - (state.last || now)) / 1000);
    const targetS = followScale(v), k = reduceMotion ? 1 : 1 - Math.exp(-dt * 2.6);
    state.cam.s += (targetS - state.cam.s) * k;
    const here = lookOf(STOPS[state.stopIndex]);
    let look = here;
    if (state.mode === 'walking') {
      const to = lookOf(STOPS[state.walk.stopIndex]), u = state.walk.u || 0;
      look = [here[0] + (to[0] - here[0]) * u, here[1] + (to[1] - here[1]) * u];
    }
    state.cam.x += (state.pos.x + look[0] - state.cam.x) * k;
    state.cam.y += (state.pos.y - 16 + look[1] - state.cam.y) * k;
  }
  state.last = now;
  if (DEBUG && params.has('view')) {
    const [x, y, sc] = params.get('view').split(',').map(Number);
    world.style.transform = `translate(${v.w / 2 - x * sc}px, ${v.h / 2 - y * sc}px) scale(${sc})`;
    drawFigure(now); requestAnimationFrame(frame); return;
  }
  applyCamera(); drawFigure(now);
  requestAnimationFrame(frame);
}

// ---- Controls ----------------------------------------------------------------
function start() {
  $('#intro').classList.add('gone');
  $('#card').hidden = false;
  state.visited.add('welcome'); state.mode = 'idle'; state.wave = performance.now();
  fitCard(); renderMarkers();
}
// The camera frames the map above the card, so a card that changes height makes the map
// zoom and shift. Size the card once to fit its tallest stop and hold it there.
function fitCard() {
  const card = $('#card'), keep = state.stopIndex;
  if (card.hidden) return;
  card.style.minHeight = '';
  let tallest = 0;
  STOPS.forEach((_, i) => { state.stopIndex = i; showStop(); tallest = Math.max(tallest, card.offsetHeight); });
  state.stopIndex = keep;
  card.style.minHeight = tallest + 'px';
  if (state.mode === 'walking') showStrolling(true); else showStop();
}
addEventListener('resize', fitCard);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCard);
function next() {
  if (state.mode !== 'idle') return;
  if (state.stopIndex === STOPS.length - 1) { window.open('https://luraycaverns.com/tickets/', '_blank', 'noopener'); return; }
  walkTo(state.stopIndex + 1);
}
function prev() { if (state.mode === 'idle' && state.stopIndex > 0) walkTo(state.stopIndex - 1); }

$('#start').addEventListener('click', start);
$('#next').addEventListener('click', next);
$('#prev').addEventListener('click', prev);
$('#skip').addEventListener('click', () => { if (state.walk) state.walk.start = -1e9; });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') next();
  if (e.key === 'ArrowLeft') prev();
});
let touchX = null;
$('#card').addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
$('#card').addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if (dx < -50) next(); else if (dx > 50) prev();
});

// ---- Debug overlay -----------------------------------------------------------
if (DEBUG) {
  if (params.has('view')) document.body.classList.add('calib');
  const g = $('#debug');
  for (const [a, b] of EDGES) el('line', { x1: NODES[a][0], y1: NODES[a][1], x2: NODES[b][0], y2: NODES[b][1] }, g);
  for (const id in NODES) {
    el('circle', { cx: NODES[id][0], cy: NODES[id][1], r: 4 }, g);
    el('text', { x: NODES[id][0] + 6, y: NODES[id][1] - 6 }, g).textContent = id;
  }
  // grid every 20px (labelled every 100) for tracing paths; ?debug&view=x,y,scale pins the camera
  for (let x = 0; x <= IMG.w; x += 20) el('line', { class: x % 100 ? 'grid' : 'grid major', x1: x, y1: 0, x2: x, y2: IMG.h }, g);
  for (let y = 0; y <= IMG.h; y += 20) el('line', { class: y % 100 ? 'grid' : 'grid major', x1: 0, y1: y, x2: IMG.w, y2: y }, g);
  for (let x = 0; x <= IMG.w; x += 100) for (let y = 0; y <= IMG.h; y += 100) el('text', { class: 'gridlabel', x: x + 2, y: y + 9 }, g).textContent = x + ',' + y;
  stage.addEventListener('click', (e) => {
    const r = world.getBoundingClientRect();
    console.log('map point:', Math.round((e.clientX - r.left) / state.cam.s), Math.round((e.clientY - r.top) / state.cam.s));
  });
}

state.visited.add('welcome');
renderMarkers();
if (params.has('skipintro')) start();
requestAnimationFrame(frame);

addEventListener('resize', renderMarkers);
