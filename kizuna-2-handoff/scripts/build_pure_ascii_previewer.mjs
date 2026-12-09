import fs from 'fs';

const raw = fs.readFileSync('public/assets/aistudio/kizuna_ascii_boss_preview_38039e77.html', 'utf8');
const i1 = raw.indexOf('<!DOCTYPE');
const i2 = raw.indexOf('</html>', i1) + 7;
if (i1 < 0 || i2 < 7) {
  throw new Error('Could not locate HTML document inside kizuna_ascii_boss_preview_38039e77.html');
}

// Slice the single clean HTML copy directly (already valid HTML/JS)
let html = raw.slice(i1, i2);

// 1. Update title & inject pure_ascii_128_registry.js in <head>
html = html.replace(
  /<title>[\s\S]*?<\/title>/,
  `<title>KIZUNA — 25-Boss Pure Monospace ASCII & Pixelated Projectile Previewer</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700;800&display=swap" rel="stylesheet">
<script src="/assets/bosses/roster/pure_ascii_128_registry.js"></script>`
);

// 2. Clean header + toolbar (strictly one button per feature, plus Play Sandbox link)
html = html.replace(
  /<header>[\s\S]*?<\/header>/,
  `<header>
  <div class="brand">
    <span>KIZUNA // PURE ASCII BOSSES + PIXEL PROJECTILES</span>
    <span class="tag">25 UNIQUE BOSSES • 128×74 TRUE MONOSPACE</span>
  </div>
  <div class="toolbar">
    <button class="btn active" id="btnProjMode" title="Toggle between sculpted pixelated projectiles (default) and pure ASCII projectiles">Projectiles: Pixelated</button>
    <button class="btn" id="btnLoupe">2x Glyph Loupe: OFF</button>
    <button class="btn" id="btnSpeed">Speed: 1x</button>
    <button class="btn" id="btnChain" style="display:none">Pip/Pop Chained: OFF</button>
    <button class="btn" id="btnCycle">Auto-Cycle: OFF</button>
    <button class="btn" id="btnReplay">Replay [Space]</button>
    <a class="btn" href="/" style="text-decoration:none;border-color:#2a5b48;color:#7ef2ba;">Play Sandbox ↗</a>
  </div>
</header>`
);

// 3. Clean sidebar header & footer note
html = html.replace(
  /<aside>[\s\S]*?<\/aside>/,
  `<aside>
  <div class="side-hdr">Boss Roster (25 Unique)</div>
  <div class="boss-list" id="bossList"></div>
  <div class="tbd-box">
    <strong style="color:#8da0b8">Pipeline Contract v1.0.0</strong><br/>
    Bosses: 128×74 Pure ASCII (0% underlay)<br/>
    Projectiles: Sculpted Pixel Art (toggleable)
  </div>
</aside>`
);

// 4. Rename "Frost Warden" -> "Frost" per Pipeline Contract v1.0.0 and deduplicate/standardize names
html = html.replace(/Frost Warden/gi, 'Frost');
html = html.replace(/name:\s*'Dreadnot'/g, "name: 'Dreadnought'");
html = html.replace(/name:\s*'Sugar Plum Witch'/g, "name: 'Sugar Plum Fairy'");

// 5. Add Pork King (#24) and Hollow Warden (#25) to BOSS_CONFIGS right before closing ];
const extraBosses = `,
  {
    id: 'porkking',
    name: 'Pork King',
    accent: '#ff7b54',
    alt: '#ffd166',
    atkNames: [
      'Cleaver Toss', 'Truffle Mortar', 'Royal Charge', 'Crown Shockwave',
      'Banquet Volley', 'Boar Stampede', 'OHK: Feast of Ruin'
    ],
    specs: [
      'Hurls a spinning butcher cleaver straight at the player.',
      'Lobs arcing iron pots that shatter into 4 shrapnel shards on impact.',
      'Telegraphs a heavy charge lane and lunges across the arena.',
      'Slams his royal sceptre, releasing an expanding golden shockwave ring.',
      'Fires a wide fan of 7 sizzling cleavers and crown bolts.',
      'Summons 3 staggered tusk-charge lanes sweeping toward the player.',
      'Full-arena crimson feast warning before colossal shockwave & cleaver rain.'
    ],
    sprite: ['[PORK KING 128x74]']
  },
  {
    id: 'hollowwarden',
    name: 'Hollow Warden',
    accent: '#a5b4fc',
    alt: '#e0e7ff',
    atkNames: [
      'Soul Nail', 'Void Tendrils', 'Shade Dash', 'Abyssal Shriek',
      'Focus Orb Ring', 'Vessel Flurry', 'OHK: Pure Vessel Seal'
    ],
    specs: [
      'Fires a razor-sharp pale soul nail directly toward the player.',
      'Erupts jagged shadow tendrils along a forward cone.',
      'Blinks through shadow and dashes rapidly toward the target.',
      'Channels pale soul energy into an expanding circular shriek wave.',
      'Conjures 6 orbiting pale soul orbs that converge on the player.',
      'Unleashes rapid triple-nail volleys with alternating offsets.',
      'Marks the arena with pale seal pillars before a blinding void detonation.'
    ],
    sprite: ['[HOLLOW WARDEN 128x74]']
  }
];`;

