// Energy sources: a dark room. Walk around and light a candle by each thing that gives you energy.
// There is no way to lose. Every candle is optional, and the room stays dark until you light it.

const W = 480;
const H = 270;
const WALK_TOP = 176;
const WALK_BOTTOM = 252;
const SPEED = 1.3;
const REACH = 36;
const LANTERN = 38;

type Thing = {
  id: 'guitar' | 'mountains' | 'piano' | 'drones' | 'books' | 'movies' | 'standup';
  name: string;
  line: string;
  x: number;
  y: number;
  lit: boolean;
};

const THINGS: Thing[] = [
  { id: 'guitar', name: 'guitar', line: 'Guitar. Three chords and one sore fingertip: about four kilowatt-hours of stubborn hope.', x: 30, y: 228, lit: false },
  { id: 'mountains', name: 'mountains', line: 'Mountains. The view is free. The energy is paid in lungs and in the walk back down.', x: 92, y: 206, lit: false },
  { id: 'piano', name: 'piano', line: 'Piano. Eighty-eight keys that never once asked how you are, and somehow that helps.', x: 170, y: 224, lit: false },
  { id: 'drones', name: 'drones', line: 'Drones. Something hums over the valley. It runs on one hobby and a very small battery.', x: 250, y: 212, lit: false },
  { id: 'books', name: 'books', line: 'Books. One page is a small warmth. Ten pages and the room is noticeably cosier.', x: 310, y: 194, lit: false },
  { id: 'movies', name: 'sci-fi movies', line: 'Sci-fi movies. Two hours of spaceships and one long argument with the future.', x: 392, y: 208, lit: false },
  { id: 'standup', name: 'stand-ups', line: 'Stand-up comedy. Forty minutes of a stranger\'s jokes, and your ribs still remember them.', x: 452, y: 226, lit: false },
];

const player = { x: 240, y: 226, facing: 1 as 1 | -1, moving: false, step: 0 };
let caption = 'Walk around. Press E, Space or Enter next to something to light a candle by it.';
let frame = 0;
// Frames since the last candle was lit, once all seven are lit; -1 until then. Drives the warm ending.
let endT = -1;
const ENDING_FRAMES = 240;

// ---------- Input ----------

const keys = new Set<string>();
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const INTERACT = new Set(['KeyE', 'Space', 'Enter']);

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (LEFT.has(e.code) || RIGHT.has(e.code) || UP.has(e.code) || DOWN.has(e.code) || INTERACT.has(e.code)) e.preventDefault();
  keys.add(e.code);
  if (INTERACT.has(e.code)) interact();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

let padInteractWas = false;

function readPad(): { dx: number; dy: number; interact: boolean } {
  let dx = 0;
  let dy = 0;
  let interact = false;
  for (const pad of navigator.getGamepads()) {
    if (pad === null) continue;
    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    if (Math.abs(ax) > 0.2) dx += ax;
    if (Math.abs(ay) > 0.2) dy += ay;
    if (pad.buttons[14]?.pressed) dx -= 1;
    if (pad.buttons[15]?.pressed) dx += 1;
    if (pad.buttons[12]?.pressed) dy -= 1;
    if (pad.buttons[13]?.pressed) dy += 1;
    if (pad.buttons[0]?.pressed) interact = true;
  }
  return { dx: Math.max(-1, Math.min(1, dx)), dy: Math.max(-1, Math.min(1, dy)), interact };
}

// ---------- Game ----------

function nearest(): Thing | null {
  let best: Thing | null = null;
  let bestD = Infinity;
  for (const t of THINGS) {
    const d = Math.hypot(player.x - t.x, player.y - t.y);
    if (d < REACH && d < bestD) {
      best = t;
      bestD = d;
    }
  }
  return best;
}

function litCount(): number {
  return THINGS.filter((t) => t.lit).length;
}

function interact() {
  const t = nearest();
  if (t === null) {
    caption = 'Nothing to light here. Walk up to something first.';
    return;
  }
  if (t.lit) {
    caption = t.line;
    return;
  }
  t.lit = true;
  if (litCount() === THINGS.length) {
    endT = 0;
    caption = 'Every candle is lit. The room is warm, and nothing was lost. Keep walking if you like.';
  } else {
    caption = t.line;
  }
}

function endingAmount(): number {
  return endT < 0 ? 0 : Math.min(1, endT / ENDING_FRAMES);
}

