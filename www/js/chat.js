/* Waty Mobile — chat, same server as Waty Tool: a private support chat with the owner, and the subscribers' room.
   Phones can send pictures in the room and in private chats (made smaller here, sent in one call to /api/c/img);
   other files stay computer-only. Pictures from anyone show inside the chat. */
(() => {
'use strict';
const W = window.WATY; if (!W || !W.lic) return;
const esc = W.esc, en = () => W.LANG === 'en', tr = (a, e) => en() ? e : a;
const KEY = 'wm_chat';
const C = Object.assign({ priv: [], pub: [], dm: [], last: 0, ps: 0, ds: 0, readP: 0, readR: 0, readD: 0, me: null, key: '' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, C, { priv: C.priv.slice(-200), pub: C.pub.slice(-150), dm: (C.dm || []).slice(-300) }))); } catch (e) {} };
if (!/^[0-9a-f]{32}$/.test(C.key || '')) { const a = new Uint8Array(16); crypto.getRandomValues(a); C.key = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); save(); }
let seenMax = 0, inited = false, showOnl = false;
function ding() { if (localStorage.getItem('wm_chat_mute') === '1') return; try { const AC = W.more.initAudio(); if (!AC) return; if (AC.state !== 'running') AC.resume().catch(() => {}); const buf = W.synthSfx('notif'); const n = AC.createBufferSource(); n.buffer = buf; const g = AC.createGain(); g.gain.value = .7; n.connect(g); g.connect(AC.destination); n.start(); } catch (e) {} }
const avURL = (uid, av) => av ? W.lic.server().replace(/\/+$/, '') + '/api/c/av/' + uid + '?v=' + av : '';
let peer = null, people = []; if (!C.dm) C.dm = [];
let open = false, tab = 'sup', timer = null, busy = false, roomErr = '', off = false;

const ERR = { no_license: ['الروم للمشتركين بس', 'The room is for subscribers only'], no_name: ['اختار اسم للروم الأول', 'Choose a room name first'], muted: ['استنى شوية قبل ما تبعت تاني', 'Wait a little before sending again'],
  slow_down: ['براحة شوية، رسايل كتير ورا بعض', 'Slow down a little'], spam_warn: ['متكررش نفس الرسالة كتير', 'Please don\'t repeat the same message'], bad_words: ['الرسالة فيها كلام مش مناسب', 'The message has words that aren\'t allowed'],
  banned: ['إنت ممنوع من الشات', 'You are blocked from the chat'], chat_off: ['الشات مش شغال دلوقتي', 'The chat is off right now'], bad_machine: ['فعّل التطبيق الأول', 'Activate the app first'], bad_key: ['مشكلة في مفتاح الشات، كلّم واتي', 'Chat key problem, contact Waty'],
  taken: ['الاسم ده محجوز', 'That name is taken'], no_files_mobile: ['من الموبايل تقدر تبعت صور بس', 'From a phone you can send pictures only'], too_big: ['الصورة كبيرة أوي', 'The picture is too big'], bad_type: ['نوع الصورة مش مدعوم', 'This picture type is not supported'], bad_data: ['الصورة باظت وهي بتتبعت، جرّب تاني', 'The picture got damaged on the way, try again'], quota: ['وصلت لحد الصور النهارده', 'You reached today\'s picture limit'], full: ['مساحة الشات مليانة دلوقتي، جرّب بعدين', 'Chat storage is full right now, try later'], upload_failed: ['الصورة موصلتش، جرّب تاني', 'The picture did not arrive, try again'], file_gone: ['الصورة انتهت، ابعتها تاني', 'The picture expired, send it again'], no_user: ['الشخص ده مش متاح', 'This person is not available'], blocked: ['الشخص ده عاملك بلوك', 'This person blocked you'], reserved: ['الاسم ده مينفعش', 'That name is not allowed'], bad_name: ['الاسم لازم يكون من 2 لـ 30 حرف', 'The name must be 2 to 30 letters'], empty: ['اكتب رسالة', 'Type a message'] };
const errTxt = e => { const k = typeof e === 'string' ? e : (e && e.error) || ''; const x = ERR[k]; return x ? (en() ? x[1] : x[0]) : tr('مش قادر أوصل للسيرفر', 'Cannot reach the server') + (k ? ' (' + k + ')' : ''); };

