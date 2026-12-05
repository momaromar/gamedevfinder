/* Local browser QA using the installed Chrome and its DevTools protocol.
   No browser package, browser download, or running service is required. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const build = path.join(root, 'build');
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
  let chrome;
  try {
    chrome = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${path.join(artifacts, 'chrome-qa')}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (error) {
    await new Promise(resolve => server.close(resolve));
    throw error;
  }
  let socket;
  try {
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
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1160, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: origin });
    await until(`document.querySelector('.developer-card h2')?.textContent === 'Maya Chen'`);
    await evaluate('document.fonts.ready');
    await screenshot('qa-desktop.png');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Desktop should not overflow horizontally');
    await click('Let’s collaborate');
    await until(`!!document.querySelector('[role="dialog"] textarea')`);
    assert.equal(await evaluate(`document.activeElement.tagName`), 'TEXTAREA');
    await cdp('Input.insertText', { text: 'Let’s make a cozy adventure together.' });
    await click('Send request');
    await until(`document.querySelector('.developer-card h2')?.textContent === 'Leo Martínez'`);
    await evaluate(`document.querySelector('.main-nav button:nth-child(2)').click()`);
    await until(`!!document.querySelector('.request-list')`);
    await evaluate(`document.querySelector('.request-actions .primary').click()`);
    await until(`document.body.textContent.includes('amara@example.com')`);
    await screenshot('qa-connections.png');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('gamedevfinder:v1')).requests.find(r => r.recipient === 'maya').status`), 'pending');
    console.log('PASS desktop: render, pitch, request persistence, acceptance, contact reveal, no horizontal overflow');

    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await evaluate(`localStorage.clear(); location.reload()`);
    await until(`document.querySelector('.developer-card h2')?.textContent === 'Maya Chen'`);
    await screenshot('qa-mobile.png');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Mobile should not overflow horizontally');
    await click('Filters');
    await until(`!!document.querySelector('.filter-drawer')`);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.filter-drawer')).position`), 'absolute');
    await evaluate(`document.querySelector('.filter-drawer .modal-footer button').click()`);
    await evaluate(`document.querySelector('.developer-card').scrollIntoView({block:'start'})`);
    await sleep(500);
    let rect = await evaluate(`(() => {const r=document.querySelector('.card-art').getBoundingClientRect();return {x:r.x+100,y:r.y+100}})()`);
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x, y: rect.y }] });
    for (let i = 1; i <= 6; i++) await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: rect.x + i * 24, y: rect.y }] });
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until(`!!document.querySelector('[role="dialog"] textarea')`);
    await click('Cancel');
    assert.equal(await evaluate(`document.querySelector('.developer-card h2').textContent`), 'Maya Chen');
    await evaluate(`document.querySelector('.developer-card').scrollIntoView({block:'start'})`);
    await sleep(400);
    rect = await evaluate(`(() => {const r=document.querySelector('.card-art').getBoundingClientRect();return {x:r.x+150,y:r.y+140}})()`);
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x, y: rect.y }] });
    for (let i = 1; i <= 6; i++) await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: rect.x, y: rect.y - i * 15 }] });
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await evaluate(`document.querySelector('.developer-card h2').textContent`), 'Maya Chen', 'Vertical touch gestures must not swipe');
    await click('My Profile');
    await until(`!!document.querySelector('.profile-page')`);
    await click('Edit future game types');
    await until(`!!document.querySelector('.tag-picker')`);
    await screenshot('qa-mobile-catalog.png');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(await evaluate(`document.querySelectorAll('.catalog-option').length >= 120`), true);
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await until(`!document.querySelector('[role="dialog"]')`);
    assert.equal(await evaluate(`document.activeElement.textContent.trim()`), 'Edit future game types');
    assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
    console.log('PASS mobile: navigation, filters drawer, touch swipe, vertical scroll, catalog, focus restoration, no horizontal overflow');
    console.log(`Screenshots: ${artifacts}`);
    await cdp('Browser.close').catch(() => {});
  } finally {
    socket?.close();
    chrome.kill();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
