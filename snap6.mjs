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
const js=(c,e)=>c.send('Runtime.evaluate',{expression:e,returnByValue:true});
const click=async(c,x,y)=>{
  await c.send('Input.dispatchMouseEvent',{type:'pointerMoved',x,y,button:'none',buttons:0,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1,buttons:1,pointerType:'mouse'});
  await c.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1,buttons:0,pointerType:'mouse'});
};

async function main() {
  const c = await makeCDP(PAGE_WS);

  // First, detect viewport size and tab bar position
  const metrics = await js(c, `JSON.stringify({w:window.innerWidth,h:window.innerHeight,dpr:window.devicePixelRatio})`);
  console.log('Viewport:', metrics.result.value);

  // Find all elements with cursor:pointer at the bottom (tab bar)
  const tabInfo = await js(c, `JSON.stringify((() => {
    const results = [];
    for (const el of document.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.height > 30 && r.height < 80 && r.top > window.innerHeight - 100) {
        const style = window.getComputedStyle(el);
        if (style.cursor === 'pointer') {
          results.push({tag:el.tagName, txt:(el.innerText||'').trim().slice(0,20), x:r.left+r.width/2|0, y:r.top+r.height/2|0, w:r.width|0, h:r.height|0});
        }
      }
    }
    return results.slice(0,10);
  })())`);
  console.log('Tab elements:', tabInfo.result.value);

  // Navigate to Chat via URL path
  await js(c, `window.location.href = 'http://localhost:8083/Chat'`);
  await sleep(2500);
  await snap(c, 'C:/Projects/THIMARV1/final_07_chat.png');

  // Type in chat
  const inputPos = await js(c, `(()=>{const i=document.querySelector('textarea')||document.querySelector('input[placeholder]');if(!i)return null;const b=i.getBoundingClientRect();return{x:b.left+b.width/2|0,y:b.top+b.height/2|0};})() `);
  console.log('Chat input pos:', inputPos.result.value);
  if (inputPos.result.value) {
    await click(c, inputPos.result.value.x, inputPos.result.value.y);
    for (const ch of 'What is the ideal pH for Thai Chili?') {
      await c.send('Input.dispatchKeyEvent',{type:'char',text:ch});
    }
    await sleep(400);
    await snap(c, 'C:/Projects/THIMARV1/final_07b_chat_typed.png');

    // Hit send button
    const sendBtn = await js(c, `(()=>{for(const el of document.querySelectorAll('*')){const r=el.getBoundingClientRect();const style=window.getComputedStyle(el);if(style.cursor==='pointer'&&r.right>window.innerWidth-60&&r.bottom>window.innerHeight-100){return{x:r.left+r.width/2|0,y:r.top+r.height/2|0};}}})() `);
    console.log('Send btn:', sendBtn.result.value);
    if (sendBtn.result.value) { await click(c, sendBtn.result.value.x, sendBtn.result.value.y); await sleep(2000); }
    await snap(c, 'C:/Projects/THIMARV1/final_07c_chat_sent.png');
  }

  // Dashboard scrolled to show pump cards
  await js(c, `window.location.href = 'http://localhost:8083/Dashboard'`);
  await sleep(2000);
  await c.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:195,y:400,deltaX:0,deltaY:400});
  await sleep(500);
  await snap(c, 'C:/Projects/THIMARV1/final_03b_dashboard_pumps.png');

  c.close();
  console.log('Done!');
}
main().catch(console.error);
