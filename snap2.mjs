import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const PAGE_WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';
const BASE    = 'http://localhost:8083/';

function makeCDP(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const sock = createConnection({ host: url.hostname, port: +url.port }, () => {
      const k = Buffer.from(Math.random().toString()).toString('base64');
      sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${k}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), up = false, msgId = 0;
    const pend = new Map();
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!up) { const i = buf.indexOf('\r\n\r\n'); if (i<0) return; up=true; buf=buf.slice(i+4); }
      while (buf.length >= 2) {
        let len = buf[1] & 127, off = 2;
        if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
        if (buf.length < off + len) break;
        try {
          const m = JSON.parse(buf.slice(off, off+len));
          buf = buf.slice(off + len);
          if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
        } catch { buf = buf.slice(off + len); }
      }
    });
    sock.on('error', e => console.error('[sock]', e.message));

    function send(method, params = {}) {
      return new Promise(res => {
        const id = ++msgId;
        pend.set(id, res);
        const payload = Buffer.from(JSON.stringify({ id, method, params }));
        // Build WebSocket frame (masked, client→server)
        let headerLen = 6; // 2 header + 4 mask (for len < 126)
        if (payload.length >= 126 && payload.length < 65536) headerLen = 8;
        const frame = Buffer.alloc(headerLen + payload.length);
        frame[0] = 0x81; // FIN + text opcode
        if (payload.length < 126) {
          frame[1] = 0x80 | payload.length;
          frame[2]=0x12; frame[3]=0x34; frame[4]=0x56; frame[5]=0x78;
          for (let i=0; i<payload.length; i++) frame[6+i] = payload[i] ^ [0x12,0x34,0x56,0x78][i%4];
        } else {
          frame[1] = 0xFE; frame.writeUInt16BE(payload.length, 2);
          frame[4]=0x12; frame[5]=0x34; frame[6]=0x56; frame[7]=0x78;
          for (let i=0; i<payload.length; i++) frame[8+i] = payload[i] ^ [0x12,0x34,0x56,0x78][i%4];
        }
        sock.write(frame);
      });
    }
    setTimeout(() => resolve({ send, close: () => sock.destroy() }), 600);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function snap(c, file) {
  const r = await c.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(r.result.data, 'base64'));
  console.log('✓', file.split('/').pop());
}

async function js(c, expr) {
  return c.send('Runtime.evaluate', { expression: expr, returnByValue: true });
}

async function click(c, x, y) {
  await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function type(c, text) {
  for (const ch of text) {
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch });
    await c.send('Input.dispatchKeyEvent', { type: 'char',    text: ch });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp',   text: ch });
  }
}

async function getBtnPos(c, label) {
  const r = await js(c, `(()=>{for(const el of document.querySelectorAll('[role="button"]')){if((el.innerText||'').includes('${label}')){const b=el.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0};}}})() `);
  return r.result.value || null;
}

async function navigate(c, storage) {
  // Set localStorage then reload with JS (fire-and-forget, then sleep)
  if (storage === 'clear')  await js(c, `localStorage.clear()`);
  if (storage === 'done')   await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await js(c, `window.location.href = '${BASE}'`);
  await sleep(3000);
}

async function main() {
  const c = await makeCDP(PAGE_WS);

  // ── Splash ───────────────────────────────────────────────────
  await navigate(c, 'clear');
  await snap(c, 'C:/Projects/THIMARV1/ss_01_splash.png');

  // ── Login ────────────────────────────────────────────────────
  await navigate(c, 'done');
  await snap(c, 'C:/Projects/THIMARV1/ss_02_login.png');

  // Fill in credentials
  const emailPos = await js(c, `(()=>{const i=document.querySelector('input');if(!i)return null;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (emailPos.result.value) { await click(c, emailPos.result.value.x, emailPos.result.value.y); await type(c, 'demo@hydroponics.ae'); }
  const passPos = await js(c, `(()=>{const i=document.querySelector('input[type="password"]');if(!i)return null;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (passPos.result.value) { await click(c, passPos.result.value.x, passPos.result.value.y); await type(c, 'HydroDemo2024'); }
  await sleep(300);

  // Click Login
  const loginBtn = await getBtnPos(c, 'Login');
  console.log('Login btn pos:', loginBtn);
  if (loginBtn) await click(c, loginBtn.x, loginBtn.y);
  await sleep(3500);
  await snap(c, 'C:/Projects/THIMARV1/ss_03_dashboard.png');

  // ── Tabs ─────────────────────────────────────────────────────
  const tabs = ['Analyzer', 'Thresholds', 'Sensors', 'Chat'];
  const files = ['ss_04_analyzer.png', 'ss_05_thresholds.png', 'ss_06_sensors.png', 'ss_07_chat.png'];
  for (let i = 0; i < tabs.length; i++) {
    const pos = await getBtnPos(c, tabs[i]);
    console.log(`${tabs[i]} tab:`, pos);
    if (pos) { await click(c, pos.x, pos.y); await sleep(1500); }
    await snap(c, `C:/Projects/THIMARV1/${files[i]}`);
  }

  // ── Thresholds expanded ──────────────────────────────────────
  const threshPos = await getBtnPos(c, 'Thresholds');
  if (threshPos) { await click(c, threshPos.x, threshPos.y); await sleep(800); }
  const lettucePos = await getBtnPos(c, 'Lettuce');
  if (lettucePos) { await click(c, lettucePos.x, lettucePos.y); await sleep(700); }
  await snap(c, 'C:/Projects/THIMARV1/ss_05b_thresholds_expanded.png');

  // ── Chat with typed message ───────────────────────────────────
  const chatPos = await getBtnPos(c, 'Chat');
  if (chatPos) { await click(c, chatPos.x, chatPos.y); await sleep(800); }
  const inputPos = await js(c, `(()=>{const i=document.querySelector('textarea')||document.querySelector('input[placeholder]');if(!i)return null;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (inputPos.result.value) {
    await click(c, inputPos.result.value.x, inputPos.result.value.y);
    await type(c, 'What is the ideal pH for Thai Chili?');
    await sleep(400);
    await snap(c, 'C:/Projects/THIMARV1/ss_07b_chat_typed.png');
  }

  c.close();
  console.log('\nAll done!');
}

main().catch(console.error);