async function sync() {
  if (busy) return; const m = W.lic.machine(); if (!m) return; busy = true;
  try {
    const j = await W.lic.post('/api/chat/sync', { machine: m, nick: W.lic.name(), since: C.last || 0, c: { key: C.key, ps: C.ps || 0, ds: C.ds || 0, people: open ? 1 : 0 } });
    if (j.off) { off = true; return; } off = false; if (j.error) return;
    for (const x of j.msgs || []) { if (!C.priv.some(y => y.id === x.id)) C.priv.push(x); C.last = Math.max(C.last, x.id); }
    const c = j.c; roomErr = c && c.error ? c.error : '';
    if (c && !c.error) { C.me = c.me; for (const x of c.pub || []) { if (!C.pub.some(y => y.id === x.id)) C.pub.push(x); C.ps = Math.max(C.ps, x.id); } if (c.del && c.del.length) C.pub = C.pub.filter(x => !c.del.includes(x.id)); C.pin = c.pin || null;
      for (const x of c.dm || []) { if (!C.dm.some(y => y.id === x.id)) C.dm.push(x); C.ds = Math.max(C.ds, x.id); } if (c.people) people = c.people; }
    const before = seenMax; seenMax = Math.max(C.last || 0, C.ps || 0, C.ds || 0); const myUid = C.me && C.me.uid;
    if (inited && seenMax > before) { const fresh = [...(j.msgs || []).filter(x => x.dir !== 'in'), ...((c && c.pub) || []).concat((c && c.dm) || []).filter(x => x.from !== myUid)]; if (fresh.length) { ding(); if (!open) W.toast('💬 ' + ((fresh[fresh.length - 1].nick) || tr('واتي', 'Waty')) + ': ' + String(fresh[fresh.length - 1].text || '').slice(0, 40)); } }
    inited = true; save(); badge(); if (open) paint(false);
  } catch (e) { /* offline */ } finally { busy = false; }
}
const unread = () => C.priv.filter(x => x.dir !== 'in' && x.id > (C.readP || 0)).length + (C.me ? C.pub.filter(x => x.from !== C.me.uid && x.id > (C.readR || 0)).length + C.dm.filter(x => x.from !== C.me.uid && x.id > (C.readD || 0)).length : 0);
function badge() { const n = unread(); document.querySelectorAll('[data-chat-badge]').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n || open; }); }
const time = t => new Date(t).toLocaleTimeString(en() ? 'en-GB' : 'ar-EG', { hour: 'numeric', minute: '2-digit' });
function msgHTML(list, mineFn, nameFn) {
  if (!list.length) return '<p class="note" style="text-align:center;margin:30px 0">' + tr('لسه مفيش رسايل.', 'No messages yet.') + '</p>';
  return list.map(x => { const mine = mineFn(x); const body = x.kind === 'st' ? '🙂' : x.kind === 'bell' ? '🔔' : esc(x.text || '');
    const file = !x.f ? '' : /^image\//.test(x.f.type || '') ? '<img class="cimg" alt="" data-fu="' + esc(x.f.url) + '" data-st="' + esc(x.f.st || '') + '">' : '<a class="cfile" href="' + esc(x.f.url) + '" target="_blank" rel="noopener">📎 ' + esc(x.f.name) + '</a>';
    const av = nameFn && !mine && x.av ? '<img class="cav" src="' + esc(avURL(x.from, x.av)) + '" alt="">' : '';
    return '<div class="cm' + (mine ? ' me' : '') + (x.dir === 'all' ? ' all' : '') + '">' + av + (nameFn ? '<b style="color:' + esc(x.color || '#c4b5fd') + '">' + esc(nameFn(x)) + '</b>' : '') + '<div class="cb" dir="auto">' + body + file + '</div><small>' + time(x.t) + '</small></div>'; }).join('');
}
function paint(scroll) {
  const b = document.querySelector('#shB [data-chat]'); if (!b) return; const box = b.querySelector('.cmsgs'); const atEnd = box && box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  let html = '';
  if (off) html = '<p class="note">' + errTxt('chat_off') + '</p>';
  else if (tab === 'sup') { html = msgHTML(C.priv, x => x.dir === 'in', x => x.dir === 'all' ? tr('📢 واتي', '📢 Waty') : x.dir === 'out' ? tr('واتي', 'Waty') : ''); C.readP = C.last; }
  else if (tab === 'dm') {
    const me = C.me || {};
    if (roomErr) html = '<p class="note">' + errTxt(roomErr) + '</p>';
    else if (peer) { const th = C.dm.filter(x => x.with === peer.uid); html = '<button class="chip" data-back="1">← ' + tr('كل المحادثات', 'All chats') + '</button><div class="cpeer">' + esc(peer.nick) + '</div>' + msgHTML(th, x => x.from === me.uid, null); C.readD = Math.max(C.readD || 0, ...th.map(x => x.id), 0); }
    else { const conv = {}; C.dm.forEach(x => { const k = x.with; if (!conv[k] || conv[k].id < x.id) conv[k] = x; }); const nickOf = {}; C.dm.forEach(x => { if (x.from !== me.uid && x.nick) nickOf[x.with] = x.nick; }); people.forEach(p => { nickOf[p.uid] = p.nick; });
      const ids = Object.keys(conv).sort((a, b) => conv[b].id - conv[a].id);
      html = '<div class="crow" style="margin:4px 6px"><p class="note" style="flex:1;margin:0">' + tr('📱 = من الموبايل، 💻 = من الكمبيوتر', '📱 = on a phone, 💻 = on a computer') + '</p><button class="chip" data-x="refresh">🔄 ' + tr('تحديث', 'Refresh') + '</button></div>' + (ids.length ? '<div class="lbl" style="margin:6px 8px">' + tr('المحادثات', 'Chats') + '</div>' + ids.map(k => { const x = conv[k], un = C.dm.some(y => y.with === k && y.from !== me.uid && y.id > (C.readD || 0)); return '<button class="cper" data-peer="' + esc(k) + '" data-nick="' + esc(nickOf[k] || k) + '"><b>' + esc(nickOf[k] || k) + (un ? ' 🔴' : '') + '</b><small dir="auto">' + esc((x.text || '').slice(0, 50)) + '</small></button>'; }).join('') : '') +
        '<div class="lbl" style="margin:10px 8px 6px">' + tr('أونلاين دلوقتي', 'Online now') + '</div>' + (people.length ? people.map(p => '<button class="cper" data-peer="' + esc(p.uid) + '" data-nick="' + esc(p.nick) + '"><b style="color:' + esc(p.color || 'inherit') + '">' + esc(p.nick) + '</b></button>').join('') : '<p class="note" style="margin:0 8px">' + tr('مفيش حد أونلاين دلوقتي.', 'Nobody is online right now.') + '</p>'); }
  }
  else {
    if (roomErr) html = '<p class="note">' + errTxt(roomErr) + '</p>';
    else { const me = C.me || {};
      html += '<div class="cprof"><button class="cavb" data-x="av">' + (me.av ? '<img src="' + esc(avURL(me.uid, me.av)) + '" alt="">' : '📷') + '</button><div><b>' + esc(me.name || me.req || tr('من غير اسم', 'No name')) + '</b><small>' + (me.req && me.req !== me.name ? tr('الاسم الجديد مستني موافقة', 'New name waiting for approval') : me.name ? tr('دوس الصورة تغيّرها', 'Tap the picture to change it') : '') + '</small></div><button class="chip" data-x="rename">' + tr('الاسم', 'Name') + '</button><button class="chip" data-x="onl">🟢 ' + people.length + '</button></div>';
      if (showOnl) html += '<div class="conl">' + (people.length ? people.map(p => '<button class="cper" data-peer="' + esc(p.uid) + '" data-nick="' + esc(p.nick) + '">' + (p.av ? '<img class="cav" src="' + esc(avURL(p.uid, p.av)) + '" alt="">' : '') + '<b style="color:' + esc(p.color || 'inherit') + '">' + esc(p.nick) + '</b></button>').join('') : '<p class="note">' + tr('مفيش حد أونلاين.', 'Nobody online.') + '</p>') + '</div>';
      if (C.pin && C.pin.text) html += '<div class="cpin">📌 ' + esc(C.pin.text) + '</div>';
      html += msgHTML(C.pub, x => x.from === me.uid, x => x.nick || '—'); C.readR = C.ps;
      if (!me.name) html += '<div class="cname"><p class="note">' + (me.req ? tr('اسمك «' + esc(me.req) + '» مستني موافقة.', 'Your name "' + esc(me.req) + '" is waiting for approval.') : me.rej ? tr('الاسم اترفض، اختار اسم تاني.', 'The name was rejected, choose another.') : tr('عشان تكتب في الروم اختار اسم (بيتوافق عليه الأول).', 'To write in the room choose a name (it is approved first).')) + '</p><div class="crow"><input class="inp" data-cname maxlength="30" placeholder="' + tr('اسمك في الروم', 'Your room name') + '"><button class="chip" data-x="name">' + tr('ابعت', 'Send') + '</button></div></div>'; }
  }
  if (box) { box.innerHTML = html; loadImgs(box, scroll || atEnd); if (scroll || atEnd) box.scrollTop = box.scrollHeight; } save(); badge();
}
/* pictures: straight from the link, or (files kept in the server's database) joined from their base64 pieces */
const IMG = {};
async function imgURL(u, st) {
  if (IMG[u]) return IMG[u];
  if (st !== 'd1') return (IMG[u] = u);
  const j = await (await fetch(u)).json(); const parts = [];
  for (let n = 1; n <= j.parts; n++) { const t = await (await fetch(u + (u.indexOf('?') < 0 ? '?' : '&') + 'n=' + n)).text(); const b = atob(t.trim()), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); parts.push(a); }
  return (IMG[u] = URL.createObjectURL(new Blob(parts, { type: j.type || 'image/jpeg' })));
}
function loadImgs(box, stick) {
  box.querySelectorAll('img[data-fu]').forEach(im => { const u = im.dataset.fu, st = im.dataset.st;
    im.onclick = () => { if (im.src) W.openSheet(tr('صورة', 'Picture'), '<img src="' + im.src + '" style="width:100%;border-radius:12px">'); };
    im.onload = () => { if (stick) box.scrollTop = box.scrollHeight; };
    imgURL(u, st).then(x => { im.src = x; }, () => { im.replaceWith(Object.assign(document.createElement('span'), { className: 'note', textContent: tr('الصورة انتهت', 'Picture expired') })); }); });
}
/* make a phone photo small enough for the chat: longest side 1600 px, JPEG */
async function shrink(file) {
  const url = URL.createObjectURL(file instanceof Blob ? file : new Blob([await file.arrayBuffer()], { type: file.type || 'image/jpeg' }));
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad_type')); i.src = url; });
    let side = 1600, q = .85, out;
    for (let k = 0; k < 4; k++) {
      const r = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q).split(',')[1];
      if (out.length * .75 < 3.5 * 1048576) break; side *= .75; q -= .1;
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
async function sendPic(b) {
  const note = b.querySelector('[data-cnote]'); note.textContent = '';
  if (tab === 'sup') { note.textContent = tr('الصور في الروم والرسايل الخاصة', 'Pictures go in the room and in private chats'); return; }
  if (tab === 'dm' && !peer) { note.textContent = tr('اختار حد تكلمه الأول', 'Pick someone to talk to first'); return; }
  const m = W.lic.machine(); if (!m) { note.textContent = errTxt('bad_machine'); return; }
  const fs = await W.pick('#fImg'); if (!fs || !fs.length) return;
  const btn = b.querySelector('[data-x=pic]'); if (btn) btn.disabled = true; note.style.color = ''; note.textContent = tr('بنبعت الصورة…', 'Sending the picture…');
  try {
    const data = await shrink(fs[0]);
    const up = await W.lic.post('/api/c/img', { machine: m, key: C.key, nick: W.lic.name(), name: 'photo.jpg', type: 'image/jpeg', data });
    if (up.error) throw up;
    const j = await W.lic.post('/api/c/send', { machine: m, key: C.key, nick: W.lic.name(), text: '', file: up.id, to: tab === 'dm' ? peer.uid : 'pub' });
    if (j.error) throw j;
    note.textContent = ''; await sync(); paint(true);
  } catch (e) { note.style.color = '#ff5d7a'; note.textContent = errTxt(e && e.error ? e : (e && /bad_type/.test(e.message) ? 'bad_type' : '')); }
  finally { if (btn) btn.disabled = false; note.style.color = note.style.color || '#ff5d7a'; }
}
async function send(b) {
  const i = b.querySelector('[data-cin]'); const text = (i.value || '').trim(); if (!text) return; const note = b.querySelector('[data-cnote]'); note.textContent = '';
  const m = W.lic.machine(); if (!m) { note.textContent = errTxt('bad_machine'); return; } i.disabled = true;
  try { if (tab === 'dm' && !peer) { note.textContent = tr('اختار حد تكلمه الأول', 'Pick someone to talk to first'); i.disabled = false; return; }
  const j = tab === 'sup' ? await W.lic.post('/api/chat/send', { machine: m, text, nick: W.lic.name() }) : await W.lic.post('/api/c/send', { machine: m, key: C.key, nick: W.lic.name(), text, to: tab === 'dm' ? peer.uid : 'pub' });
    if (j.error) { note.textContent = errTxt(j); if (j.error === 'no_name' && C.me) { C.me.name = ''; paint(true); const ci = b.querySelector('[data-cname]'); if (ci) ci.focus(); } } else { i.value = ''; await sync(); paint(true); } }
  catch (e) { note.textContent = errTxt(''); } finally { i.disabled = false; i.focus(); }
}
function openChat() {
  open = true; badge();
  W.openSheet(tr('الشات', 'Chat'), '<div data-chat>' + W.chips('ct', [['sup', tr('الدعم', 'Support')], ['room', tr('الروم', 'Room')], ['dm', tr('رسايل خاصة', 'Private')]], tab) + '<div class="cmsgs"></div><p class="note" data-cnote style="color:#ff5d7a;min-height:0;margin:4px 0"></p><div class="crow"><textarea class="inp" data-cin rows="1" maxlength="1000" placeholder="' + tr('اكتب رسالة…', 'Type a message…') + '"></textarea><button class="btn ghost" data-x="pic" aria-label="' + tr('صورة', 'Picture') + '" style="width:auto;padding:0 12px">📷</button><button class="btn" data-x="send" style="width:auto;padding:0 18px">' + tr('ابعت', 'Send') + '</button></div><p class="note">' + tr('تقدر تبعت كلام وصور في الروم والرسايل الخاصة.', 'You can send text and pictures in the room and private chats.') + '</p></div>', b => {
    W.setShClose(() => { open = false; clearInterval(timer); timer = setInterval(sync, 90000); badge(); });
    paint(true); sync();
    clearInterval(timer); timer = setInterval(sync, 4000);
    b.addEventListener('click', e => { const pp = e.target.closest('[data-peer]'); if (pp) { peer = { uid: pp.dataset.peer, nick: pp.dataset.nick }; tab = 'dm'; b.querySelectorAll('[data-n=ct] .chip').forEach(x => x.classList.toggle('on', x.dataset.v === 'dm')); paint(true); return; } if (e.target.closest('[data-back]')) { peer = null; paint(true); } });
    b.addEventListener('keydown', e => { if (e.target.matches('[data-cin]') && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(b); } });
    W.wire(b, async (t, n, v) => {
      if (t === 'chip' && n === 'ct') { tab = v; peer = null; paint(true); if (v === 'dm') sync(); return; }
      if (t === 'btn' && n === 'send') return send(b);
      if (t === 'btn' && n === 'pic') return sendPic(b);
      if (t === 'btn' && n === 'refresh') { await sync(); paint(false); W.toast(tr('اتحدّث ✓', 'Refreshed ✓')); return; }
      if (t === 'btn' && n === 'onl') { showOnl = !showOnl; paint(false); return; }
      if (t === 'btn' && n === 'rename') { if (C.me) C.me.name = ''; C.me && (C.me.req = ''); paint(true); return; }
      if (t === 'btn' && n === 'av') { const fs = await W.pick('#fImg'); if (!fs[0]) return; try { const im = new Image(); im.src = URL.createObjectURL(fs[0]); await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), k = Math.min(im.naturalWidth, im.naturalHeight); g.drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, 256, 256); const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
        const r = await fetch(W.lic.server().replace(/\/+$/, '') + '/api/c/avatar', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'X-Machine': W.lic.machine(), 'X-Key': C.key }, body: bl }); const j = await r.json(); if (j.error) W.toast(errTxt(j)); else { C.me.av = j.av; paint(false); W.toast(tr('الصورة اتغيرت ✓', 'Picture changed ✓')); } } catch (e) { W.toast(errTxt('')); } return; }
      if (t === 'btn' && n === 'name') { const inp = b.querySelector('[data-cname]'); const name = (inp.value || '').trim(); if (!name) return; try { const j = await W.lic.post('/api/c/profile', { machine: W.lic.machine(), key: C.key, name }); if (j.error) W.toast(errTxt(j)); else { W.toast(tr('الاسم اتبعت للموافقة', 'Name sent for approval')); await sync(); paint(false); } } catch (e) { W.toast(errTxt('')); } }
    });
  });
}
W.openChat = openChat;
// entry points: a chat button on the home screen header, and one in the editor top bar
function addBtn(where) { const host = document.querySelector(where); if (!host || host.querySelector('[data-a=chat]')) return; const btn = document.createElement('button'); btn.className = 'ib chatbtn'; btn.dataset.a = 'chat'; btn.setAttribute('aria-label', tr('الشات', 'Chat'));
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/></svg><span class="cbadge" data-chat-badge hidden></span>'; btn.addEventListener('click', e => { e.stopPropagation(); openChat(); }); host.prepend(btn); }
addBtn('#home .hbtns');
{ const u = document.getElementById('undo'); if (u && u.parentNode) { u.parentNode.classList.add('chat-host'); addBtn('.chat-host'); } }
const css = document.createElement('style');
css.textContent = '.cbadge[hidden]{display:none!important}.chatbtn{position:relative}.chatbtn svg{width:22px;height:22px}.cbadge{position:absolute;top:2px;inset-inline-end:2px;min-width:17px;height:17px;border-radius:9px;background:#ff3b5c;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;padding:0 4px}' +
  '.cmsgs{height:46vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:10px 2px;margin-top:8px;border-radius:14px;background:var(--sf2)}.cm{max-width:82%;align-self:flex-start;display:flex;flex-direction:column;padding:0 8px}.cm.me{align-self:flex-end;align-items:flex-end}' +
  '.cm b{font-size:11px;margin-bottom:2px}.cb{background:var(--sf);padding:8px 12px;border-radius:14px;font-size:14px;white-space:pre-wrap;word-break:break-word;box-shadow:0 0 0 1px var(--line)}.cm.me .cb{background:linear-gradient(135deg,#7B2FF7,#B53CF5);color:#fff;box-shadow:none}.cm.all .cb{background:#3b2a00;color:#ffd977}.cm small{font-size:10px;color:var(--mut);margin-top:2px}' +
  '.cper{display:flex;flex-direction:column;align-items:flex-start;width:calc(100% - 12px);margin:0 6px 6px;padding:9px 12px;border:0;border-radius:12px;background:var(--sf);color:var(--tx);text-align:start;box-shadow:0 0 0 1px var(--line)}.cper small{color:var(--mut);font-size:12px}.cpeer{font-weight:800;margin:8px 8px 2px}' +
  '.cav{width:28px;height:28px;border-radius:50%;object-fit:cover;flex:none;margin-inline-end:6px}.cm{flex-direction:column}.cm .cav{margin-bottom:2px}.cprof{display:flex;align-items:center;gap:8px;margin:6px;padding:8px;border-radius:12px;background:var(--sf)}.cprof>div{flex:1;min-width:0}.cprof small{display:block;color:var(--mut);font-size:11px}.cavb{width:42px;height:42px;border-radius:50%;border:0;background:var(--sf2);overflow:hidden;font-size:18px;flex:none}.cavb img{width:100%;height:100%;object-fit:cover}.conl .cper{flex-direction:row;align-items:center}' +
  '.crow{display:flex;gap:8px;align-items:flex-end}.crow .inp{flex:1;margin:0;resize:none;max-height:110px}.cpin{background:#3b2a00;color:#ffd977;border-radius:10px;padding:6px 10px;font-size:13px;margin:0 6px}.cname{padding:6px}.cfile{display:block;margin-top:4px;color:inherit;text-decoration:underline}.cimg{display:block;max-width:220px;max-height:280px;min-height:60px;border-radius:10px;margin-top:2px;background:rgba(255,255,255,.06)}';
document.head.appendChild(css);
Object.assign(W.EN, { 'الشات': 'Chat' });
setTimeout(sync, 5000); timer = setInterval(sync, 90000);
})();