// Find the end of BOSS_CONFIGS array right before "const COL_KEYS"
const colKeysIdx = html.indexOf("const COL_KEYS =");
if (colKeysIdx < 0) throw new Error('Could not find COL_KEYS');
const beforeCol = html.slice(0, colKeysIdx);
const closingBracketIdx = beforeCol.lastIndexOf('];');
if (closingBracketIdx < 0) throw new Error('Could not find closing ]; of BOSS_CONFIGS');
html = html.slice(0, closingBracketIdx) + extraBosses + '\n' + html.slice(closingBracketIdx + 2);

// 6. Add Pork King & Hollow Warden support in setupTelegraph and spawnActive
html = html.replace(
  "else if (b.id === 'pop') {",
  `else if (b.id === 'porkking') {
    if (s === 0) anim.beams.push({ x1: bx, y1: by, ang: a, len: 430, width: 28, color: c, active: false });
    else if (s === 1) anim.zones.push({ type: 'circle', x: px, y: py, r: 62, color: b.alt });
    else if (s === 2) anim.beams.push({ x1: bx, y1: by, ang: a, len: 500, width: 54, color: c, active: false });
    else if (s === 3) anim.zones.push({ type: 'ring', x: bx, y: by, r: 170, color: b.alt });
    else if (s === 4) anim.beams.push({ x1: bx, y1: by, ang: a, len: 420, width: 170, cone: true, color: c, active: false });
    else if (s === 5) {
      for (let i = -1; i <= 1; i++) anim.beams.push({ x1: bx, y1: by + i * 70, ang: a, len: 520, width: 32, color: c, active: false });
    } else if (s === 6) {
      anim.zones.push({ type: 'circle', x: px, y: py, r: 155, color: '#ff3b4a' });
    }
  } else if (b.id === 'hollowwarden') {
    if (s === 0) anim.beams.push({ x1: bx, y1: by, ang: a, len: 470, width: 22, color: c, active: false });
    else if (s === 1) anim.beams.push({ x1: bx, y1: by, ang: a, len: 390, width: 145, cone: true, color: c, active: false });
    else if (s === 2) anim.beams.push({ x1: bx, y1: by, ang: a, len: 480, width: 42, color: b.alt, active: false });
    else if (s === 3) anim.zones.push({ type: 'ring', x: bx, y: by, r: 185, color: c });
    else if (s === 4) {
      for (let i = 0; i < 6; i++) {
        const ag = (i / 6) * Math.PI * 2;
        anim.zones.push({ type: 'circle', x: px + Math.cos(ag) * 95, y: py + Math.sin(ag) * 95, r: 24, color: b.alt });
      }
    } else if (s === 5) anim.beams.push({ x1: bx, y1: by, ang: a, len: 460, width: 90, cone: true, color: c, active: false });
    else if (s === 6) {
      for (let i = 0; i < 4; i++) anim.zones.push({ type: 'circle', x: W * (0.35 + i * 0.16), y: H * (i % 2 ? 0.35 : 0.65), r: 68, color: '#e0e7ff' });
    }
  } else if (b.id === 'pop') {`
);

