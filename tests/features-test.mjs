import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/claude/waty-app/www';
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.mp4')?'video/mp4':'application/octet-stream'});r.end(d)})}).listen(8140,'127.0.0.1');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:420,height:880}});const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,200))});
await pg.route(/^https:/,rt=>rt.abort());
let nextFile='/tmp/sil2.mp4';pg.on('filechooser',fc=>fc.setFiles(nextFile));
await pg.goto('http://127.0.0.1:8140/index.html');await pg.waitForTimeout(1500);
await pg.evaluate(()=>document.querySelectorAll('.lic-ov').forEach(x=>x.classList.remove('on')));
await pg.click('#goMan');await pg.waitForTimeout(5000);
const ev=f=>pg.evaluate(f);
console.log('clips',await ev(()=>WATY.S.clips.length+' dur '+WATY.S.dur.toFixed(2)+' GL '+WATY.more.GL_OK));
const tool=async t=>{await pg.evaluate(t=>{const b=document.querySelector('#tools [data-t="'+t+'"]');if(!b)throw new Error('no tool '+t);b.click()},t);await pg.waitForTimeout(400)};
const close=()=>pg.evaluate(()=>WATY.closeSheet());
// 1 add audio
nextFile='/tmp/tone.mp3';await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('addaud');await pg.waitForTimeout(1500);
console.log('vo after addaud',await ev(()=>JSON.stringify(WATY.S.vo.map(v=>[v.dur.toFixed(2),WATY.src(v.src).role]))));
nextFile='/tmp/sil2.mp4';await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('addaud');await pg.waitForTimeout(2500);
console.log('vo after video-audio',await ev(()=>WATY.S.vo.length));
// 2 clip audio
await ev(()=>{WATY.S.sel={k:'clip',id:WATY.S.clips[0].id};WATY.renderAll()});await tool('clipaud');
console.log('sel',await ev(()=>WATY.S.sel.k+' tools:'+[...document.querySelectorAll('#tools [data-t]')].map(x=>x.dataset.t).join(',')+' ablk:'+document.querySelectorAll('.ablk').length));
await close();await tool('amute');console.log('muted vol',await ev(()=>WATY.S.clips[0].vol));await tool('amute');
await tool('adetach');console.log('detached',await ev(()=>WATY.S.clips[0].vol+' vo '+WATY.S.vo.length+' sel '+WATY.S.sel.k));
await tool('afade');await pg.evaluate(()=>{const r=document.querySelector('[data-r=fi]');r.value=.5;r.dispatchEvent(new Event('input',{bubbles:true}))});await close();
// 3 sfx
await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('sfx');await pg.evaluate(()=>{document.querySelector('[data-add=whoosh]').click();document.querySelector('[data-play=boom]').click();const c=[...document.querySelectorAll('[data-n=tsfx] .chip')].find(x=>x.dataset.v==='whoosh');c.click()});await close();
// 4 duck
await ev(()=>{WATY.S.music=null});
await ev(()=>{WATY.S.set.duck={on:true,lvl:.2}});
// 5 fillers
await ev(()=>{const S=WATY.S;S.caps=[{id:'c1',start:.1,end:1.4,text:'اممم يعني الفيديو ده uh حلو',words:null,aw:null}];WATY.renderAll()});
await tool('fillers');const cnt=await ev(()=>document.querySelector('[data-cnt]').textContent);await pg.evaluate(()=>document.querySelector('[data-x=go]').click());await pg.waitForTimeout(300);
console.log('fillers',cnt,'->',await ev(()=>JSON.stringify(WATY.S.caps.map(k=>k.text))+' clips '+WATY.S.clips.length));
// 6 ramp
await ev(()=>{WATY.S.sel={k:'clip',id:WATY.S.clips[WATY.S.clips.length-1].id};WATY.renderAll()});await tool('ramp');await pg.evaluate(()=>[...document.querySelectorAll('[data-n=rp] .chip')][1].click());await pg.waitForTimeout(600);
console.log('ramp',await ev(()=>WATY.S.clips.map(c=>c.speed).join(',')+' dur '+WATY.S.dur.toFixed(2)));
await ev(()=>WATY.pause());
// play everything briefly (audio graph with sfx, fades, ducking)
await ev(()=>{WATY.seek(0);WATY.play()});await pg.waitForTimeout(1500);await ev(()=>WATY.pause());
// 7 fx: every type
const fxn=await ev(async()=>{const S=WATY.S,L=WATY.L;let n=0;const types=['fadeB','fadeW','blurIn','zoomIn','flashIn','irisIn','barsIn','glitchIn','spinIn','toB','toW','blurOut','zoomOut','irisOut','barsOut','glitchOut','shake','pulse','beat','glitch','rgb','vhs','film','grain','vig','leak','strobe','blur','pixel','mirror','three','bw','push','rainbow','snow','confetti','sparkle','bokeh','scan','dream'];
 for(const ty of types){const l=L.newLayer('fx',{type:ty,text:ty,amt:1});l.start=0;l.dur=2;S.layers=[l];WATY.seek(.5);WATY.more.frame();n++}S.layers=[];return n});