function update() {
  if (endT >= 0) endT += 1;
  const k = { left: false, right: false, up: false, down: false };
  for (const c of keys) {
    if (LEFT.has(c)) k.left = true;
    if (RIGHT.has(c)) k.right = true;
    if (UP.has(c)) k.up = true;
    if (DOWN.has(c)) k.down = true;
  }
  const pad = readPad();
  let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0) + pad.dx;
  let dy = (k.down ? 1 : 0) - (k.up ? 1 : 0) + pad.dy;
  dx = Math.max(-1, Math.min(1, dx));
  dy = Math.max(-1, Math.min(1, dy));
  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }
  player.moving = dx !== 0 || dy !== 0;
  if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
  player.x = Math.max(10, Math.min(W - 10, player.x + dx * SPEED));
  player.y = Math.max(WALK_TOP, Math.min(WALK_BOTTOM, player.y + dy * SPEED));
  if (player.moving) player.step += 1;

  if (pad.interact && !padInteractWas) interact();
  padInteractWas = pad.interact;
}

// ---------- Drawing ----------

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', 'A dark room with seven things that give energy. Light a candle by each one.');
canvas.style.cssText = 'display:block;margin:0 auto;width:min(100vw, calc(100vh * 16 / 9));height:auto;image-rendering:pixelated;';
const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');
app.append(canvas);

const context = canvas.getContext('2d');
if (context === null) throw new Error('Canvas 2D is not available');
const ctx: CanvasRenderingContext2D = context;

const darkness = document.createElement('canvas');
darkness.width = W;
darkness.height = H;
const dctxNullable = darkness.getContext('2d');
if (dctxNullable === null) throw new Error('Canvas 2D is not available');
const dctx: CanvasRenderingContext2D = dctxNullable;

