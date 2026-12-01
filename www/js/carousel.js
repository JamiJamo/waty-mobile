/* Waty Mobile — 3D carousel v2: 26 styles with previews, per-photo zoom / move, glow and shadow. Replaces the first carousel. */
(() => {
'use strict';
const W = window.WATY; if (!W || !W.L) return;
const L = W.L, S = W.S, esc = W.esc, clamp = W.clamp;
const en = () => W.LANG === 'en', tr = (a, e) => en() ? e : a;
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const sm = p => p * p * (3 - 2 * p);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const STY = [
  ['ring', 'حلقة', 'Ring'], ['ringStop', 'حلقة بتوقف', 'Ring with stops'], ['ringJoin', 'حلقة متصلة', 'Joined ring'], ['bracelet', 'إسورة مايلة', 'Tilted bracelet'],
  ['arc', 'قوس قدامك', 'Front arc'], ['row', 'صف ماشي', 'Moving row'], ['cover', 'كوفر فلو', 'Coverflow'], ['ball', 'كرة', 'Sphere'],
  ['spiral', 'دوامة', 'Spiral'], ['wave', 'موجة', 'Wave'], ['cyl', 'أسطوانة', 'Cylinder'], ['wheel', 'عجلة', 'Wheel'],
  ['fan', 'مروحة', 'Fan'], ['pile', 'كومة', 'Pile'], ['wall', 'حائط', 'Wall'], ['tunnel', 'نفق', 'Tunnel'],
  ['orbit', 'مدار مائل', 'Tilted orbit'], ['fall', 'شلال', 'Waterfall'], ['fan5', 'مروحة ٥ كروت', '5-card fan'], ['wallRoll', 'حائط كروت ملفوف', 'Rolled wall'],
  ['slant', 'حلقة منسابة', 'Flowing ring'], ['feat', 'عرض مميز', 'Featured'], ['two', 'حلقتين', 'Two rings'], ['wallRev', 'حائط كروت عكس بعض', 'Opposite rows'],
  ['vring', 'حلقة رأسية', 'Vertical ring'], ['stack', 'كروت فوق بعض', 'Card stack'],
];
const PAL = [['#38D7FF', '#2E6BFF'], ['#B47BFF', '#E83CC9'], ['#2EE59D', '#0FA3B1'], ['#FFC531', '#FF7A2E'], ['#FF3B5C', '#B5179E'], ['#7B2FF7', '#3A0CA3'], ['#00C2FF', '#7B2FF7'], ['#FF9A3C', '#FF3B5C']];

/* iPhone: a video that was never played has no picture yet (readyState < 2), so the card stayed empty or the carousel
   looked missing. Wake it once (muted play → pause) and keep its last good frame to draw meanwhile. */
function mediaOf(id) { const s = W.src(id); if (!s) return null; if (s.kind === 'image') return s.img ? { img: s.img, w: s.w, h: s.h } : null; const e = s.els && s.els[0]; if (!e) return null;
  if (e.readyState < 2 || !e.videoWidth) { if (!e._woke) { e._woke = 1; e.muted = true; e.playsInline = true; const p = e.play(); if (p && p.then) p.then(() => { if (!S.playing) e.pause(); W.need(); }, () => {}); } return s._poster || null; }
  if (!s._poster && !s._posterBusy) { s._posterBusy = 1; try { const c = document.createElement('canvas'), k = 320 / Math.max(e.videoWidth, e.videoHeight); c.width = Math.round(e.videoWidth * k); c.height = Math.round(e.videoHeight * k); c.getContext('2d').drawImage(e, 0, 0, c.width, c.height); s._poster = { img: c, w: c.width, h: c.height }; } catch (x) { /* ignore */ } }
  return { img: e, w: e.videoWidth, h: e.videoHeight }; }
function blockAnim(ctx, l, t, sz) {
  const st = L.animState(l, t); let a = 1;
  if (st.id && L.ANIMS[st.id]) { const f = L.ANIMS[st.id][4](st.q, 0, 1, {}) || {}; ctx.translate((f.x || 0) * sz, (f.y || 0) * sz); if (f.r) ctx.rotate(f.r); const s = f.s ?? 1; ctx.scale(s * (f.sx ?? 1), s * (f.sy ?? 1)); a = f.a ?? 1; }
  ctx.globalAlpha *= clamp(a, 0, 1);
}

/* ---------- one card ---------- */
function card(ctx, l, i, id, cw, ch, depth) {
  const m = id ? mediaOf(id) : null, rad = cw * (l.round ?? .08), adj = (l.adj && l.adj[i]) || {};
  const shape = () => L.rr(ctx, -cw / 2, -ch / 2, cw, ch, rad);
  ctx.save();
  if (l.glow) { ctx.shadowColor = l.glowC || '#B47BFF'; ctx.shadowBlur = cw * .35 * l.glow; ctx.fillStyle = '#000'; shape(); ctx.fill(); }
  else if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,' + (.35 + .3 * (l.shadowA ?? 1)) + ')'; ctx.shadowBlur = cw * .14 * (l.shadowA ?? 1); ctx.shadowOffsetY = cw * .06 * (l.shadowA ?? 1); ctx.fillStyle = '#000'; shape(); ctx.fill(); }
  ctx.restore();
  ctx.save(); shape(); ctx.clip();
  if (m) { const z = adj.zoom || 1; const r = Math.max(cw / m.w, ch / m.h) * z, dw = m.w * r, dh = m.h * r; const ox = (adj.ox || 0) * (dw - cw) / 2 + (z < 1 ? 0 : 0), oy = (adj.oy || 0) * (dh - ch) / 2; ctx.fillStyle = '#000'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.drawImage(m.img, -dw / 2 + ox, -dh / 2 + oy, dw, dh); }
  else { const p = PAL[i % PAL.length]; const g = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]); ctx.fillStyle = g; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(cw * .34) + 'px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1).padStart(2, '0'), 0, 0); }
  if (depth > 0) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(.6, depth) + ')'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); }
  ctx.restore();
  if (l.bw) { ctx.save(); ctx.strokeStyle = l.bc || '#fff'; ctx.lineWidth = cw * .025 * l.bw; shape(); ctx.stroke(); ctx.restore(); }
  if (l.reflect && m) { ctx.save(); ctx.translate(0, ch); ctx.scale(1, -1); ctx.globalAlpha *= .16; shape(); ctx.clip(); const r = Math.max(cw / m.w, ch / m.h); ctx.drawImage(m.img, -m.w * r / 2, -m.h * r / 2, m.w * r, m.h * r); ctx.restore(); }
}