console.log('fx rendered',fxn);
await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('fx');await pg.waitForTimeout(1500);console.log('fx tiles',await ev(()=>document.querySelectorAll('#shB .ti img').length));
await pg.evaluate(()=>document.querySelector('[data-n=fxp] .chip').click());await pg.waitForTimeout(300);console.log('fx layer',await ev(()=>WATY.S.layers.map(l=>l.kind+':'+l.type).join()));
await ev(()=>WATY.pause());
// 8 gfx hub + each kind
await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('gfx');await pg.waitForTimeout(2500);console.log('gfx tiles',await ev(()=>document.querySelectorAll('#shB .ti img').length));
for(const k of ['lt','prog','num','stk','soc','ba','notif','chat','logo']){await pg.evaluate(k=>[...document.querySelectorAll('[data-n=g] .chip')].find(x=>x.dataset.v===k).click(),k);await pg.waitForTimeout(1200);const n=await ev(()=>document.querySelectorAll('#shB .ti img').length);
 await pg.evaluate(()=>document.querySelector('[data-n=pk] .chip').click());await pg.waitForTimeout(400);const ttl=await ev(()=>document.querySelector('#shT').textContent);
 await ev(()=>{const l=WATY.S.layers[WATY.S.layers.length-1];WATY.seek(l.start+Math.min(1,l.dur/2));WATY.more.frame()});console.log(' ',k,'tiles',n,'edit sheet:',ttl);await close();await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('gfx');await pg.waitForTimeout(400)}
await close();
await pg.screenshot({path:'/tmp/feat1.png'});
// 9 filters
await ev(()=>{WATY.S.sel=null;WATY.renderAll()});await tool('filters');await pg.waitForTimeout(2500);console.log('filter tiles',await ev(()=>document.querySelectorAll('#shB .ti img').length+'/'+document.querySelectorAll('#shB .tcell').length));
await pg.evaluate(()=>[...document.querySelectorAll('[data-n=fl] .chip')].find(x=>x.dataset.v==='kodak').click());console.log('preset',await ev(()=>WATY.S.set.adj.preset));await pg.screenshot({path:'/tmp/feat2.png'});await close();
// 10 brand + cover
await tool('brand');await close();await tool('cover');await pg.waitForTimeout(400);await pg.screenshot({path:'/tmp/feat3.png'});await close();
await ev(()=>{WATY.seek(0);WATY.play()});await pg.waitForTimeout(2500);await ev(()=>WATY.pause());
console.log('lastErr',await ev(()=>WATY.S.lastErr||''));
console.log('ERRORS',errs.slice(0,15));
await b.close();srv.close();