function rect(x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// A peak: narrow at the top, widest at the base (row 0 is the tip).
function triangle(cx: number, top: number, height: number, halfWidth: number, color: string) {
  for (let i = 0; i < height; i++) {
    const half = Math.round((halfWidth * (i + 1)) / height);
    rect(cx - half, top + i, half * 2 + 1, 1, color);
  }
}

function drawWall() {
  rect(0, 0, W, 150, '#2b2236');
  for (let y = 4; y < 150; y += 16) {
    for (let x = (y / 16) % 2 === 0 ? 0 : 8; x < W; x += 16) rect(x, y, 2, 2, '#352b44');
  }
  rect(0, 146, W, 4, '#4a3550');
  rect(0, 150, W, H - 150, '#5b3d26');
  for (let y = 158; y < H; y += 12) rect(0, y, W, 1, '#4a301c');
  for (let x = 0; x < W; x += 40) rect(x, 150, 1, H - 150, '#4a301c');
}

function drawWindow() {
  rect(196, 26, 36, 52, '#5a4630');
  rect(199, 29, 30, 46, '#0f1a33');
  for (let i = 0; i < 16; i++) rect(200 + ((i * 37) % 28), 31 + ((i * 17) % 22), 1, 1, '#ffffff');
  // Moon, then two snowy peaks rising from the bottom of the frame.
  rect(212, 34, 8, 8, '#f3ead0');
  rect(214, 36, 6, 4, '#e6dcc0');
  triangle(206, 60, 16, 7, '#1a2a4a');
  triangle(222, 56, 20, 6, '#1a2a4a');
  triangle(206, 60, 4, 3, '#dfe9f5');
  triangle(222, 56, 5, 3, '#dfe9f5');
  rect(199, 73, 30, 2, '#1a2a4a');
  rect(214, 28, 2, 48, '#5a4630');
  rect(199, 50, 30, 2, '#5a4630');
}

function drawMountains() {
  rect(62, 68, 60, 48, '#c9a227');
  rect(66, 72, 52, 40, '#8ec5e6');
  triangle(80, 78, 30, 20, '#5d6b7a');
  triangle(100, 74, 34, 20, '#6e7d8c');
  triangle(80, 78, 8, 5, '#f5f7fa');
  triangle(100, 74, 9, 5, '#f5f7fa');
  rect(66, 100, 52, 12, '#2f5d3a');
}

function drawGuitar() {
  rect(29, 166, 3, 56, '#7a4b2a');
  rect(25, 160, 11, 6, '#6b3e20');
  rect(22, 196, 16, 12, '#c0392b');
  rect(24, 186, 12, 10, '#c0392b');
  rect(27, 205, 6, 4, '#2b1b0e');
  rect(26, 214, 8, 14, '#c0392b');
}

function drawPiano() {
  rect(140, 152, 60, 44, '#15110f');
  rect(140, 194, 60, 6, '#f4f1ea');
  for (let x = 143; x < 198; x += 4) rect(x, 194, 1, 6, '#15110f');
  rect(142, 200, 4, 10, '#15110f');
  rect(194, 200, 4, 10, '#15110f');
  rect(144, 158, 52, 1, '#2d2723');
}

function drawDrones(t: number) {
  rect(232, 196, 40, 4, '#6b4a2e');
  rect(234, 200, 3, 16, '#4a301c');
  rect(267, 200, 3, 16, '#4a301c');
  const hover = Math.round(Math.sin(t / 20) * 2);
  rect(245, 178 + hover, 10, 5, '#444a55');
  rect(240, 176 + hover, 20, 1, '#222');
  rect(238, 177 + hover, 4, 2, '#222');
  rect(258, 177 + hover, 4, 2, '#222');
  rect(248, 173 + hover, 4, 2, '#e74c3c');
}

function drawBooks() {
  rect(290, 60, 42, 94, '#5b3a1e');
  rect(292, 62, 38, 26, '#2b2236');
  const colours = ['#c0392b', '#2e86ab', '#f2c14e', '#3b7d4f', '#8e44ad', '#e67e22'];
  for (const row of [64, 92, 120]) {
    for (let i = 0; i < 6; i++) {
      rect(294 + i * 6, row + (i % 2), 4, 22 - (i % 2), colours[i % colours.length] ?? '#fff');
    }
  }
}

function drawMovies() {
  rect(358, 130, 64, 40, '#1d1d24');
  rect(362, 134, 56, 30, '#1b3a4b');
  rect(398, 142, 10, 10, '#c9a227');
  rect(378, 146, 14, 3, '#4da6c9');
  rect(380, 170, 20, 4, '#15151b');
  rect(372, 174, 36, 3, '#15151b');
}

function drawStandup() {
  rect(451, 186, 2, 26, '#aaaaaa');
  rect(448, 182, 8, 6, '#888888');
  rect(448, 183, 8, 1, '#cccccc');
  rect(442, 212, 20, 3, '#8b5e3c');
  rect(444, 215, 2, 12, '#6b4a2e');
  rect(458, 215, 2, 12, '#6b4a2e');
}

function drawThings(t: number) {
  drawMountains();
  drawGuitar();
  drawPiano();
  drawDrones(t);
  drawBooks();
  drawMovies();
  drawStandup();
}

function drawCandles(t: number) {
  for (const th of THINGS) {
    if (!th.lit) continue;
    const cx = th.x + 6;
    const cy = th.y;
    rect(cx - 3, cy - 1, 7, 2, '#8a7a6a');
    rect(cx - 1, cy - 7, 3, 6, '#f5f0dc');
    rect(cx, cy - 8, 1, 1, '#333');
    const flick = Math.round(Math.sin(t / 5 + th.x) * 1);
    rect(cx, cy - 11 + flick, 1, 3, '#ffd34d');
    rect(cx - 1, cy - 10, 1, 2, '#ff9f1c');
  }
}

function drawPlayer(t: number) {
  const x = Math.round(player.x);
  const y = Math.round(player.y);
  const legPhase = player.moving ? (Math.floor(player.step / 6) % 2) : 0;
  // Legs
  rect(x - 2, y - 4, 2, 4 + (legPhase === 0 ? 0 : -1), '#2b2236');
  rect(x + 1, y - 4, 2, 4 + (legPhase === 1 ? 0 : -1), '#2b2236');
  // Coat
  rect(x - 3, y - 12, 7, 9, '#7a1f2b');
  // Scarf
  rect(x - 3, y - 13, 7, 2, '#e8e8e8');
  // Head
  rect(x - 3, y - 19, 6, 6, '#f1c9a5');
  // Hair and hat
  rect(x - 3, y - 20, 6, 2, '#3b2b1d');
  rect(x - 4, y - 21, 8, 1, '#c0392b');
  // Lantern in the hand that faces forward
  const hx = x + player.facing * 4;
  rect(hx, y - 9, 2, 3, '#ffd34d');
  rect(hx, y - 10 + Math.round(Math.sin(t / 7)), 1, 1, '#ffffff');
}

const SNOW = Array.from({ length: 48 }, (_, i) => ({ x: (i * 97) % W, speed: 0.25 + ((i * 37) % 10) / 20, phase: (i * 53) % H }));

const BAUBLES = ['#e74c3c', '#f2c14e', '#4da6c9'];
const TREE_LIGHTS: Array<[number, number, string]> = [
  [261, 116, '#e74c3c'],
  [266, 122, '#f2c14e'],
  [256, 128, '#4da6c9'],
  [268, 130, '#e74c3c'],
  [260, 136, '#f2c14e'],
  [254, 140, '#e74c3c'],
  [270, 140, '#4da6c9'],
];

const TREE_ORNAMENTS: Array<[number, number]> = [[258, 104], [266, 110], [252, 120], [270, 124], [262, 132], [246, 146], [276, 138]];

// Fireplace on the back wall, behind the piano: brick chimney breast, mantel, garland, flames.
function drawFireplace(t: number) {
  rect(146, 104, 72, 46, '#7a3b2a');
  for (let y = 106; y < 150; y += 6) {
    for (let x = 146 + ((y / 6) % 2 === 0 ? 0 : 5); x < 218; x += 10) rect(x, y, 1, 5, '#5e2b1e');
  }
  rect(142, 99, 80, 6, '#5a3824');
  rect(142, 99, 80, 1, '#8a5a40');
  rect(142, 104, 80, 1, '#3e2418');
  for (let x = 144; x < 222; x += 4) rect(x, 97 + (Math.floor(x / 4) % 2), 1, 1, '#2ecc71');
  for (let x = 146; x < 220; x += 8) rect(x, 98, 2, 2, BAUBLES[Math.floor(x / 8) % 3] ?? '#ffffff');

  rect(160, 118, 44, 3, '#120806');
  rect(156, 121, 52, 29, '#120806');
  rect(150, 149, 64, 2, '#3a2418');
  rect(164, 144, 36, 4, '#4a2a15');
  rect(166, 141, 30, 3, '#5a3420');
  rect(168, 143, 6, 1, '#7a4a2a');

  for (let i = 0; i < 8; i++) {
    const cx = 168 + i * 4;
    const h = 9 + Math.round(Math.abs(Math.sin(t / 5 + i * 1.7)) * 9) + (i % 3 === 0 ? 2 : 0);
    rect(cx - 2, 141 - h, 4, h, '#c0392b');
    rect(cx - 1, 141 - Math.round(h * 0.8), 2, Math.round(h * 0.8), '#ff6b1a');
    rect(cx, 141 - Math.round(h * 0.5), 1, Math.round(h * 0.5), '#ffd34d');
  }
  if (Math.floor(t / 10) % 2 === 0) {
    rect(170, 146, 1, 1, '#ff6b1a');
    rect(186, 145, 1, 1, '#ff9f1c');
  } else {
    rect(176, 146, 1, 1, '#ff6b1a');
    rect(192, 145, 1, 1, '#ff9f1c');
  }

  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(182, 132, 0, 182, 132, 70);
  g.addColorStop(0, 'rgba(255, 120, 40, 0.35)');
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(112, 62, 140, 140);
  ctx.globalCompositeOperation = 'source-over';
}

// One tier of a pixel tree: lit on the left, shaded on the right.
function tier(cx: number, top: number, h: number, hw: number) {
  for (let i = 0; i < h; i++) {
    const half = Math.round((hw * (i + 1)) / h);
    const y = top + i;
    rect(cx - half, y, half, 1, '#2f8f50');
    rect(cx, y, half + 1, 1, '#14502b');
  }
}

// Christmas tree on the back wall, behind the drones, with presents at its foot.
function drawTree(t: number) {
  const cx = 262;
  tier(cx, 98, 22, 9);
  tier(cx, 112, 24, 14);
  tier(cx, 124, 26, 19);
  rect(cx - 1, 94, 3, 3, '#ffd34d');
  if (Math.floor(t / 30) % 2 === 0) {
    rect(cx - 2, 95, 1, 1, '#fff7c2');
    rect(cx + 2, 95, 1, 1, '#fff7c2');
  }
  // Garland zigzagging down the tree, then the blinking lights and ornaments on top of it.
  for (let i = 0; i < 24; i++) {
    const gy = 102 + i * 2;
    const gx = cx + (i % 4 < 2 ? -1 : 1) * Math.min(12, Math.round(i * 0.7));
    rect(gx, gy, 1, 1, '#f2c14e');
  }
  for (const [x, y, c] of TREE_LIGHTS) {
    if (Math.floor(t / 25 + x) % 2 === 0) rect(x, y, 2, 2, c);
  }
  for (const [x, y] of TREE_ORNAMENTS) rect(x, y, 2, 2, BAUBLES[(x + y) % 3] ?? '#ffffff');
  rect(cx - 24, 146, 8, 6, '#c0392b');
  rect(cx - 21, 146, 2, 6, '#f2c14e');
  rect(cx + 14, 147, 6, 5, '#2e86ab');
  rect(cx + 16, 147, 2, 5, '#f2c14e');
}

// A rug on the floor in front of the piano, with a gold border and a diamond pattern.
function drawRug() {
  rect(136, 222, 84, 14, '#7a1f2b');
  rect(136, 222, 84, 1, '#c9a227');
  rect(136, 235, 84, 1, '#c9a227');
  for (let x = 142; x < 216; x += 8) {
    rect(x, 227, 1, 1, '#c9a227');
    rect(x + 1, 228, 2, 1, '#c9a227');
    rect(x, 229, 1, 1, '#c9a227');
  }
}

function drawEnding(t: number) {
  const k = endingAmount();
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k;
  drawRug();
  drawFireplace(t);
  drawTree(t);
  ctx.restore();
}

function drawSnow(t: number) {
  const k = endingAmount();
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k * 0.9;
  for (const f of SNOW) {
    const x = (f.x + Math.sin(t / 40 + f.phase) * 6 + W) % W;
    const y = (f.phase + t * f.speed) % H;
    rect(x, y, 1, 1, '#ffffff');
  }
  ctx.restore();
}

function drawDarkness(t: number) {
  const k = endingAmount();
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, W, H);
  dctx.fillStyle = `rgba(6, 4, 14, ${0.9 * (1 - 0.85 * k)})`;
  dctx.fillRect(0, 0, W, H);
  dctx.globalCompositeOperation = 'destination-out';

  const lantern = dctx.createRadialGradient(player.x, player.y - 10, 0, player.x, player.y - 10, LANTERN);
  lantern.addColorStop(0, 'rgba(0,0,0,0.75)');
  lantern.addColorStop(1, 'rgba(0,0,0,0)');
  dctx.fillStyle = lantern;
  dctx.fillRect(player.x - LANTERN, player.y - 10 - LANTERN, LANTERN * 2, LANTERN * 2);

  for (const th of THINGS) {
    if (!th.lit) continue;
    const r = 62 + Math.sin(t / 5 + th.x) * 3;
    const cx = th.x + 6;
    const cy = th.y - 8;
    const g = dctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.7)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  dctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkness, 0, 0);

  // Warm glow on top of the cut-out light.
  ctx.globalCompositeOperation = 'lighter';
  for (const th of THINGS) {
    if (!th.lit) continue;
    const cx = th.x + 6;
    const cy = th.y - 8;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34);
    g.addColorStop(0, 'rgba(255, 170, 80, 0.22)');
    g.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 34, cy - 34, 68, 68);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function wrap(text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line === '' ? w : `${line} ${w}`;
    if (ctx.measureText(candidate).width > maxWidth && line !== '') {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawHud() {
  ctx.font = '10px monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(6, 6, 118, 16);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(`candles ${litCount()}/${THINGS.length}`, 12, 10);

  const hint = 'WASD / arrows move   E / Space light';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const hw = ctx.measureText(hint).width + 12;
  ctx.fillRect(6, 26, hw, 16);
  ctx.fillStyle = '#e8e0f0';
  ctx.fillText(hint, 12, 30);

  const near = nearest();
  if (near !== null && !near.lit) {
    const label = `E: light a candle by the ${near.name}`;
    const lw = ctx.measureText(label).width + 10;
    const lx = Math.max(4, Math.min(W - lw - 4, player.x - lw / 2));
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(lx, player.y - 40, lw, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, lx + 5, player.y - 37);
  }

  const lines = wrap(caption, W - 28);
  const boxH = 10 + lines.length * 13;
  const boxY = 44;
  ctx.fillStyle = 'rgba(8, 6, 14, 0.85)';
  ctx.fillRect(8, boxY, W - 16, boxH);
  ctx.fillStyle = '#f5f0e6';
  lines.forEach((l, i) => ctx.fillText(l, 16, boxY + 6 + i * 13));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawWall();
  drawWindow();
  drawEnding(frame);
  drawThings(frame);
  drawCandles(frame);
  drawPlayer(frame);
  drawDarkness(frame);
  drawSnow(frame);
  drawHud();
}

function loop() {
  frame += 1;
  update();
  draw();
  requestAnimationFrame(loop);
}

// Test hook: with ?test in the address, a test can read the state. Nothing changes for a normal visit.
if (new URLSearchParams(location.search).has('test')) {
  (window as unknown as { __room: unknown }).__room = {
    things: () => THINGS.map((t) => ({ id: t.id, lit: t.lit })),
    player: () => ({ x: player.x, y: player.y }),
    setPlayer: (x: number, y: number) => {
      player.x = x;
      player.y = y;
    },
    endT: () => endT,
    caption: () => caption,
  };
}

requestAnimationFrame(loop);
