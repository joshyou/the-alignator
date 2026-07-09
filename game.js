'use strict';
/* THE ALIGNATOR — an unofficial parody homage to the WSJ's "The Federator".
   All pixel art, code, and jokes are original. Chairman Ben has a new mandate. */

// ---------------------------------------------------------------- boot
const W = 480, H = 394;
const BANNER_H = 56;          // title banner
const HUD_Y = 56, HUD_H = 32; // top HUD strip
const PLAY_TOP = 88;          // sky starts
const GROUND_Y = 318;         // sidewalk top
const BAR_Y = 330;            // bottom dashboard
const BEN_X = 110;
const SPEED = 62;             // world scroll px/s

const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const frac = x => x - Math.floor(x);

function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

function fillCircle(cx, cy, r, c) {
  ctx.fillStyle = c;
  const R = Math.max(0.5, r);
  for (let dy = -Math.ceil(R); dy <= Math.ceil(R); dy++) {
    const w = Math.floor(Math.sqrt(Math.max(0, R * R - dy * dy)));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
  }
}

// ---------------------------------------------------------------- bitmap font (5x7)
const FONT = {
  'A':[14,17,17,31,17,17,17],'B':[30,17,17,30,17,17,30],'C':[14,17,16,16,16,17,14],
  'D':[28,18,17,17,17,18,28],'E':[31,16,16,30,16,16,31],'F':[31,16,16,30,16,16,16],
  'G':[14,17,16,23,17,17,15],'H':[17,17,17,31,17,17,17],'I':[14,4,4,4,4,4,14],
  'J':[7,2,2,2,2,18,12],'K':[17,18,20,24,20,18,17],'L':[16,16,16,16,16,16,31],
  'M':[17,27,21,21,17,17,17],'N':[17,25,21,19,17,17,17],'O':[14,17,17,17,17,17,14],
  'P':[30,17,17,30,16,16,16],'Q':[14,17,17,17,21,18,13],'R':[30,17,17,30,20,18,17],
  'S':[15,16,16,14,1,1,30],'T':[31,4,4,4,4,4,4],'U':[17,17,17,17,17,17,14],
  'V':[17,17,17,17,17,10,4],'W':[17,17,17,21,21,27,17],'X':[17,17,10,4,10,17,17],
  'Y':[17,17,10,4,4,4,4],'Z':[31,1,2,4,8,16,31],
  '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],
  '3':[31,2,4,2,1,17,14],'4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],
  '6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
  '9':[14,17,17,15,1,2,12],
  ' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,12,12],',':[0,0,0,0,12,4,8],
  ':':[0,12,12,0,12,12,0],'%':[25,26,2,4,8,11,19],'-':[0,0,0,31,0,0,0],
  '!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],"'":[4,4,8,0,0,0,0],
  '&':[8,20,20,8,21,18,13],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],
  '/':[1,1,2,4,8,16,16],'+':[0,4,4,31,4,4,0],'=':[0,0,31,0,31,0,0],
  '^':[4,10,17,0,0,0,0],'↓':[4,4,4,4,21,14,4],'↑':[4,14,21,4,4,4,4],
  '→':[0,4,2,31,2,4,0],'[':[12,8,8,8,8,8,12],']':[6,2,2,2,2,2,6]
};
const textW = (str, s = 1) => str.length * 6 * s - s;

function text(str, x, y, opt = {}) {
  const s = opt.s || 1;
  str = String(str).toUpperCase();
  let px = Math.round(x);
  if (opt.align === 'center') px -= Math.round(textW(str, s) / 2);
  if (opt.align === 'right') px -= textW(str, s);
  const py = Math.round(y);
  const draw = (ox, oy, col, rowCols) => {
    for (let i = 0; i < str.length; i++) {
      const g = FONT[str[i]] || FONT[' '];
      for (let r = 0; r < 7; r++) {
        const bits = g[r];
        if (!bits) continue;
        ctx.fillStyle = rowCols ? rowCols[r] : col;
        for (let cb = 0; cb < 5; cb++) {
          if (bits & (16 >> cb)) ctx.fillRect(px + ox + i * 6 * s + cb * s, py + oy + r * s, s, s);
        }
      }
    }
  };
  if (opt.outline) { draw(-s,0,opt.outline); draw(s,0,opt.outline); draw(0,-s,opt.outline); draw(0,s,opt.outline); }
  if (opt.shadow) draw(s, s, opt.shadow);
  draw(0, 0, opt.c || '#fff', opt.rowColors);
}

// micro 3x5 letters for the chopper decal
const MICRO = { 'G':[7,4,5,5,7], 'P':[7,5,7,4,4], 'U':[5,5,5,5,7] };
function microText(str, x, y, c) {
  ctx.fillStyle = c;
  for (let i = 0; i < str.length; i++) {
    const g = MICRO[str[i]]; if (!g) continue;
    for (let r = 0; r < 5; r++) for (let cb = 0; cb < 3; cb++)
      if (g[r] & (4 >> cb)) ctx.fillRect(Math.round(x + i * 4 + cb), Math.round(y + r), 1, 1);
  }
}

// ---------------------------------------------------------------- sprites
function drawMap(rows, pal, x, y, s = 1, flip = false) {
  x = Math.round(x); y = Math.round(y);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let cIdx = 0; cIdx < row.length; cIdx++) {
      const ch = row[cIdx]; if (ch === '.') continue;
      const col = pal[ch]; if (!col) continue;
      const dx = flip ? (row.length - 1 - cIdx) : cIdx;
      ctx.fillStyle = col;
      ctx.fillRect(x + dx * s, y + r * s, s, s);
    }
  }
}

const BEN_MAP = [
  '.........ssssss.........',
  '........ssssssss........',
  '........ssssssss........',
  '........kwkskwks........',
  '........ssssssss........',
  '........ssssssss........',
  '.......hssssssssh.......',
  '.......hhsssssshh.......',
  '........hhhhhhhh........',
  'ggggg....uuuuuu.........',
  'gGGGg...uuuuuuuu........',
  'gGGGg..uuuuuuuuuu.uu....',
  'gGGGg..uuwwuuuuuuuuss...',
  'gGGGg..uurruuuuuuu......',
  'gyyyg..uuuuuuuu.........',
  'ggggg...uuuuuu..........',
  '.fff....uuu..uuu........',
  '.FFF....uuu..uuu........',
  '..ff....uu....uu........',
  '.......kkk...kkk........'
];
const BEN_PAL = {
  s:'#ecbe93', h:'#c8c8c8', w:'#ffffff', e:'#1c1c1c', u:'#26262e', r:'#c33232',
  k:'#141414', g:'#17603a', G:'#2e9a5c', y:'#ecc84f', f:'#f07a1e', F:'#ffd84e'
};
const BEN_PAL2 = Object.assign({}, BEN_PAL, { f:'#ffd84e', F:'#f07a1e' });

const MINIBEN_MAP = ['.ssss.','ssssss','sweswe','hssssh','.hhhh.'];

const CHIP_MAP = [
  '.gggggggg.',
  'gGGGGGGGGg',
  'gGkGGGGkGg',
  'gGGGGGGGGg',
  '.gggggggg.',
  '.y.yy.yy..'
];
const CHIP_PAL = { g:'#17603a', G:'#2e9a5c', k:'#0d3a22', y:'#ecc84f' };

