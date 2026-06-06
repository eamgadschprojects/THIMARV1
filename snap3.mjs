// Final screenshotter — uses fixed coordinates derived from visual inspection
// of the 390x844 viewport screenshots.
import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const PAGE_WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';
const BASE    = 'http://localhost:8083/';

function makeCDP(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const sock = createConnection({ host: url.hostname, port: +url.port }, () => {
      const k = 'dGhlIHNhbXBsZSBub25jZQ==';
      sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${k}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), up = false, msgId = 0;
    const pend = new Map();
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!up) { const i = buf.indexOf('\r\n\r\n'); if (i<0) return; up=true; buf=buf.slice(i+4); }
      while (buf.length >= 2) {
        let len = buf[1]&127, off = 2;
        if (len === 126) { if (buf.length<4) break; len=buf.readUInt16BE(2); off=4; }
        if (buf.length < off+len) break;
        try {
          const m = JSON.parse(buf.slice(off, off+len));
          buf = buf.slice(off+len);
          if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
        } catch { buf = buf.slice(off+len); }
      }
    });
    sock.on('error', e => console.error(e.message));

    function send(method, params = {}) {
      return new Promise(res => {
        const id = ++msgId; pend.set(id, res);
        const b = Buffer.from(JSON.stringify({ id, method, params }));
        let hdrLen = 6;
        if (b.length >= 126) hdrLen = 8;
        const f = Buffer.alloc(hdrLen + b.length);
        f[0] = 0x81;
        const mk = [0xAB, 0xCD, 0xEF, 0x12];
        if (b.length < 126) {
          f[1] = 0x80 | b.length;
          f[2]=mk[0]; f[3]=mk[1]; f[4]=mk[2]; f[5]=mk[3];
          for (let i=0; i<b.length; i++) f[6+i] = b[i]^mk[i%4];
        } else {
          f[1] = 0xFE; f.writeUInt16BE(b.length, 2);
          f[4]=mk[0]; f[5]=mk[1]; f[6]=mk[2]; f[7]=mk[3];
          for (let i=0; i<b.length; i++) f[8+i] = b[i]^mk[i%4];
        }
        sock.write(f);
      });
    }
    setTimeout(() => resolve({ send, close: () => sock.destroy() }), 600);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const snap  = async (c, f) => { const r = await c.send('Page.captureScreenshot',{format:'png'}); writeFileSync(f, Buffer.from(r.result.data,'base64')); console.log('✓', f.split('/').pop()); };
const js    = (c, e) => c.send('Runtime.evaluate', { expression: e, returnByValue: true });
const click = async (c, x, y) => {
  await c.send('Input.dispatchMouseEvent', { type:'mousePressed',  x, y, button:'left', clickCount:1, buttons:1 });
  await c.send('Input.dispatchMouseEvent', { type:'mouseReleased', x, y, button:'left', clickCount:1, buttons:0 });
};
const nav = async (c, storage) => {
  if (storage === 'clear') await js(c, `localStorage.clear()`);
  if (storage === 'done')  await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await js(c, `window.location.href='${BASE}'`);
  await sleep(3000);
};

async function main() {
  const c = await makeCDP(PAGE_WS);

  // ── 1 Splash ─────────────────────────────────────────────────
  await nav(c, 'clear');
  await snap(c, 'C:/Projects/THIMARV1/ss_01_splash.png');

  // ── 2 Login ──────────────────────────────────────────────────
  await nav(c, 'done');
  await snap(c, 'C:/Projects/THIMARV1/ss_02_login.png');

  // Focus email field — click near top-center of the form card
  await click(c, 243, 379);   // email input
  await sleep(200);
  // Type using CDP key events
  for (const ch of 'demo@hydroponics.ae') {
    await c.send('Input.dispatchKeyEvent', { type:'char', text: ch });
  }
  await click(c, 243, 462);   // password input
  await sleep(200);
  for (const ch of 'HydroDemo2024') {
    await c.send('Input.dispatchKeyEvent', { type:'char', text: ch });
  }
  await sleep(300);
  await snap(c, 'C:/Projects/THIMARV1/ss_02b_login_filled.png');

  // Click Login button (green button ~y=531)
  await click(c, 243, 531);
  await sleep(3500);
  await snap(c, 'C:/Projects/THIMARV1/ss_03_dashboard.png');

  // Check current page title to confirm navigation
  const title = await js(c, `document.title`);
  console.log('After login, title:', title.result.value);

  // If still on login, try pointer events approach
  const isStillLogin = (title.result.value || '').includes('Login') || (title.result.value || '').includes('Splash');
  if (isStillLogin) {
    console.log('Navigation not triggered — trying pointer events');
    await c.send('Input.dispatchMouseEvent', { type:'pointerMoved', x:243, y:531, button:'none', buttons:0, pointerType:'mouse' });
    await c.send('Input.dispatchMouseEvent', { type:'mousePressed', x:243, y:531, button:'left', clickCount:1, buttons:1, pointerType:'mouse' });
    await sleep(100);
    await c.send('Input.dispatchMouseEvent', { type:'mouseReleased', x:243, y:531, button:'left', clickCount:1, buttons:0, pointerType:'mouse' });
    await sleep(3500);
    await snap(c, 'C:/Projects/THIMARV1/ss_03_dashboard_v2.png');
    console.log('Title after retry:', (await js(c, `document.title`)).result.value);
  }

  c.close();
  console.log('Done.');
}
main().catch(console.error);