html = html.replace(
  "else if (b.id === 'pop') {\n    if (s === 0) addP(",
  `else if (b.id === 'porkking') {
    if (s === 0) addP({ x: bx, y: by, vx: Math.cos(a)*400, vy: Math.sin(a)*400, glyph: '/', spin: true, big: true, color: c });
    else if (s === 1) addP({ x: bx, y: by, vx: (px-bx)*1.5, vy: (py-by)*1.5, life: 0.72, glyph: 'O', big: true, color: alt, onEnd: 'shatter4' });
    else if (s === 2) { anim.bossMove = { x1: bx, y1: by, x2: Math.min(W-80, px), y2: py }; anim.banner = 'ROYAL CHARGE!'; }
    else if (s === 3) { for (let i=0;i<14;i++) { const ag=(i/14)*Math.PI*2; addP({ x:bx, y:by, vx:Math.cos(ag)*250, vy:Math.sin(ag)*250, glyph:'*', color:alt }); } }
    else if (s === 4) { for (let i=-3;i<=3;i++) { const ag=a+i*0.18; addP({ x:bx, y:by, vx:Math.cos(ag)*330, vy:Math.sin(ag)*330, glyph:'/', spin:true, color: i%2?alt:c }); } }
    else if (s === 5) { for (let i=-1;i<=1;i++) for (let k=0;k<3;k++) addP({ x:bx, y:by+i*70, vx:Math.cos(a)*390, vy:Math.sin(a)*390, delay:k*0.16, glyph:'>', big:true, color:c }); }
    else if (s === 6) { for (let i=0;i<18;i++) { const ag=(i/18)*Math.PI*2; addP({ x:px+Math.cos(ag)*180, y:py+Math.sin(ag)*180, vx:-Math.cos(ag)*290, vy:-Math.sin(ag)*290, glyph:'@', big:true, color:'#ff4d5a' }); } }
  } else if (b.id === 'hollowwarden') {
    if (s === 0) addP({ x: bx, y: by, vx: Math.cos(a)*460, vy: Math.sin(a)*460, glyph: '>', big: true, color: alt });
    else if (s === 1) { for (let i=-2;i<=2;i++) { const ag=a+i*0.19; addP({ x:bx, y:by, vx:Math.cos(ag)*340, vy:Math.sin(ag)*340, glyph:'~', color:c, trail:true }); } }
    else if (s === 2) { anim.bossMove = { x1: bx, y1: by, x2: Math.min(W-75, px), y2: py }; anim.banner = 'SHADE DASH!'; }
    else if (s === 3) { for (let i=0;i<16;i++) { const ag=(i/16)*Math.PI*2; addP({ x:bx, y:by, vx:Math.cos(ag)*280, vy:Math.sin(ag)*280, glyph:'o', color:alt }); } }
    else if (s === 4) { for (let i=0;i<6;i++) { const ag=(i/6)*Math.PI*2; const ox=px+Math.cos(ag)*110, oy=py+Math.sin(ag)*110; addP({ x:ox, y:oy, vx:(px-ox)*2.2, vy:(py-oy)*2.2, delay:0.15, glyph:'*', big:true, color:alt }); } }
    else if (s === 5) { for (let k=0;k<3;k++) for (let i=-1;i<=1;i++) { const ag=a+i*0.14; addP({ x:bx, y:by, vx:Math.cos(ag)*420, vy:Math.sin(ag)*420, delay:k*0.14, glyph:'>', color:c }); } }
    else if (s === 6) { for (let i=0;i<20;i++) { const ag=(i/20)*Math.PI*2; addP({ x:bx, y:by, vx:Math.cos(ag)*320, vy:Math.sin(ag)*320, glyph:'+', big:true, color:alt }); } }
  } else if (b.id === 'pop') {\n    if (s === 0) addP(`
);

