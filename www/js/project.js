/* Waty Mobile — projects: autosave everything you work on (edits + the media files) and reopen it later.
   Phone: media is copied into the app's own storage (iPhone: native copy, instant; Android: written in the background).
   Web: IndexedDB. The project list is on the home screen. */
(() => {
'use strict';
const W = window.WATY; if (!W || !W.more) return;
const S = W.S, M = W.more, esc = W.esc;
const en = () => W.LANG === 'en';
const tr = (a, e) => en() ? e : a;
const Cap = window.Capacitor;
const NATIVE = !!W.isNative;
const PLAT = NATIVE && Cap.getPlatform ? Cap.getPlatform() : 'web';
const NP = (p, m, o) => W.NP(p, m, o || {});
const DIR = 'DATA';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- tiny storage layer ---------- */
let idb = null;
function db() { if (idb) return idb; idb = new Promise((res, rej) => { const r = indexedDB.open('waty-proj', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('media'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); return idb; }
const idbOp = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const st = t.objectStore(store); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
async function mkdir(path) { try { await NP('Filesystem', 'mkdir', { path, directory: DIR, recursive: true }); } catch (e) { /* exists */ } }
async function putText(key, txt) {
  if (NATIVE) { await mkdir('waty/p'); await NP('Filesystem', 'writeFile', { path: 'waty/p/' + key + '.json', data: txt, directory: DIR, encoding: 'utf8' }); }
  else await idbOp('kv', 'readwrite', st => st.put(txt, key));
}
async function getText(key) {
  if (NATIVE) { const r = await NP('Filesystem', 'readFile', { path: 'waty/p/' + key + '.json', directory: DIR, encoding: 'utf8' }); return r.data; }
  return idbOp('kv', 'readonly', st => st.get(key));
}
async function delProject(pid) {
  if (NATIVE) { try { await NP('Filesystem', 'deleteFile', { path: 'waty/p/' + pid + '.json', directory: DIR }); } catch (e) {} try { await NP('Filesystem', 'rmdir', { path: 'waty/m/' + pid, directory: DIR, recursive: true }); } catch (e) {} }
  else { await idbOp('kv', 'readwrite', st => st.delete(pid)); const d = await db(); await new Promise(res => { const t = d.transaction('media', 'readwrite'); const st = t.objectStore('media'); const rq = st.openCursor(); rq.onsuccess = () => { const c = rq.result; if (!c) return; if (String(c.key).startsWith(pid + '/')) c.delete(); c.continue(); }; t.oncomplete = res; t.onerror = res; }); }
}
const LIST_KEY = 'wm_projects';
const list = () => { try { return JSON.parse(localStorage.getItem(LIST_KEY)) || []; } catch (e) { return []; } };
const saveList = l => { try { localStorage.setItem(LIST_KEY, JSON.stringify(l.slice(0, 40))); } catch (e) {} };

const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
const extOf = (name, type) => { const m = /\.([a-z0-9]{2,5})$/i.exec(name || ''); if (m) return m[1].toLowerCase(); return (type || '').includes('quicktime') ? 'mov' : (type || '').includes('mp4') ? 'mp4' : (type || '').includes('image') ? 'jpg' : (type || '').includes('audio') ? 'm4a' : 'bin'; };

/* ---------- media files ---------- */
async function storeBlob(pid, sid, name, blob, onp) {          // File / Blob -> storage, returns stored path
  if (!NATIVE) { await idbOp('media', 'readwrite', st => st.put(blob, pid + '/' + sid)); return pid + '/' + sid; }
  await mkdir('waty/m/' + pid); const path = 'waty/m/' + pid + '/' + sid + '.' + extOf(name, blob.type); const CH = 2 * 1024 * 1024;
  for (let o = 0; o < blob.size || o === 0; o += CH) { while (S.playing || S.exporting || document.visibilityState === 'hidden' && o > 0) await sleep(800); await sleep(120); const d = await b64(blob.slice(o, o + CH)); if (o === 0) await NP('Filesystem', 'writeFile', { path, data: d, directory: DIR }); else await NP('Filesystem', 'appendFile', { path, data: d, directory: DIR }); if (onp) onp(Math.min(1, (o + CH) / Math.max(1, blob.size))); if (!blob.size) break; await sleep(0); }
  return path;
}
async function storeSource(pid, s) {
  if (s.sfx) return { sfx: s.sfx };
  const f = s.file;
  if (f && f.isPath && NATIVE) {                             // iPhone picker file: native copy, no bytes through JS
    await mkdir('waty/m/' + pid); const path = 'waty/m/' + pid + '/' + s.id + '.' + extOf(f.name, f.type);
    const { uri } = await NP('Filesystem', 'getUri', { path, directory: DIR });
    await NP('FilePicker', 'copyFile', { from: f.path, to: uri, overwrite: true }); return { path };
  }
  if (f && f.size != null) return { path: await storeBlob(pid, s.id, f.name, f) };
  if (s.abuf) { const wav = wavOf(s.abuf); return { path: await storeBlob(pid, s.id, (s.name || 'audio') + '.wav', wav), wav: 1 }; }
  return null;
}
function wavOf(buf) {                                       // 16-bit WAV, keeps stereo
  const ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate, ab = new ArrayBuffer(44 + n * ch * 2), v = new DataView(ab);
  const w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const d = [buf.getChannelData(0), ch > 1 ? buf.getChannelData(1) : null]; let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const x = Math.max(-1, Math.min(1, d[c][i])); v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2; }
  return new Blob([ab], { type: 'audio/wav' });
}
async function loadMedia(info) {                             // -> File-like object
  if (!NATIVE) { const blob = await idbOp('media', 'readonly', st => st.get(info.path)); if (!blob) throw new Error('missing'); return new File([blob], info.name, { type: info.type || blob.type }); }
  const { uri } = await NP('Filesystem', 'getUri', { path: info.path, directory: DIR }); const url = Cap.convertFileSrc(uri);
  if (PLAT === 'ios' && !info.wav) return M.pathFile({ path: uri, webPath: url, name: info.name, mimeType: info.type, size: info.size });
  const wf = window.CapacitorWebFetch || fetch; const r = await wf(url); if (!r.ok && r.status !== 206) throw new Error('missing ' + r.status); const blob = await r.blob(); return new File([blob], info.name, { type: info.type || blob.type });
}

/* ---------- autosave ---------- */
let PID = null, SRCREF = null, lastSnap = '', restoring = false, saving = false, lastMeta = 0;
const stored = {};                                           // pid -> { srcId: info }
function newPid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function projectName() { const v = S.sources.find(s => s.role === 'main') || S.sources[0]; const d = new Date(); return (v ? v.name.replace(/\.[^.]+$/, '').slice(0, 28) : tr('مشروع', 'Project')) + ' · ' + d.toLocaleDateString(en() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short' }); }
function thumbURL() { try { const cv = W.cv; const c = document.createElement('canvas'); c.width = 108; c.height = Math.round(108 * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .6); } catch (e) { return ''; } }
async function saveNow(force) {
  if (restoring || saving || !S.clips.length || S.exporting) return;
  if (S.sources !== SRCREF) { SRCREF = S.sources; PID = newPid(); stored[PID] = {}; lastSnap = ''; }
  const sn = M.snap(); const st = stored[PID] || (stored[PID] = {});
  const pending = S.sources.filter(s => !st[s.id] && !s._noStore);
  if (!force && sn === lastSnap && !pending.length) return;
  saving = true;
  try {
    for (const s of pending) { try { const info = await storeSource(PID, s); if (info) st[s.id] = Object.assign({ name: s.name, type: (s.file && s.file.type) || '', size: (s.file && s.file.size) || 0 }, info); else s._noStore = 1; } catch (e) { s._noStore = 1; S.lastErr = 'save media: ' + String(e && e.message || e).slice(0, 80); } if (S.sources !== SRCREF) return; }
    const proj = { v: 1, id: PID, snap: sn, t: S.t, sources: S.sources.filter(s => st[s.id]).map(s => ({ id: s.id, kind: s.kind, role: s.role, name: s.name, words: s.words || null, wordsProv: s.wordsProv || null, media: st[s.id] })), img: W.imgStore ? W.imgStore() : null };
    await putText(PID, JSON.stringify(proj)); lastSnap = sn;
    const l = list().filter(x => x.id !== PID); const old = list().find(x => x.id === PID);
    l.unshift({ id: PID, name: (old && old.name) || projectName(), updated: Date.now(), dur: S.dur, thumb: Date.now() - lastMeta > 20000 || !old ? thumbURL() : old.thumb, n: S.clips.length }); if (!old || Date.now() - lastMeta > 20000) lastMeta = Date.now();
    saveList(l);
  } catch (e) { S.lastErr = 'save: ' + String(e && e.message || e).slice(0, 80); }
  finally { saving = false; }
}
setInterval(() => { if (document.querySelector('#editor.on') && !S.playing && !S.exporting) saveNow(); }, 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(true); });
window.addEventListener('pagehide', () => saveNow(true));

/* ---------- open a saved project ---------- */
async function openProject(pid) {
  if (restoring) return; restoring = true; W.busy(tr('بنفتح المشروع…', 'Opening the project…'));
  try {
    const proj = JSON.parse(await getText(pid)); M.initAudio(); M.resetProject(); const st = stored[pid] = {}; let miss = 0; const mains = [];
    for (const it of proj.sources) {
      try {
        let s = null;
        if (it.media && it.media.sfx) { if (W.synthSfx) { const buf = W.synthSfx(it.media.sfx); s = M.bufSource(buf, it.name, 'sfx'); s.sfx = it.media.sfx; } }
        else if (it.media && it.media.wav) { const f = await loadMedia(it.media); const buf = await new Promise((res, rej) => { f.arrayBuffer().then(ab => M.AC.decodeAudioData(ab, res, rej), rej); }); s = M.bufSource(buf, it.name, it.role); }
        else { const f = await loadMedia(Object.assign({ name: it.name }, it.media)); s = await W.addSource(f, it.role); }
        if (!s) { miss++; continue; }
        s.id = it.id; if (it.words) { s.words = it.words; s.wordsProv = it.wordsProv; } st[s.id] = it.media; if (s.kind === 'video' && it.role === 'main') mains.push(s);
      } catch (e) { miss++; S.lastErr = 'open: ' + String(e && e.message || e).slice(0, 80); }
    }
    if (proj.img && W.imgStore) W.imgStore(proj.img);
    M.restoreSnap(proj.snap); M.H.u.length = 0; M.H.r.length = 0; SRCREF = S.sources; PID = pid; lastSnap = proj.snap;
    W.proc(false); M.show('editor'); W.seek(Math.min(proj.t || 0, Math.max(0, S.dur - .05)));
    W.toast(miss ? tr('اتفتح، بس ' + miss + ' ملف مش موجود', 'Opened, but ' + miss + ' file(s) are missing') : tr('اتفتح المشروع ✓', 'Project opened ✓'));
  } catch (e) { W.proc(false); W.showErr(e, tr('فتح المشروع', 'Opening the project')); }
  finally { restoring = false; }
}

/* ---------- home: my projects ---------- */
const box = document.createElement('div'); box.className = 'projs'; box.id = 'projs';
const anchor = document.getElementById('resume'); if (anchor) anchor.after(box);
const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return tr('دلوقتي', 'now'); if (m < 60) return tr('من ' + m + ' دقيقة', m + ' min ago'); const h = Math.round(m / 60); if (h < 24) return tr('من ' + h + ' ساعة', h + ' h ago'); return new Date(ts).toLocaleDateString(en() ? 'en-GB' : 'ar-EG'); };
function renderList() {
  const l = list(); if (!l.length) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="pjh"><b>' + tr('مشاريعي', 'My projects') + '</b><small>' + tr('بتتحفظ لوحدها', 'Saved automatically') + '</small></div><div class="pjl">' + l.map(p => '<div class="pj" data-p="' + p.id + '"><div class="pjt">' + (p.thumb ? '<img src="' + p.thumb + '" alt="">' : '') + '<span>' + W.fmt(p.dur || 0) + '</span></div><div class="pjn" data-nt>' + esc(p.name) + '</div><div class="pjd">' + ago(p.updated) + '</div><button class="pjx" data-del="' + p.id + '" aria-label="' + tr('امسح', 'Delete') + '">✕</button><button class="pje" data-ren="' + p.id + '" aria-label="' + tr('غيّر الاسم', 'Rename') + '">✎</button></div>').join('') + '</div>';
}
box.addEventListener('click', e => {
  const d = e.target.closest('[data-del]'); if (d) { const id = d.dataset.del; W.openSheet(tr('تمسح المشروع؟', 'Delete the project?'), '<p class="note" style="margin-top:0">' + tr('المشروع والملفات اللي اتحفظت معاه هيتمسحوا من التطبيق. الفيديوهات الأصلية في الاستوديو مش هتتلمس.', 'The project and the copies saved with it are removed from the app. Your original videos in the gallery are not touched.') + '</p><button class="btn" data-x="yes" style="background:#ff3b5c">' + tr('امسح', 'Delete') + '</button>', b => W.wire(b, async t => { if (t !== 'btn') return; await delProject(id); saveList(list().filter(x => x.id !== id)); if (PID === id) { PID = null; SRCREF = null; } W.closeSheet(); renderList(); })); return; }
  const r = e.target.closest('[data-ren]'); if (r) { const id = r.dataset.ren; const p = list().find(x => x.id === id); if (!p) return; W.openSheet(tr('اسم المشروع', 'Project name'), '<input class="inp" data-f="n" maxlength="40" value="' + esc(p.name) + '"><div style="height:10px"></div><button class="btn" data-x="ok">' + tr('احفظ', 'Save') + '</button>', b => W.wire(b, t => { if (t !== 'btn') return; const v = b.querySelector('[data-f=n]').value.trim(); if (v) { const l = list(); const q = l.find(x => x.id === id); if (q) q.name = v; saveList(l); } W.closeSheet(); renderList(); })); return; }
  const p = e.target.closest('[data-p]'); if (p) { if (PID === p.dataset.p && S.clips.length) { M.show('editor'); return; } openProject(p.dataset.p); }
});
new MutationObserver(() => { if (document.querySelector('#home.on')) { saveNow(true); renderList(); } }).observe(document.getElementById('home'), { attributes: true, attributeFilter: ['class'] });
renderList();
const css = document.createElement('style');
css.textContent = '.projs{padding:6px 16px 0}.pjh{display:flex;align-items:baseline;justify-content:space-between;margin:6px 2px 8px}.pjh b{font-size:17px}.pjh small{color:var(--mut);font-size:12px}' +
  '.pjl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pj{position:relative;background:var(--sf);border-radius:16px;padding:6px;box-shadow:0 0 0 1px var(--line);cursor:pointer}' +
  '.pjt{position:relative;aspect-ratio:9/12;border-radius:11px;overflow:hidden;background:#000}.pjt img{width:100%;height:100%;object-fit:cover}.pjt span{position:absolute;bottom:4px;inset-inline-start:4px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:1px 6px;border-radius:6px;direction:ltr}' +
  '.pjn{font-size:12px;font-weight:700;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext}.pjd{font-size:11px;color:var(--mut)}' +
  '.pjx,.pje{position:absolute;top:8px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:12px;display:grid;place-items:center}.pjx{inset-inline-end:8px}.pje{inset-inline-start:8px}';
document.head.appendChild(css);
W.projects = { saveNow, openProject, list, renderList, get pid() { return PID; } };
})();
