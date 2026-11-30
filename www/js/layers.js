/* Waty Mobile — overlay layers: text, 3D text, kinetic text, text on path, flags, 3D carousel.
   Each layer lives on its own timeline row, can be dragged/pinched on the preview,
   and is drawn on top of the video and captions (also in export). */
(() => {
const W = window.WATY; if (!W) return;
const S = W.S, $ = W.$, esc = W.esc, clamp = W.clamp;
const AR = /[؀-ۿ]/;
const ROW_H = 30;

/* ---------- helpers ---------- */
const eo = p => 1 - Math.pow(1 - p, 3);
const eb = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const el = p => p === 0 || p === 1 ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - .75) * (2 * Math.PI) / 3) + 1;
const bo = p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; };
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, t) => a + (b - a) * t;
function fontStr(L, px) { return (L.italic ? 'italic ' : '') + (L.weight || 900) + ' ' + Math.round(px) + 'px "' + (L.font || 'Cairo') + '", Cairo, sans-serif'; }
function rowFree(row, a, b, skip) { return !S.layers.some(l => l !== skip && l.row === row && l.start < b - 1e-3 && l.start + l.dur > a + 1e-3); }
function pickRow(a, b, skip) { let r = 0; while (!rowFree(r, a, b, skip)) r++; return r; }
W.relayRows = () => { for (const l of S.layers) if (!rowFree(l.row, l.start, l.start + l.dur, l)) l.row = pickRow(l.start, l.start + l.dur, l); };