// 7. Inject pure ASCII registry mapping + Pixelated Projectile Renderer + upgraded drawBossSprite
const regAndPixelEngine = `
let projMode = 'pixel'; // DEFAULT: Sculpted Pixelated Projectiles + Pure 128x74 ASCII Bosses

const PREVIEW_TO_REGISTRY_ID = {
  lina: 'pyre',
  frost: 'frost',
  moonhowl: 'moonhowl',
  isoka: 'jester',
  brinebeard: 'brinebeard',
  ronin: 'ronin',
  conductor: 'conductor',
  honeybear: 'honeybear',
  vespa: 'vespa',
  wobble: 'wobble',
  librarian: 'librarian',
  gargantua: 'gargantua',
  dreadnot: 'dreadnought',
  starweaver: 'starweaver',
  bananqueen: 'bananaking',
  timeoracle: 'oracle',
  sugarplum: 'sugarwitch',
  thorndjinn: 'thornregent',
  leviathan: 'leviathan',
  indie: 'indie',
  sora: 'gatekeeper',
  pip: 'pip',
  pop: 'pop',
  porkking: 'porkking',
  hollowwarden: 'hollowwarden'
};

// Sculpted Pixel-Art Projectile Sprites (11x11 crisp pixel matrices baked offscreen per boss theme)
const PIXEL_PROJ_SHAPES = {
  fireball: [
    '....111....',
    '..1122211..',
    '.122333221.',
    '.123444321.',
    '12344444321',
    '12344444321',
    '.123444321.',
    '.122333221.',
    '..1122211..',
    '....111....',
    '...........'
  ],
  iceShard: [
    '.....4.....',
    '....343....',
    '...23432...',
    '..1234321..',
    '.122343221.',
    '..1234321..',
    '...23432...',
    '....232....',
    '....121....',
    '.....1.....',
    '...........'
  ],
  moonCrescent: [
    '....1111...',
    '..1122331..',
    '.12234431..',
    '1234431....',
    '123442.....',
    '123442.....',
    '1234431....',
    '.12234431..',
    '..1122331..',
    '....1111...',
    '...........'
  ],
  playingCard: [
    '..1111111..',
    '..1444441..',
    '..1424441..',
    '..1443441..',
    '..1432341..',
    '..1432341..',
    '..1443441..',
    '..1444241..',
    '..1444441..',
    '..1111111..',
    '...........'
  ],
  anchor: [
    '....222....',
    '....242....',
    '..2233322..',
    '....121....',
    '....121....',
    '.2..121..2.',
    '23..121..32',
    '.22.121.22.',
    '..2223222..',
    '....242....',
    '...........'
  ],
  shuriken: [
    '.....1.....',
    '....141....',
    '....131....',
    '..1123211..',
    '.143242341.',
    '..1123211..',
    '....131....',
    '....141....',
    '.....1.....',
    '...........',
    '...........'
  ],
  musicNote: [
    '.....22222.',
    '.....24442.',
    '.....22222.',
    '.....2...2.',
    '.....2...2.',
    '...222..22.',
    '..2442.2442',
    '..2332.2332',
    '...22...22.',
    '...........',
    '...........'
  ],
  honeyPot: [
    '...11111...',
    '..1444441..',
    '...12221...',
    '.112343211.',
    '12344444321',
    '12344344321',
    '12233333221',
    '.122222221.',
    '..1111111..',
    '...........',
    '...........'
  ],
  bee: [
    '....44.44..',
    '...434434..',
    '..112211...',
    '.13313314..',
    '1233133144.',
    '.13313314..',
    '..112211...',
    '...........',
    '...........',
    '...........',
    '...........'
  ],
  barrelHammer: [
    '..1111111..',
    '.123343321.',
    '.121242121.',
    '.123343321.',
    '..1112111..',
    '....121....',
    '....121....',
    '....121....',
    '....131....',
    '....111....',
    '...........'
  ],
  tomato: [
    '....333....',
    '...32323...',
    '..1122211..',
    '.122343221.',
    '12344332221',
    '12333222221',
    '12222221221',
    '.122221121.',
    '..1111111..',
    '...........',
    '...........'
  ],
  book: [
    '.11111111..',
    '1233333321.',
    '1244444421.',
    '1234224321.',
    '1234444321.',
    '1234224321.',
    '1244444421.',
    '1222222221.',
    '.11111111..',
    '...........',
    '...........'
  ],
  boulder: [
    '...11111...',
    '.11233321..',
    '1234433221.',
    '1233322121.',
    '1222221121.',
    '1122111111.',
    '.11111111..',
    '...........',
    '...........',
    '...........',
    '...........'
  ],
  missile: [
    '....11.....',
    '...1341....',
    '..123431...',
    '.12234321..',
    '.12234321..',
    '.12234321..',
    '13223432231',
    '13112221131',
    '...24442...',
    '....242....',
    '...........'
  ],
  star: [
    '.....4.....',
    '....343....',
    '....242....',
    '.322343223.',
    '44444444444',
    '.322343223.',
    '....242....',
    '....343....',
    '.....4.....',
    '...........',
    '...........'
  ],
  banana: [
    '.......11..',
    '......1341.',
    '.....13431.',
    '....13431..',
    '...13431...',
    '..13431....',
    '.13431.....',
    '13431......',
    '1221.......',
    '.11........',
    '...........'
  ],
  gear: [
    '....222....',
    '.2..232..2.',
    '23223432232',
    '.234313432.',
    '..2311132..',
    '.234313432.',
    '23223432232',
    '.2..232..2.',
    '....222....',
    '...........',
    '...........'
  ],
  candy: [
    '...22222...',
    '..2442242..',
    '.242244222.',
    '.22442222..',
    '.....242...',
    '.....422...',
    '.....242...',
    '.....422...',
    '.....242...',
    '.....222...',
    '...........'
  ],
  thorn: [
    '.....2.....',
    '....242....',
    '..2.232.2..',
    '...23432...',
    '.2..232..2.',
    '..2234322..',
    '....232....',
    '....232....',
    '.....2.....',
    '...........',
    '...........'
  ],
  keyblade: [
    '..222......',
    '.24442.....',
    '.2414222222',
    '.2444234442',
    '..222..2.22',
    '.......2.22',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........'
  ],
  nail: [
    '.....4.....',
    '....343....',
    '....242....',
    '....242....',
    '....242....',
    '....242....',
    '..1234321..',
    '....131....',
    '....121....',
    '.....1.....',
    '...........'
  ]
};

const BOSS_PIXEL_PROJ_KIND = {
  lina: 'fireball',
  frost: 'iceShard',
  moonhowl: 'moonCrescent',
  isoka: 'playingCard',
  brinebeard: 'anchor',
  ronin: 'shuriken',
  conductor: 'musicNote',
  honeybear: 'honeyPot',
  vespa: 'bee',
  wobble: 'barrelHammer',
  librarian: 'book',
  gargantua: 'boulder',
  dreadnot: 'missile',
  starweaver: 'star',
  bananqueen: 'banana',
  timeoracle: 'gear',
  sugarplum: 'candy',
  thorndjinn: 'thorn',
  leviathan: 'iceShard',
  indie: 'boulder',
  sora: 'keyblade',
  pip: 'star',
  pop: 'fireball',
  porkking: 'nail',
  hollowwarden: 'nail'
};

const PIXEL_PROJ_CACHE = {};

function hexToRgbObj(hex) {
  const h = (hex || '#ffffff').replace('#', '');
  const full = h.length === 3 ? h[0]+h[0]+h[1]+h[1]+h[2]+h[2] : h.padEnd(6, 'f');
  return {
    r: parseInt(full.slice(0, 2), 16) || 200,
    g: parseInt(full.slice(2, 4), 16) || 200,
    b: parseInt(full.slice(4, 6), 16) || 200
  };
}

function mixHex(c1, c2, t) {
  const a = hexToRgbObj(c1), b = hexToRgbObj(c2);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

function getPixelProjCanvas(kind, primaryColor, altColor) {
  const key = kind + '|' + primaryColor + '|' + altColor;
  if (PIXEL_PROJ_CACHE[key]) return PIXEL_PROJ_CACHE[key];
  const grid = PIXEL_PROJ_SHAPES[kind] || PIXEL_PROJ_SHAPES.fireball;
  const px = 2; // crisp 2x2 pixel texels -> 22x22 native canvas
  const cv = document.createElement('canvas');
  cv.width = 11 * px;
  cv.height = 11 * px;
  const cctx = cv.getContext('2d');
  cctx.imageSmoothingEnabled = false;

  const palette = {
    '1': mixHex(primaryColor, '#040508', 0.72), // deep dark selout edge for crisp contrast
    '2': mixHex(primaryColor, '#0c0e14', 0.28), // rich sculptural midtone
    '3': primaryColor,                          // energized rim/accent
    '4': mixHex(altColor || '#ffffff', '#ffffff', 0.78) // hot accumulated energy core
  };

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) continue;
      cctx.fillStyle = palette[ch];
      cctx.fillRect(x * px, y * px, px, px);
    }
  }
  PIXEL_PROJ_CACHE[key] = cv;
  return cv;
}

function drawPixelatedProjectile(b, p, now) {
  let kind = BOSS_PIXEL_PROJ_KIND[b.id] || 'fireball';
  // Special Wobble tomato vs mallet distinction
  if (b.id === 'wobble' && (selectedAtk === 6 || p.glyph === 'o' || p.glyph === '@')) kind = 'tomato';
  if (b.id === 'lina' && (p.glyph === ')' || p.glyph === '/')) kind = 'moonCrescent';
  if (b.id === 'sugarplum' && (p.glyph === 'O' || p.big)) kind = 'fireball';
  const cv = getPixelProjCanvas(kind, p.color || b.accent, b.alt);
  const baseScale = p.grow ? (1.0 + p.age * 0.75) : (p.big ? 1.55 : 1.15);
  const sc = baseScale * (loupeOn ? 1.35 : 1.0);
  const w = Math.round(cv.width * sc);
  const h = Math.round(cv.height * sc);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(p.x), Math.round(p.y));
  const ang = p.spin ? (now * 11) : Math.atan2(p.vy || 0, p.vx || 1);
  ctx.rotate(ang);
  // Tight localized energy glow strictly around active projectile power core
  ctx.shadowColor = p.color || b.accent;
  ctx.shadowBlur = 10;
  ctx.drawImage(cv, -Math.round(w / 2), -Math.round(h / 2), w, h);
  ctx.restore();
}
`;

