// Browser tests for the room. They drive the page in headless Chrome over the DevTools Protocol.
// Run: pnpm test   (needs the built page served at GAME_URL, default http://localhost:4174/?test)
// Set CHROME to the Chrome binary if it is not at the default macOS path.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const GAME_URL = process.env.GAME_URL ?? 'http://localhost:4174/?test';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 300);

// Same spots as the things in src/main.ts, standing in front of each one.
const SPOTS = [
  { id: 'guitar', x: 30, y: 226 },
  { id: 'mountains', x: 92, y: 200 },
  { id: 'piano', x: 170, y: 224 },
  { id: 'drones', x: 250, y: 214 },
  { id: 'books', x: 310, y: 196 },
  { id: 'movies', x: 392, y: 210 },
  { id: 'standup', x: 452, y: 226 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/room-test-${PORT}`, 'about:blank'], { stdio: 'ignore' });

let wsUrl = '';
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl ?? '';
  } catch { /* Chrome not up yet */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
let nextId = 1;
const pending = new Map();
const exceptions = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(String(ev.data));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((res) => {
  const id = nextId++;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});
async function ev(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(`page error: ${r.result.exceptionDetails.text}`);
  return r.result.result.value;
}
async function waitFor(expression, timeoutMs = 6000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await ev(expression)) return;
    await sleep(50);
  }
  throw new Error(`timed out waiting for: ${expression}`);
}
const key = (code, type) => ev(`window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}', bubbles: true }))`);
async function tap(code, ms = 40) {
  await key(code, 'keydown');
  await sleep(ms);
  await key(code, 'keyup');
}
async function open() {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: GAME_URL });
  await waitFor("!!window.__room", 8000);
}
async function standAt(spot) {
  await ev(`window.__room.setPlayer(${spot.x}, ${spot.y})`);
  await sleep(60);
}
const litIds = () => ev('window.__room.things().filter((t) => t.lit).map((t) => t.id)');

const results = [];
async function test(name, body) {
  try {
    await body();
    results.push(`ok   ${name}`);
  } catch (err) {
    results.push(`FAIL ${name}\n     ${err.message.split('\n').join('\n     ')}`);
  }
}

await open();

await test('the room starts dark with no candles lit', async () => {
  assert.deepEqual(await litIds(), []);
  assert.equal(await ev('window.__room.endT()'), -1);
});

await test('walking with the keys moves the player', async () => {
  await ev('window.__room.setPlayer(240, 226)');
  await key('ArrowLeft', 'keydown');
  await sleep(300);
  await key('ArrowLeft', 'keyup');
  const x = await ev('window.__room.player().x');
  assert.ok(x < 240 - 20, `player should have moved left, x is ${x}`);
});

await test('E next to a thing lights its candle and shows its caption', async () => {
  await standAt(SPOTS[0]);
  await key('KeyE', 'keydown');
  await key('KeyE', 'keyup');
  assert.deepEqual(await litIds(), ['guitar']);
  assert.match(await ev('window.__room.caption()'), /^Guitar\./);
});

await test('E far from everything says there is nothing to light', async () => {
  await ev('window.__room.setPlayer(120, 176)');
  await sleep(60);
  await key('KeyE', 'keydown');
  await key('KeyE', 'keyup');
  assert.match(await ev('window.__room.caption()'), /^Nothing to light here/);
  assert.deepEqual(await litIds(), ['guitar']);
});

await test('pressing E again on a lit thing does not light anything new', async () => {
  await standAt(SPOTS[0]);
  await key('KeyE', 'keydown');
  await key('KeyE', 'keyup');
  assert.deepEqual(await litIds(), ['guitar']);
});

await test('lighting all seven starts the warm ending, and nothing can be lost', async () => {
  for (const spot of SPOTS.slice(1)) {
    await standAt(spot);
    await key('KeyE', 'keydown');
    await key('KeyE', 'keyup');
  }
  assert.equal((await litIds()).length, 7, 'all seven candles should be lit');
  await waitFor('window.__room.endT() >= 0', 1000);
  assert.match(await ev('window.__room.caption()'), /^Every candle is lit/);
  // The ending runs for a few seconds and then stays put; the player can still walk.
  await waitFor('window.__room.endT() >= 240', 8000);
  await ev('window.__room.setPlayer(240, 226)');
  await key('ArrowRight', 'keydown');
  await sleep(200);
  await key('ArrowRight', 'keyup');
  assert.ok((await ev('window.__room.player().x')) > 240, 'the player should still be able to walk after the ending');
});

ws.close();
chrome.kill();

console.log(results.join('\n'));
console.log(exceptions.length ? `page exceptions: ${JSON.stringify(exceptions)}` : 'page exceptions: none');
const failed = results.some((r) => r.startsWith('FAIL')) || exceptions.length > 0;
process.exit(failed ? 1 : 0);
