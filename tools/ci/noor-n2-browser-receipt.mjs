// Real Chromium / IndexedDB, disposable fixture, no external site requests.
import {spawn} from "node:child_process";
import {readFile,writeFile,mkdtemp,rm} from "node:fs/promises";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {tmpdir} from "node:os";
import {createServer} from "node:net";
const chromeBin=process.env.NOOR_TEST_CHROME;
if(!chromeBin||!existsSync(chromeBin)){console.log("N2_BROWSER_NOT_AVAILABLE");process.exit(2);}
const web=resolve("apps/web"),profile=await mkdtemp(resolve(tmpdir(),"noor-n2-chrome-"));
const html=resolve(web,"__n2_receipt_browser.html"),tsx=resolve(web,"__n2_receipt_browser.tsx");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){try{const v=await f();if(v)return v;}catch{}await sleep(100);}throw Error("browser fixture timeout");};
let vite,chrome,socket,created=false,blocked=0;
try{
 const port=await new Promise((res,rej)=>{const s=createServer();s.on("error",rej);s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>res(p));});});
 const origin=`http://127.0.0.1:${port}`;
 if(existsSync(html)||existsSync(tsx))throw Error("unexpected existing fixture paths");
 const source=await readFile(resolve(web,"tests/noor-n2-mounted-receipt.spec.ts"),"utf8");
 const start=source.indexOf("const today = {"),end=source.indexOf('test("N2 five independent commits:',start);
 if(start<0||end<start)throw Error("fixture anchor missing");
 const fixture=source.slice(start,end);
 const main=await readFile(resolve(web,"src/main.tsx"),"utf8");
 const styles=main.split("\n").filter(l=>/^import "\.\/[^"\n]+\.css";/.test(l.trim())).map(l=>l.replace('"./','"./src/')).join("\n");
 const template=await readFile(resolve("tools/ci/noor-n2-browser-fixture.tsx.txt"),"utf8");
 created=true;
 await writeFile(html,'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><div id="root"></div><script type="module" src="/__n2_receipt_browser.tsx"></script></html>');
 await writeFile(tsx,styles+"\n"+template.replace("__FIXTURE_DATA__",fixture));
 vite=spawn(process.execPath,[resolve("node_modules/vite/bin/vite.js"),"--host","127.0.0.1","--port",String(port),"--strictPort"],{cwd:web,stdio:"inherit",env:{...process.env,VITE_NOOR_SUPABASE_URL:"http://127.0.0.1:54321",VITE_NOOR_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_noor_fixture"}});
 await wait(async()=> (await fetch(origin+"/__n2_receipt_browser.html")).ok);
 chrome=spawn(chromeBin,["--headless","--use-mock-keychain","--disable-background-networking","--disable-component-update","--disable-sync","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
 const devPort=await wait(async()=>Number((await readFile(resolve(profile,"DevToolsActivePort"),"utf8")).split("\n")[0]));
 const tab=await wait(async()=>(await(await fetch(`http://127.0.0.1:${devPort}/json/list`)).json()).find(t=>t.type==="page"));
 socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.addEventListener("open",r,{once:true});socket.addEventListener("error",j,{once:true});});
 let id=0;const pending=new Map();const cdp=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);socket.send(JSON.stringify({id:n,method,params}));});
 socket.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result);}if(m.method==="Fetch.requestPaused"){const {requestId,request}=m.params;const allow=request.url.startsWith(origin+"/")||request.url.startsWith("data:")||request.url.startsWith("blob:"+origin+"/");if(!allow)blocked++;void cdp(allow?"Fetch.continueRequest":"Fetch.failRequest",allow?{requestId}:{requestId,errorReason:"BlockedByClient"}).catch(()=>{});}});
 await cdp("Fetch.enable",{patterns:[{urlPattern:"*"}]});await cdp("Page.enable");await cdp("Page.bringToFront");await cdp("Emulation.setFocusEmulationEnabled",{enabled:true});
 await cdp("Page.navigate",{url:origin+"/__n2_receipt_browser.html"});
 const result=await wait(async()=>{const x=await cdp("Runtime.evaluate",{expression:"window.__n2Result",returnByValue:true});return x.result?.value;},100000);
 if(result.status!=="PASS"){console.log("N2_BROWSER_FAIL "+String(result.reason).slice(0,160));process.exitCode=1;}else console.log("N2_BROWSER_PASS "+JSON.stringify({...result,externalRequestsBlocked:blocked}));
}catch(e){console.log("N2_BROWSER_FAIL "+(e instanceof Error?e.message:"unknown"));process.exitCode=1;}
finally{if(socket)socket.close();if(chrome)chrome.kill();if(vite)vite.kill();if(created){await rm(html,{force:true});await rm(tsx,{force:true});}/* disposable profile retained locally for diagnostics; no user profile touched */}