/* ---------- 50 text animations (in / out) + 10 loops ---------- */
// each: [id, ar, en, unitStagger(0..1), fn(q, i, n, u) -> {x,y,s,sx,sy,r,a,b,kx,clip,glow,col}]
const A_ = [
 ['fade','ظهور تدريجي','Fade',.25,q=>({a:q})],
 ['pop','بوب','Pop',.35,q=>({s:eb(q),a:Math.min(1,q*3)})],
 ['rise','طلوع لفوق','Rise',.35,q=>({y:(1-eo(q))*.6,a:q})],
 ['drop','سقوط','Drop',.35,q=>({y:-(1-bo(q))*1.2,a:Math.min(1,q*4)})],
 ['slideL','سلايد من اليمين','Slide in left',.3,q=>({x:(1-eo(q))*1.2,a:q})],
 ['slideR','سلايد من الشمال','Slide in right',.3,q=>({x:-(1-eo(q))*1.2,a:q})],
 ['zoomIn','زووم إن','Zoom in',.3,q=>({s:.2+.8*eo(q),a:q})],
 ['zoomOut','زووم آوت','Zoom out',.3,q=>({s:2.4-1.4*eo(q),a:q})],
 ['blur','بلير','Blur in',.3,q=>({b:(1-q)*14,a:q})],
 ['type','آلة كاتبة','Typewriter',1,q=>({a:q>0?1:0})],
 ['spin','لف','Spin in',.3,q=>({r:-(1-eo(q))*Math.PI,s:eo(q),a:q})],
 ['flipX','قلب أفقي','Flip X',.35,q=>({sx:Math.max(.001,eo(q)),a:Math.min(1,q*2)})],
 ['flipY','قلب رأسي','Flip Y',.35,q=>({sy:Math.max(.001,eo(q)),a:Math.min(1,q*2)})],
 ['elastic','مطّاطي','Elastic',.35,q=>({s:el(q),a:Math.min(1,q*4)})],
 ['bounce','نطّة','Bounce',.35,q=>({s:bo(q),a:Math.min(1,q*4)})],
 ['wave','موجة','Wave',.5,q=>({y:Math.sin((1-q)*Math.PI*3)*.35*(1-q),a:q})],
 ['swing','أرجحة','Swing',.35,q=>({r:Math.sin((1-q)*10)*(1-q)*.6,a:Math.min(1,q*3)})],
 ['stretch','مطّ','Stretch',.3,q=>({sx:1+(1-eo(q))*1.8,sy:1-(1-eo(q))*.7,a:q})],
 ['squash','ضغط ونط','Squash',.35,q=>{const d=q<.6?q/.6:1;return{y:-(1-eo(d))*.8,sy:q<.6?1:1-Math.sin((q-.6)/.4*Math.PI)*.35,sx:q<.6?1:1+Math.sin((q-.6)/.4*Math.PI)*.25,a:Math.min(1,q*4)}}],
 ['glitch','جليتش','Glitch',.2,(q,i)=>({x:(rnd(i,Math.floor(q*14))-.5)*.5*(1-q),a:q>.08?1:0,col:q<.85})],
 ['flicker','وميض','Flicker',.4,(q,i)=>({a:q>.85||rnd(i,Math.floor(q*20))<q?1:0})],
 ['neon','نيون','Neon on',.4,(q,i)=>({a:q>.85||rnd(i,Math.floor(q*16))<q?1:.15,glow:1})],
 ['rot3d','دوران 3D','3D turn',.35,q=>({sx:Math.max(.001,Math.cos((1-eo(q))*Math.PI/2)),kx:(1-eo(q))*.5,a:q})],
 ['skew','ميلان','Skew in',.3,q=>({kx:(1-eo(q))*1.1,x:(1-eo(q))*.6,a:q})],
 ['shadowPop','بوب بظل','Shadow pop',.35,q=>({s:eb(q),a:Math.min(1,q*3),sh:1})],
 ['cascade','شلال','Cascade',.6,q=>({y:-(1-eo(q))*.7,r:(1-eo(q))*.4,a:q})],
 ['scatter','تجمّع','Scatter',.15,(q,i)=>({x:(rnd(i,1)-.5)*3*(1-eo(q)),y:(rnd(i,2)-.5)*3*(1-eo(q)),r:(rnd(i,3)-.5)*3*(1-eo(q)),a:q})],
 ['implode','انفجار عكسي','Implode',.25,q=>({s:3.2-2.2*eo(q),a:q,b:(1-q)*6})],
 ['unfold','فرد','Unfold',.35,q=>({sy:Math.max(.001,eb(q)),oy:-.5,a:Math.min(1,q*3)})],
 ['maskUp','كشف لفوق','Reveal up',.3,q=>({clip:[0,1-eo(q)],y:(1-eo(q))*.4})],
 ['maskL','كشف جانبي','Reveal side',.3,q=>({clipx:eo(q)})],
 ['highlight','هايلايت','Highlight',0,q=>({hl:eo(q)})],
 ['underline','خط تحت','Underline',0,q=>({ul:eo(q),a:Math.min(1,q*2.5)})],
 ['grad','تدرّج ألوان','Color sweep',.4,q=>({a:q,cmix:1-q})],
 ['rain','مطر حروف','Letter rain',.7,(q,i)=>({y:-(1-bo(q))*(1.5+rnd(i,4)*2),a:Math.min(1,q*5)})],
 ['jump','قفزة','Jump',.4,q=>({y:-Math.sin(q*Math.PI)*.5,s:.6+.4*q,a:Math.min(1,q*3)})],
 ['rubber','ربر','Rubber band',.35,q=>{const w=Math.sin(q*Math.PI*3)*(1-q);return{sx:1+w*.45,sy:1-w*.35,a:Math.min(1,q*4)}}],
 ['heart','نبض','Heartbeat',.35,q=>({s:1+Math.sin(q*Math.PI*2)*.35*(1-q)+(1-q)*.0,a:Math.min(1,q*4)})],
 ['cursor','كتابة بمؤشر','Type + cursor',1,q=>({a:q>0?1:0,cur:1})],
 ['box','صندوق كاشف','Box reveal',0,q=>({box:q})],
 ['split','نصين','Split',.3,q=>({half:1-eo(q)})],
 ['track','تباعد حروف','Tracking in',0,q=>({trk:(1-eo(q))*.8,a:q})],
 ['blurSlide','بلير وسلايد','Blur slide',.3,q=>({x:(1-eo(q))*.9,b:(1-q)*10,a:q})],
 ['zoomBlur','زووم بلير','Zoom blur',.3,q=>({s:1.9-.9*eo(q),b:(1-q)*10,a:q})],
 ['roll','دحرجة','Roll in',.35,q=>({r:(1-eo(q))*1.6,y:(1-eo(q))*.8,a:q})],
 ['pendulum','بندول','Pendulum',.35,q=>({r:Math.cos(q*Math.PI*4)*(1-q)*.8,oy:-.6,a:Math.min(1,q*4)})],
 ['popRot','بوب ولف','Pop rotate',.35,q=>({s:eb(q),r:(1-eo(q))*.8,a:Math.min(1,q*3)})],
 ['shine','لمعة','Shine',.3,q=>({a:q,shine:q})],
 ['glowIn','توهّج','Glow in',.35,q=>({a:q,glow:1-q+.2})],
 ['rise3d','طلوع 3D','3D rise',.4,q=>({y:(1-eo(q))*.9,sy:.4+.6*eo(q),kx:(1-eo(q))*-.3,a:q})],
];
const ANIMS = {}; A_.forEach(a => ANIMS[a[0]] = a);
const LOOPS = [['none','بدون','None'],['float','طفو','Float'],['pulse','نبض','Pulse'],['shake','اهتزاز','Shake'],['wiggle','تمايل','Wiggle'],['glowp','توهّج متكرر','Glow pulse'],['shineL','لمعة متكررة','Shine loop'],['rainbow','قوس قزح','Rainbow'],['bounceL','نط متكرر','Bounce'],['waveL','موجة متكررة','Wave loop']];

