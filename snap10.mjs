import { createConnection } from 'net';
import { writeFileSync } from 'fs';

const PAGE_WS = 'ws://localhost:9223/devtools/page/FE377A85B6DA5A69C8C516894A550A94';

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

// Viewport: 484×749 at 125% DPI. Tab centers: x=48,145,242,339,436  Y=718
const TAB = { home:48, analyzer:145, thresholds:242, sensors:339, chat:436, Y:718 };

async function main() {
  const c = await makeCDP(PAGE_WS);

  // Check current state
  const rootCheck = await js(c, `document.getElementById('root')?.children?.length + ' children, bg: ' + document.body?.style?.background`);
  console.log('Root state:', rootCheck.result?.value);

  // Set onboarding done
  await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);

  // Hard navigate
  await c.send('Page.navigate', {url: 'http://localhost:8083/'});
  await sleep(4000);

  const check2 = await js(c, `document.getElementById('root')?.children?.length + ' | ' + document.body?.innerText?.slice(0,80)`);
  console.log('After nav:', check2.result?.value);

  await snap(c, 'C:/Projects/THIMARV1/v3_01_login.png');

  // Find the login fields dynamically
  const emailPos = await js(c, `(()=>{const inputs=document.querySelectorAll('input');for(const i of inputs){const b=i.getBoundingClientRect();if(b.height>0&&b.top>200&&b.top<500){return{x:b.left+b.width/2|0,y:b.top+b.height/2|0,type:i.type};}}return null;})()`);
  console.log('Email field:', emailPos.result?.value);

  await click(c, 242, 379);
  for(const ch of 'demo@hydroponics.ae') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await click(c, 242, 462);
  for(const ch of 'HydroDemo2024') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await sleep(200);

  // Find login button
  const btnPos = await js(c, `(()=>{for(const el of document.querySelectorAll('*')){const b=el.getBoundingClientRect();const s=getComputedStyle(el);if(s.cursor==='pointer'&&b.height>30&&b.height<80&&b.top>400&&b.top<700&&b.width>200){return{x:b.left+b.width/2|0,y:b.top+b.height/2|0,bg:s.backgroundColor};}}})()`);
  console.log('Login btn:', btnPos.result?.value);

  await click(c, 242, 531);
  await sleep(3500);
  await snap(c, 'C:/Projects/THIMARV1/v3_02_dashboard.png');

  // Scroll to pumps
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:242,y:400,deltaX:0,deltaY:350});
  await sleep(500);
  await snap(c, 'C:/Projects/THIMARV1/v3_02b_pumps.png');
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:242,y:400,deltaX:0,deltaY:-350});
  await sleep(300);

  await click(c, TAB.analyzer, TAB.Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/v3_03_analyzer.png');

  await click(c, TAB.thresholds, TAB.Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/v3_04_thresholds.png');

  await click(c, TAB.sensors, TAB.Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/v3_05_sensors.png');

  await click(c, TAB.chat, TAB.Y); await sleep(1500);
  await snap(c, 'C:/Projects/THIMARV1/v3_06_chat.png');

  c.close();
  console.log('Done!');
}
main().catch(console.error);
