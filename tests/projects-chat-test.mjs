import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/claude/waty-app/www';
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.woff2')?'font/woff2':'application/octet-stream'});r.end(d)})}).listen(8150,'127.0.0.1');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:420,height:880}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|404/.test(m.text()))errs.push('CONSOLE '+m.text().slice(0,200))});
const sent=[];
await pg.route(/workers\.dev|lic\.mostafadiaa/,async rt=>{const u=rt.request().url();const body=rt.request().postDataJSON?.()||{};sent.push(u.replace(/.*\/api/,'/api'));let res={status:'pending',exp:0,now:Date.now()};
 if(u.includes('/api/chat/sync'))res={now:Date.now(),nick:'',msgs:[{id:5,dir:'out',text:'أهلاً بيك 👋',t:Date.now()-60000}],c:{me:{uid:'abc123def0',name:''},pub:[{id:9,room:'pub',from:'zzz',nick:'Ahmed',text:'سلام عليكم',t:Date.now()-30000}],del:[]}};
 if(u.includes('/api/chat/send')||u.includes('/api/c/send'))res={ok:true,id:6,t:Date.now()};
 rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body:JSON.stringify(res)})});
await pg.route(/^https:\/\/(?!waty-license|lic\.)/,rt=>rt.abort());
let nextFile='/tmp/sil2.mp4';pg.on('filechooser',fc=>fc.setFiles(nextFile));
await pg.goto('http://127.0.0.1:8150/index.html');await pg.waitForTimeout(1500);
const ev=f=>pg.evaluate(f);const unlock=()=>ev(()=>document.querySelectorAll('.lic-ov').forEach(x=>x.classList.remove('on')));await unlock();
await pg.click('#goMan');await pg.waitForTimeout(4000);
const tool=async t=>{await pg.evaluate(t=>{const b=document.querySelector('#tools [data-t="'+t+'"]');if(!b)throw new Error('no tool '+t);b.click()},t);await pg.waitForTimeout(400)};
// trim + unsplit
await ev(()=>{WATY.seek(2);WATY.S.sel=null});await tool('split');console.log('after split',await ev(()=>WATY.S.clips.map(c=>c.in.toFixed(2)+'-'+c.out.toFixed(2)).join(' | ')));
await ev(()=>{const S=WATY.S;S.sel={k:'clip',id:S.clips[0].id};WATY.edit(()=>{S.clips[0].out=1.4});});
console.log('after trim',await ev(()=>WATY.S.clips.map(c=>c.in.toFixed(2)+'-'+c.out.toFixed(2)).join(' | ')));
await ev(()=>WATY.renderAll());await tool('trimx');await pg.evaluate(()=>document.querySelector('[data-e=out] [data-d="1"]').click());await pg.waitForTimeout(200);
console.log('after +1s',await ev(()=>WATY.S.clips[0].out.toFixed(2)));await ev(()=>WATY.closeSheet());
await ev(()=>{WATY.S.clips[0].out=1.4;WATY.more.layout()});await tool('unsplit');console.log('after unsplit',await ev(()=>WATY.S.clips.map(c=>c.in.toFixed(2)+'-'+c.out.toFixed(2)).join(' | ')));
// text: type -> mirror visible
await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('ltext');await pg.waitForTimeout(500);
const inp=await pg.$('#shB textarea, #shB input[type=text], #shB input:not([type])');if(inp){await inp.focus();await inp.type('تجربة');}
await pg.waitForTimeout(300);console.log('mirror shown',await ev(()=>document.querySelector('.typemir').classList.contains('on')));await pg.screenshot({path:'/tmp/n1.png'});
await ev(()=>{document.activeElement.blur();WATY.closeSheet()});
// music library: generate + add
await ev(()=>{WATY.S.sel=null;WATY.S.music=null;WATY.renderAll()});await tool('music');await pg.waitForTimeout(500);
const t0=Date.now();await pg.evaluate(()=>document.querySelector('[data-use="g:sharqi"]').click());await pg.waitForFunction(()=>WATY.S.music,null,{timeout:30000});console.log('generated+added music in',Date.now()-t0,'ms',await ev(()=>WATY.src(WATY.S.music.src).name+' '+WATY.src(WATY.S.music.src).dur.toFixed(1)+'s'));
// project save + reopen
await ev(()=>WATY.projects.saveNow(true));await pg.waitForTimeout(3000);
console.log('projects',await ev(()=>JSON.stringify(WATY.projects.list().map(p=>[p.name,p.n,!!p.thumb]))));
const before=await ev(()=>JSON.stringify({c:WATY.S.clips.length,l:WATY.S.layers.length,m:!!WATY.S.music,d:WATY.S.dur.toFixed(2)}));
await pg.reload();await pg.waitForTimeout(2000);await unlock();
console.log('home list',await ev(()=>document.querySelectorAll('#projs .pj').length));
await pg.evaluate(()=>document.querySelector('#projs .pj').click());await pg.waitForTimeout(6000);
const after=await ev(()=>JSON.stringify({c:WATY.S.clips.length,l:WATY.S.layers.length,m:!!WATY.S.music,d:WATY.S.dur.toFixed(2)}));
console.log('before',before,'after',after,'editor',await ev(()=>document.querySelector('#editor').classList.contains('on')),'ana',await ev(()=>!!WATY.S.sources.find(s=>s.role==='main')?.ana));
await ev(()=>{WATY.seek(0);WATY.play()});await pg.waitForTimeout(1500);await ev(()=>WATY.pause());
// chat
await ev(()=>WATY.openChat());await pg.waitForTimeout(1500);console.log('chat sup msgs',await ev(()=>document.querySelectorAll('.cm').length));
await pg.fill('[data-cin]','عندي سؤال');await pg.evaluate(()=>document.querySelector('[data-x=send]').click());await pg.waitForTimeout(800);
await pg.evaluate(()=>[...document.querySelectorAll('[data-n=ct] .chip')][1].click());await pg.waitForTimeout(300);console.log('room view',await ev(()=>document.querySelectorAll('.cm').length+' nameform '+!!document.querySelector('[data-cname]')));
await pg.screenshot({path:'/tmp/n2.png'});
console.log('sent',sent.filter(x=>!x.includes('check')).slice(0,8));
console.log('ERRORS',errs.slice(0,10));
await b.close();srv.close();
