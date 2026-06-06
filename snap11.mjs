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
const snap=async(c,f)=>{const r=await c.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:390,height:844,scale:1}});writeFileSync(f,Buffer.from(r.result.data,'base64'));console.log('✓',f.split('/').pop());};
const js=(c,e)=>c.send('Runtime.evaluate',{expression:e,returnByValue:true});
const click=async(c,x,y)=>{await c.send('Input.dispatchMouseEvent',{type:'pointerMoved',x,y,button:'none',buttons:0,pointerType:'mouse'});await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1,buttons:1,pointerType:'mouse'});await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1,buttons:0,pointerType:'mouse'});};

async function main() {
  const c = await makeCDP(PAGE_WS);

  // Set mobile viewport (390x844 at 2x devicePixelRatio)
  await c.send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
    screenWidth: 390, screenHeight: 844,
  });
  await c.send('Emulation.setTouchEmulationEnabled', {enabled: true});

  // Navigate fresh
  await js(c, `localStorage.setItem('@hydrosense_onboarding_done','true')`);
  await c.send('Page.navigate', {url: 'http://localhost:8083/'});
  await sleep(3500);
  await snap(c, 'C:/Projects/THIMARV1/v4_01_login.png');

  // Get actual positions of input fields
  const pos = await js(c, `JSON.stringify((() => {
    const inputs = [...document.querySelectorAll('input')];
    const btn = [...document.querySelectorAll('*')].find(el => {
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return s.cursor === 'pointer' && b.height > 30 && b.width > 150 && s.backgroundColor?.includes('46,204,113');
    });
    return inputs.map(i => {
      const b = i.getBoundingClientRect();
      return {type: i.type||i.placeholder, x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)};
    }).concat(btn ? [{type:'btn', x: Math.round(btn.getBoundingClientRect().left+btn.getBoundingClientRect().width/2), y: Math.round(btn.getBoundingClientRect().top+btn.getBoundingClientRect().height/2)}] : []);
  })())`);
  console.log('Fields:', pos.result?.value);

  // Fill email
  await click(c, 195, 340); await sleep(100);
  for(const ch of 'demo@hydroponics.ae') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  // Fill password
  await click(c, 195, 420); await sleep(100);
  for(const ch of 'HydroDemo2024') await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  await sleep(200);
  // Click Sign In
  await click(c, 195, 490); await sleep(3500);

  const title = await js(c, `document.title + '|' + document.body?.innerText?.slice(0,50)`);
  console.log('After login:', title.result?.value);
  await snap(c, 'C:/Projects/THIMARV1/v4_02_dashboard.png');

  // Scroll down
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:195,y:400,deltaX:0,deltaY:350});
  await sleep(600);
  await snap(c, 'C:/Projects/THIMARV1/v4_02b_pumps.png');
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:195,y:400,deltaX:0,deltaY:-350});
  await sleep(300);

  // Get tab positions dynamically
  const tabPos = await js(c, `JSON.stringify((() => {
    const tabs = [...document.querySelectorAll('*')].filter(el => {
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return s.cursor === 'pointer' && b.top > window.innerHeight - 80 && b.height > 20 && b.height < 80 && b.width > 30;
    });
    return tabs.slice(0,5).map(el => {
      const b = el.getBoundingClientRect();
      return {x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2), txt: (el.innerText||'').trim().slice(0,10)};
    });
  })())`);
  console.log('Tabs:', tabPos.result?.value);

  // Navigate tabs by URL since clicks are unreliable
  await js(c, `window.__navigateTo && window.__navigateTo('Analyzer')`);
  await c.send('Page.navigate', {url: 'http://localhost:8083/Analyzer'}); await sleep(2000);
  await snap(c, 'C:/Projects/THIMARV1/v4_03_analyzer.png');

  await c.send('Page.navigate', {url: 'http://localhost:8083/Thresholds'}); await sleep(2000);
  await snap(c, 'C:/Projects/THIMARV1/v4_04_thresholds.png');

  await c.send('Page.navigate', {url: 'http://localhost:8083/Sensors'}); await sleep(2000);
  await snap(c, 'C:/Projects/THIMARV1/v4_05_sensors.png');

  await c.send('Page.navigate', {url: 'http://localhost:8083/Chat'}); await sleep(2000);
  await snap(c, 'C:/Projects/THIMARV1/v4_06_chat.png');

  c.close();
  console.log('Done!');
}
main().catch(console.error);
