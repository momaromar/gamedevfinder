/* Read-only smoke checks of the production bundle in installed Chrome.
   This never signs in, sends emails, or writes to a Supabase project. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const build = path.resolve(root, process.env.BROWSER_BUILD_PATH || 'build');
const artifacts = path.join(root, '.cache');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };

async function main() {
  fs.mkdirSync(artifacts, { recursive: true });
  const executable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (!fs.existsSync(executable)) throw new Error('Set CHROME_PATH to an installed Chrome or Chromium executable.');
  if (!fs.existsSync(path.join(build, 'index.html'))) throw new Error('Run npm run build first.');
  const server = http.createServer((request, response) => {
    const requested = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(build, `.${requested === '/' ? '/index.html' : requested}`);
    if (!file.startsWith(build + path.sep)) { response.writeHead(403); response.end(); return; }
    fs.readFile(file, (error, data) => {
      if (error) { response.writeHead(404); response.end('Not found'); return; }
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); response.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let chrome; let socket;
  try {
    chrome = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${path.join(artifacts, 'chrome-qa')}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    const browserAddress = await new Promise((resolve, reject) => {
      let stderr = '';
      const timer = setTimeout(() => reject(new Error('Chrome debugging startup timed out. ' + stderr.slice(-800))), 20000);
      chrome.on('error', error => { clearTimeout(timer); reject(error); });
      chrome.stderr.on('data', chunk => { stderr += chunk; const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
    });
    const address = new URL(browserAddress);
    const target = await (await fetch(`http://${address.host}/json/new?about:blank`, { method: 'PUT' })).json();
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let nextId = 0; const pending = new Map(); const exceptions = [];
    socket.onmessage = event => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) { const item = pending.get(data.id); pending.delete(data.id); clearTimeout(item.timer); data.error ? item.reject(new Error(JSON.stringify(data.error))) : item.resolve(data.result); }
      if (data.method === 'Runtime.exceptionThrown') exceptions.push(data.params.exceptionDetails);
    };
    const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++nextId; const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 15000); pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params })); });
    const evaluate = async expression => { const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
    const until = async expression => { for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await sleep(100); } throw new Error(`Page condition failed: ${expression}`); };
    const click = text => evaluate(`(() => {const b = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.textContent.trim() === ${JSON.stringify(text)}); if(!b) throw new Error('Button not found: ' + ${JSON.stringify(text)}); b.focus(); b.click(); return true;})()`);
    const screenshot = async name => { await sleep(250); const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(artifacts, name), Buffer.from(data, 'base64')); };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: origin });
    await until(`!!document.querySelector('.auth-card h1')`);
    await evaluate('document.fonts.ready');
    const configured = await evaluate(`document.querySelector('.auth-card h1').textContent !== 'Connect GameDevFinder'`);
    const mode = configured ? 'auth' : 'setup';
    assert.equal(await evaluate(`document.querySelectorAll('.developer-card, .request-card').length`), 0, 'No fictional or unauthenticated member data');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Desktop should not overflow');
    await screenshot(`qa-${mode}-desktop.png`);
    if (configured) {
      await click('Create an account');
      await until(`!!document.querySelector('input[autocomplete="name"]')`);
      assert.equal(await evaluate(`document.querySelector('input[autocomplete="new-password"]').minLength`), 8);
      await click('Back to sign in');
      await click('Forgot password?');
      assert.equal(await evaluate(`document.querySelectorAll('input[type="password"]').length`), 0);
      await click('Back to sign in');
      await evaluate(`document.querySelector('input[type="email"]').focus()`);
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      assert.equal(await evaluate('document.activeElement.type'), 'password', 'Keyboard navigation follows form order');
    } else {
      assert.equal(await evaluate(`document.body.textContent.includes('SUPABASE_SETUP.md')`), true);
      assert.equal(await evaluate(`document.body.textContent.includes('.env.local')`), true);
    }
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await screenshot(`qa-${mode}-mobile.png`);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Mobile should not overflow');
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    assert.equal(await evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
    assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
    console.log(`PASS ${mode}: desktop/mobile render, no runtime exceptions, no member data, no horizontal overflow${configured ? ', sign-up/recovery navigation, keyboard navigation' : ', configuration instructions'}`);
    console.log(`Screenshots: ${artifacts}`);
    console.log('Hosted authentication, email delivery, and authenticated browser flows require the two-account check in SUPABASE_SETUP.md.');
    await cdp('Browser.close').catch(() => {});
  } finally {
    socket?.close();
    chrome?.kill();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