/* ---------- positions: each style returns 3D placements ---------- */
function place(l, n, T, Wd, cw, ch) {
  const R = Wd * (l.radius || .42) * l.scale, sp = (l.speed ?? 30) * D2R, out = [];
  const ringAt = (i, th, o) => { o = o || {}; let x = Math.sin(th) * R * (o.r || 1), z = Math.cos(th) * R * (o.r || 1), y = o.y || 0; if (o.tx) { const a = o.tx * D2R; const y2 = y - z * Math.sin(a); z = z * Math.cos(a); y = y2; } return { i, x, y, z, ry: o.face === false ? 0 : th, rz: o.rz || 0 }; };
  const st = l.style;
  if (st === 'ring' || st === 'ringJoin' || st === 'bracelet' || st === 'orbit' || st === 'slant') {
    const rr = st === 'ringJoin' ? Math.max(.35, n * cw * 1.04 / TAU / R) : 1;
    for (let i = 0; i < n; i++) out.push(ringAt(i, i / n * TAU + T * sp, { r: rr, tx: st === 'bracelet' ? 28 : st === 'orbit' ? 40 : st === 'slant' ? 16 : (l.tilt ?? 8), rz: st === 'orbit' ? -14 * D2R : st === 'slant' ? -20 * D2R : 0 }));
  } else if (st === 'ringStop') { const per = 1.4 * 30 / Math.max(5, l.speed ?? 30), k = T / per, f = k % 1, step = Math.floor(k) + sm(clamp((f - .55) / .45, 0, 1));
    for (let i = 0; i < n; i++) out.push(ringAt(i, (i - step) / n * TAU, { tx: l.tilt ?? 8 }));
  } else if (st === 'vring') { for (let i = 0; i < n; i++) { const th = i / n * TAU + T * sp; out.push({ i, x: 0, y: Math.sin(th) * R, z: Math.cos(th) * R, rx: th, ry: 0 }); } }
  else if (st === 'two') { const h = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const top = i < h, k = top ? i : i - h, m = top ? h : n - h; out.push(ringAt(i, k / m * TAU + T * sp * (top ? 1 : -1), { y: (top ? -1 : 1) * ch * .62, r: .82, tx: 10 })); } }
  else if (st === 'cyl') { const rows = n > 6 ? 3 : 2, per = Math.ceil(n / rows); for (let i = 0; i < n; i++) { const r = Math.floor(i / per), k = i % per; out.push(ringAt(i, k / per * TAU + T * sp + r * .5, { y: (r - (rows - 1) / 2) * ch * .78, r: .9, tx: 6 })); } }
  else if (st === 'wallRoll') { const rows = 2, per = Math.ceil(n / rows); for (let i = 0; i < n; i++) { const r = Math.floor(i / per), k = i % per; out.push(ringAt(i, k / per * TAU * .55 - TAU * .27 + Math.sin(T * sp * .6) * .4, { y: (r - .5) * ch * .82, r: 1.1 })); } out.forEach(o => { o.z -= R * .9; }); }
  else if (st === 'arc') { const span = 1.1, gap = span * 2 / Math.max(1, Math.min(n, 5)); for (let i = 0; i < n; i++) { let a = ((i * gap - T * sp * .5) % (n * gap) + n * gap) % (n * gap) - n * gap / 2; out.push({ i, x: Math.sin(a) * R * 1.2, y: 0, z: -(1 - Math.cos(a)) * R * 1.2, ry: -a, hide: Math.abs(a) > 1.5 }); } }
  else if (st === 'row' || st === 'wave' || st === 'wallRev') {
    const rows = st === 'wallRev' ? 2 : 1, per = Math.ceil(n / rows), gap = cw * 1.12, total = Math.max(per, Math.ceil(Wd / gap) + 2) * gap;
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), k = i % per, dir = r % 2 ? -1 : 1; let x = ((k * gap + dir * T * (l.speed ?? 30) * Wd / 300) % total + total) % total - total / 2;
      const y = (rows > 1 ? (r - .5) * ch * 1.08 : 0) + (st === 'wave' ? Math.sin(x / Wd * TAU + T * 2) * ch * .22 : 0); out.push({ i, x, y, z: 0, ry: 0, rz: st === 'wave' ? Math.cos(x / Wd * TAU + T * 2) * .12 : 0 }); } }
  else if (st === 'fall') { const gap = ch * 1.08, total = Math.max(n, 4) * gap; for (let i = 0; i < n; i++) { const y = ((i * gap + T * (l.speed ?? 30) * Wd / 300) % total + total) % total - total / 2; out.push({ i, x: Math.sin(i * 1.7) * cw * .25, y, z: 0, ry: Math.sin(T + i) * .4 }); } }
  else if (st === 'cover') { const c = T * (l.speed ?? 30) / 45; for (let i = 0; i < n; i++) { let d = i - c; d = ((d % n) + n * 1.5) % n - n / 2; const ad = Math.abs(d); out.push({ i, x: Math.sign(d) * (Math.min(ad, 1) * .62 + Math.max(ad - 1, 0) * .3) * cw * 1.05, y: 0, z: -ad * cw * .5, ry: -clamp(d, -1, 1) * 1.05, s: ad < 1 ? 1 - ad * .2 : .8 }); } }
  else if (st === 'feat') { const per = 60 / Math.max(5, l.speed ?? 30) * 1.5, k = T / per, f = sm(clamp((k % 1 - .7) / .3, 0, 1)), c = Math.floor(k) + f; for (let i = 0; i < n; i++) { let d = ((i - c) % n + n * 1.5) % n - n / 2; const ad = Math.abs(d); out.push({ i, x: d * cw * .78, y: ad * ch * .04, z: -ad * cw * .3, ry: 0, s: ad < .5 ? 1.25 - ad * .5 : Math.max(.55, 1.05 - ad * .25), hide: ad > 2.6 }); } }
  else if (st === 'fan5') { const per = 60 / Math.max(5, l.speed ?? 30) * 1.4, c = Math.floor(T / per) + sm(clamp((T / per % 1 - .7) / .3, 0, 1)); for (let i = 0; i < n; i++) { let d = ((i - c) % n + n * 1.5) % n - n / 2; const ad = Math.abs(d); out.push({ i, x: d * cw * .55, y: ad * ch * .06, z: -ad * cw * .4, ry: d * .35, rz: d * .06, s: 1.15 - ad * .15, hide: ad > 2.4 }); } }
  else if (st === 'ball') { for (let i = 0; i < n; i++) { const ph = Math.acos(1 - 2 * (i + .5) / n), th = Math.PI * (1 + Math.sqrt(5)) * i + T * sp; const x = Math.sin(ph) * Math.sin(th) * R, y = Math.cos(ph) * R * .9, z = Math.sin(ph) * Math.cos(th) * R; out.push({ i, x, y, z, ry: Math.atan2(x, z), rx: -Math.asin(clamp(y / R, -1, 1)) * .6 }); } }
  else if (st === 'spiral') { for (let i = 0; i < n; i++) { const th = i * .9 + T * sp, rr = R * (.35 + .65 * (i + 1) / n); out.push({ i, x: Math.sin(th) * rr, y: (i / Math.max(1, n - 1) - .5) * ch * 1.4, z: Math.cos(th) * rr, ry: th, s: .7 + .3 * i / n }); } }
  else if (st === 'wheel') { for (let i = 0; i < n; i++) { const th = i / n * TAU + T * sp; out.push({ i, x: Math.sin(th) * R, y: -Math.cos(th) * R, z: 0, ry: 0, rz: th, s: .75 }); } }
  else if (st === 'fan') { const spread = .32 + .05 * Math.sin(T * 1.5); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * spread; out.push({ i, x: Math.sin(a) * R, y: -Math.cos(a) * R + R * .85, z: -Math.abs(i - (n - 1) / 2), ry: 0, rz: a }); } }
  else if (st === 'tunnel') { for (let i = 0; i < n; i++) { const q = ((i / n + T * (l.speed ?? 30) / 300) % 1), a = i * 2.4; out.push({ i, x: Math.cos(a) * R * .7, y: Math.sin(a) * R * .7, z: -Wd * 3 + q * Wd * 3.4, ry: 0, a: q < .1 ? q / .1 : q > .92 ? (1 - q) / .08 : 1 }); } }
  else if (st === 'wall') { const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), g = cw * .12, pan = Math.sin(T * (l.speed ?? 30) / 60) * cw * .25; for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols; out.push({ i, x: (c - (cols - 1) / 2) * (cw * .72 + g) + pan, y: (r - (rows - 1) / 2) * (ch * .72 + g), z: 0, ry: 0, s: .72 }); } }
  else if (st === 'pile' || st === 'stack') { const per = 60 / Math.max(5, l.speed ?? 30), k = T / per; for (let i = 0; i < n; i++) { const d = ((i - k) % n + n) % n, fly = d > n - 1 ? d - (n - 1) : 0; out.push({ i, x: (st === 'pile' ? (L.rnd(i, 3) - .5) * cw * .5 : 0) - fly * Wd * 1.1, y: d * ch * .05 - fly * ch * .2, z: -d * 10, ry: 0, rz: (L.rnd(i, 7) - .5) * (st === 'pile' ? .5 : .18) - fly * .6 }); } }
  return out;
}

