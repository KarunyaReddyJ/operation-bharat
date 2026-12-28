import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = process.env.GAME_URL || 'http://127.0.0.1:5174/';
const cdpUrl = process.env.CDP_URL || 'http://127.0.0.1:9222/json';
const response = await fetch(cdpUrl);
if (!response.ok) throw new Error(`Could not reach Edge DevTools at ${cdpUrl} (${response.status}).`);
const targets = await response.json();
let target = targets.find((item) => item.type === 'page' && item.url.startsWith(baseUrl));
if (!target) target = targets.find((item) => item.type === 'page' && item.url.startsWith('http://127.0.0.1:5173/'));
if (!target) throw new Error('No local game tab is available in the Edge DevTools session.');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let nextId = 0;
const pending = new Map();
const errors = new Set();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') errors.add(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text || 'Runtime exception');
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error' && !message.params.entry.text.includes('Pointer Lock')) errors.add(`${message.params.entry.text} ${message.params.entry.url || ''}:${message.params.entry.lineNumber ?? ''}`);
  if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) errors.add(`HTTP ${message.params.response.status} ${message.params.response.url}`);
  const task = pending.get(message.id);
  if (task) { pending.delete(message.id); message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result); }
});
const call = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
});
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evaluate = async (expression) => {
  const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result?.value;
};

await call('Runtime.enable');
await call('Log.enable');
await call('Network.enable');
await call('Page.enable');
await call('Page.navigate', { url: baseUrl });
await delay(2200);
await evaluate(`(() => { document.querySelector('[data-mode="battle-royale"]').click(); const map=document.getElementById('sel-map'); map.value='hyderabad'; map.dispatchEvent(new Event('change')); document.getElementById('btn-deploy').click(); return 'launch-requested'; })()`);

let launched = false;
for (let i = 0; i < 90; i++) {
  await delay(1000);
  const state = await evaluate(`JSON.stringify({menuHidden:document.getElementById('menu').classList.contains('hidden'), message:document.getElementById('menu-msg').textContent, button:document.getElementById('btn-deploy').textContent, backend:document.getElementById('backend-badge').textContent, banner:document.getElementById('banner').textContent, fps:document.getElementById('fps-badge').textContent, area:document.getElementById('radar-label').textContent})`);
  const parsed = JSON.parse(state);
  if (parsed.menuHidden && parsed.backend && !parsed.banner.includes('AIRCRAFT INBOUND')) { launched = true; console.log(`PASS Battle Royale entered its drop phase: ${JSON.stringify(parsed)}`); break; }
  if (parsed.message.startsWith('Match load error:')) { console.error(`FAIL Match launch: ${parsed.message}`); break; }
}

if (launched) {
  const png = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const outputDir = path.join(root, 'art_skills', 'evidence');
  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, 'battle-royale-browser.png'), Buffer.from(png.data, 'base64'));
  console.log(`Screenshot saved to ${path.relative(root, path.join(outputDir, 'battle-royale-browser.png'))}.`);
}
if (errors.size) console.error(`Browser console/runtime errors (${errors.size}):\n${[...errors].map((item) => `- ${item}`).join('\n')}`);
socket.close();
if (!launched || errors.size) process.exitCode = 1;