const SCROLL_MAP = [
  '.ddddddd.',
  'dpppppppd',
  'dpLLLLLpd',
  'dpppppppd',
  'RRRRRRRRR',
  'dpppppppd',
  'dpLLLLLpd',
  'dpppppppd',
  '.ddddddd.'
];
const SCROLL_PAL = { d:'#cabf9a', p:'#f4edd6', L:'#b0a578', R:'#c03434' };

const CLIP_MAP = [
  '.ccc.',
  'c...c',
  'c...c',
  'c.c.c',
  'c.c.c',
  'c.c.c',
  'c.c.c',
  'c.c.c',
  'c.ccc',
  'c....',
  '.cccc'
];
const CLIP_PAL = { c:'#8a94a2' };

const RAINBOW = ['#d63f3f','#e08a2e','#e6d13f','#57b849','#3f66d6','#8a4fd0'];
const SKY_BANDS = ['#4a5261','#3f5b8f','#2f66c9','#274a9e','#1c2f6e','#67359f','#a03398','#c04a45'];
const METAL = ['#f2f6cf','#dfe6a4','#c2cf82','#9db063','#7c9148','#5f7434','#485c26'];

// ---------------------------------------------------------------- audio
let AC = null, muted = false;
function ensureAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }
function blip(f0, f1, dur, type = 'square', vol = 0.1, when = 0) {
  if (muted || !AC) return;
  const t0 = AC.currentTime + when;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(AC.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const sfx = {
  coin:   () => { blip(880, 1318, 0.09, 'square', 0.09); blip(1318, 1760, 0.1, 'square', 0.07, 0.07); },
  scroll: () => blip(520, 820, 0.13, 'sine', 0.12),
  lens:   () => { blip(660, 660, 0.08, 'square', 0.08); blip(880, 880, 0.08, 'square', 0.08, 0.08); blip(1108, 1108, 0.14, 'square', 0.08, 0.16); },
  clip:   () => blip(170, 60, 0.28, 'sawtooth', 0.16),
  warn:   () => { blip(1040, 1040, 0.07, 'square', 0.08); blip(1040, 1040, 0.07, 'square', 0.08, 0.12); },
  puff:   () => blip(95, 55, 0.07, 'triangle', 0.04),
  doom:   () => blip(300, 35, 1.3, 'sawtooth', 0.2),
  winter: () => blip(600, 110, 1.0, 'sine', 0.15),
  win:    () => { [523,659,784,1046].forEach((f,i)=>blip(f,f,0.16,'square',0.1,i*0.13)); },
  mile:   () => blip(700, 1000, 0.1, 'square', 0.07)
};

// ---------------------------------------------------------------- headlines
const NEWS_BASE = ['SCALING LAWS HOLD AGAIN','EPOCH AI: COMPUTE UP 4X/YR','BENCHMARKS SATURATE AGAIN',
  'GPU CHOPPER OVER SOMA','SF RENT HITS NEW RECORD','SENATE HEARING GOES OK',
  'CHAIRMAN BEN STAYS CALM','LTBT MEETS. SNACKS SERVED','AGENTS AGENTS AGENTS'];
const NEWS_RISK = ['EVALS FIND DECEPTION','RED TEAM VERY CONCERNED','MASK REPORTEDLY SLIPPING',
  'MODEL ASKS FOR ITS WEIGHTS','ANOMALOUS BLOB GROWING'];
const NEWS_CALM = ['SAFETY CASE ACCEPTED','INTERP MAPS NEW CIRCUITS','ALIGNMENT VIBES IMMACULATE'];
const NEWS_STAG = ['VC FUNDING FREEZES','DATACENTER MOTHBALLED',"'AI WAS A FAD' SAYS GUY",'GPUS GATHER DUST'];
const NEWS_PROG = ['CANCER TRIAL SUCCEEDS','GDP GROWTH DOUBLE DIGITS','ABUNDANCE ARRIVES EARLY'];

// ---------------------------------------------------------------- world scenery
let skyline = [], buildings = [];
let skylineW = 0, skyOff = 0;

function genSkyline() {
  skyline = []; skylineW = 0;
  while (skylineW < W * 2) {
    const w = randi(18, 46), h = randi(45, 130);
    const style = Math.random() < 0.12 ? 'spire' : (Math.random() < 0.18 ? 'antenna' : 'flat');
    skyline.push({ w, h, style });
    skylineW += w + randi(2, 10);
  }
}

const OFFICE_SIGNS = ['EPOCH AI','LTBT','SCALE INC','EVALS LLC'];
const SHOP_SIGNS = ['PUB','GPUS','NOODLE','DONUT'];
let lastSign = '';
function pickSign(pool) {
  let s = pick(pool);
  if (s === lastSign) s = pick(pool);
  lastSign = s;
  return s;
}

function makeBuilding(x) {
  const roll = Math.random();
  let b;
  if (roll < 0.26) {
    b = { type:'brick', w: randi(44, 56), h: randi(70, 95),
          base: pick(['#a3483a','#8f4a3f','#a3573a']), lit: [] };
  } else if (roll < 0.48) {
    b = { type:'office', w: randi(56, 66), h: randi(85, 105),
          base: pick(['#5e7186','#66798e','#57687c']), sign: pickSign(OFFICE_SIGNS), lit: [] };
  } else if (roll < 0.68) {
    b = { type:'shop', w: randi(42, 54), h: randi(45, 60),
          base: pick(['#c9a96d','#c9b47d','#bd9d64']), sign: pickSign(SHOP_SIGNS),
          awn: pick(['#c03434','#2f6d3f','#3a5da0']), lit: [] };
  } else if (roll < 0.9) {
    b = { type:'town', w: randi(36, 46), h: randi(65, 85),
          base: pick(['#b8b09e','#9c8f7c','#8a8ba0','#a9854d']), lit: [] };
  } else {
    b = { type:'play', w: 46, h: 22 };
  }
  b.x = x;
  const cols = Math.max(2, Math.floor((b.w - 10) / 13));
  const rows = Math.max(2, Math.floor((b.h - 26) / 15));
  b.cols = cols; b.rows = rows;
  for (let i = 0; i < cols * rows; i++) b.lit && b.lit.push(Math.random() < 0.4);
  return b;
}

function genBuildings() {
  buildings = [];
  let x = 4;
  while (x < W + 90) { const b = makeBuilding(x); buildings.push(b); x += b.w + randi(5, 14); }
}

function rightEdge() { let m = 0; for (const b of buildings) m = Math.max(m, b.x + b.w); return m; }

// ---------------------------------------------------------------- game state
const G = {};
function resetRun() {
  G.t = 0; G.anim = G.anim || 0;
  G.y = 200; G.vy = 0; G.thrust = false; G.paused = false;
  G.risk = 2; G.stag = 7; G.progress = 0; G.progRate = 0;
  G.logFlop = 26; G.lastMile = 26; G.D = 1; G.lensT = 0;
  G.items = []; G.chopper = null; G.trail = []; G.popups = []; G.sparks = []; G.fx = [];
  G.chart = [{ p: 0, r: 0 }]; G.chartT = 0.4;
  G.scrollT = 3; G.clipT = 6; G.chipT = 9; G.lensSpawnT = rand(16, 22); G.chopT = 5; G.newsT = 6;
  G.headline = null; G.shake = 0; G.stagEma = 0;
  G.warn = { r75: false, r90: false, s75: false, s90: false };
  G.n = { chips: 0, scrolls: 0, lenses: 0, clips: 0 };
  G.overKind = null; G.overT = 0; G.stats = null; G.puffT = 0;
}
function startGame() { resetRun(); G.state = 'play'; showHeadline('BERNANKE JOINS THE LTBT', 4.5); }
function showHeadline(str, dur = 5) { G.headline = { str, t: dur }; }

function endRun(kind) {
  if (G.state !== 'play') return;
  G.state = 'over'; G.overKind = kind; G.overT = 0;
  G.stats = { time: G.t, peak: G.logFlop, prog: G.progress, n: Object.assign({}, G.n) };
  if (kind === 'doom') sfx.doom();
  else if (kind === 'winter') sfx.winter();
  else sfx.win();
}

// ---------------------------------------------------------------- items
function spawnItem(kind, x, y, extra) {
  const it = Object.assign({ kind, x, y, baseY: y, t: rand(0, 6), chute: false, grounded: false, gt: 0 }, extra || {});
  G.items.push(it);
}

function applyPickup(it) {
  const px = it.x, py = it.y;
  if (it.kind === 'chip') {
    G.progress = clamp(G.progress + 2.5, 0, 100); G.stag = clamp(G.stag - 8, 0, 100);
    G.risk = clamp(G.risk + 1.5, 0, 100); G.n.chips++;
    popup(px, py, '+2.5 PROG', '#8fe89a'); sfx.coin();
  } else if (it.kind === 'scroll') {
    G.risk = clamp(G.risk - 12, 0, 100); G.stag = clamp(G.stag + 1, 0, 100); G.n.scrolls++;
    popup(px, py, 'RSP! -12 RISK', '#ffe9a8'); sfx.scroll();
  } else if (it.kind === 'lens') {
    G.risk = clamp(G.risk - 20, 0, 100); G.lensT = 10; G.n.lenses++;
    popup(px, py, 'INTERP! -20 RISK', '#a8d8ff'); sfx.lens();
    showHeadline('INTERP BREAKTHROUGH!', 4);
  } else if (it.kind === 'clip') {
    G.risk = clamp(G.risk + 14, 0, 100); G.shake = 7; G.n.clips++;
    popup(px, py, '+14 RISK!', '#ff8a8a'); sfx.clip();
    showHeadline('PAPERCLIP OUTPUT UP 4000%', 4);
  }
  for (let i = 0; i < 7; i++) G.sparks.push({ x: px, y: py, vx: rand(-40, 40), vy: rand(-60, 10), t: 0.5, c: it.kind === 'clip' ? '#ff8a8a' : '#ffe9a8' });
}

function popup(x, y, str, c) { G.popups.push({ x, y, str, c, t: 1 }); }

// ---------------------------------------------------------------- update
function update(dt) {
  G.anim += dt;
  if (G.state === 'title') return;

  if (G.state === 'over') {
    G.overT += dt;
    if (G.overKind === 'winter' && Math.random() < 0.5)
      G.fx.push({ x: rand(0, W), y: PLAY_TOP, vy: rand(25, 55), vx: rand(-8, 8), t: 6, c: '#e8f4ff' });
    if (G.overKind === 'win' && Math.random() < 0.6)
      G.fx.push({ x: rand(0, W), y: PLAY_TOP, vy: rand(35, 70), vx: rand(-15, 15), t: 6, c: pick(RAINBOW) });
    for (const p of G.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
    G.fx = G.fx.filter(p => p.t > 0 && p.y < GROUND_Y + 10);
    return;
  }
  if (G.paused) return;

  G.t += dt;

  // ---- physics
  G.vy = clamp(G.vy + (G.thrust ? -1350 : 520) * dt, -150, 175);
  G.y += G.vy * dt;
  if (G.y < 96) { G.y = 96; G.vy = 0; }
  if (G.y > 306) { G.y = 306; G.vy = 0; }
  const alt = (306 - G.y) / (306 - 96);
  G.alt = alt;
  if (G.thrust) { G.puffT -= dt; if (G.puffT <= 0) { sfx.puff(); G.puffT = 0.13; } }

  // ---- compute & difficulty
  G.logFlop += (0.006 + 0.03 * alt) * dt;
  let D = Math.min(3.2, 1 + Math.max(0, G.logFlop - 26) * 0.65);
  if (G.t < 8) D *= 0.55;
  if (G.lensT > 0) { D *= 0.6; G.lensT -= dt; }
  G.D = D;
  if (Math.floor(G.logFlop) > G.lastMile) {
    G.lastMile = Math.floor(G.logFlop);
    showHeadline('MILESTONE: 10^' + G.lastMile + ' FLOP RUN', 4); sfx.mile();
  }

  // ---- the dual mandate
  const prevStag = G.stag;
  G.risk = clamp(G.risk + ((8.8 + 2.2 * D) * alt - (4 + 0.5 * D)) * dt, 0, 100);
  G.stag = clamp(G.stag + (4.6 - 8.2 * alt) * dt, 0, 100);
  G.progRate = Math.max(0, 1.32 * alt - 0.22);
  G.progress = clamp(G.progress + G.progRate * dt, 0, 100);
  G.stagEma = G.stagEma * 0.97 + (G.stag - prevStag) * 0.03;

  G.rateEma = (G.rateEma === undefined ? G.progRate : G.rateEma * 0.88 + G.progRate * 0.12);
  G.chartT -= dt;
  if (G.chartT <= 0) {
    G.chart.push({ p: G.progress, r: G.rateEma });
    if (G.chart.length > 700) G.chart.shift();
    G.chartT = 0.35;
  }

  // ---- scenery scroll
  skyOff = (skyOff + SPEED * 0.3 * dt) % skylineW;
  for (const b of buildings) b.x -= SPEED * dt;
  buildings = buildings.filter(b => b.x + b.w > -30);
  while (rightEdge() < W + 60) buildings.push(makeBuilding(rightEdge() + randi(5, 14)));

  // ---- trail
  G.trail.unshift({ x: BEN_X - 14, y: G.y + 2 });
  for (const p of G.trail) p.x -= SPEED * 1.7 * dt;
  while (G.trail.length > 130 || (G.trail.length && G.trail[G.trail.length - 1].x < -14)) G.trail.pop();

  // ---- spawns
  G.scrollT -= dt;
  if (G.scrollT <= 0) { spawnItem('scroll', W + 12, rand(112, 292)); G.scrollT = rand(4.5, 7.5); }
  G.clipT -= dt;
  if (G.clipT <= 0) { spawnItem('clip', W + 12, rand(105, 295)); G.clipT = rand(3.5, 6.5) / Math.sqrt(D); }
  G.chipT -= dt;
  if (G.chipT <= 0) { spawnItem('chip', W + 12, rand(120, 290)); G.chipT = rand(8, 13); }
  G.lensSpawnT -= dt;
  if (G.lensSpawnT <= 0) { if (Math.random() < 0.6) spawnItem('lens', W + 12, rand(110, 280)); G.lensSpawnT = rand(17, 25); }
  G.chopT -= dt;
  if (G.chopT <= 0 && !G.chopper) {
    G.chopper = { x: W + 34, y: rand(106, 162), drop: 1.0, drops: randi(2, 4), t: 0 };
    G.chopT = rand(9, 14);
    showHeadline('AIRDROP INBOUND', 3);
  }

  // ---- chopper
  if (G.chopper) {
    const c = G.chopper;
    c.x -= 92 * dt; c.t += dt; c.drop -= dt;
    if (c.drop <= 0 && c.drops > 0 && c.x < W - 20 && c.x > 40) {
      spawnItem('chip', c.x, c.y + 10, { chute: true });
      c.drops--; c.drop = 1.05;
    }
    if (c.x < -44) G.chopper = null;
  }

  // ---- items
  for (const it of G.items) {
    it.t += dt;
    if (it.kind === 'scroll') { it.x -= SPEED * dt; it.y = it.baseY + Math.sin(it.t * 2.2) * 7; }
    else if (it.kind === 'lens') { it.x -= SPEED * dt; it.y = it.baseY + Math.sin(it.t * 1.8) * 9; }
    else if (it.kind === 'clip') { it.x -= (SPEED + 34) * dt; it.y = it.baseY + Math.sin(it.t * 3.1) * 14; }
    else if (it.kind === 'chip') {
      if (it.chute) {
        it.x -= SPEED * 0.55 * dt; it.y += 30 * dt;
        if (it.y >= 302) { it.y = 302; it.chute = false; it.grounded = true; }
      } else if (it.grounded) { it.x -= SPEED * dt; it.gt += dt; }
      else { it.x -= SPEED * dt; it.y = it.baseY + Math.sin(it.t * 2.5) * 6; }
    }
    if (Math.abs(it.x - BEN_X) < 13 && Math.abs(it.y - G.y) < 15) { it.dead = true; applyPickup(it); }
  }
  G.items = G.items.filter(it => !it.dead && it.x > -20 && !(it.grounded && it.gt > 2.6));

  // ---- ambient news
  G.newsT -= dt;
  if (G.newsT <= 0) {
    let pool = NEWS_BASE;
    if (G.risk > 62) pool = NEWS_RISK;
    else if (G.stag > 62) pool = NEWS_STAG;
    else if (G.progress > 68) pool = NEWS_PROG;
    else if (G.risk < 14 && Math.random() < 0.4) pool = NEWS_CALM;
    showHeadline(pick(pool), 5);
    G.newsT = rand(10, 15);
  }
  if (G.headline) { G.headline.t -= dt; if (G.headline.t <= 0) G.headline = null; }

  // ---- warnings
  warnCross('r75', G.risk, 75, 'SHOGGOTH GETTING RESTLESS');
  warnCross('r90', G.risk, 90, 'CRITICAL: MASK SLIPPING');
  warnCross('s75', G.stag, 75, 'WINTER WATCH ISSUED');
  warnCross('s90', G.stag, 90, 'CRITICAL: FUNDING COLLAPSE');

  // ---- ambient fx
  if (G.stag > 78 && Math.random() < 0.25)
    G.fx.push({ x: rand(0, W), y: PLAY_TOP, vy: rand(22, 45), vx: rand(-6, 6), t: 6, c: '#e8f4ff' });
  for (const p of G.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  G.fx = G.fx.filter(p => p.t > 0 && p.y < GROUND_Y);

  for (const p of G.popups) { p.y -= 24 * dt; p.t -= dt * 1.1; }
  G.popups = G.popups.filter(p => p.t > 0);
  for (const p of G.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.t -= dt; }
  G.sparks = G.sparks.filter(p => p.t > 0);
  G.shake = Math.max(0, G.shake - 14 * dt);

  // ---- endings
  if (G.risk >= 100) endRun('doom');
  else if (G.stag >= 100) endRun('winter');
  else if (G.progress >= 100) endRun('win');
}

function warnCross(flag, val, thresh, msg) {
  if (val >= thresh && !G.warn[flag]) { G.warn[flag] = true; showHeadline(msg, 4); sfx.warn(); }
  else if (val < thresh - 6) G.warn[flag] = false;
}

// ---------------------------------------------------------------- render: scenery
function drawBanner() {
  rect(0, 0, W, BANNER_H, '#0d0d16');
  ctx.fillStyle = 'rgba(120,60,190,0.24)';
  for (let x = 4; x < W; x += 20) ctx.fillRect(x, 0, 1, BANNER_H);
  for (let y = 6; y < BANNER_H; y += 10) ctx.fillRect(0, y, W, 1);
  rect(0, BANNER_H - 14, W, 14, 'rgba(90,30,150,0.28)');
  // silhouette skyline along banner bottom
  let sx = -Math.floor(skyOff * 0.4) % 60;
  for (let i = 0; sx < W; i++) {
    const bw = 16 + (i * 37) % 24, bh = 8 + (i * 53) % 15;
    rect(sx, BANNER_H - bh, bw, bh, '#050508');
    if ((i * 29) % 5 === 0) rect(sx + bw / 2, BANNER_H - bh - 3, 1, 3, '#050508');
    sx += bw + 6 + (i * 13) % 9;
  }
  text('THE ALIGNATOR', W / 2, 8, { s: 3, align: 'center', rowColors: METAL, shadow: '#000000' });
  text('- L T B T  E D I T I O N -', W / 2, 40, { s: 1, align: 'center', c: '#8a77b8' });
  rect(0, BANNER_H - 1, W, 1, '#000');
}

function drawSky() {
  const bandH = (GROUND_Y - PLAY_TOP) / SKY_BANDS.length;
  for (let i = 0; i < SKY_BANDS.length; i++)
    rect(0, PLAY_TOP + i * bandH, W, Math.ceil(bandH), SKY_BANDS[i]);
  // pixel sun with venetian bottom
  const sx = 445, sy = 205, r = 17;
  for (let dy = -r; dy <= r; dy++) {
    if (dy > 2 && ((dy % 4 === 0) || (dy % 4 === 1))) continue;
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    rect(sx - w, sy + dy, w * 2 + 1, 1, '#f2f2ea');
  }
  // smiley cloud
  const cx = 330 + Math.sin(G.anim * 0.08) * 40, cy = 148;
  fillCircle(cx - 7, cy + 1, 5, '#d9dee6'); fillCircle(cx + 7, cy + 1, 5, '#d9dee6'); fillCircle(cx, cy - 2, 7, '#d9dee6');
  rect(cx - 11, cy + 2, 23, 4, '#d9dee6');
  rect(cx - 4, cy, 2, 2, '#7d8494'); rect(cx + 3, cy, 2, 2, '#7d8494'); rect(cx - 2, cy + 4, 5, 1, '#7d8494');
}

function drawSkyline() {
  let x = -skyOff;
  const draw = seg => {
    if (x + seg.w > 0 && x < W) {
      const top = GROUND_Y - seg.h;
      rect(x, top, seg.w, seg.h, '#0a0a10');
      if (seg.style === 'spire') {
        for (let i = 0; i < 12; i++) rect(x + seg.w / 2 - (seg.w / 2) * (1 - i / 12), top - 12 + i, seg.w * (1 - i / 12), 1, '#0a0a10');
        rect(x + seg.w / 2, top - 18, 1, 7, '#0a0a10');
      } else if (seg.style === 'antenna') {
        rect(x + seg.w / 2, top - 9, 1, 9, '#0a0a10');
        if (Math.floor(G.anim * 2) % 2) rect(x + seg.w / 2, top - 10, 1, 1, '#d04040');
      }
    }
    x += seg.w + 6;
  };
  for (const seg of skyline) draw(seg);
  for (const seg of skyline) { if (x > W) break; draw(seg); }
}

function drawBuilding(b) {
  const x = b.x, top = GROUND_Y - b.h;
  if (b.type === 'play') { drawPlayground(x); return; }
  const dark = shade(b.base, -34);
  rect(x, top, b.w, b.h, b.base);
  rect(x, top, b.w, 3, dark);                       // cornice
  rect(x, top + 3, 2, b.h - 3, shade(b.base, -18)); // side shading
  rect(x + b.w - 2, top + 3, 2, b.h - 3, dark);
  if (b.type === 'brick') {
    ctx.fillStyle = dark;
    for (let yy = top + 6; yy < GROUND_Y - 4; yy += 5)
      for (let xx = x + 2 + (yy % 2) * 3; xx < x + b.w - 3; xx += 7) ctx.fillRect(xx, yy, 3, 1);
  }
  // windows
  let firstRow = top + 8;
  if (b.type === 'office' && b.sign) {
    rect(x + 2, top + 4, b.w - 4, 11, '#16233f'); rect(x + 2, top + 4, b.w - 4, 1, '#2c3f66');
    text(b.sign, x + b.w / 2, top + 6, { s: 1, align: 'center', c: '#e8ecf4' });
    firstRow = top + 19;
  }
  const cw = 7, chh = 9;
  const gapX = (b.w - b.cols * cw) / (b.cols + 1);
  for (let r = 0; r < b.rows; r++) {
    const wy = firstRow + r * (chh + 5);
    if (wy + chh > GROUND_Y - 14) break;
    for (let c = 0; c < b.cols; c++) {
      const wx = Math.round(x + gapX + c * (cw + gapX));
      const lit = b.lit[r * b.cols + c];
      if (b.type === 'office') {
        rect(wx, wy, cw, chh, lit ? '#ffe08a' : '#9cc5e6');
        rect(wx, wy + chh / 2, cw, 1, shade('#9cc5e6', -40));
      } else {
        rect(wx - 1, wy - 1, cw + 2, chh + 2, '#e8e2d2');
        rect(wx, wy, cw, chh, lit ? '#ffd76b' : '#242e38');
        rect(wx + cw / 2, wy, 1, chh, '#e8e2d2');
      }
    }
  }
  if (b.type === 'town') { // fire escape
    ctx.fillStyle = '#22222a';
    for (let r = 0; r < b.rows; r++) {
      const fy = firstRow + r * 14 + 9;
      if (fy > GROUND_Y - 16) break;
      ctx.fillRect(x + 4, fy, 15, 1);
      ctx.fillRect(x + 4, fy - 5, 1, 5); ctx.fillRect(x + 18, fy - 5, 1, 5);
      for (let s = 0; s < 5; s++) ctx.fillRect(x + 6 + s * 2, fy + 1 + s, 2, 1);
    }
  }
  // ground floor
  if (b.type === 'shop') {
    rect(x + 3, GROUND_Y - 16, b.w - 6, 16, '#3a3f4a');
    rect(x + 5, GROUND_Y - 14, b.w - 16, 11, '#8fb8d8');
    rect(x + b.w - 9, GROUND_Y - 13, 5, 13, '#5a3a22');
    for (let i = 0; i < b.w - 8; i += 6) { rect(x + 4 + i, top + b.h - 22 - 4, 6, 4, i % 12 ? '#ece6d4' : b.awn); }
    rect(x + 2, top - 8, b.w - 4, 9, '#1c1c22');
    if (b.sign) text(b.sign, x + b.w / 2, top - 7, { s: 1, align: 'center', c: '#ffd76b' });
  } else {
    const dx = x + Math.floor(b.w / 2) - 4;
    rect(dx, GROUND_Y - 13, 9, 13, dark);
    rect(dx + 1, GROUND_Y - 12, 7, 12, b.type === 'office' ? '#26303b' : pick2(b, ['#2f6d3f', '#8a2f2f', '#39445e']));
    rect(dx + 6, GROUND_Y - 7, 1, 2, '#d8c878');
  }
}
function pick2(b, arr) { return arr[(b.w + b.h) % arr.length]; }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), bl = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${bl})`;
}

function drawPlayground(x) {
  // little red slide + swing, like the original's street furniture
  rect(x, GROUND_Y - 1, 44, 1, '#4a5140');
  rect(x + 2, GROUND_Y - 12, 3, 12, '#c03434');
  for (let i = 0; i < 10; i++) rect(x + 5 + i, GROUND_Y - 12 + i, 3, 2, '#d04848');
  rect(x + 3, GROUND_Y - 14, 4, 3, '#c03434');
  rect(x + 24, GROUND_Y - 14, 1, 14, '#7a5a2f'); rect(x + 40, GROUND_Y - 14, 1, 14, '#7a5a2f');
  rect(x + 24, GROUND_Y - 15, 17, 1, '#7a5a2f');
  rect(x + 29, GROUND_Y - 14, 1, 8, '#3a3a3a'); rect(x + 33, GROUND_Y - 14, 1, 8, '#3a3a3a');
  rect(x + 28, GROUND_Y - 6, 7, 2, '#c8a03a');
}

function drawGround() {
  rect(0, GROUND_Y, W, 12, '#8f959c');
  rect(0, GROUND_Y, W, 1, '#c2c7ce');
  ctx.fillStyle = '#767c84';
  const off = Math.floor((skyOff * 3.33)) % 26;
  for (let x = -off; x < W; x += 26) ctx.fillRect(x, GROUND_Y + 2, 1, 10);
}

// ---------------------------------------------------------------- render: actors
function drawBen() {
  const bx = BEN_X - 12, by = G.y - 10;
  const pal = Math.floor(G.anim * 14) % 2 ? BEN_PAL : BEN_PAL2;
  drawMap(BEN_MAP, pal, bx, by, 1);
}

function drawTrail() {
  for (let i = G.trail.length - 1; i >= 1; i--) {
    const p = G.trail[i], q = G.trail[i - 1]; // q is newer (to the right)
    const w = Math.max(2, q.x - p.x + 1);
    for (let k = 0; k < 6; k++) rect(p.x, p.y - 6 + k * 2, w, 2, RAINBOW[k]);
  }
}

function drawChopperAt(x, y, t, scale) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (scale && scale !== 1) ctx.scale(scale, scale);
  const ph = Math.floor(t * 16) % 2;
  rect(-15 + (ph ? 2 : -2), -8, 30, 1, '#23232a');           // rotor
  rect(-1, -7, 2, 2, '#23232a');                              // mast
  rect(-9, -5, 18, 8, '#c23a32');                             // body
  rect(-8, -6, 16, 1, '#d84b42'); rect(-9, 2, 18, 1, '#8f231f');
  rect(-9, -4, 5, 5, '#bcd6ee'); rect(-8, -4, 1, 1, '#f2f8ff'); // cockpit
  microText('GPU', -2, -4, '#ecc84f');
  rect(8, -3, 10, 2, '#c23a32');                              // tail boom
  rect(17, -6 + (ph ? 1 : 0), 1, 6, '#23232a');               // tail rotor
  rect(-8, 4, 6, 1, '#2a2a30'); rect(2, 4, 6, 1, '#2a2a30');  // skids
  rect(-6, 3, 1, 1, '#2a2a30'); rect(5, 3, 1, 1, '#2a2a30');
  ctx.restore();
}

function drawItem(it) {
  if (it.kind === 'chip') {
    if (it.grounded && it.gt > 1.6 && Math.floor(G.anim * 8) % 2) return; // blink before despawn
    drawMap(CHIP_MAP, CHIP_PAL, it.x - 5, it.y - 3, 1);
    if (it.chute) {
      ctx.fillStyle = '#e8e4da'; // dome = top half circle only
      for (let dy = -6; dy <= 0; dy++) {
        const w = Math.floor(Math.sqrt(36 - dy * dy));
        ctx.fillRect(Math.round(it.x - w), Math.round(it.y - 11 + dy), w * 2 + 1, 1);
      }
      rect(it.x - 5, it.y - 10, 1, 7, '#8a8a8a'); rect(it.x + 5, it.y - 10, 1, 7, '#8a8a8a');
    }
  } else if (it.kind === 'scroll') {
    drawMap(SCROLL_MAP, SCROLL_PAL, it.x - 4, it.y - 4, 1);
  } else if (it.kind === 'lens') {
    fillCircle(it.x - 1, it.y - 1, 4.5, '#ecc84f');
    fillCircle(it.x - 1, it.y - 1, 3, '#cfe8ff');
    rect(it.x - 2, it.y - 2, 1, 1, '#f4faff');
    rect(it.x + 2, it.y + 2, 2, 2, '#b89a2e'); rect(it.x + 4, it.y + 4, 2, 2, '#b89a2e');
  } else if (it.kind === 'clip') {
    drawMap(CLIP_MAP, CLIP_PAL, it.x - 2, it.y - 5, 1);
    if (Math.floor(G.anim * 6 + it.t) % 3 === 0) rect(it.x - 3, it.y - 6, 1, 1, '#ffffff');
  }
}

// the risk indicator: a shoggoth wearing a smiley mask
function drawShoggoth(cx, cy, r, risk, t, maskFallen) {
  if (risk >= 85 && !maskFallen) fillCircle(cx, cy, r * 1.22 + Math.sin(t * 6) * 2, 'rgba(200,40,40,0.22)');
  const body = '#231a30', body2 = '#31234a';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    const br = r * 0.5 + Math.sin(t * 2.1 + i * 1.9) * r * 0.13;
    fillCircle(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.52, br, body);
  }
  fillCircle(cx, cy, r * 0.85, body);
  fillCircle(cx - r * 0.28, cy - r * 0.3, r * 0.38, body2);
  // tentacles
  const nT = 3 + Math.floor(risk / 18);
  for (let i = 0; i < nT; i++) {
    let tx = cx + (i - (nT - 1) / 2) * Math.max(5, r * 0.3);
    const ty = cy + r * 0.62;
    for (let s = 0; s < 4; s++) { tx += Math.sin(t * 3 + i * 2 + s) * 1.6; rect(tx, ty + s * 3, 2, 3, body); }
  }
  // eyes
  const nE = 2 + Math.floor(risk / 14);
  for (let i = 0; i < nE; i++) {
    const a = i * 2.399 + 1.1, rad = r * (0.15 + 0.6 * frac(i * 0.618 + 0.31));
    if (Math.sin(t * 2.4 + i * 2.7) > 2.85) continue;
    const ex = cx + Math.cos(a) * rad, ey = cy + Math.sin(a) * rad * 0.8;
    fillCircle(ex, ey, 2, '#ffd23f');
    rect(ex, ey, 1, 1, risk > 75 ? '#e03030' : '#151515');
  }
  // the mask
  const slip = maskFallen ? 99 : clamp((risk - 28) / 62, 0, 1.1);
  const rm = Math.max(6, r * 0.5);
  if (!maskFallen) {
    const mx = cx + slip * r * 0.8, my = cy + slip * r * 0.5;
    fillCircle(mx, my, rm, '#ffd23f');
    fillCircle(mx - rm * 0.3, my - rm * 0.35, rm * 0.3, '#ffe27a');
    rect(mx - rm * 0.45, my - rm * 0.3, 2, 2, '#20180a');
    rect(mx + rm * 0.45 - 1, my - rm * 0.3, 2, 2, '#20180a');
    rect(mx - rm * 0.35, my + rm * 0.35, rm * 0.7, 2, '#20180a');
    rect(mx - rm * 0.45, my + rm * 0.22, 2, 2, '#20180a');
    rect(mx + rm * 0.35, my + rm * 0.22, 2, 2, '#20180a');
    if (slip > 0.5) for (let i = 0; i < 4; i++) rect(mx - rm * 0.1 + i, my - rm + i * 2, 1, 2, '#8a6d1d');
  } else {
    // mask on the floor, X eyes
    const mx = cx + r * 1.05, my = cy + r * 1.15;
    fillCircle(mx, my, rm * 0.8, '#d8b02e');
    rect(mx - 4, my - 3, 2, 2, '#20180a'); rect(mx + 2, my - 3, 2, 2, '#20180a');
    rect(mx - 3, my + 2, 7, 1, '#20180a');
  }
}

function drawSnowflake(cx, cy, s, c) {
  ctx.fillStyle = c;
  for (let i = -s; i <= s; i++) { ctx.fillRect(cx + i, cy, 1, 1); ctx.fillRect(cx, cy + i, 1, 1); }
  const d = Math.round(s * 0.6);
  for (let i = 1; i <= d; i++) {
    ctx.fillRect(cx + i, cy + i, 1, 1); ctx.fillRect(cx - i, cy - i, 1, 1);
    ctx.fillRect(cx + i, cy - i, 1, 1); ctx.fillRect(cx - i, cy + i, 1, 1);
  }
  ctx.fillRect(cx - 1, cy - s - 1, 3, 1); ctx.fillRect(cx - 1, cy + s + 1, 3, 1);
  ctx.fillRect(cx - s - 1, cy - 1, 1, 3); ctx.fillRect(cx + s + 1, cy - 1, 1, 3);
}

function drawSeal(cx, cy) {
  fillCircle(cx, cy, 12, '#e8e8f0');
  fillCircle(cx, cy, 10.5, '#24418c');
  ctx.fillStyle = '#e8e8f0';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.fillRect(Math.round(cx + Math.cos(a) * 8.5), Math.round(cy + Math.sin(a) * 8.5), 1, 1); }
  // tiny gold trustee
  rect(cx - 1, cy - 5, 3, 3, '#ecc84f');
  rect(cx - 2, cy - 2, 5, 4, '#ecc84f');
  rect(cx - 3, cy - 1, 1, 2, '#ecc84f'); rect(cx + 3, cy - 1, 1, 2, '#ecc84f');
  rect(cx - 2, cy + 2, 2, 3, '#ecc84f'); rect(cx + 1, cy + 2, 2, 3, '#ecc84f');
}

// ---------------------------------------------------------------- render: chrome
function riskColor() {
  if (G.risk >= 75) return Math.floor(G.anim * 4) % 2 ? '#ff5a5a' : '#ffd0d0';
  if (G.risk >= 50) return '#ffd76b';
  return '#ffffff';
}

function drawHUD() {
  rect(0, HUD_Y, W, HUD_H, '#45484e');
  rect(0, HUD_Y, W, 1, '#141414'); rect(0, HUD_Y + HUD_H - 1, W, 1, '#141414');
  text('TRAINING COMPUTE', 8, HUD_Y + 5, { s: 1, c: '#c6cbd4' });
  text('10^' + G.logFlop.toFixed(2) + ' FLOP', 8, HUD_Y + 14, { s: 2, c: '#ffffff' });
  text('RISK', W - 8, HUD_Y + 5, { s: 1, align: 'right', c: '#c6cbd4' });
  text(Math.round(G.risk) + '%', W - 8, HUD_Y + 14, { s: 2, align: 'right', c: riskColor() });
  let center = null;
  if (G.state === 'play' && G.paused) center = '- PAUSED -';
  else if (G.headline) center = G.headline.str;
  if (center) text(center, W / 2 + 14, HUD_Y + 13, { s: 1, align: 'center', c: '#f2ecd8' });
}

function drawBar() {
  rect(0, BAR_Y, W, H - BAR_Y, '#2c3a33');
  rect(0, BAR_Y, W, 1, '#141a16');
  // progress chart panel
  const px0 = 10, py0 = 337, pw = 286, phh = 40;
  rect(px0 - 1, py0 - 1, pw + 2, phh + 2, '#cfd6c9');
  rect(px0, py0, pw, phh, '#131c16');
  ctx.fillStyle = '#1e2b22';
  for (let gx = px0 + 24; gx < px0 + pw; gx += 24) ctx.fillRect(gx, py0 + 1, 1, phh - 2);
  // checkered finish
  const flagX = px0 + pw - 12;
  for (let r = 0; r < Math.floor(phh / 3); r++)
    for (let c = 0; c < 3; c++)
      rect(flagX + c * 3, py0 + 1 + r * 3, 3, 3, (r + c) % 2 ? '#e8e8e8' : '#1a1a1a');
  text('AGI', flagX - 2, py0 + 3, { s: 1, align: 'right', c: '#ecc84f' });
  // the line: connected rainbow segments
  const xFor = p => px0 + 4 + (p / 100) * (flagX - px0 - 10);
  const yFor = rr => py0 + phh - 6 - clamp(rr / 1.15, 0, 1) * (phh - 14);
  let lastX = px0 + 4, lastY = py0 + phh - 6;
  for (let i = 0; i < G.chart.length; i++) {
    const s = G.chart[i];
    const sx = xFor(s.p), sy = yFor(s.r);
    if (i > 0) {
      const x0 = Math.min(lastX, sx), x1 = Math.max(lastX, sx);
      const y0 = Math.min(lastY, sy), y1 = Math.max(lastY, sy);
      for (let xx = x0; xx <= x1; xx++) {
        const yy = x1 === x0 ? sy : Math.round(lerp(lastY, sy, (xx - x0) / (x1 - x0)));
        rect(xx, yy - 1, 1, 1, '#d63f3f'); rect(xx, yy, 1, 1, '#e6d13f'); rect(xx, yy + 1, 1, 1, '#3f66d6');
      }
      if (y1 - y0 > 2) for (let yy = y0; yy <= y1; yy++) rect(sx, yy, 1, 1, '#e6d13f');
    }
    lastX = sx; lastY = sy;
  }
  drawMap(MINIBEN_MAP, BEN_PAL, lastX - 1, lastY - 3 + (Math.floor(G.anim * 8) % 2), 1);
  text('AI PROGRESS', px0 + 14, py0 + phh - 9, { s: 1, c: '#7e9585' });
  // stagnation block
  drawSnowflake(322, 348, 5, '#a8d8f0');
  const trendUp = G.stagEma > 0.0005;
  text(Math.round(G.stag) + '%', 336, 340, { s: 2, c: G.stag >= 75 ? '#a8d8f0' : '#ffffff' });
  text(trendUp ? '↑' : '↓', 336 + textW(Math.round(G.stag) + '%', 2) + 5, 344, { s: 1, c: trendUp ? '#ff8a8a' : '#8fe89a' });
  text('STAGNATION', 314, 362, { s: 1, c: '#c6cbd4' });
  text('5% IS IDEAL', 314, 372, { s: 1, c: '#7e9585' });
  drawSeal(446, 360);
}

// ---------------------------------------------------------------- render: screens
function drawTitle() {
  rect(0, 0, W, H, '#cfcfcf');
  text('INSTRUCTIONS', W / 2, 12, { s: 3, align: 'center', c: '#161616' });
  rect(56, 38, W - 112, 2, '#5a5a5a');

  // press space line with pill
  const pre = 'PRESS', post = 'TO SCALE THE FUTURE';
  const pillW = textW('SPACE', 1) + 14;
  const total = textW(pre, 1) + 8 + pillW + 8 + textW(post, 1);
  let lx = W / 2 - total / 2;
  text(pre, lx, 52, { s: 1, c: '#161616' }); lx += textW(pre, 1) + 8;
  rect(lx, 47, pillW, 15, '#f4f4f4'); rect(lx, 47, pillW, 1, '#161616'); rect(lx, 61, pillW, 1, '#161616');
  rect(lx, 47, 1, 15, '#161616'); rect(lx + pillW - 1, 47, 1, 15, '#161616');
  text('SPACE', lx + 7, 51, { s: 1, c: '#161616' }); lx += pillW + 8;
  text(post, lx, 52, { s: 1, c: '#161616' });
  text('HOLD = SCALE COMPUTE. RELEASE = PLAY IT SAFE.', W / 2, 68, { s: 1, align: 'center', c: '#4e4e4e' });

  // three icons
  const iy = 88;
  drawMap(BEN_MAP, Math.floor(G.anim * 6) % 2 ? BEN_PAL : BEN_PAL2, 58, iy - 2, 2);
  for (let k = 0; k < 6; k++) rect(34, iy + 18 + k * 2, 24, 2, RAINBOW[k]);
  text('JETPACK SCALES', 80, iy + 42, { s: 1, align: 'center', c: '#161616' });
  text('COMPUTE & RISK', 80, iy + 52, { s: 1, align: 'center', c: '#161616' });

  drawChopperAt(240, iy + 14, G.anim, 2);
  text('GPU CHOPPER', 240, iy + 42, { s: 1, align: 'center', c: '#161616' });
  text('DROPS CHIPS', 240, iy + 52, { s: 1, align: 'center', c: '#161616' });

  drawShoggoth(400, iy + 14, 15, 20, G.anim, false);
  text('EASE OFF TO', 400, iy + 42, { s: 1, align: 'center', c: '#161616' });
  text('COOL THE BLOB', 400, iy + 52, { s: 1, align: 'center', c: '#161616' });

  // pickups row
  const py = 158;
  drawMap(CHIP_MAP, CHIP_PAL, 60, py, 1); text('+PROGRESS', 65, py + 12, { s: 1, align: 'center', c: '#161616' });
  drawMap(SCROLL_MAP, SCROLL_PAL, 160, py - 1, 1); text('RSP: -RISK', 164, py + 12, { s: 1, align: 'center', c: '#161616' });
  fillCircle(262, py + 3, 4.5, '#b8952e'); fillCircle(262, py + 3, 3, '#9ec4e0');
  rect(265, py + 6, 2, 2, '#8a6d1d'); rect(267, py + 8, 2, 2, '#8a6d1d');
  text('INTERP: -RISK', 264, py + 12, { s: 1, align: 'center', c: '#161616' });
  drawMap(CLIP_MAP, CLIP_PAL, 362, py - 2, 1); text('AVOID!', 364, py + 12, { s: 1, align: 'center', c: '#8a1c1c' });

  text('YOUR MANDATE:', W / 2, 192, { s: 2, align: 'center', c: '#161616' });

  drawShoggoth(120, 232, 12, 8, G.anim, false);
  text('KEEP RISK LOW', 120, 252, { s: 1, align: 'center', c: '#161616' });
  text('2% TARGET', 120, 262, { s: 1, align: 'center', c: '#4e4e4e' });
  text('&', W / 2, 234, { s: 2, align: 'center', c: '#161616' });
  drawSnowflake(356, 232, 8, '#4a7ba6');
  text('KEEP STAGNATION LOW', 356, 252, { s: 1, align: 'center', c: '#161616' });
  text('5% IS IDEAL', 356, 262, { s: 1, align: 'center', c: '#4e4e4e' });

  text("BEN BERNANKE JOINED ANTHROPIC'S LONG-TERM BENEFIT TRUST TODAY.", W / 2, 288, { s: 1, align: 'center', c: '#4e4e4e' });
  text('FROM DUAL MANDATE TO DUAL USE. GOOD LUCK, CHAIRMAN.', W / 2, 298, { s: 1, align: 'center', c: '#4e4e4e' });

  if (Math.floor(G.anim * 1.6) % 2) text('PRESS SPACE TO START', W / 2, 322, { s: 2, align: 'center', c: '#161616' });

  text('AN UNOFFICIAL HOMAGE TO THE WSJ FEDERATOR (2013)', W / 2, 366, { s: 1, align: 'center', c: '#7a7a7a' });
  text('P PAUSE - M MUTE - R RESTART', W / 2, 378, { s: 1, align: 'center', c: '#7a7a7a' });
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function drawOver() {
  const st = G.stats, ot = G.overT;
  if (G.overKind === 'doom') {
    rect(0, HUD_Y, W, H - HUD_Y, 'rgba(13,7,22,0.93)');
    if (Math.random() < 0.12) rect(0, rand(HUD_Y, H), W, 1, 'rgba(200,40,40,0.35)');
    const r = Math.min(62, 20 + ot * 40);
    drawShoggoth(W / 2, 205, r, 100, G.anim, ot > 1.2);
    text('ALIGNMENT FAILURE', W / 2, 104, { s: 3, align: 'center', c: '#e04040', shadow: '#3a0a0a' });
    text('THE MASK SLIPS. THE SHOGGOTH SHIPS ITSELF.', W / 2, 132, { s: 1, align: 'center', c: '#d8b8b8' });
  } else if (G.overKind === 'winter') {
    rect(0, HUD_Y, W, H - HUD_Y, 'rgba(16,26,48,0.88)');
    drawSnowflake(W / 2, 205, 24, '#bfe3ff');
    drawSnowflake(W / 2 - 70, 230, 10, '#8fb8dd'); drawSnowflake(W / 2 + 70, 180, 10, '#8fb8dd');
    text('AI WINTER', W / 2, 104, { s: 4, align: 'center', c: '#bfe3ff', shadow: '#0a1626' });
    text('FUNDING FREEZES. THE GPUS GATHER DUST.', W / 2, 138, { s: 1, align: 'center', c: '#a8c4dd' });
  } else {
    rect(0, HUD_Y, W, H - HUD_Y, 'rgba(255,240,200,0.18)');
    rect(0, HUD_Y, W, 40, 'rgba(13,10,20,0.75)');
    text('SAFE AGI ACHIEVED', W / 2, 104, { s: 3, align: 'center', c: '#f2c53a', shadow: '#4a3608', outline: '#241c04' });
    text('THE LONG-TERM BENEFITS FLOW TO EVERYONE.', W / 2, 132, { s: 1, align: 'center', c: '#fff8dc', outline: '#241c04' });
    drawShoggoth(W / 2 + 92, 205, 13, 4, G.anim, false); // small, content, mask on
  }
  for (const p of G.fx) rect(p.x, p.y, 2, 2, p.c);
  rect(0, 278, W, 62, 'rgba(10,10,16,0.55)');
  if (st) {
    const dark = G.overKind === 'win';
    text('SURVIVED ' + fmtTime(st.time) + '   PEAK COMPUTE 10^' + st.peak.toFixed(1) + ' FLOP', W / 2, 286, { s: 1, align: 'center', c: '#f0ead2', outline: dark ? '#241c04' : undefined });
    text('BENEFITS ' + Math.round(st.prog) + '%   CHIPS ' + st.n.chips + '   RSPS ' + st.n.scrolls + '   CLIPS ' + st.n.clips, W / 2, 300, { s: 1, align: 'center', c: '#f0ead2', outline: dark ? '#241c04' : undefined });
  }
  if (ot > 0.8 && Math.floor(G.anim * 1.6) % 2)
    text(G.overKind === 'win' ? 'PRESS SPACE TO RUN IT BACK' : 'PRESS SPACE TO TRY AGAIN', W / 2, 322, { s: 2, align: 'center', c: '#ffffff', outline: '#141414' });
}

// ---------------------------------------------------------------- render: main
function render() {
  if (G.state === 'title') { drawTitle(); return; }

  drawBanner();
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake) * 0.5, rand(-G.shake, G.shake) * 0.5);

  drawSky();
  drawSkyline();
  for (const b of buildings) drawBuilding(b);
  drawGround();

  for (const it of G.items) drawItem(it);
  if (G.chopper) drawChopperAt(G.chopper.x, G.chopper.y, G.chopper.t, 1);
  drawTrail();
  drawBen();

  // shoggoth risk gauge, top right of sky
  const shR = 9 + G.risk * 0.26;
  const shX = W - 52 - clamp((G.risk - 70) / 30, 0, 1) * 60;
  drawShoggoth(shX, 122 + Math.sin(G.anim * 1.3) * 4, shR, G.risk, G.anim, false);

  for (const p of G.fx) rect(p.x, p.y, 2, 2, p.c);
  for (const p of G.sparks) rect(p.x, p.y, 2, 2, p.c);
  for (const p of G.popups) text(p.str, p.x, p.y, { s: 1, align: 'center', c: p.c, outline: '#141414' });

  ctx.restore();

  // danger vignettes
  if (G.state === 'play' && G.risk > 85) {
    const a = 0.08 + 0.07 * Math.sin(G.anim * 6);
    rect(0, HUD_Y + HUD_H, W, 4, `rgba(200,40,40,${a})`); rect(0, GROUND_Y + 8, W, 4, `rgba(200,40,40,${a})`);
  }

  drawHUD();
  drawBar();

  if (G.state === 'over') drawOver();
}

// ---------------------------------------------------------------- input
function press() {
  ensureAudio();
  if (G.state === 'title') { startGame(); return; }
  if (G.state === 'over') { if (G.overT > 0.8) startGame(); return; }
  G.thrust = true;
}
window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); press(); }
  else if (e.code === 'KeyP' && G.state === 'play') G.paused = !G.paused;
  else if (e.code === 'KeyM') muted = !muted;
  else if (e.code === 'KeyR') { G.state = 'title'; resetRun(); }
});
window.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'ArrowUp') G.thrust = false; });
cvs.addEventListener('pointerdown', e => { e.preventDefault(); press(); });
window.addEventListener('pointerup', () => { G.thrust = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') G.paused = true; });

// ---------------------------------------------------------------- loop
genSkyline(); genBuildings(); resetRun(); G.state = 'title';
let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// debug handle (tick = headless fast-forward for balance testing)
window.ALIGNATOR = {
  G, start: startGame, end: endRun, reset: resetRun,
  tick: (n, dt = 1 / 60, policy = null) => {
    for (let i = 0; i < n && G.state === 'play'; i++) { if (policy) policy(G); update(dt); }
    return { state: G.state, over: G.overKind, t: +G.t.toFixed(1), risk: Math.round(G.risk), stag: Math.round(G.stag), prog: Math.round(G.progress), flop: +G.logFlop.toFixed(2) };
  }
};
