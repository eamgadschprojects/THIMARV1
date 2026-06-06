// Navigate tabs using known coordinate layout (390x844 viewport)
// Tab bar bottom: 5 tabs at y≈730, x: 39,117,195,273,351
import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const PAGE_WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';

function makeCDP(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const sock = createConnection({ host: url.hostname, port: +url.port }, () => {
      sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`);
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
        try { const m=JSON.parse(buf.slice(off,off+len)); buf=buf.slice(off+len); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);} } catch { buf=buf.slice(off+len); }
      }
    });
    function send(method, params={}) {
      return new Promise(res=>{
        const id=++msgId; pend.set(id,res);
        const b=Buffer.from(JSON.stringify({id,method,params}));
        const mk=[0xAB,0xCD,0xEF,0x12];
        if (b.length<126) {
          const f=Buffer.alloc(b.length+6); f[0]=0x81; f[1]=0x80|b.length;
          f[2]=mk[0];f[3]=mk[1];f[4]=mk[2];f[5]=mk[3];
          for(let i=0;i<b.length;i++) f[6+i]=b[i]^mk[i%4]; sock.write(f);
        } else {
          const f=Buffer.alloc(b.length+8); f[0]=0x81; f[1]=0xFE; f.writeUInt16BE(b.length,2);
          f[4]=mk[0];f[5]=mk[1];f[6]=mk[2];f[7]=mk[3];
          for(let i=0;i<b.length;i++) f[8+i]=b[i]^mk[i%4]; sock.write(f);
        }
      });
    }
    setTimeout(()=>resolve({send,close:()=>sock.destroy()}),600);
  });
}

const sleep = ms => new Promise(r=>setTimeout(r,ms));
const snap  = async (c,f)=>{ const r=await c.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false}); writeFileSync(f,Buffer.from(r.result.data,'base64')); console.log('✓',f.split('/').pop()); };
const click = async (c,x,y)=>{
  await c.send('Input.dispatchMouseEvent',{type:'pointerMoved',x,y,button:'none',buttons:0,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1,buttons:1,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1,buttons:0,pointerType:'mouse'});
};

// Tab bar x-positions for 390px-wide, 5-tab layout
const TAB = { home:39, analyzer:117, thresholds:195, sensors:273, chat:351 };
const TAB_Y = 730;

async function main() {
  const c = await makeCDP(PAGE_WS);
  // App should currently be on Dashboard (from snap3.mjs login)
  await snap(c, 'C:/Projects/THIMARV1/ss_03_dashboard.png');

  // ── Analyzer ─────────────────────────────────────────────────
  await click(c, TAB.analyzer, TAB_Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/ss_04_analyzer.png');

  // ── Thresholds ───────────────────────────────────────────────
  await click(c, TAB.thresholds, TAB_Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/ss_05_thresholds.png');

  // Expand Lettuce card — it's the second card, approximately y=280
  await click(c, 195, 270); await sleep(700);
  await snap(c, 'C:/Projects/THIMARV1/ss_05b_thresholds_expanded.png');

  // ── Sensors ──────────────────────────────────────────────────
  await click(c, TAB.sensors, TAB_Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/ss_06_sensors.png');

  // ── Chat ─────────────────────────────────────────────────────
  await click(c, TAB.chat, TAB_Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/ss_07_chat.png');

  // Type in chat input bar (bottom of screen, ~y=800)
  await click(c, 170, 800); await sleep(300);
  for (const ch of 'What is the ideal pH for Thai Chili?') {
    await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  }
  await sleep(400);
  await snap(c, 'C:/Projects/THIMARV1/ss_07b_chat_typed.png');

  // ── Back to Dashboard ─────────────────────────────────────────
  await click(c, TAB.home, TAB_Y); await sleep(800);
  await snap(c, 'C:/Projects/THIMARV1/ss_03b_dashboard_scroll.png');

  c.close();
  console.log('\nAll screens captured!');
}
main().catch(console.error);
