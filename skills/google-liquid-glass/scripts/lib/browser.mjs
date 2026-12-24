/**
 * Zero-dependency Chrome driver for the glass audit (Node built-ins only, Node 18+).
 *
 * Talks to a locally installed Chromium browser over `--remote-debugging-pipe`, so nothing listens
 * on a network port and no npm package is needed. Also decodes the PNG screenshots it takes.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Finds an installed Chromium-based browser. `CHROME_PATH` wins. */
export function findBrowser() {
  const home = os.homedir();
  const candidates = [process.env.CHROME_PATH];
  if (process.platform === 'darwin') {
    for (const app of ['Google Chrome', 'Google Chrome Canary', 'Chromium', 'Microsoft Edge', 'Brave Browser']) {
      candidates.push(`/Applications/${app}.app/Contents/MacOS/${app}`, `${home}/Applications/${app}.app/Contents/MacOS/${app}`);
    }
  } else if (process.platform === 'win32') {
    for (const root of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]) {
      if (!root) continue;
      candidates.push(
        path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(root, 'Chromium', 'Application', 'chrome.exe')
      );
    }
  } else {
    const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
    for (const dir of (process.env.PATH || '').split(path.delimiter)) {
      for (const name of names) if (dir) candidates.push(path.join(dir, name));
    }
  }
  // Browsers downloaded by test tools
  const caches = [
    [path.join(home, '.cache', 'ms-playwright'), /^chromium-/, ['chrome-linux/chrome', 'chrome-linux64/chrome']],
    [path.join(home, 'Library', 'Caches', 'ms-playwright'), /^chromium-/, ['chrome-mac/Chromium.app/Contents/MacOS/Chromium']],
    [path.join(home, '.cache', 'puppeteer', 'chrome'), /./, ['chrome-linux64/chrome']],
  ];
  for (const [dir, match, files] of caches) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir).filter((n) => match.test(n)).sort().reverse()) {
      for (const file of files) candidates.push(path.join(dir, entry, file));
    }
  }
  return candidates.find((c) => c && fs.existsSync(c)) || null;
}

/** Launches the browser headless with WebGL2 available even on machines without a GPU. */
export async function launchBrowser(executable) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-audit-profile-'));
  const args = [
    '--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    '--hide-scrollbars', '--force-color-profile=srgb', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  ];
  if (typeof process.getuid === 'function' && process.getuid() === 0) args.push('--no-sandbox'); // containers
  const proc = spawn(executable, [...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  const [, , , input, output] = proc.stdio;
  let nextId = 0;
  let buffer = '';
  let exited = false;
  const pending = new Map();
  const listeners = new Set();
  const failAll = (error) => {
    exited = true;
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  };
  proc.on('error', failAll);
  proc.on('exit', () => failAll(new Error('The browser exited unexpectedly.')));
  input.on('error', () => {});
  output.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    let end;
    while ((end = buffer.indexOf('\0')) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const call = message.id && pending.get(message.id);
      if (call) {
        pending.delete(message.id);
        if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
        else call.resolve(message.result);
      } else {
        for (const fn of listeners) fn(message);
      }
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      if (exited) {
        reject(new Error('The browser is not running.'));
        return;
      }
      nextId += 1;
      pending.set(nextId, { resolve, reject, method });
      input.write(`${JSON.stringify({ id: nextId, method, params, ...(sessionId ? { sessionId } : {}) })}\0`);
    });

  const { product } = await send('Browser.getVersion');
  return {
    version: product.replace('HeadlessChrome', 'Chrome'),
    newPage: (viewport) => openPage(send, listeners, viewport),
    async close() {
      try {
        await Promise.race([send('Browser.close'), sleep(2000)]);
      } catch {
        // Already gone
      }
      if (!exited) proc.kill('SIGKILL');
      await sleep(100);
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

async function openPage(send, listeners, viewport) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  const messages = []; // { level: 'error' | 'warning', text }
  let onLoad = null;

  const listener = (message) => {
    if (message.sessionId !== sessionId) return;
    const { method, params } = message;
    if (method === 'Page.loadEventFired') onLoad?.();
    else if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails;
      messages.push({ level: 'error', text: (d.exception?.description || d.text).split('\n')[0] });
    } else if (method === 'Runtime.consoleAPICalled' && /^(error|warning)$/.test(params.type)) {
      const text = params.args.map((a) => a.value ?? a.description ?? a.type).join(' ');
      messages.push({ level: params.type, text });
    } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      messages.push({ level: 'error', text: `${params.entry.text} ${params.entry.url || ''}`.trim() });
    }
  };
  listeners.add(listener);
  await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Log.enable')]);

  const page = {
    messages,
    call,
    setViewport: ({ width, height, scale = 1, mobile = false }) =>
      call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }),
    setColorScheme: (value) =>
      call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }),
    runBeforeLoad: (source) => call('Page.addScriptToEvaluateOnNewDocument', { source }),
    async goto(url, timeout = 30000) {
      const loaded = new Promise((resolve) => {
        onLoad = resolve;
      });
      const { errorText } = await call('Page.navigate', { url });
      if (errorText) throw new Error(`Could not open ${url}: ${errorText}`);
      await Promise.race([loaded, sleep(timeout)]);
    },
    /** Runs a function in the page with JSON-serializable arguments. */
    async run(fn, ...args) {
      const expression = `(${fn})(...${JSON.stringify(args)})`;
      const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      }
      return r.result.value;
    },
    async screenshot(file) {
      const { data } = await call('Page.captureScreenshot', { format: 'png' });
      const png = Buffer.from(data, 'base64');
      if (file) fs.writeFileSync(file, png);
      return decodePng(png);
    },
    mouse: (type, x, y) =>
      call('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        button: type === 'mouseMoved' ? 'none' : 'left',
        buttons: type === 'mousePressed' ? 1 : 0,
        clickCount: type === 'mouseMoved' ? 0 : 1,
        pointerType: 'mouse',
      }),
    async close() {
      listeners.delete(listener);
      await send('Target.closeTarget', { targetId });
    },
  };
  await page.setViewport(viewport);
  return page;
}

/** Decodes an 8-bit, non-interlaced RGB(A) PNG (what Chrome screenshots are) to RGBA pixels. */
export function decodePng(png) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let channels = 4;
  const idat = [];
  while (pos < png.length) {
    const length = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const body = png.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      channels = body[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    pos += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const data = new Uint8Array(width * height * 4);
  let previous = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1);
    const filter = raw[start];
    const line = Uint8Array.from(raw.subarray(start + 1, start + 1 + stride));
    for (let i = 0; i < stride; i += 1) {
      const a = i >= channels ? line[i - channels] : 0;
      const b = previous[i];
      const c = i >= channels ? previous[i - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = a;
      else if (filter === 2) predictor = b;
      else if (filter === 3) predictor = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[i] = (line[i] + predictor) & 255;
    }
    for (let x = 0; x < width; x += 1) {
      const to = (y * width + x) * 4;
      const from = x * channels;
      data[to] = line[from];
      data[to + 1] = line[from + 1];
      data[to + 2] = line[from + 2];
      data[to + 3] = channels === 4 ? line[from + 3] : 255;
    }
    previous = line;
  }
  return { width, height, data };
}
