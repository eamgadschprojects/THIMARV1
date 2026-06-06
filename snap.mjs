// Simplified CDP screenshotter — no Page.reload, uses navigation instead
import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const PAGE_WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';

function makeCDP(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const sock = createConnection({ host: url.hostname, port: +url.port }, () => {
      const k = Buffer.from(Math.random().toString()).toString('base64');
      sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${k}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), up = false, id = 0;
    const pend = new Map(), evts = [];
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!up) { const i = buf.indexOf('\r\n\r\n'); if (i<0) return; up=true; buf=buf.slice(i+4); }
      while (buf.length>=2) {
        let len=buf[1]&127, off=2;
        if (len===126){len=buf.readUInt16BE(2);off=4;}
        if (buf.length<off+len) break;
        try {
          const m = JSON.parse(buf.slice(off,off+len));
          buf=buf.slice(off+len);
          if (m.id && pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
          evts.forEach(fn=>fn(m));
        } catch(e){ buf=buf.slice(off+len); }
      }
    });
    const send = (method,params={}) => new Promise(res=>{
      const i=++id; pend.set(i,res);
      const j=JSON.stringify({id:i,method,params}), b=Buffer.from(j);
      const f=Buffer.alloc(b.length+6);
      f[0]=0x81;f[1]=0x80|(b.length<126?b.length:0);
      if(b.length>=126){f[1]=0xfe;f.writeUInt16BE(b.length,2);}
      const off=b.length<126?2:4;
      f[off]=0x12;f[off+1]=0x34;f[off+2]=0x56;f[off+3]=0x78;
      for(let x=0;x<b.length;x++) f[off+4+x]=b[x]^[0x12,0x34,0x56,0x78][x%4];
      sock.write(f.slice(0,off+4+b.length));
    });
    setTimeout(()=>resolve({send,close:()=>sock.destroy()}),500);
  });
}

const sleep = ms => new Promise(r=>setTimeout(r,ms));
const snap  = async (c,f)=>{ const r=await c.send('Page.captureScreenshot',{format:'png'}); writeFileSync(f,Buffer.from(r.result.data,'base64')); console.log('✓',f.split('/').pop()); };
const js    = (c,e)=>c.send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});
const click = async (c,x,y)=>{ await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1}); await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1}); };
const type  = async (c,t)=>{ for(const ch of t){ await c.send('Input.dispatchKeyEvent',{type:'keyDown',text:ch}); await c.send('Input.dispatchKeyEvent',{type:'char',text:ch}); await c.send('Input.dispatchKeyEvent',{type:'keyUp',text:ch}); } };

async function getBtnPos(c, label) {
  const r = await js(c, `(()=>{
    for(const el of document.querySelectorAll('[role="button"]')){
      if((el.innerText||'').includes('${label}')){
        const b=el.getBoundingClientRect();
        return {x:b.left+b.width/2|0, y:b.top+b.height/2|0};
      }
    }
  })()`);
  return r.result.value;
}

async function main() {
  const c = await makeCDP(PAGE_WS);

  // ── 1. Splash ────────────────────────────────────────────────
  await js(c, `localStorage.clear()`);
  await c.send('Page.navigate', { url: 'http://localhost:8083/' });
  await sleep(2500);
  await snap(c, 'C:/Projects/THIMARV1/ss_01_splash.png');

  // ── 2. Login (empty) ─────────────────────────────────────────
  await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await c.send('Page.navigate', { url: 'http://localhost:8083/' });
  await sleep(2500);
  await snap(c, 'C:/Projects/THIMARV1/ss_02_login.png');

  // ── 3. Fill credentials ──────────────────────────────────────
  const emailPos = await js(c, `(()=>{const i=document.querySelector('input');if(!i)return;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (emailPos.result.value) { await click(c,emailPos.result.value.x,emailPos.result.value.y); await type(c,'demo@hydroponics.ae'); }
  const passPos = await js(c, `(()=>{const i=document.querySelector('input[type="password"]');if(!i)return;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (passPos.result.value) { await click(c,passPos.result.value.x,passPos.result.value.y); await type(c,'HydroDemo2024'); }
  await sleep(500);

  // ── 4. Submit login ──────────────────────────────────────────
  const loginBtn = await getBtnPos(c, 'Login');
  console.log('Login btn:', loginBtn);
  if (loginBtn) await click(c, loginBtn.x, loginBtn.y);
  await sleep(3500);
  await snap(c, 'C:/Projects/THIMARV1/ss_03_dashboard.png');

  // ── Helper: click a tab ──────────────────────────────────────
  async function tab(label, file) {
    const pos = await getBtnPos(c, label);
    if (pos) { await click(c, pos.x, pos.y); await sleep(1500); }
    else console.warn('Tab not found:', label);
    if (file) await snap(c, file);
  }

  await tab('Analyzer',   'C:/Projects/THIMARV1/ss_04_analyzer.png');
  await tab('Thresholds', 'C:/Projects/THIMARV1/ss_05_thresholds.png');

  // Expand Lettuce card
  const lettuceBtn = await getBtnPos(c, 'Lettuce');
  if (lettuceBtn) { await click(c, lettuceBtn.x, lettuceBtn.y); await sleep(600); }
  await snap(c, 'C:/Projects/THIMARV1/ss_05b_thresholds_expanded.png');

  await tab('Sensors', 'C:/Projects/THIMARV1/ss_06_sensors.png');
  await tab('Chat',    'C:/Projects/THIMARV1/ss_07_chat.png');

  // Type in chat
  const chatInput = await js(c, `(()=>{const i=document.querySelector('textarea,input[placeholder*="Ask"]');if(!i)return;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0}})()`);
  if (chatInput.result.value) {
    await click(c, chatInput.result.value.x, chatInput.result.value.y);
    await type(c, 'What is the ideal pH for Thai Chili?');
    await sleep(400);
    await snap(c, 'C:/Projects/THIMARV1/ss_07b_chat_typed.png');
  }

  c.close();
  console.log('\nAll done!');
}

main().catch(console.error);