L.RENDER.car = (ctx, l, Wd, Hd, t, box) => {
  const items = l.items || [], demo = !items.length && l._demo; const cx = l.x * Wd, cy = l.y * Hd, T = t - l.start;
  if (l.dim) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + l.dim + ')'; ctx.fillRect(0, 0, Wd, Hd); ctx.restore(); }
  ctx.translate(cx, cy); ctx.rotate(l.rot || 0); blockAnim(ctx, l, t, Wd * .3);
  const [ra, rb] = (l.ratio || '9:16').split(':').map(Number), cw = Wd * (l.cw || .34) * l.scale, ch = cw * rb / ra;
  const n = demo ? (l._demo || 6) : items.length;
  if (!n) { ctx.font = '800 ' + Math.round(Wd * .04) + 'px Cairo'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(tr('ضيف صور وفيديوهات', 'Add photos / videos'), 0, 0); box.push({ id: l.id, cx, cy, w: Wd * .6, h: Wd * .2, rot: 0 }); return; }
  const D = Wd * 1.7, P = place(l, n, T, Wd, cw, ch).filter(o => !o.hide);
  P.sort((a, b) => a.z - b.z).forEach(o => {
    const p = clamp(D / (D - o.z), .05, 4), cy2 = Math.cos(o.ry || 0), cx2 = Math.cos(o.rx || 0), s = (o.s || 1) * p;
    const back = cy2 < 0 || cx2 < 0, depth = o.z < 0 ? Math.min(.55, -o.z / (Wd * 2.2)) : 0;
    ctx.save(); ctx.translate(o.x * p, o.y * p); if (o.rz) ctx.rotate(o.rz); if (o.a != null) ctx.globalAlpha *= clamp(o.a, 0, 1);
    ctx.transform(s * Math.max(.06, Math.abs(cy2)), Math.sin(o.ry || 0) * .14 * s, Math.sin(o.rx || 0) * .14 * s, s * Math.max(.06, Math.abs(cx2)), 0, 0);
    try { card(ctx, l, o.i, demo ? null : items[o.i], cw, ch, depth + (back ? .25 : 0)); } catch (e) { S.lastErr = 'carousel: ' + String(e && e.message || e).slice(0, 80); } ctx.restore();
  });
  box.push({ id: l.id, cx, cy, w: Math.min(Wd, cw * 3), h: ch * 1.4, rot: l.rot || 0 });
};

