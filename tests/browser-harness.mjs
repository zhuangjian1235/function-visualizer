// Minimal, dependency-free Chromium/Edge CDP harness for local verification.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.unref();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

function findBrowser() {
  const candidates = [
    process.env.FM_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ].filter(Boolean);
  const found = candidates.find(p => fs.existsSync(p));
  if (!found) throw new Error('No Chromium-based browser found. Set FM_BROWSER to a browser executable.');
  return found;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.md': 'text/plain; charset=utf-8'
};

export async function startStaticServer() {
  const server = http.createServer((req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const target = path.resolve(ROOT, rel);
      if (!target.startsWith(ROOT + path.sep) && target !== ROOT) { res.writeHead(403); res.end('Forbidden'); return; }
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(target).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id) {
        const p = this.pending.get(msg.id); if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
      } else if (msg.method) {
        for (const fn of (this.listeners.get(msg.method) || [])) { try { fn(msg.params); } catch (e) { /* noop */ } }
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) { if (!this.listeners.has(method)) this.listeners.set(method, []); this.listeners.get(method).push(fn); }
  once(method) { return new Promise(resolve => { const fn = (p) => { const a = this.listeners.get(method) || []; a.splice(a.indexOf(fn), 1); resolve(p); }; this.on(method, fn); }); }
  close() { try { this.ws.close(); } catch (e) { /* noop */ } }
}

export async function launchBrowser() {
  const debugPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-edge-test-'));
  const child = spawn(findBrowser(), [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-component-update',
    '--disable-features=Translate,msEdgeFirstRunExperience', '--force-device-scale-factor=1',
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'
  ], { stdio: 'ignore' });
  let list;
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try { list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json(); if (list.some(t => t.type === 'page')) break; } catch (e) { /* still starting */ }
    await new Promise(r => setTimeout(r, 180));
  }
  if (!list) { child.kill(); throw new Error('Browser did not start its debugging endpoint.'); }
  const target = list.find(t => t.type === 'page');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.ready;
  const errors = [];
  await Promise.all([cdp.send('Page.enable'), cdp.send('Runtime.enable'), cdp.send('Log.enable'), cdp.send('Network.enable')]);
  cdp.on('Runtime.exceptionThrown', e => errors.push('EXCEPTION: ' + (e.exceptionDetails.exception?.description || e.exceptionDetails.text)));
  cdp.on('Runtime.consoleAPICalled', e => { if (e.type === 'error') errors.push('CONSOLE: ' + e.args.map(a => a.value ?? a.description ?? '').join(' ')); });
  cdp.on('Log.entryAdded', e => { if (e.entry.level === 'error') errors.push('LOG: ' + e.entry.text); });
  cdp.on('Network.loadingFailed', e => { if (!e.canceled) errors.push('NETWORK: ' + e.errorText); });

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  async function evaluate(expression) {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) throw new Error('EVAL: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async function viewport(width, height) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  }
  async function goto(url) {
    const loaded = cdp.once('Page.loadEventFired');
    await cdp.send('Page.navigate', { url });
    await loaded;
    await sleep(160);
  }
  async function screenshot(file, { fullPage = false, viewportOnly = false } = {}) {
    let params = { format: 'png', fromSurface: true, captureBeyondViewport: !viewportOnly };
    if (fullPage) {
      const m = await cdp.send('Page.getLayoutMetrics');
      params.clip = { x: 0, y: 0, width: Math.ceil(m.cssContentSize.width), height: Math.min(Math.ceil(m.cssContentSize.height), 16000), scale: 1 };
    }
    const r = await cdp.send('Page.captureScreenshot', params);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }
  async function close() {
    cdp.close();
    try { child.kill(); } catch (e) { /* noop */ }
    await sleep(350);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* Edge may still hold a lock briefly */ }
  }
  return { cdp, errors, evaluate, viewport, goto, screenshot, close, sleep };
}
