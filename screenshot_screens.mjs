import { createConnection } from 'net';
import { readFileSync, writeFileSync } from 'fs';

const WS_URL = 'ws://localhost:9222/devtools/page/9D2A23FE14687B0B56F4D4B1F6157273';

// Simple CDP client over WebSocket using raw net socket + HTTP upgrade
async function cdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const url = new URL(wsUrl);
    const key = Buffer.from(Math.random().toString(36)).toString('base64');
    const socket = createConnection({ host: url.hostname, port: parseInt(url.port) }, () => {
      socket.write(
        `GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
      );
    });

    let buffer = Buffer.alloc(0);
    let upgraded = false;
    let msgId = 0;
    const pending = new Map();
    const listeners = [];

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!upgraded) {
        const idx = buffer.indexOf('\r\n\r\n');
        if (idx !== -1) {
          upgraded = true;
          buffer = buffer.slice(idx + 4);
        } else return;
      }
      while (buffer.length >= 2) {
        const b0 = buffer[0], b1 = buffer[1];
        const masked = (b1 & 0x80) !== 0;
        let payloadLen = b1 & 0x7f;
        let offset = 2;
        if (payloadLen === 126) { payloadLen = buffer.readUInt16BE(2); offset = 4; }
        else if (payloadLen === 127) { payloadLen = Number(buffer.readBigUInt64BE(2)); offset = 10; }
        if (buffer.length < offset + payloadLen) break;
        const payload = buffer.slice(offset, offset + payloadLen);
        buffer = buffer.slice(offset + payloadLen);
        const msg = JSON.parse(payload.toString('utf8'));
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
        listeners.forEach(fn => fn(msg));
      }
    });

    socket.on('error', reject);

    function send(method, params = {}) {
      return new Promise((res) => {
        const id = ++msgId;
        pending.set(id, res);
        const json = JSON.stringify({ id, method, params });
        const buf = Buffer.from(json);
        const frame = Buffer.alloc(buf.length + 10);
        frame[0] = 0x81;
        let offset;
        if (buf.length < 126) { frame[1] = 0x80 | buf.length; offset = 2; }
        else if (buf.length < 65536) { frame[1] = 0xfe; frame.writeUInt16BE(buf.length, 2); offset = 4; }
        const mask = Buffer.from([Math.random()*255|0, Math.random()*255|0, Math.random()*255|0, Math.random()*255|0]);
        frame.set(mask, offset);
        for (let i = 0; i < buf.length; i++) frame[offset + 4 + i] = buf[i] ^ mask[i % 4];
        socket.write(frame.slice(0, offset + 4 + buf.length));
      });
    }

    function close() { socket.destroy(); }

    // Wait for upgrade to complete
    socket.once('data', () => {});
    setTimeout(() => resolve({ send, close }), 500);
  });
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function screenshot(cdp, filename) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', quality: 90 });
  writeFileSync(filename, Buffer.from(r.result.data, 'base64'));
  console.log('Saved', filename);
}

async function evalJS(cdp, expr) {
  return cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
}

async function main() {
  const cdp = await cdpClient(WS_URL);

  // Clear AsyncStorage so onboarding shows, then reload
  await evalJS(cdp, `localStorage.clear()`);
  await cdp.send('Page.reload', {});
  await sleep(2000);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_01_splash.png');

  // Mark onboarding done, reload to show Login
  await evalJS(cdp, `localStorage.setItem('@hydrosense_onboarding_done', 'true')`);
  await cdp.send('Page.reload', {});
  await sleep(2000);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_02_login.png');

  // Fill demo credentials and submit
  await evalJS(cdp, `
    // Find and fill the email input
    const inputs = document.querySelectorAll('input');
    if (inputs[0]) { inputs[0].focus(); inputs[0].value = 'demo@hydroponics.ae'; inputs[0].dispatchEvent(new Event('input', {bubbles:true})); }
    if (inputs[1]) { inputs[1].focus(); inputs[1].value = 'HydroDemo2024'; inputs[1].dispatchEvent(new Event('input', {bubbles:true})); }
  `);
  await sleep(500);

  // React Native Web uses synthetic events differently — use the RN navigation directly
  // Navigate to Main tab by triggering the login button
  await evalJS(cdp, `
    const btns = document.querySelectorAll('[role="button"], button');
    for (const b of btns) {
      if (b.textContent && b.textContent.includes('Login')) { b.click(); break; }
    }
  `);
  await sleep(2500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_03_dashboard.png');

  // Click Analyzer tab
  await evalJS(cdp, `
    const tabs = document.querySelectorAll('[role="tab"], [tabindex]');
    const btns = document.querySelectorAll('[role="button"]');
    for (const b of btns) {
      if (b.textContent && b.textContent.includes('Analyzer')) { b.click(); break; }
    }
  `);
  await sleep(1500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_04_analyzer.png');

  // Click Thresholds tab
  await evalJS(cdp, `
    const btns = document.querySelectorAll('[role="button"]');
    for (const b of btns) {
      if (b.textContent && b.textContent.includes('Thresholds')) { b.click(); break; }
    }
  `);
  await sleep(1500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_05_thresholds.png');

  // Click Sensors tab
  await evalJS(cdp, `
    const btns = document.querySelectorAll('[role="button"]');
    for (const b of btns) {
      if (b.textContent && b.textContent.includes('Sensors')) { b.click(); break; }
    }
  `);
  await sleep(1500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_06_sensors.png');

  // Click Chat tab
  await evalJS(cdp, `
    const btns = document.querySelectorAll('[role="button"]');
    for (const b of btns) {
      if (b.textContent && b.textContent.includes('Chat')) { b.click(); break; }
    }
  `);
  await sleep(1500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/screenshot_07_chat.png');

  cdp.close();
  console.log('All screenshots taken!');
}

main().catch(console.error);
