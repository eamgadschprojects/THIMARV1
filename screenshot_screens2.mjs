import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const WS_URL = 'ws://localhost:9222/devtools/page/9D2A23FE14687B0B56F4D4B1F6157273';

async function cdpClient(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const socket = createConnection({ host: url.hostname, port: parseInt(url.port) }, () => {
      const key = Buffer.from(Math.random().toString(36)).toString('base64');
      socket.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buffer = Buffer.alloc(0), upgraded = false, msgId = 0;
    const pending = new Map();
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!upgraded) {
        const idx = buffer.indexOf('\r\n\r\n');
        if (idx === -1) return;
        upgraded = true; buffer = buffer.slice(idx + 4);
      }
      while (buffer.length >= 2) {
        let payloadLen = buffer[1] & 0x7f, offset = 2;
        if (payloadLen === 126) { payloadLen = buffer.readUInt16BE(2); offset = 4; }
        if (buffer.length < offset + payloadLen) break;
        const msg = JSON.parse(buffer.slice(offset, offset + payloadLen).toString());
        buffer = buffer.slice(offset + payloadLen);
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
      }
    });
    socket.on('error', (e) => console.error('socket error', e));
    function send(method, params = {}) {
      return new Promise((res) => {
        const id = ++msgId;
        pending.set(id, res);
        const json = JSON.stringify({ id, method, params });
        const buf = Buffer.from(json);
        const frame = Buffer.alloc(buf.length + 6);
        frame[0] = 0x81;
        frame[1] = 0x80 | buf.length;
        const mask = [0x12, 0x34, 0x56, 0x78];
        frame[2]=mask[0]; frame[3]=mask[1]; frame[4]=mask[2]; frame[5]=mask[3];
        for (let i = 0; i < buf.length; i++) frame[6+i] = buf[i] ^ mask[i%4];
        socket.write(frame.slice(0, 6 + buf.length));
      });
    }
    setTimeout(() => resolve({ send, close: () => socket.destroy() }), 600);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function screenshot(cdp, file) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(r.result.data, 'base64'));
  console.log('✓', file);
}

async function js(cdp, expr) {
  return cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
}

async function click(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function typeText(cdp, text) {
  for (const ch of text) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch });
    await cdp.send('Input.dispatchKeyEvent', { type: 'char', text: ch });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', text: ch });
  }
}

async function main() {
  const cdp = await cdpClient(WS_URL);
  await cdp.send('Page.enable', {});

  // ── Splash (clear storage, reload) ──────────────────────────
  await js(cdp, `localStorage.clear()`);
  await cdp.send('Page.reload', {});
  await sleep(2500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_01_splash.png');

  // ── Login (mark onboarding done, reload) ────────────────────
  await js(cdp, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await cdp.send('Page.reload', {});
  await sleep(2500);
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_02_login_empty.png');

  // Find email input and click it
  const emailRect = await js(cdp, `
    (() => {
      const inputs = document.querySelectorAll('input[type="email"], input:not([type="password"])');
      if (!inputs[0]) return null;
      const r = inputs[0].getBoundingClientRect();
      return {x: r.left + r.width/2, y: r.top + r.height/2};
    })()
  `);
  if (emailRect.result.value) {
    await click(cdp, emailRect.result.value.x, emailRect.result.value.y);
    await typeText(cdp, 'demo@hydroponics.ae');
  }

  // Focus password
  const passRect = await js(cdp, `
    (() => {
      const inputs = document.querySelectorAll('input[type="password"]');
      if (!inputs[0]) return null;
      const r = inputs[0].getBoundingClientRect();
      return {x: r.left + r.width/2, y: r.top + r.height/2};
    })()
  `);
  if (passRect.result.value) {
    await click(cdp, passRect.result.value.x, passRect.result.value.y);
    await typeText(cdp, 'HydroDemo2024');
  }
  await sleep(400);
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_02_login_filled.png');

  // Find and click Login button by position
  const btnRect = await js(cdp, `
    (() => {
      const all = document.querySelectorAll('[role="button"]');
      for (const el of all) {
        if (el.innerText && el.innerText.trim() === 'Login') {
          const r = el.getBoundingClientRect();
          return {x: r.left + r.width/2, y: r.top + r.height/2};
        }
      }
      return null;
    })()
  `);
  console.log('Login btn rect:', JSON.stringify(btnRect.result.value));
  if (btnRect.result.value) {
    await click(cdp, btnRect.result.value.x, btnRect.result.value.y);
  }
  await sleep(3000);
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_03_dashboard.png');

  // Get tab bar button positions
  const tabRects = await js(cdp, `
    (() => {
      const result = [];
      const all = document.querySelectorAll('[role="button"]');
      for (const el of all) {
        const txt = el.innerText || '';
        if (['Analyzer','Thresholds','Sensors','Chat'].some(t => txt.includes(t))) {
          const r = el.getBoundingClientRect();
          result.push({label: txt.trim(), x: r.left+r.width/2, y: r.top+r.height/2});
        }
      }
      return result;
    })()
  `);
  console.log('Tab rects:', JSON.stringify(tabRects.result.value));

  const tabs = tabRects.result.value || [];

  // Analyzer
  const analyzerTab = tabs.find(t => t.label.includes('Analyzer'));
  if (analyzerTab) { await click(cdp, analyzerTab.x, analyzerTab.y); await sleep(1500); }
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_04_analyzer.png');

  // Thresholds
  const threshTab = tabs.find(t => t.label.includes('Thresholds'));
  if (threshTab) { await click(cdp, threshTab.x, threshTab.y); await sleep(1500); }
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_05_thresholds.png');

  // Sensors
  const sensorsTab = tabs.find(t => t.label.includes('Sensors'));
  if (sensorsTab) { await click(cdp, sensorsTab.x, sensorsTab.y); await sleep(1500); }
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_06_sensors.png');

  // Chat
  const chatTab = tabs.find(t => t.label.includes('Chat'));
  if (chatTab) { await click(cdp, chatTab.x, chatTab.y); await sleep(1500); }
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_07_chat.png');

  // Thresholds expanded card
  if (threshTab) { await click(cdp, threshTab.x, threshTab.y); await sleep(800); }
  const threshCard = await js(cdp, `
    (() => {
      const all = document.querySelectorAll('[role="button"]');
      for (const el of all) {
        if (el.innerText && el.innerText.includes('Lettuce')) {
          const r = el.getBoundingClientRect();
          return {x: r.left+r.width/2, y: r.top+r.height/2};
        }
      }
      return null;
    })()
  `);
  if (threshCard.result.value) { await click(cdp, threshCard.result.value.x, threshCard.result.value.y); await sleep(600); }
  await screenshot(cdp, 'C:/Projects/THIMARV1/ss_05_thresholds_expanded.png');

  cdp.close();
  console.log('\nDone!');
}

main().catch(console.error);
