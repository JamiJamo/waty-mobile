/* Waty Mobile — layer UI: rows on the timeline, drawing, preview gestures, panels, fonts. */
(() => {
const W = window.WATY; if (!W || !W.L) return;
const L = W.L, S = W.S, $ = W.$, esc = W.esc, clamp = W.clamp;
let boxes = [];

/* ---------- drawing ---------- */
W.drawLayers = () => {
  const ctx = W.ctx, cv = W.cv, Wd = cv.width, Hd = cv.height, t = S.t; boxes = [];
  const act = S.layers.filter(l => !l.hidden && t >= l.start && t < l.start + l.dur).sort((a, b) => a.row - b.row);
  for (const l of act) { const r = L.RENDER[l.kind]; if (!r) continue; ctx.save(); try { r(ctx, l, Wd, Hd, t, boxes); } catch (e) { console.error(e); } ctx.restore(); }
  if (L.syncMedia) L.syncMedia(act);
  if (!S.exporting && S.sel && S.sel.k === 'lay') { const b = boxes.find(x => x.id === S.sel.id); if (b) drawSel(ctx, b, Wd); }
};
function drawSel(ctx, b, Wd) {
  ctx.save(); ctx.translate(b.cx, b.cy); ctx.rotate(b.rot || 0); const lw = Math.max(2, Wd / 300);
  ctx.strokeStyle = '#FFC531'; ctx.lineWidth = lw; ctx.setLineDash([lw * 4, lw * 3]); ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.setLineDash([]);
  ctx.fillStyle = '#FFC531'; ctx.beginPath(); ctx.arc(b.w / 2, b.h / 2, lw * 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1A1033'; ctx.lineWidth = lw * 1.2; ctx.beginPath(); ctx.arc(b.w / 2, b.h / 2, lw * 3.5, -.3, 4.4); ctx.stroke();
  ctx.restore();
}

/* ---------- timeline rows ---------- */
const KCLS = { text: '', t3d: 'k3d', kin: 'kkin', path: 'kpath', flag: 'kflag', car: 'kcar' };
const KLAB = { text: 'نص', t3d: '3D', kin: 'كاينتك', path: 'مسار', flag: 'علم', car: 'كاروسيل' };
W.layerRows = (pad, pps, isSel, blk) => {
    const n = Math.max(...S.layers.map(l => l.row)) + 1; let h = '';
  for (let r = 0; r < n; r++) { const rl = S.layers.filter(l => l.row === r); const allH = rl.length && rl.every(l => l.hidden); h += '<div class="row rlay" data-r="' + r + '"><button class="rh" data-rh="row" data-r="' + r + '" aria-label="' + W.T('إخفاء / إظهار') + '">' + (allH ? '🙈' : '👁') + '</button>' + rl.map(l => blk('lay', l, (l.hidden ? '🙈 ' : '') + W.T(KLAB[l.kind] || '') + ' · ' + esc(labelOf(l)), (KCLS[l.kind] || '') + (l.hidden ? ' lhid' : ''))).join('') + '</div>'; }
  h += '<div class="row rlay radd"><button class="rh" data-rh="text">T</button><span class="tag addt" data-rh="text" style="left:' + (pad + 8) + 'px">+ ' + W.T('إضافة نص') + '</span></div>';
  return h;
};
function labelOf(l) { if (l.kind === 'flag') return l.cc || ''; if (l.kind === 'car') return (l.items || []).length + ' 🖼'.replace(' 🖼', ''); return (l.text || '').replace(/\n/g, ' ').slice(0, 30); }

/* ---------- tools ---------- */
const T = W.TOOLS;
T.none.splice(1, 0, ['ltext', 'نص', 'text', 'a'], ['ltpl', 'قوالب عناوين', 'spark', 'a'], ['l3d', 'نص 3D', 'type', 'a'], ['lkin', 'كاينتك تكست', 'spark', 'a'], ['lpath', 'نص على مسار', 'wave', 'a'], ['lflag', 'أعلام', 'layers', 'a'], ['lcar', 'كاروسيل 3D', 'layers', 'a'], ['fonts', 'الخطوط', 'type']);
T.lay = [['desel', 'رجوع', 'desel', 'x'], ['ledit', 'تعديل', 'text'], ['lfont', 'الخط', 'type'], ['lstyle', 'الستايل والألوان', 'filter'], ['lanim', 'الأنيميشن', 'spark', 'a'], ['lfront', 'لقدام', 'layers'], ['lback', 'لورا', 'layers'], ['ldup', 'تكرار', 'copy'], ['lhide', 'إخفاء / إظهار', 'desel'], ['del', 'حذف', 'trash']];
W.renderTools();

/* ---------- preview gestures: tap to select, drag to move, pinch / corner handle to scale + rotate ---------- */
const cv = W.cv; cv.style.touchAction = 'none';
const ptrs = new Map(); let g = null;
const toCanvas = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; };
function hit(p) { for (let i = boxes.length - 1; i >= 0; i--) { const b = boxes[i]; const dx = p.x - b.cx, dy = p.y - b.cy, c = Math.cos(-b.rot), s = Math.sin(-b.rot); const lx = dx * c - dy * s, ly = dx * s + dy * c; if (Math.abs(lx) <= b.w / 2 + 12 && Math.abs(ly) <= b.h / 2 + 12) return b; } return null; }
function nearHandle(p, b) { const c = Math.cos(b.rot), s = Math.sin(b.rot); const hx = b.cx + (b.w / 2) * c - (b.h / 2) * s, hy = b.cy + (b.w / 2) * s + (b.h / 2) * c; return Math.hypot(p.x - hx, p.y - hy) < cv.width / 22; }
cv.addEventListener('pointerdown', e => {
  const p = toCanvas(e); ptrs.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  if (S.playing) W.pause();
  const selB = S.sel && S.sel.k === 'lay' ? boxes.find(x => x.id === S.sel.id) : null;
  if (ptrs.size === 2 && g && g.l) { const [a, b] = [...ptrs.values()]; g = { mode: 'pinch', l: g.l, d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), s0: g.l.scale, r0: g.l.rot || 0 }; return; }
  if (selB && nearHandle(p, selB)) { const l = item(selB.id); W.hist(); g = { mode: 'rs', l, cx: selB.cx, cy: selB.cy, d0: Math.hypot(p.x - selB.cx, p.y - selB.cy), a0: Math.atan2(p.y - selB.cy, p.x - selB.cx), s0: l.scale, r0: l.rot || 0 }; return; }
  const b = hit(p);
  if (b) { const l = item(b.id); W.hist(); if (!S.sel || S.sel.id !== l.id) { S.sel = { k: 'lay', id: l.id }; W.renderAll(); } g = { mode: 'move', l, p0: p, x0: l.x, y0: l.y, moved: false }; }
  else g = null;
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; const p = toCanvas(e); ptrs.set(e.pointerId, p); if (!g || !g.l) return;
  const l = g.l;
  if (g.mode === 'move' && ptrs.size === 1) { const dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (Math.abs(dx) + Math.abs(dy) > 3) g.moved = true; let nx = g.x0 + dx / cv.width, ny = g.y0 + dy / cv.height; if (Math.abs(nx - .5) < .012) nx = .5; if (Math.abs(ny - .5) < .008) ny = .5; l.x = nx; l.y = ny; }
  else if (g.mode === 'rs') { const d = Math.hypot(p.x - g.cx, p.y - g.cy), a = Math.atan2(p.y - g.cy, p.x - g.cx); l.scale = clamp(g.s0 * d / Math.max(1, g.d0), .1, 8); l.rot = snapRot(g.r0 + a - g.a0); }
  else if (g.mode === 'pinch' && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x); l.scale = clamp(g.s0 * d / Math.max(1, g.d0), .1, 8); l.rot = snapRot(g.r0 + ang - g.a0); }
  if (l.kind === 't3d') l._k = null;
  W.need();
});
function snapRot(r) { const d = r % (Math.PI / 2); return Math.abs(d) < .05 ? r - d : r; }
const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) { if (g && g.mode === 'move' && !g.moved) { const hs = W.S; } g = null; W.need(); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('dblclick', () => { if (S.sel && S.sel.k === 'lay') W.panelLay('ledit'); });
function item(id) { return S.layers.find(l => l.id === id); }

/* ---------- fonts ---------- */
const FONTS_AR = ['Cairo', 'Tajawal', 'Almarai', 'Changa', 'El Messiri', 'Lalezar', 'Reem Kufi', 'Rakkas', 'Lemonada', 'Marhey', 'Baloo Bhaijaan 2', 'Readex Pro', 'Noto Kufi Arabic', 'Alexandria', 'IBM Plex Sans Arabic', 'Mada', 'Kufam', 'Amiri', 'Aref Ruqaa', 'Noto Naskh Arabic', 'Harmattan', 'Mirza', 'Katibeh', 'Jomhuria', 'Blaka', 'Vibes', 'Qahiri', 'Ruwudu', 'Badeen Display', 'Gulzar'];
const FONTS_EN = ['Bebas Neue', 'Anton', 'Montserrat', 'Poppins', 'Oswald', 'Archivo Black', 'Bangers', 'Luckiest Guy', 'Bungee', 'Rubik Mono One', 'Russo One', 'Black Ops One', 'Righteous', 'Fredoka', 'Pacifico', 'Lobster', 'Permanent Marker', 'Abril Fatface', 'Monoton', 'Press Start 2P'];
const loaded = new Set(['Cairo']); const custom = []; // {name,src}
W.ensureFont = name => {
  if (!name || loaded.has(name)) return Promise.resolve();
  if (FONTS_AR.includes(name) || FONTS_EN.includes(name)) {
    loaded.add(name); const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + name.replace(/ /g, '+') + '&display=swap'; document.head.appendChild(l);
    return new Promise(r => { const done = () => Promise.all([document.fonts.load('400 40px "' + name + '"', 'واتي Waty'), document.fonts.load('900 40px "' + name + '"', 'واتي Waty')]).then(() => { W.need(); r(); }, r); l.onload = done; l.onerror = r; setTimeout(r, 6000); });
  }
  return Promise.resolve();
};
async function addFontFace(name, buf) { const f = new FontFace(name, buf); await f.load(); document.fonts.add(f); loaded.add(name); }
// IndexedDB for imported fonts
function idb() { return new Promise((res, rej) => { try { const r = indexedDB.open('waty', 1); r.onupgradeneeded = () => r.result.createObjectStore('fonts', { keyPath: 'name' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
async function saveFont(name, buf) { try { const db = await idb(); db.transaction('fonts', 'readwrite').objectStore('fonts').put({ name, buf }); } catch (e) {} }
async function loadSavedFonts() { try { const db = await idb(); const req = db.transaction('fonts').objectStore('fonts').getAll(); req.onsuccess = async () => { for (const f of req.result || []) { try { await addFontFace(f.name, f.buf); if (!custom.some(c => c.name === f.name)) custom.push({ name: f.name, src: 'local' }); } catch (e) {} } W.need(); }; } catch (e) {} }
async function loadSiteFonts(force) {
  const url = W.CFG.fontsUrl || 'https://mostafadiaa.com/watytool/fonts/fonts.json';
  try { const r = await fetch(url + (force ? '?t=' + Date.now() : '')); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json();
    for (const f of (j.fonts || [])) { if (!f.name || !f.url || loaded.has(f.name)) continue; try { const b = await (await fetch(f.url)).arrayBuffer(); await addFontFace(String(f.name), b); custom.push({ name: String(f.name), src: 'site' }); saveFont(String(f.name), b); } catch (e) {} }
    W.need(); return (j.fonts || []).length;
  } catch (e) { return -1; }
}
loadSavedFonts(); setTimeout(() => loadSiteFonts(), 6000);
try { document.fonts.addEventListener('loadingdone', () => { S.layers.forEach(l => { l._k = null; l._sk = null; }); W.need(); }); } catch (e) {}
S.layers.forEach(l => W.ensureFont(l.font));
W.fontPicker = (cur, onPick, forCaps) => {
  [...FONTS_AR, ...FONTS_EN].forEach(n => W.ensureFont(n));
  const row = n => '<button class="fontrow' + (n === cur ? ' on' : '') + '" data-font="' + esc(n) + '" style="font-family:\'' + esc(n) + '\',Cairo"><span>واتي Waty</span><small>' + esc(n) + '</small></button>';
  const site = custom.filter(c => c.src === 'site'), mine = custom.filter(c => c.src === 'local');
  W.openSheet(forCaps ? 'خط الكابشن' : 'الخط',
    '<button class="btn ghost" data-x="import">ضيف فونت من الموبايل (TTF / OTF)</button><div style="height:8px"></div><button class="btn ghost" data-x="site">حمّل خطوط موقعي</button>' +
    (site.length ? '<div class="lbl">خطوط موقعي</div><div class="fonts">' + site.map(c => row(c.name)).join('') + '</div>' : '') +
    (mine.length ? '<div class="lbl">خطوطي</div><div class="fonts">' + mine.map(c => row(c.name)).join('') + '</div>' : '') +
    '<div class="lbl">عربي</div><div class="fonts">' + FONTS_AR.map(row).join('') + '</div><div class="lbl">English</div><div class="fonts">' + FONTS_EN.map(row).join('') + '</div>',
    b => {
      b.addEventListener('click', async e => {
        const f = e.target.closest('[data-font]'); if (f) { b.querySelectorAll('.fontrow').forEach(x => x.classList.toggle('on', x === f)); await W.ensureFont(f.dataset.font); onPick(f.dataset.font); W.need(); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'import') { const fs = await W.pick('#fFont'); for (const file of fs) { const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, ''); try { const buf = await file.arrayBuffer(); await addFontFace(name, buf.slice(0)); await saveFont(name, buf); if (!custom.some(c => c.name === name)) custom.push({ name, src: 'local' }); onPick(name); W.toast((W.LANG === 'en' ? 'Font added: ' : 'اتضاف الخط: ') + name); } catch (err) { W.toast(W.LANG === 'en' ? 'Unsupported font file' : 'ملف الخط ده مش مدعوم'); } } W.fontPicker(cur, onPick, forCaps); }
        if (x.dataset.x === 'site') { W.toast(W.LANG === 'en' ? 'Loading…' : 'بنحمّل…'); const n = await loadSiteFonts(true); W.toast(n < 0 ? (W.LANG === 'en' ? "Couldn't reach your fonts file" : 'مقدرناش نوصل لملف الخطوط في موقعك') : (W.LANG === 'en' ? n + ' fonts' : n + ' خط')); W.fontPicker(cur, onPick, forCaps); }
      });
    });
};

/* ---------- panels ---------- */
const chipsGrid = (n, list, cur, lang) => '<div class="chips agrid" data-n="' + n + '">' + list.map(a => '<button class="chip' + (a[0] === cur ? ' on' : '') + '" data-v="' + a[0] + '">' + (W.LANG === 'en' ? a[2] : a[1]) + '</button>').join('') + '</div>';
const colorIn = (n, label, v) => '<label class="crow"><span>' + label + '</span><input type="color" data-c="' + n + '" value="' + (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#ffffff') + '"></label>';
function onColors(b, fn) { b.addEventListener('input', e => { const c = e.target.closest('[data-c]'); if (c) fn(c.dataset.c, c.value); }); }
function addLayer(l) { W.edit(() => { S.layers.push(l); S.sel = { k: 'lay', id: l.id }; }); W.ensureFont(l.font); }

W.panelLay = (name, it) => W.panel(name, it);
const prevPanel = W.panel;
W.panel = (name, it) => {
  const l = S.sel && S.sel.k === 'lay' ? item(S.sel.id) : null;
  switch (name) {
    case 'ltext': { const nl = L.newLayer('text', { text: W.LANG === 'en' ? 'Your text' : 'اكتب هنا' }); addLayer(nl); return W.panel('ledit'); }
    case 'fonts': if (l) return W.panel('lfont'); return W.fontPicker(S.set.capFont || 'Cairo', f => { S.set.capFont = f; W.need(); }, true);
    case 'ledit': { if (!l) return; if (L.EDIT[l.kind]) return L.EDIT[l.kind](l); return; }
    case 'lfont': if (!l) return; W.hist(); return W.fontPicker(l.font, f => { l.font = f; l._k = null; });
    case 'lstyle': { if (!l) return; if (L.STYLE[l.kind]) return L.STYLE[l.kind](l); return; }
    case 'lanim': { if (!l) return; W.hist(); const a = l.anim = l.anim || { in: 'pop', out: 'fade', loop: 'none', inD: .5, outD: .35 };
      let tab = 'in'; const LIST = () => tab === 'loop' ? L.LOOPS : [['none', 'بدون', 'None'], ...L.A_]; const cur = () => tab === 'in' ? a.in : tab === 'out' ? a.out : a.loop;
      const nm = x => W.LANG === 'en' ? (x[2] || x[1]) : x[1];
      const body = () => W.chips('atab', [['in', W.LANG === 'en' ? 'In' : 'دخول'], ['out', W.LANG === 'en' ? 'Out' : 'خروج'], ['loop', W.LANG === 'en' ? 'Loop' : 'حركة مستمرة']], tab) + (tab === 'in' ? W.sl('inD', 'مدة الدخول', .1, 2, .05, a.inD, v => (+v).toFixed(2) + 's') : tab === 'out' ? W.sl('outD', 'مدة الخروج', .1, 2, .05, a.outD, v => (+v).toFixed(2) + 's') : '') + '<div class="agrid">' + LIST().map(x => '<button class="ag' + (x[0] === cur() ? ' on' : '') + '" data-a="' + x[0] + '"><canvas width="180" height="110"></canvas><span>' + nm(x) + '</span></button>').join('') + '</div>';
      let run = 0;
      const anim = b => { const my = ++run; const cells = [...b.querySelectorAll('.ag')]; const vis = new Set(); const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); cells.forEach(c => io.observe(c));
        const clone = id => { const c = JSON.parse(JSON.stringify(l, (k, v) => k[0] === '_' ? undefined : v)); c.id = 'pv' + id; c.x = .5; c.y = .5; c.rot = 0; c.scale = 1; c.size = Math.min(.2, Math.max(.12, (l.size || .1) * 1.4)); c.start = 0; c.dur = 2.4; c.anim = Object.assign({}, a, { in: tab === 'in' ? id : 'none', out: tab === 'out' ? id : 'none', loop: tab === 'loop' ? id : 'none', inD: tab === 'in' ? a.inD : .1, outD: tab === 'out' ? a.outD : .1 }); return c; };
        const LS = {}; cells.forEach(c => LS[c.dataset.a] = clone(c.dataset.a)); const t0 = performance.now(); let last = 0;
        const loop = now => { if (my !== run || !b.isConnected || !document.querySelector('#sheet.on')) { io.disconnect(); return; } requestAnimationFrame(loop); if (now - last < 55) return; last = now; const T = ((now - t0) / 1000) % 2.8;
          for (const c of vis) { const g = c.firstChild.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const gr = g.createLinearGradient(0, 0, 180, 110); gr.addColorStop(0, '#3a2d63'); gr.addColorStop(1, '#14202e'); g.fillStyle = gr; g.fillRect(0, 0, 180, 110); const lay = LS[c.dataset.a]; const cy = (tab === 'in' ? a.inD : tab === 'out' ? a.outD : 2) + .9, ph = T % cy; const t = tab === 'out' ? Math.min(2.39, 2.4 - a.outD - .5 + ph) : Math.min(2.2, ph); g.save(); try { (L.RENDER[l.kind] || L.RENDER.text)(g, lay, 180, 110, t, []); } catch (e) {} g.restore(); } };
        requestAnimationFrame(loop); };
      W.openSheet('الأنيميشن', body(), b => { anim(b); W.setShClose(() => { run++; });
        b.addEventListener('click', e => { const x = e.target.closest('.ag'); if (!x) return; const v = x.dataset.a; if (tab === 'in') { a.in = v; W.seek(l.start + .01); } else if (tab === 'out') { a.out = v; W.seek(Math.max(l.start, l.start + l.dur - a.outD - .25)); } else a.loop = v; l._k = null; b.querySelectorAll('.ag').forEach(y => y.classList.toggle('on', y === x)); W.need(); });
        W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'atab') { tab = v; b.innerHTML = body(); anim(b); return; } if (t === 'range') { a[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = v.toFixed(2) + 's'; } W.need(); }); }); return; }
    case 'lhide': { if (!l) return; W.edit(() => { l.hidden = l.hidden ? 0 : 1; }); W.toast(l.hidden ? W.T('اتخفى') : W.T('ظهر')); return; }
    case 'lfront': case 'lback': { if (!l) return; W.edit(() => { const dir = name === 'lfront' ? 1 : -1; let r = l.row + dir; if (r < 0) { S.layers.forEach(x => x.row++); r = 0; } l.row = r; W.relayRows(); }); return; }
    case 'ldup': { if (!l) return; const c = JSON.parse(JSON.stringify(l, (k, v) => k[0] === '_' ? undefined : v)); c.id = W.nid(); c.start = Math.min(l.start + l.dur, Math.max(0, S.dur - .3)); c.row = L.pickRow(c.start, c.start + c.dur); W.edit(() => { S.layers.push(c); S.sel = { k: 'lay', id: c.id }; }); return; }
    default: if (L.ADD[name]) return L.ADD[name](); if (prevPanel) return prevPanel(name, it);
  }
};
L.EDIT = L.EDIT || {}; L.STYLE = L.STYLE || {}; L.ADD = L.ADD || {}; L.addLayer = addLayer; L.colorIn = colorIn; L.onColors = onColors; L.chipsGrid = chipsGrid; L.item = item;

/* ---------- text: edit + style panels ---------- */
L.EDIT.text = l => { W.hist();
  W.openSheet('النص', '<textarea id="lTx" placeholder="اكتب الكلام…">' + esc(l.text) + '</textarea>' + W.sl('size', 'الحجم', .03, .3, .005, l.size, v => Math.round(v * 1000)) + '<div class="lbl">ستايل جاهز</div><div class="chips" data-n="sty">' + L.TSTY.map(s => '<button class="chip' + (l.styleId === s[0] ? ' on' : '') + '" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div><div style="height:10px"></div><button class="btn ghost" data-x="center">في نص الشاشة</button><p class="note">حرّك النص بصباعك على الشاشة، وكبّره أو لفّه من الدايرة الصفرا أو بصباعين.</p>', b => {
    const tx = b.querySelector('#lTx'); tx.addEventListener('input', () => { l.text = tx.value; W.need(); W.renderTL(); });
    W.wire(b, (t, n, v) => { if (t === 'range') { l.size = v; const o = b.querySelector('[data-o=size]'); if (o) o.textContent = Math.round(v * 1000); } if (t === 'chip' && n === 'sty') L.applyStyle(l, v); if (t === 'btn') { l.x = .5; l.y = .5; } W.need(); });
    setTimeout(() => { tx.focus(); tx.select(); }, 250);
  }); };
L.STYLE.text = l => { W.hist();
  const body = () => L.colorIn('color', 'لون الكلام', l.color) + L.colorIn('stroke', 'لون الحدود', l.stroke) + W.sl('sw', 'سُمك الحدود', 0, .35, .01, l.sw, v => Math.round(v * 100)) + W.tog('shadow', 'ظل', !!l.shadow) + L.colorIn('glow', 'توهّج (لون)', l.glow || '#E040FB') + W.tog('glowOn', 'توهّج', !!l.glow) + W.tog('bg', 'خلفية', !!l.bg) + L.colorIn('bgc', 'لون الخلفية', l.bgc) + W.sl('bga', 'شفافية الخلفية', 0, 1, .01, l.bga ?? .7, W.pct) + L.colorIn('hlc', 'لون الإبراز (للأنيميشن)', l.hlc || '#FFB800') + W.sl('ls', 'تباعد الحروف', -.05, .4, .01, l.ls || 0, v => Math.round(v * 100)) + W.sl('lh', 'المسافة بين السطور', .8, 2, .01, l.lh || 1.2, v => (+v).toFixed(2)) + W.sl('op', 'الشفافية', .1, 1, .01, l.op ?? 1, W.pct) + W.tog('gradOn', 'تدرّج لوني', !!l.grad) + L.colorIn('g1', 'لون التدرّج 1', (l.grad || [])[0] || '#FFB800') + L.colorIn('g2', 'لون التدرّج 2', (l.grad || [])[1] || '#FF3D77');
  W.openSheet('الستايل والألوان', body(), b => {
    L.onColors(b, (n, v) => { if (n === 'glow') { if (l.glow) l.glow = v; l._glowc = v; } else if (n === 'g1' || n === 'g2') { l.grad = l.grad || ['#FFB800', '#FF3D77']; l.grad[n === 'g1' ? 0 : 1] = v; } else l[n] = v; W.need(); });
    W.wire(b, (t, n, v) => { if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = n === 'bga' || n === 'op' ? Math.round(v * 100) + '%' : n === 'lh' ? (+v).toFixed(2) : Math.round(v * 100); }
      if (t === 'tog') { if (n === 'shadow') l.shadow = v ? 1 : 0; if (n === 'bg') l.bg = v ? 1 : 0; if (n === 'glowOn') l.glow = v ? (l._glowc || '#E040FB') : ''; if (n === 'gradOn') l.grad = v ? (l.grad || ['#FFB800', '#FF3D77']) : null; }
      W.need(); });
  }); };
// opacity support for text

L.EDIT.default = L.EDIT.text;

/* ---------- EN strings ---------- */
Object.assign(W.EN, { 'نص': 'Text', 'نص 3D': '3D text', 'كاينتك تكست': 'Kinetic text', 'نص على مسار': 'Text on path', 'أعلام': 'Flags', 'كاروسيل 3D': '3D carousel', 'الخطوط': 'Fonts', 'تعديل': 'Edit', 'الخط': 'Font', 'الستايل والألوان': 'Style & colors', 'الأنيميشن': 'Animation', 'لقدام': 'Bring forward', 'لورا': 'Send back', 'دخول': 'In', 'خروج': 'Out', 'مدة الدخول': 'In duration', 'مدة الخروج': 'Out duration', 'حركة مستمرة': 'Loop', 'النص': 'Text', 'ستايل جاهز': 'Preset style', 'في نص الشاشة': 'Center on screen', 'حرّك النص بصباعك على الشاشة، وكبّره أو لفّه من الدايرة الصفرا أو بصباعين.': 'Drag the text on screen. Scale or rotate it with the yellow handle or two fingers.', 'لون الكلام': 'Text color', 'لون الحدود': 'Stroke color', 'سُمك الحدود': 'Stroke width', 'ظل': 'Shadow', 'توهّج (لون)': 'Glow color', 'توهّج': 'Glow', 'خلفية': 'Background', 'لون الخلفية': 'Background color', 'شفافية الخلفية': 'Background opacity', 'لون الإبراز (للأنيميشن)': 'Accent color (for animations)', 'تباعد الحروف': 'Letter spacing', 'المسافة بين السطور': 'Line spacing', 'الشفافية': 'Opacity', 'تدرّج لوني': 'Gradient', 'لون التدرّج 1': 'Gradient color 1', 'لون التدرّج 2': 'Gradient color 2', 'خط الكابشن': 'Caption font', 'ضيف فونت من الموبايل (TTF / OTF)': 'Add a font from your phone (TTF / OTF)', 'حمّل خطوط موقعي': 'Load my website fonts', 'خطوط موقعي': 'My website fonts', 'خطوطي': 'My fonts', 'عربي': 'Arabic', 'اكتب الكلام…': 'Type…', 'كاينتك': 'Kinetic', 'مسار': 'Path', 'علم': 'Flag', 'كاروسيل': 'Carousel' });
L.TSTY.forEach(s => {});
})();

{ const css = document.createElement('style'); css.textContent = '.agrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}.ag{padding:3px;border:2px solid transparent;border-radius:12px;background:#1a1530;color:#fff;font:700 12px Cairo,sans-serif;display:flex;flex-direction:column;align-items:center;gap:3px}.ag.on{border-color:#7B2FF7;box-shadow:0 0 0 2px #1FA2FF55}.ag canvas{width:100%;border-radius:9px;display:block}'; document.head.appendChild(css); }
