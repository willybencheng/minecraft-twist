// Development tool (not part of the entry): drives headless Chrome over the DevTools protocol to
// open the served game, collect its console errors, and save the frames listed in shots.json at
// 1280x720. Usage: node tools/shoot.mjs <chrome-path> [--check-only]
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CHECK_ONLY = process.argv.includes('--check-only');
const PORT = 9333;
const BASE = 'http://localhost:8080/';
const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
const profile = join(tmpdir(), `sky-quarry-chrome-${Date.now()}`);
mkdirSync(profile, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1280,720',
  'about:blank',
], { stdio: 'ignore' });

async function version() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return res.json();
    } catch {
      // not up yet
    }
    await sleep(150);
  }
  throw new Error('chrome did not open its debugging port');
}

let nextId = 1;
const pending = new Map();
const events = [];
let ws;

function send(method, params = {}, sessionId) {
  const id = nextId++;
  const payload = { id, method, params };
  if (sessionId) payload.sessionId = sessionId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify(payload));
  });
}

function collect(msg) {
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    events.push({ kind: 'exception', text: d.exception?.description ?? d.text });
  } else if (msg.method === 'Runtime.consoleAPICalled') {
    if (['error', 'warning', 'assert'].includes(msg.params.type)) {
      events.push({ kind: msg.params.type, text: msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    }
  } else if (msg.method === 'Log.entryAdded') {
    if (['error', 'warning'].includes(msg.params.entry.level)) {
      events.push({ kind: msg.params.entry.level, text: msg.params.entry.text });
    }
  }
}

async function main() {
  const info = await version();
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error.data ?? '')})`));
      else resolve(msg.result);
      return;
    }
    collect(msg);
  };

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Log.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
  }, sessionId);

  const frames = process.env.SHOT_QUERY
    ? [{ name: 'qa.jpg', query: process.env.SHOT_QUERY }]
    : CHECK_ONLY ? [{ name: null, query: '?seed=7' }] : shots;

  for (const shot of frames) {
    events.length = 0;
    await send('Page.navigate', { url: BASE + shot.query }, sessionId);
    let ready = false;
    for (let i = 0; i < 120; i += 1) {
      await sleep(100);
      const probe = await send('Runtime.evaluate', {
        expression: 'window.__shotReady === true || !!document.querySelector("canvas")',
        returnByValue: true,
      }, sessionId).catch(() => null);
      if (probe?.result?.value) ready = true;
      if (ready && (shot.name === null ? i >= 18 : await isReady(sessionId))) break;
    }
    if (shot.name !== null) {
      await isReady(sessionId, 4000);
      await sleep(150);
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }, sessionId);
      mkdirSync(new URL(process.env.SHOT_QUERY ? '../.qa/' : '../screenshots/', import.meta.url), { recursive: true });
      const dir = process.env.SHOT_QUERY ? '../.qa/' : '../screenshots/';
      writeFileSync(new URL(`${dir}${shot.name}`, import.meta.url), Buffer.from(data, 'base64'));
      console.log(`saved ${dir.slice(3)}${shot.name} (${shot.query})`);
    } else {
      console.log('checked the game page for 1.8 s');
    }
    const errors = events.filter((e) => e.kind === 'error' || e.kind === 'exception' || e.kind === 'assert');
    const warnings = events.filter((e) => e.kind === 'warning');
    console.log(`  console: ${errors.length} error(s), ${warnings.length} warning(s)`);
    for (const entry of errors) console.log(`   [${entry.kind}] ${entry.text}`);
    for (const entry of warnings) console.log(`   [warning] ${entry.text}`);
  }
}

async function isReady(sessionId, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const probe = await send('Runtime.evaluate', {
      expression: 'window.__shotReady === true', returnByValue: true,
    }, sessionId).catch(() => null);
    if (probe?.result?.value === true) return true;
    await sleep(80);
  }
  return false;
}

main()
  .catch((error) => {
    console.error('shoot failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      ws?.close();
    } catch {
      // already closed
    }
    chrome.kill();
    setTimeout(() => {
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        // a locked profile is harmless
      }
    }, 500);
  });