/* ---------- text style presets ---------- */
const TSTY = [
 ['classic','كلاسيك',{color:'#ffffff',stroke:'#000000',sw:.12,shadow:0,bg:0}],
 ['yellow','أصفر بوب',{color:'#FFD23F',stroke:'#000000',sw:.16,shadow:1,bg:0}],
 ['neon','نيون',{color:'#ffffff',stroke:'#E040FB',sw:.05,glow:'#E040FB',bg:0}],
 ['cyan','نيون أزرق',{color:'#E8FCFF',stroke:'#1FA2FF',sw:.05,glow:'#1FA2FF',bg:0}],
 ['boxBlack','صندوق أسود',{color:'#ffffff',sw:0,bg:1,bgc:'#000000',bga:.75}],
 ['boxWhite','صندوق أبيض',{color:'#111111',sw:0,bg:1,bgc:'#ffffff',bga:1}],
 ['boxGrad','صندوق ملوّن',{color:'#ffffff',sw:0,bg:1,bgc:'#7B2FF7',bga:1}],
 ['sunset','غروب',{grad:['#FFB800','#FF3D77'],stroke:'#2A0B3D',sw:.1}],
 ['ocean','محيط',{grad:['#00E5FF','#2979FF'],stroke:'#031B3D',sw:.1}],
 ['outline','حدود بس',{color:'rgba(0,0,0,0)',stroke:'#ffffff',sw:.07}],
 ['shadow','ظل تقيل',{color:'#ffffff',sw:0,shadow:1}],
 ['red','أحمر يوتيوب',{color:'#ffffff',sw:0,bg:1,bgc:'#FF0033',bga:1}],
 ['green','أخضر',{color:'#2EE59D',stroke:'#00190E',sw:.14}],
 ['gold','ذهبي',{grad:['#FFF3B0','#D4A017'],stroke:'#3A2600',sw:.1,shadow:1}],
 ['pastel','باستيل',{color:'#FFD6E8',stroke:'#7B2FF7',sw:.1}],
 ['tape','شريط',{color:'#000000',sw:0,bg:1,bgc:'#FFE45E',bga:1,tilt:-.05}],
];
function applyStyle(L, id) { const st = (TSTY.find(x => x[0] === id) || TSTY[0])[2]; Object.assign(L, { color: '#ffffff', stroke: '#000000', sw: 0, shadow: 0, glow: '', bg: 0, bgc: '#000000', bga: .7, grad: null, rot: L.rot || 0 }, st); if (st.tilt !== undefined) L.rot = st.tilt; L.styleId = id; }

/* ---------- layer factory ---------- */
function newLayer(kind, extra) {
  const dur = Math.min(3, Math.max(1, (S.dur || 3) - S.t)) || 3;
  const L = Object.assign({ id: W.nid(), kind, start: Math.max(0, Math.min(S.t, Math.max(0, S.dur - .5))), dur, x: .5, y: .35, scale: 1, rot: 0,
    text: '', font: 'Cairo', weight: 900, size: .1, lh: 1.2, ls: 0,
    anim: { in: 'pop', out: 'fade', loop: 'none', inD: .5, outD: .35 } }, extra || {});
  if (kind === 'text') applyStyle(L, L.styleId || 'classic');
  L.row = pickRow(L.start, L.start + L.dur);
  return L;
}

