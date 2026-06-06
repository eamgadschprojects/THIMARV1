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
    sock.on('data',d=>{
      buf=Buffer.concat([buf,d]);
      if(!up){const i=buf.indexOf('\r\n\r\n');if(i<0)return;up=true;buf=buf.slice(i+4);}
      while(buf.length>=2){let len=buf[1]&127,off=2;if(len===126){if(buf.length<4)break;len=buf.readUInt16BE(2);off=4;}if(buf.length<off+len)break;try{const m=JSON.parse(buf.slice(off,off+len));buf=buf.slice(off+len);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}}catch{buf=buf.slice(off+len);}}
    });
    function send(method,params={}){return new Promise(res=>{
      const id=++msgId;pend.set(id,res);
      const b=Buffer.from(JSON.stringify({id,method,params})),mk=[0xAB,0xCD,0xEF,0x12];
      if(b.length<126){const f=Buffer.alloc(b.length+6);f[0]=0x81;f[1]=0x80|b.length;f[2]=mk[0];f[3]=mk[1];f[4]=mk[2];f[5]=mk[3];for(let i=0;i<b.length;i++)f[6+i]=b[i]^mk[i%4];sock.write(f);}
      else{const f=Buffer.alloc(b.length+8);f[0]=0x81;f[1]=0xFE;f.writeUInt16BE(b.length,2);f[4]=mk[0];f[5]=mk[1];f[6]=mk[2];f[7]=mk[3];for(let i=0;i<b.length;i++)f[8+i]=b[i]^mk[i%4];sock.write(f);}
    });}
    setTimeout(()=>resolve({send,close:()=>sock.destroy()}),600);
  });
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const snap=async(c,f)=>{const r=await c.send('Page.captureScreenshot',{format:'png'});writeFileSync(f,Buffer.from(r.result.data,'base64'));console.log('✓',f.split('/').pop());};
const click=async(c,x,y)=>{
  await c.send('Input.dispatchMouseEvent',{type:'pointerMoved',x,y,button:'none',buttons:0,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1,buttons:1,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1,buttons:0,pointerType:'mouse'});
};

async function main() {
  const c = await makeCDP(PAGE_WS);
  // Currently on Sensors. Snap it.
  await snap(c, 'C:/Projects/THIMARV1/final_06_sensors.png');

  // Click Chat tab — try different y values to hit the tab bar
  // Tab bar height is 62px. Screen is 844px. Tab bar top = ~782, center = ~813
  // But also try y=800
  // Chat is the 5th tab, x ≈ 351 for 390px wide with 5 equal tabs
  await click(c, 351, 800); await sleep(1800);
  await snap(c, 'C:/Projects/THIMARV1/final_07_chat.png');

  // If still on sensors, try further right and lower
  const title = await c.send('Runtime.evaluate',{expression:`document.querySelector('h1,h2,[data-testid="screen-title"]')?.innerText||document.title`,returnByValue:true});
  console.log('After chat click, title element:', title.result.value);

  // Type a message in chat
  await click(c, 170, 810); await sleep(300);
  for (const ch of 'What is the ideal pH for Thai Chili?') {
    await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
  }
  await sleep(400);
  await snap(c, 'C:/Projects/THIMARV1/final_07b_chat_typed.png');

  // Also get a dashboard scroll showing pump cards
  await click(c, 39, 800); await sleep(1000);
  await snap(c, 'C:/Projects/THIMARV1/final_03_dashboard.png');

  // Scroll down on dashboard to see pump cards
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:195,y:400,deltaX:0,deltaY:300});
  await sleep(600);
  await snap(c, 'C:/Projects/THIMARV1/final_03b_dashboard_pumps.png');

  c.close();
  console.log('Done!');
}
main().catch(console.error);