html = html.replace(
  'let loupeOn = false;',
  'let loupeOn = false;\n' + regAndPixelEngine
);

// 8. Replace drawBossSprite to use calibrated 3D-lit 128x74 pure monospace ASCII sprites
//    with dynamic Silhouette Rim-Light & Power Accumulation driven by attack phase!
const newDrawBossSprite = `function drawBossSprite(b, now) {
  const regId = PREVIEW_TO_REGISTRY_ID[b.id] || b.id;
  const isTele = anim.phase === 'TELEGRAPH';
  const isAct = anim.phase === 'ACTIVE';
  const isRec = anim.phase === 'RECOVERY';
  const pulse = 0.5 + 0.5 * Math.sin(now * 15);
  const bob = Math.sin(now * 2.8) * 3.0;

  // Dynamic Energy Accumulation Level (0.0 -> 1.0):
  // Bright emitting light STRICTLY represents power accumulation and highlights the sprite silhouette!
  let energyCharge = 0.26 + 0.05 * Math.sin(now * 2.4); // Idle: subtle crisp silhouette definition, moody detailed body
  if (isTele) {
    const pct = Math.min(1, anim.t / Math.max(0.1, anim.teleDur));
    energyCharge = 0.45 + pct * 0.55; // Surging power accumulation along silhouette & core!
  } else if (isAct) {
    const pct = Math.min(1, anim.t / Math.max(0.1, anim.actDur));
    energyCharge = Math.max(0.32, 0.96 - pct * 0.58); // Peak discharge decaying as energy leaves into projectiles
  } else if (isRec) {
    energyCharge = 0.14; // Visibly drained energy during recovery
  }

  // Breathing & attack choreography kinematics
  const leanX = isTele ? -7 * pulse : (isAct ? 12 : 0);
  const targetH = Math.round((loupeOn ? Math.min(H * 0.92, 460) : Math.min(H * 0.72, 340)) * bossPos.scale);

  // Subtle dark ground shadow + power-accumulation floor ring strictly during telegraph
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.beginPath();
  ctx.ellipse(bossPos.x + leanX, bossPos.y + targetH * 0.46, targetH * 0.30, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isTele) {
    ctx.strokeStyle = selectedAtk === 6 ? '#ff4d5a' : b.accent;
    ctx.globalAlpha = 0.25 + 0.45 * energyCharge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bossPos.x + leanX, bossPos.y + targetH * 0.46, targetH * (0.28 + 0.06 * pulse), 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Render calibrated 3D-lit Pure Monospace ASCII Boss Sprite with dynamic Silhouette Rim & Energy Surge!
  let drew = false;
  if (window.drawPureAsciiBoss && window.KIZUNA_PURE_ASCII_BOSSES && window.KIZUNA_PURE_ASCII_BOSSES[regId]) {
    const scalePulse = isTele ? (1 + 0.022 * pulse) : 1;
    drew = window.drawPureAsciiBoss(ctx, regId, bossPos.x + leanX, bossPos.y + bob, targetH, {
      energyCharge: energyCharge,
      whiteFlash: isTele && energyCharge > 0.94 && pulse > 0.85,
      scaleX: scalePulse,
      scaleY: scalePulse
    });
  }

  // Fallback only if registry failed to load
  if (!drew && b.sprite && b.sprite.length) {
    ctx.save();
    ctx.font = 'bold 12px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = b.accent;
    ctx.textAlign = 'center';
    ctx.fillText(b.name.toUpperCase(), bossPos.x, bossPos.y + bob);
    ctx.restore();
  }

  // Subtle energy-gathering sparks converging inward toward silhouette during Telegraph
  if (isTele) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.font = 'bold 12px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = selectedAtk === 6 ? '#ff5c6c' : b.accent;
    ctx.textAlign = 'center';
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + now * 2.2;
      const dist = targetH * (0.46 - 0.18 * ((now * 1.8 + k * 0.17) % 1));
      ctx.globalAlpha = 0.35 + 0.55 * energyCharge;
      ctx.fillText(k % 2 ? '+' : '*', bossPos.x + leanX + Math.cos(ang) * dist * 0.72, bossPos.y + bob + Math.sin(ang) * dist * 0.92);
    }
    ctx.restore();
  }
}`;