/* ---------- units (letters for Latin, words for Arabic so letters stay joined) ---------- */
function units(ctx, L, px, text) {
  const lines = String(text || ' ').split('\n');
  const out = []; const lh = px * (L.lh || 1.2);
  const spW = ctx.measureText(' ').width;
  let idx = 0; const meas = [];
  lines.forEach((ln, li) => {
    const rtl = AR.test(ln);
    const toks = rtl || L.unit === 'word' ? ln.split(/(\s+)/).filter(x => x.length) : Array.from(ln);
    const ext = (L.ls || 0) * px;
    const ws = toks.map(t => /^\s+$/.test(t) ? spW * t.length : ctx.measureText(t).width + (rtl ? 0 : ext));
    const tw = ws.reduce((a, b) => a + b, 0);
    meas.push({ toks, ws, tw, rtl, li });
  });
  const totalH = lines.length * lh;
  meas.forEach(m => {
    let x = m.rtl ? m.tw / 2 : -m.tw / 2;
    m.toks.forEach((t, k) => {
      const w = m.ws[k]; const cx = m.rtl ? x - w / 2 : x + w / 2;
      if (!/^\s+$/.test(t)) out.push({ t, cx, cy: -totalH / 2 + lh * (m.li + .5), w, i: idx++ });
      x += m.rtl ? -w : w;
    });
  });
  return { u: out, w: Math.max(1, ...meas.map(m => m.tw)), h: totalH, lh };
}

/* ---------- draw a styled run of text at (0,0) ---------- */
function paintText(ctx, L, t, px, col, alpha) {
  if (L.glow) { ctx.shadowColor = L.glow; ctx.shadowBlur = px * .45; }
  else if (L.shadow) { ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = px * .18; ctx.shadowOffsetY = px * .08; }
  if (L.sw > 0) { ctx.lineWidth = L.sw * px; ctx.strokeStyle = L.stroke; ctx.lineJoin = 'round'; ctx.strokeText(t, 0, 0); if (!L.glow) { ctx.shadowColor = 'transparent'; } }
  if (L.grad && !col) { const g = ctx.createLinearGradient(0, -px * .5, 0, px * .5); g.addColorStop(0, L.grad[0]); g.addColorStop(1, L.grad[1]); ctx.fillStyle = g; }
  else ctx.fillStyle = col || L.color;
  ctx.fillText(t, 0, 0);
  if (L.glow) { ctx.shadowBlur = 0; ctx.fillText(t, 0, 0); }
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}

const EDITING = L => { const S = W.S; return !!(S && !S.playing && !S.exporting && S.sel && S.sel.k === 'lay' && S.sel.id === L.id && document.querySelector('#sheet.on')); };
function animState(L, t) {
  const a = L.anim || {}; const lt = t - L.start; const left = L.dur - lt;
  let phase = 'hold', q = 1, id = null;
  if (EDITING(L)) return { phase, q: 1, id: null, lt };   // the layer being edited is always fully visible while paused
  if (a.in && a.in !== 'none' && lt < (a.inD || .5)) { phase = 'in'; q = lt / (a.inD || .5); id = a.in; }
  else if (a.out && a.out !== 'none' && left < (a.outD || .35)) { phase = 'out'; q = left / (a.outD || .35); id = a.out; }
  return { phase, q: clamp(q, 0, 1), id, lt };
}
function unitQ(q, i, n, st) { if (n <= 1 || !st) return q; const tot = 1 + st * (n - 1) * .35; return clamp(q * tot - i * st * .35, 0, 1); }

