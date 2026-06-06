// Corrected for 484×749 actual viewport (125% Windows DPI scaling)
// 5 tabs across 484px: centers at x = 48, 145, 242, 339, 436
import { createConnection } from 'net';
import { writeFileSync } from 'fs';
const PAGE_WS = 'ws://localhost:9223/devtools/page/8B5322DD9D6B541E95A8B7D8B0175EB2';
function makeCDP(wsUrl) {
  return new Promise((resolve) => {
    const url = new URL(wsUrl);
    const sock = createConnection({ host: url.hostname, port: +url.port }, () => {
      sock.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf=Buffer.alloc(0),up=false,msgId=0; const pend=new Map();
    sock.on('data',d=>{buf=Buffer.concat([buf,d]);if(!up){const i=buf.indexOf('\r\n\r\n');if(i<0)return;up=true;buf=buf.slice(i+4);}while(buf.length>=2){let len=buf[1]&127,off=2;if(len===126){if(buf.length<4)break;len=buf.readUInt16BE(2);off=4;}if(buf.length<off+len)break;try{const m=JSON.parse(buf.slice(off,off+len));buf=buf.slice(off+len);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}}catch{buf=buf.slice(off+len);}}});
    function send(method,params={}){return new Promise(res=>{const id=++msgId;pend.set(id,res);const b=Buffer.from(JSON.stringify({id,method,params})),mk=[0xAB,0xCD,0xEF,0x12];if(b.length<126){const f=Buffer.alloc(b.length+6);f[0]=0x81;f[1]=0x80|b.length;f[2]=mk[0];f[3]=mk[1];f[4]=mk[2];f[5]=mk[3];for(let i=0;i<b.length;i++)f[6+i]=b[i]^mk[i%4];sock.write(f);}else{const f=Buffer.alloc(b.length+8);f[0]=0x81;f[1]=0xFE;f.writeUInt16BE(b.length,2);f[4]=mk[0];f[5]=mk[1];f[6]=mk[2];f[7]=mk[3];for(let i=0;i<b.length;i++)f[8+i]=b[i]^mk[i%4];sock.write(f);}});}
    setTimeout(()=>resolve({send,close:()=>sock.destroy()}),600);
  });
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const snap=async(c,f)=>{const r=await c.send('Page.captureScreenshot',{format:'png'});writeFileSync(f,Buffer.from(r.result.data,'base64'));console.log('✓',f.split('/').pop());};
const js=(c,e)=>c.send('Runtime.evaluate',{expression:e,returnByValue:true});
const click=async(c,x,y)=>{await c.send('Input.dispatchMouseEvent',{type:'pointerMoved',x,y,button:'none',buttons:0,pointerType:'mouse'});await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1,buttons:1,pointerType:'mouse'});await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1,buttons:0,pointerType:'mouse'});};

// Viewport: 484×749. Tab centers x = 48,145,242,339,436  Tab bar y ≈ 718
const TAB = { home:48, analyzer:145, thresholds:242, sensors:339, chat:436, Y:718 };

async function loginAndDashboard(c) {
  // Navigate to the root URL (clears to splash / login)
  await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await js(c, `window.location.href='http://localhost:8083/'`);
  await sleep(2800);
  // Fill credentials and submit
  // Email input: center x=242, y≈379 (login card top-center area)
  await click(c, 242, 379);
  for(const ch of 'demo@hydroponics.ae') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await click(c, 242, 462); // password field
  for(const ch of 'HydroDemo2024') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await sleep(200);
  await click(c, 242, 531); // Login button (green, centered)
  await sleep(3000);
}

async function main() {
  const c = await makeCDP(PAGE_WS);

  await loginAndDashboard(c);
  await snap(c, 'C:/Projects/THIMARV1/final_03_dashboard.png');

  // Scroll to show pump cards
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:242,y:400,deltaX:0,deltaY:350});
  await sleep(500);
  await snap(c, 'C:/Projects/THIMARV1/final_03b_dashboard_pumps.png');
  // Scroll back up
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:242,y:400,deltaX:0,deltaY:-350});
  await sleep(300);

  // ── Chat tab ─────────────────────────────────────────────────
  await click(c, TAB.chat, TAB.Y); await sleep(1800);
  await snap(c, 'C:/Projects/THIMARV1/final_07_chat.png');

  // Type in the input bar (bottom of screen, below messages)
  await click(c, 200, 710); await sleep(300);
  for(const ch of 'What is the ideal pH for Thai Chili?') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await sleep(400);
  await snap(c, 'C:/Projects/THIMARV1/final_07b_chat_typed.png');

  // Hit send (rightmost bottom element, ~x=455, y=710)
  await click(c, 455, 710); await sleep(2500);
  await snap(c, 'C:/Projects/THIMARV1/final_07c_chat_sent.png');

  c.close();
  console.log('Done!');
}
main().catch(console.error);