html = html.replace(
  /function drawBossSprite\(b, now\) \{[\s\S]*?\n\}\n\nfunction render\(now\)/,
  newDrawBossSprite + '\n\nfunction render(now)'
);

// 9. Upgrade Projectile drawing inside render() to use Pixelated Projectiles by default (or Pure ASCII when toggled)
html = html.replace(
  /\/\/ Draw Projectiles[\s\S]*?\/\/ Draw Player Dummy @/,
  `// Draw Projectiles (Default: Sculpted Pixelated Projectiles; toggleable to Pure ASCII)
  for (const p of anim.projectiles) {
    if (p.delay && p.delay > 0) continue;
    if (p.chainFromBoss) {
      ctx.save();
      ctx.fillStyle = '#586980';
      ctx.font = 'bold 11px "JetBrains Mono", Consolas, monospace';
      for (let k=1;k<10;k++) ctx.fillText('o', bossPos.x+(p.x-bossPos.x)*k/10, bossPos.y+(p.y-bossPos.y)*k/10);
      ctx.restore();
    }
    if (projMode === 'pixel') {
      drawPixelatedProjectile(b, p, now);
    } else {
      const sz = p.grow ? (12 + p.age * 10) : (p.big ? 20 : glyphSize);
      ctx.font = \`bold \${Math.round(sz)}px "JetBrains Mono", Consolas, monospace\`;
      ctx.fillStyle = p.color;
      let g = p.glyph;
      if (p.spin) g = ['|','/','-','\\\\'][Math.floor(now * 14) % 4];
      ctx.fillText(g, p.x, p.y);
    }
  }

  // Draw Player Dummy @`
);