/* ---------- edit ---------- */
function tiles(l, b) {
  const cells = b.querySelectorAll('.carc'); const cv = mk(200, 150), g = cv.getContext('2d');
  cells.forEach(c => { const st = c.dataset.v; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#1d1640'); gr.addColorStop(1, '#0b0820'); g.fillStyle = gr; g.fillRect(0, 0, 200, 150);
    const d = Object.assign({}, l, { style: st, items: [], _demo: st === 'wall' || st === 'wallRev' || st === 'wallRoll' || st === 'cyl' || st === 'two' ? 8 : 6, x: .5, y: .5, scale: 1, dim: 0, start: 0, dur: 9, adj: null, anim: { in: 'none', out: 'none', loop: 'none' }, cw: .26, radius: .36 });
    g.save(); try { L.RENDER.car(g, d, 200, 150, 1.2, []); } catch (e) {} g.restore(); c.querySelector('i').innerHTML = '<img src="' + cv.toDataURL('image/jpeg', .8) + '" alt="">'; });
}
function itemSheet(l, i) {
  l.adj = l.adj || []; const a = l.adj[i] = l.adj[i] || { zoom: 1, ox: 0, oy: 0 }; const s = W.src(l.items[i]);
  W.openSheet(tr('صورة ', 'Photo ') + (i + 1), '<p class="note" style="margin-top:0" data-nt>' + esc(s ? s.name : '') + '</p>' + W.sl('zoom', tr('زووم', 'Zoom'), .5, 4, .01, a.zoom, W.pct) + W.sl('ox', tr('شمال ↔ يمين', 'Left ↔ right'), -1, 1, .01, a.ox, W.pct) + W.sl('oy', tr('فوق ↕ تحت', 'Up ↕ down'), -1, 1, .01, a.oy, W.pct) +
    '<div style="height:8px"></div><button class="btn ghost" data-x="reset">' + tr('رجّع زي ما كانت', 'Reset') + '</button><div style="height:8px"></div><button class="btn" data-x="back">' + tr('رجوع للكاروسيل', 'Back to the carousel') + '</button>', b => W.wire(b, (t, n, v) => {
    if (t === 'range') { a[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = W.pct(v); W.need(); }
    if (t === 'btn' && n === 'reset') { a.zoom = 1; a.ox = 0; a.oy = 0; itemSheet(l, i); W.need(); } if (t === 'btn' && n === 'back') L.EDIT.car(l); }));
  // show the edited photo in front while editing
  W.need();
}
L.EDIT.car = l => { W.hist();
  const items = () => (l.items || []).map((id, i) => { const s = W.src(id); return '<div class="file" data-nt><b style="min-width:24px">' + (i + 1) + '</b><span>' + esc(s ? s.name : '?') + '</span><button data-it="' + i + '" aria-label="' + tr('تحكم', 'Adjust') + '">⚙︎</button><button data-up="' + i + '" aria-label="↑">↑</button><button data-rm="' + i + '" aria-label="' + tr('شيل', 'Remove') + '">✕</button></div>'; }).join('');
  const RAT = [['9:16', '9:16'], ['1:1', '1:1'], ['4:5', '4:5'], ['16:9', '16:9']];
  W.openSheet(tr('كاروسيل 3D', '3D carousel'), '<div class="files" id="ci">' + items() + '</div><p class="note">' + tr('دوس ⚙︎ جنب أي صورة عشان تعمل لها زوم وتحركها جوه الكارت.', 'Press ⚙︎ next to a photo to zoom and move it inside its card.') + '</p><button class="add" data-x="add">' + tr('ضيف صور وفيديوهات', 'Add photos / videos') + '</button>' +
    '<div class="lbl">' + tr('الستايل', 'Style') + '</div><div class="chips cargrid" data-n="cs">' + STY.map(x => '<button class="chip carc' + (x[0] === l.style ? ' on' : '') + '" data-v="' + x[0] + '"><i></i><span>' + (en() ? x[2] : x[1]) + '</span></button>').join('') + '</div>' +
    '<div class="lbl">' + tr('مقاس الكروت', 'Card shape') + '</div>' + W.chips('rt', RAT, l.ratio || '9:16') +
    W.sl('cw', tr('حجم الكروت', 'Card size'), .12, .7, .01, l.cw || .34, W.pct) + W.sl('radius', tr('اتساع', 'Spread'), .15, .9, .01, l.radius || .42, W.pct) + W.sl('speed', tr('السرعة', 'Speed'), 0, 120, 1, l.speed ?? 30, v => Math.round(v)) + W.sl('tilt', tr('الميل', 'Tilt'), -40, 40, 1, l.tilt ?? 8, v => Math.round(v) + '°') + W.sl('round', tr('الحواف', 'Corners'), 0, .5, .01, l.round ?? .08, W.pct) +
    '<div class="lbl">' + tr('جلو وشادو', 'Glow & shadow') + '</div>' + W.sl('glow', tr('جلو', 'Glow'), 0, 1.5, .05, l.glow || 0, W.pct) + L.colorIn('glowC', tr('لون الجلو', 'Glow color'), l.glowC || '#B47BFF') + W.tog('shadow', tr('شادو', 'Shadow'), !!l.shadow) + W.sl('shadowA', tr('قوة الشادو', 'Shadow strength'), .2, 2, .05, l.shadowA ?? 1, W.pct) +
    W.sl('bw', tr('إطار', 'Border'), 0, 3, .05, l.bw ?? .25, v => (+v).toFixed(2)) + L.colorIn('bc', tr('لون الإطار', 'Border color'), l.bc || '#ffffff') + W.tog('reflect', tr('انعكاس', 'Reflection'), !!l.reflect) + W.sl('dim', tr('تغميق الخلفية', 'Darken background'), 0, .9, .01, l.dim || 0, W.pct), b => {
    setTimeout(() => tiles(l, b), 30);
    b.addEventListener('click', e => {
      const it = e.target.closest('[data-it]'); if (it) return itemSheet(l, +it.dataset.it);
      const up = e.target.closest('[data-up]'); if (up) { const i = +up.dataset.up; if (i > 0) { [l.items[i - 1], l.items[i]] = [l.items[i], l.items[i - 1]]; if (l.adj) [l.adj[i - 1], l.adj[i]] = [l.adj[i], l.adj[i - 1]]; b.querySelector('#ci').innerHTML = items(); W.need(); } return; }
      const rm = e.target.closest('[data-rm]'); if (rm) { const i = +rm.dataset.rm; l.items.splice(i, 1); if (l.adj) l.adj.splice(i, 1); b.querySelector('#ci').innerHTML = items(); W.need(); W.renderTL(); } });
    L.onColors(b, (n, v) => { l[n] = v; W.need(); });
    W.wire(b, async (t, n, v) => {
      if (t === 'btn' && n === 'add') { const fs = await W.pick('#fBr'); for (const f of fs) { const s = await W.addSource(f, 'car'); if (s) (l.items = l.items || []).push(s.id); } b.querySelector('#ci').innerHTML = items(); W.need(); W.renderTL(); return; }
      if (t === 'chip' && n === 'cs') { l.style = v; b.querySelectorAll('.carc').forEach(x => x.classList.toggle('on', x.dataset.v === v)); }
      if (t === 'chip' && n === 'rt') l.ratio = v;
      if (t === 'tog') l[n] = v ? 1 : 0;
      if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = n === 'tilt' ? Math.round(v) + '°' : n === 'speed' ? Math.round(v) : n === 'bw' ? (+v).toFixed(2) : W.pct(v); }
      W.need(); });
  }); };
L.STYLE.car = L.EDIT.car;
const css = document.createElement('style');
css.textContent = '.cargrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.carc{display:flex;flex-direction:column;align-items:stretch;gap:4px;height:auto;padding:5px;border-radius:12px}.carc i{display:block;aspect-ratio:4/3;border-radius:9px;overflow:hidden;background:#120a2a}.carc i img{width:100%;height:100%;display:block}.carc span{font-size:11px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.carc.on{box-shadow:0 0 0 2px #B47BFF}';
document.head.appendChild(css);
Object.assign(W.EN, { 'كاروسيل 3D': '3D carousel' });
})();