/* ---------- TEXT renderer ---------- */
function drawText(ctx, L, Wd, Hd, t, box) {
  const px = L.size * Wd * L.scale; ctx.font = fontStr(L, px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lay = units(ctx, L, px, L.text || (W.LANG === 'en' ? 'Your text' : 'اكتب هنا'));
  const st = animState(L, t); const A = st.id ? ANIMS[st.id] : null; const lp = (L.anim || {}).loop || 'none';
  const cx = L.x * Wd, cy = L.y * Hd;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(L.rot || 0); ctx.direction = AR.test(L.text || '') ? 'rtl' : 'ltr';
  const n = lay.u.length; const tl = st.lt;
  // whole-block effects
  let blockFx = {}; if (A) { const q0 = st.q; blockFx = A[4](q0, 0, 1, lay) || {}; }
  const op = L.op ?? 1;
  if (L.bg) { const pad = px * .28; const bw = lay.w + pad * 2, bh = lay.h + pad * .8; const bf = A ? blockFx : {}; ctx.save();
    let ba = bf.a ?? 1; if (A && (A[0] === 'type' || A[0] === 'cursor' || A[0] === 'flicker' || A[0] === 'neon' || A[0] === 'glitch')) ba = Math.min(1, st.q * 3);
    ctx.translate((bf.x || 0) * px, (bf.y || 0) * px); if (bf.r) ctx.rotate(bf.r); if (bf.kx) ctx.transform(1, 0, bf.kx, 1, 0, 0); const bs = bf.s ?? 1; ctx.scale(bs * (bf.sx ?? 1), bs * (bf.sy ?? 1));
    let wk = 1; if (bf.box !== undefined) wk = bf.box; if (bf.clipx !== undefined) wk = bf.clipx; if (bf.hl !== undefined) wk = bf.hl;
    ctx.globalAlpha = op * (L.bga ?? .7) * clamp(ba, 0, 1); ctx.fillStyle = L.bgc || '#000'; rr(ctx, -bw / 2, -bh / 2, bw * clamp(wk, 0.001, 1), bh, px * .2); ctx.fill(); ctx.restore(); }
  if (A && blockFx.hl !== undefined) { const pad = px * .2; ctx.fillStyle = L.hlc || '#7B2FF7'; rr(ctx, -lay.w / 2 - pad, -lay.h / 2, (lay.w + pad * 2) * blockFx.hl, lay.h, px * .15); ctx.fill(); }
  if (A && blockFx.box !== undefined && !L.bg) { const q = blockFx.box; const bw = lay.w + px * .3; const x0 = -bw / 2; const cover = q < .5 ? q * 2 : 1, off = q < .5 ? 0 : (q - .5) * 2; ctx.fillStyle = L.hlc || '#FFB800'; ctx.fillRect(x0 + bw * off, -lay.h / 2, bw * (cover - off), lay.h); if (q < .5) { ctx.restore(); box.push(boxOf(L, cx, cy, lay)); return; } }
  if (A && blockFx.half !== undefined && st.phase !== 'hold') {
    const h = blockFx.half * lay.h * 1.2;
    for (const part of [-1, 1]) { ctx.save(); ctx.beginPath(); ctx.rect(-lay.w, part < 0 ? -lay.h : 0, lay.w * 2, lay.h); ctx.clip(); ctx.translate(0, part * h); drawUnits(ctx, L, lay, px, null, tl, lp, null, op); ctx.restore(); }
    ctx.restore(); box.push(boxOf(L, cx, cy, lay)); return;
  }
  drawUnits(ctx, L, lay, px, A ? st : null, tl, lp, A, op);
  if (A && blockFx.ul !== undefined) { ctx.fillStyle = L.hlc || '#FFB800'; ctx.fillRect(-lay.w / 2, lay.h / 2 + px * .05, lay.w * blockFx.ul, px * .09); }
  if (A && st.id === 'cursor' && st.phase === 'in') { /* caret drawn in drawUnits */ }
  ctx.restore();
  box.push(boxOf(L, cx, cy, lay));
}
function boxOf(L, cx, cy, lay) { return { id: L.id, cx, cy, w: lay.w + 20, h: lay.h + 10, rot: L.rot || 0 }; }
function rr(ctx, x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawUnits(ctx, L, lay, px, st, tl, lp, A, op) { op = op ?? 1;
  const n = lay.u.length; let lastVisible = null;
  for (const u of lay.u) {
    let f = {};
    if (st && A) { const q = unitQ(st.q, st.phase === 'out' ? n - 1 - u.i : u.i, n, A[3]); f = A[4](q, u.i, n, u) || {}; if (st.phase === 'out' && (A[0] === 'type' || A[0] === 'cursor')) f = { a: q > .5 ? 1 : 0 }; }
    let x = u.cx + (f.x || 0) * px, y = u.cy + (f.y || 0) * px, s = (f.s ?? 1), sx = f.sx ?? 1, sy = f.sy ?? 1, r = f.r || 0, a = f.a ?? 1;
    if (f.trk) x = u.cx * (1 + f.trk);
    // loops
    const k = u.i * .55;
    if (lp === 'float') y += Math.sin(tl * 2.2 + k) * px * .08;
    else if (lp === 'pulse') s *= 1 + Math.sin(tl * 6) * .06;
    else if (lp === 'shake') { x += (rnd(u.i, Math.floor(tl * 30)) - .5) * px * .08; y += (rnd(u.i + 9, Math.floor(tl * 30)) - .5) * px * .08; }
    else if (lp === 'wiggle') r += Math.sin(tl * 7 + k) * .12;
    else if (lp === 'bounceL') y -= Math.abs(Math.sin(tl * 4 + k * .6)) * px * .18;
    else if (lp === 'waveL') y += Math.sin(tl * 5 - k) * px * .12;
    if (a <= 0.001) continue;
    ctx.save(); ctx.translate(x, y + (f.oy || 0) * px * 0); if (f.oy) { ctx.translate(0, f.oy * px); }
    ctx.rotate(r); if (f.kx) ctx.transform(1, 0, f.kx, 1, 0, 0); ctx.scale(s * sx, s * sy); if (f.oy) ctx.translate(0, -f.oy * px);
    ctx.globalAlpha = op * clamp(a, 0, 1);
    if (f.b) ctx.filter = 'blur(' + f.b.toFixed(1) + 'px)';
    if (f.clip !== undefined) { ctx.beginPath(); ctx.rect(-u.w, -px * .7 + px * 1.4 * f.clip[1], u.w * 2, px * 1.4); ctx.clip(); }
    if (f.clipx !== undefined) { ctx.beginPath(); ctx.rect(-u.w / 2 - 2, -px, (u.w + 4) * f.clipx, px * 2); ctx.clip(); }
    let col = null;
    if (f.cmix) col = mixCol(L.hlc || '#FFB800', L.color, 1 - f.cmix);
    if (lp === 'rainbow') col = 'hsl(' + ((tl * 120 + u.i * 30) % 360) + ',90%,62%)';
    const glow = f.glow || (lp === 'glowp' ? .6 + .4 * Math.sin(tl * 5) : 0);
    const L2 = glow ? Object.assign({}, L, { glow: L.glow || L.color }) : (f.sh ? Object.assign({}, L, { shadow: 1 }) : L);
    if (f.col) { ctx.globalAlpha *= .8; ctx.save(); ctx.translate(-px * .04, 0); paintText(ctx, L2, u.t, px, '#ff2b6e'); ctx.restore(); ctx.save(); ctx.translate(px * .04, 0); paintText(ctx, L2, u.t, px, '#00e5ff'); ctx.restore(); ctx.globalAlpha /= .8; }
    paintText(ctx, L2, u.t, px, col);
    const sh = f.shine !== undefined ? f.shine : (lp === 'shineL' ? (tl * .6) % 1.4 - .2 : null);
    if (sh !== null && sh !== undefined) { const gx = (sh * 2 - 1) * u.w; const g = ctx.createLinearGradient(gx - px * .6, 0, gx + px * .6, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillText(u.t, 0, 0); }
    ctx.filter = 'none'; ctx.restore();
    lastVisible = u;
  }
  if (st && A && A[0] === 'cursor' && st.phase === 'in' && lastVisible && Math.floor(tl * 3) % 2 === 0) { ctx.fillStyle = L.color; const rtl = AR.test(lastVisible.t); ctx.fillRect(lastVisible.cx + (rtl ? -lastVisible.w / 2 - px * .12 : lastVisible.w / 2 + px * .04), lastVisible.cy - px * .45, px * .07, px * .9); }
}
function mixCol(a, b, t) { const pa = hex(a), pb = hex(b); if (!pa || !pb) return b; return 'rgb(' + pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',') + ')'; }
function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

/* ---------- export to other modules ---------- */
W.L = { ANIMS, A_, LOOPS, TSTY, applyStyle, newLayer, units, paintText, animState, unitQ, fontStr, rr, eo, eb, el, bo, rnd, lerp, hex, mixCol, pickRow, ROW_H, AR, drawText, RENDER: { text: drawText } };
})();