// 10. Wire the Projectiles toggle button right next to btnLoupe
html = html.replace(
  "document.getElementById('btnLoupe').onclick =",
  `document.getElementById('btnProjMode').onclick = (e) => {
  projMode = projMode === 'pixel' ? 'ascii' : 'pixel';
  e.target.classList.toggle('active', projMode === 'pixel');
  e.target.textContent = projMode === 'pixel' ? 'Projectiles: Pixelated' : 'Projectiles: Pure ASCII';
};
document.getElementById('btnLoupe').onclick =`
);

// 11. Give the boss a bit more room on the left so the crisp 128x74 ASCII sprite looks dramatic
html = html.replace(
  'bossPos.baseX = Math.max(150, W * 0.27);',
  'bossPos.baseX = Math.max(195, W * 0.29);'
);

// 12. Ensure arena background is deep pitch-black (#050608) for crisp Ansenjeo-style ASCII contrast
html = html.replace(
  "ctx.fillStyle = '#07090d';",
  "ctx.fillStyle = '#050608';"
);

// Verify script syntax before writing!
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('No inline script found');
try {
  new Function(scriptMatch[1]);
} catch (err) {
  console.error('Generated ROSTER_REVIEW.html has JS syntax error:', err);
  process.exit(1);
}

fs.writeFileSync('ROSTER_REVIEW.html', html, 'utf8');
console.log('Successfully generated ROSTER_REVIEW.html (' + (html.length / 1024).toFixed(1) + ' KB), JS syntax verified!');
