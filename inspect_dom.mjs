import { createConnection } from 'net';

const WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';

async function main() {
  const url = new URL(WS);
  const sock = createConnection({ host: url.hostname, port: +url.port });
  await new Promise(r => sock.once('connect', r));
  const k = Buffer.from('key123').toString('base64');
  sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${k}\r\nSec-WebSocket-Version: 13\r\n\r\n`);

  let buf = Buffer.alloc(0), upgraded = false, msgId = 0;
  const pend = new Map();
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    if (!upgraded) { const i = buf.indexOf('\r\n\r\n'); if (i<0) return; upgraded=true; buf=buf.slice(i+4); }
    while (buf.length >= 2) {
      let len = buf[1]&127, off = 2;
      if (len===126) { len=buf.readUInt16BE(2); off=4; }
      if (buf.length < off+len) break;
      const m = JSON.parse(buf.slice(off, off+len)); buf=buf.slice(off+len);
      if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    }
  });

  function send(method, params={}) {
    return new Promise(res => {
      const id = ++msgId; pend.set(id, res);
      const b = Buffer.from(JSON.stringify({id,method,params}));
      const f = Buffer.alloc(b.length+6);
      f[0]=0x81; f[1]=0x80|(b.length<126?b.length:0);
      if (b.length>=126) { f[1]=0xfe; f.writeUInt16BE(b.length,2); }
      const off = b.length<126?2:4;
      f[off]=1;f[off+1]=2;f[off+2]=3;f[off+3]=4;
      for(let i=0;i<b.length;i++) f[off+4+i]=b[i]^[1,2,3,4][i%4];
      sock.write(f.slice(0,off+4+b.length));
    });
  }

  await new Promise(r => setTimeout(r, 500));

  // Query what elements exist with onclick/pointer events
  const r = await send('Runtime.evaluate', { expression: `
    JSON.stringify((() => {
      const all = document.querySelectorAll('*');
      const found = [];
      for (const el of all) {
        const style = window.getComputedStyle(el);
        const cursor = style.cursor;
        const txt = (el.innerText || '').trim().slice(0, 40);
        if (cursor === 'pointer' && txt) {
          const rect = el.getBoundingClientRect();
          found.push({ tag: el.tagName, cursor, txt, x: rect.left+rect.width/2|0, y: rect.top+rect.height/2|0 });
        }
        if (found.length >= 25) break;
      }
      return found;
    })())
  `, returnByValue: true });
  console.log('Pointer elements:', r.result.value);

  // Also check what the current screen/title is
  const title = await send('Runtime.evaluate', { expression: `document.title`, returnByValue: true });
  console.log('Page title:', title.result.value);

  // Check for any elements with text 'Login', 'Dashboard', 'Home'
  const btns = await send('Runtime.evaluate', { expression: `
    JSON.stringify((() => {
      const texts = ['Login', 'Dashboard', 'Home', 'Analyzer', 'Sign In'];
      const found = [];
      for (const el of document.querySelectorAll('*')) {
        const t = (el.innerText || '').trim();
        if (texts.some(s => t === s || t.startsWith(s))) {
          const rect = el.getBoundingClientRect();
          found.push({tag:el.tagName, text:t, x:rect.left+rect.width/2|0, y:rect.top+rect.height/2|0, w:rect.width|0, h:rect.height|0});
        }
        if (found.length > 15) break;
      }
      return found;
    })())
  `, returnByValue: true });
  console.log('Text elements:', btns.result.value);

  sock.destroy();
}
main().catch(console.error);
