/* Waty Mobile — 3D text, kinetic text, text on path, flags, 3D carousel. */
(() => {
const W = window.WATY; if (!W || !W.L) return;
const L = W.L, S = W.S, esc = W.esc, clamp = W.clamp;
const AR = L.AR, D2R = Math.PI / 180;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const en = () => W.LANG === 'en';

/* block-level animation transform shared by non-text layers */
function blockAnim(ctx, l, t, sizePx) {
  const st = L.animState(l, t); let a = 1;
  if (st.id && L.ANIMS[st.id]) { const f = L.ANIMS[st.id][4](st.q, 0, 1, {}) || {};
    ctx.translate((f.x || 0) * sizePx, (f.y || 0) * sizePx); if (f.r) ctx.rotate(f.r); if (f.kx) ctx.transform(1, 0, f.kx, 1, 0, 0);
    const s = f.s ?? 1; ctx.scale(s * (f.sx ?? 1), s * (f.sy ?? 1)); a = f.a ?? 1; if (f.b) ctx.filter = 'blur(' + f.b.toFixed(1) + 'px)'; }
  const lp = (l.anim || {}).loop; const tl = t - l.start;
  if (lp === 'float') ctx.translate(0, Math.sin(tl * 2.2) * sizePx * .08); else if (lp === 'pulse') { const k = 1 + Math.sin(tl * 6) * .05; ctx.scale(k, k); } else if (lp === 'wiggle') ctx.rotate(Math.sin(tl * 7) * .08); else if (lp === 'shake') ctx.translate((L.rnd(1, Math.floor(tl * 30)) - .5) * sizePx * .08, (L.rnd(2, Math.floor(tl * 30)) - .5) * sizePx * .08); else if (lp === 'bounceL') ctx.translate(0, -Math.abs(Math.sin(tl * 4)) * sizePx * .15);
  ctx.globalAlpha *= clamp(a, 0, 1); return a;
}

/* =====================  3D TEXT  ===================== */
const P3 = [
 ['gold','ذهبي','Gold',{face:'metal',c1:'#FFF4B8',c2:'#C88A12',stroke:'#5A3A00',sw:.03,depth:.22,ang:55,s1:'#9A6408',s2:'#3E2500',bevel:1,shadow:1}],
 ['chrome','كروم','Chrome',{face:'metal',c1:'#FFFFFF',c2:'#7B8796',stroke:'#2B3440',sw:.03,depth:.2,ang:60,s1:'#5C6672',s2:'#1C222A',bevel:1,shadow:1}],
 ['neonPink','نيون وردي','Neon pink',{face:'solid',c1:'#FFE6FA',stroke:'#FF2BD6',sw:.06,depth:.12,ang:60,s1:'#8E0A77',s2:'#2C0326',glow:'#FF2BD6'}],
 ['neonBlue','نيون أزرق','Neon blue',{face:'solid',c1:'#E6FBFF',stroke:'#14C8FF',sw:.06,depth:.12,ang:60,s1:'#055E7A',s2:'#011C26',glow:'#14C8FF'}],
 ['candy','كاندي','Candy',{face:'grad',c1:'#FF8AD8',c2:'#FF3D8B',stroke:'#FFFFFF',sw:.07,depth:.2,ang:65,s1:'#B0145C',s2:'#5A0530',bevel:1,shadow:1}],
 ['fire','نار','Fire',{face:'grad',c1:'#FFF27A',c2:'#FF3B00',stroke:'#3A0A00',sw:.04,depth:.18,ang:70,s1:'#A11B00',s2:'#2A0500',glow:'#FF6A00'}],
 ['ice','تلج','Ice',{face:'grad',c1:'#FFFFFF',c2:'#7FDBFF',stroke:'#0B4F75',sw:.04,depth:.18,ang:55,s1:'#2C8DB8',s2:'#08354D',bevel:1}],
 ['retro','ريترو 80s','Retro 80s',{face:'grad',c1:'#FFE259',c2:'#FF2E93',stroke:'#1B0033',sw:.06,depth:.24,ang:45,s1:'#00E5FF',s2:'#3B00A8',shadow:1}],
 ['comic','كوميك','Comic',{face:'solid',c1:'#FFE600',stroke:'#000000',sw:.1,depth:.18,ang:45,s1:'#E53935',s2:'#7A0D0B',shadow:1}],
 ['bubble','بابل','Bubble',{face:'grad',c1:'#9BF6FF',c2:'#4CC9F0',stroke:'#FFFFFF',sw:.09,depth:.14,ang:80,s1:'#2A79B8',s2:'#123A5C',bevel:1,shape:'bulge',amt:.25}],
 ['stone','حجر','Stone',{face:'grad',c1:'#C9C6C0',c2:'#7A756D',stroke:'#2E2B27',sw:.03,depth:.22,ang:55,s1:'#55514A',s2:'#1D1B18',shadow:1}],
 ['emerald','زمرد','Emerald',{face:'metal',c1:'#B6FFDF',c2:'#0E8F55',stroke:'#03341F',sw:.03,depth:.2,ang:55,s1:'#0A5C37',s2:'#021E12',bevel:1}],
 ['ruby','ياقوت','Ruby',{face:'metal',c1:'#FFC2CF',c2:'#C0102E',stroke:'#3C020D',sw:.03,depth:.2,ang:55,s1:'#7A0A1D',s2:'#250208',bevel:1}],
 ['sapphire','زفير','Sapphire',{face:'metal',c1:'#C9DBFF',c2:'#1E40C8',stroke:'#071643',sw:.03,depth:.2,ang:55,s1:'#14287A',s2:'#050C29',bevel:1}],
 ['roseGold','روز جولد','Rose gold',{face:'metal',c1:'#FFE3D8',c2:'#C77B6A',stroke:'#4A2219',sw:.03,depth:.2,ang:55,s1:'#8E4D40',s2:'#2E1410',bevel:1,shadow:1}],
 ['blackGold','أسود ودهبي','Black & gold',{face:'solid',c1:'#141414',stroke:'#E8B640',sw:.07,depth:.2,ang:55,s1:'#B07D10',s2:'#3E2A00',shadow:1}],
 ['pastel','باستيل','Pastel',{face:'grad',c1:'#FFF0F6',c2:'#D0BFFF',stroke:'#7048E8',sw:.05,depth:.16,ang:60,s1:'#9775FA',s2:'#5F3DC4'}],
 ['graffiti','جرافيتي','Graffiti',{face:'grad',c1:'#B6FF3B',c2:'#00D97E',stroke:'#111111',sw:.11,depth:.2,ang:35,s1:'#FF2E93',s2:'#5A0030',shape:'wave',amt:.12}],
 ['arcade','أركيد','Arcade',{face:'grad',c1:'#FFFFFF',c2:'#FFD000',stroke:'#FF3D00',sw:.06,depth:.26,ang:90,s1:'#C2185B',s2:'#38006B',shadow:1}],
 ['cartoon','كرتون','Cartoon',{face:'solid',c1:'#FFFFFF',stroke:'#1A1A1A',sw:.1,depth:.16,ang:70,s1:'#FF7A00',s2:'#A33A00',shape:'arcUp',amt:.18}],
 ['toy','بلاستيك','Plastic toy',{face:'grad',c1:'#FF6B6B',c2:'#E03131',stroke:'#FFFFFF',sw:.06,depth:.22,ang:75,s1:'#A51111',s2:'#4A0505',bevel:1,shadow:1}],
 ['ocean','محيط','Ocean',{face:'grad',c1:'#9FF5FF',c2:'#0077FF',stroke:'#002B5C',sw:.04,depth:.2,ang:60,s1:'#004C99',s2:'#00152E',shape:'wave',amt:.08}],
 ['sunset','غروب','Sunset',{face:'grad',c1:'#FFD166',c2:'#EF476F',stroke:'#2B0A3D',sw:.05,depth:.2,ang:55,s1:'#8F2D56',s2:'#2B0A3D',shadow:1}],
 ['galaxy','جالاكسي','Galaxy',{face:'grad',c1:'#C77DFF',c2:'#3A0CA3',stroke:'#F0E6FF',sw:.04,depth:.2,ang:55,s1:'#240046',s2:'#10002B',glow:'#7B2FF7'}],
 ['mint','نعناع','Mint',{face:'grad',c1:'#E6FFF4',c2:'#38D9A9',stroke:'#087F5B',sw:.05,depth:.16,ang:60,s1:'#0CA678',s2:'#064E3B'}],
 ['lava','حمم','Lava',{face:'grad',c1:'#FFB703',c2:'#D00000',stroke:'#14000A',sw:.05,depth:.24,ang:65,s1:'#370617',s2:'#03071E',glow:'#E85D04'}],
 ['steel','ستيل','Steel',{face:'metal',c1:'#E9EEF2',c2:'#5B6B7A',stroke:'#0E1720',sw:.035,depth:.24,ang:50,s1:'#34414E',s2:'#0E1720',bevel:1,shadow:1}],
 ['poster','بوستر قديم','Vintage poster',{face:'solid',c1:'#F2E3C6',stroke:'#3B2A1A',sw:.06,depth:.18,ang:45,s1:'#B5483B',s2:'#5C1F17'}],
 ['youtube','أحمر جريء','Bold red',{face:'solid',c1:'#FFFFFF',stroke:'#FF0033',sw:.1,depth:.16,ang:60,s1:'#B30024',s2:'#40000D',shadow:1,shape:'rise',amt:.12}],
 ['glass','زجاج','Glass',{face:'grad',c1:'rgba(255,255,255,.85)',c2:'rgba(160,220,255,.45)',stroke:'#FFFFFF',sw:.03,depth:.12,ang:60,s1:'rgba(120,180,230,.55)',s2:'rgba(30,60,90,.5)',bevel:1,glow:'#9BD7FF'}],
];
const SHAPES = [['none','مستقيم','Straight'],['arcUp','قوس لفوق','Arc up'],['arcDown','قوس لتحت','Arc down'],['wave','موجة','Wave'],['bulge','انتفاخ','Bulge'],['rise','طالع','Rise'],['flag','علم','Flag']];
function new3D() { const p = P3[0][3]; return L.newLayer('t3d', Object.assign({ text: en() ? '3D TEXT' : 'واتي', preset: 'gold', size: .16, y: .4, rotY: 0, tilt: 0, amt: .15, shape: 'none', reflect: 0, anim: { in: 'zoomIn', out: 'fade', loop: 'float', inD: .6, outD: .35 } }, JSON.parse(JSON.stringify(p)))); }
function apply3D(l, id) { const p = (P3.find(x => x[0] === id) || P3[0])[3]; Object.assign(l, { face: 'solid', c2: '', stroke: '#000000', sw: 0, depth: .18, ang: 55, s1: '#444', s2: '#111', bevel: 0, shadow: 0, glow: '', shape: 'none', amt: .15 }, JSON.parse(JSON.stringify(p))); l.preset = id; l._k = null; }
function faceFill(g, l, h) { if (l.face === 'solid') return l.c1; const gr = g.createLinearGradient(0, 0, 0, h); if (l.face === 'metal') { gr.addColorStop(0, l.c1); gr.addColorStop(.45, l.c2); gr.addColorStop(.5, l.c1); gr.addColorStop(1, l.c2); } else { gr.addColorStop(0, l.c1); gr.addColorStop(1, l.c2 || l.c1); } return gr; }
function warp(src, shape, amt) {
  if (!shape || shape === 'none') return src; const w = src.width, h = src.height, A = h * amt * 1.6; const out = mk(w, h + A * 2 + 4); const g = out.getContext('2d');
  for (let x = 0; x < w; x += 2) { const u = x / w; let dy = 0, sy = 1;
    if (shape === 'arcUp') dy = -Math.sin(u * Math.PI) * A; else if (shape === 'arcDown') dy = Math.sin(u * Math.PI) * A; else if (shape === 'wave' || shape === 'flag') dy = Math.sin(u * Math.PI * 2 + (shape === 'flag' ? u * 2 : 0)) * A * .6; else if (shape === 'bulge') sy = 1 + Math.sin(u * Math.PI) * amt * 1.4; else if (shape === 'rise') { sy = 1 + u * amt * 1.6; }
    const dh = h * sy; g.drawImage(src, x, 0, 2, h, x, A + 2 + dy + (h - dh) / 2 * (shape === 'rise' ? 2 : 1), 2.4, dh); }
  return out;
}
function render3D(l, px) {
  const key = [l.text, l.font, l.weight, Math.round(px), l.face, l.c1, l.c2, l.stroke, l.sw, l.depth, l.ang, l.s1, l.s2, l.bevel, l.shape, l.amt].join('|'); if (l._k === key && l._c) return l._c;
  const m = mk(4, 4).getContext('2d'); m.font = L.fontStr(l, px); const lines = String(l.text || ' ').split('\n'); const lh = px * 1.15;
  const tw = Math.max(...lines.map(s => m.measureText(s).width)) + px * (l.sw * 2 + .2), th = lh * lines.length + px * (l.sw * 2 + .3);
  const face = mk(tw, th), fg = face.getContext('2d'); fg.font = L.fontStr(l, px); fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.lineJoin = 'round';
  lines.forEach((s, i) => { fg.direction = AR.test(s) ? 'rtl' : 'ltr'; const y = th / 2 + (i - (lines.length - 1) / 2) * lh; if (l.sw > 0) { fg.lineWidth = l.sw * px * 2; fg.strokeStyle = l.stroke; fg.strokeText(s, tw / 2, y); } fg.fillStyle = faceFill(fg, l, th); fg.fillText(s, tw / 2, y); });
  if (l.bevel) { fg.globalCompositeOperation = 'source-atop'; const gl = fg.createLinearGradient(0, 0, 0, th); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(.42, 'rgba(255,255,255,.08)'); gl.addColorStop(.5, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,.18)'); fg.fillStyle = gl; fg.fillRect(0, 0, tw, th); fg.globalCompositeOperation = 'source-over'; }
  const wf = warp(face, l.shape, l.amt || .15);
  const dpx = Math.round(l.depth * px), ax = Math.cos(l.ang * D2R), ay = Math.sin(l.ang * D2R);
  const side = mk(wf.width, wf.height), sg = side.getContext('2d'); sg.drawImage(wf, 0, 0); sg.globalCompositeOperation = 'source-in'; const sgr = sg.createLinearGradient(0, 0, 0, wf.height); sgr.addColorStop(0, l.s1); sgr.addColorStop(1, l.s2); sg.fillStyle = sgr; sg.fillRect(0, 0, side.width, side.height);
  const far = mk(wf.width, wf.height), fa = far.getContext('2d'); fa.drawImage(side, 0, 0); fa.globalCompositeOperation = 'source-atop'; fa.fillStyle = 'rgba(0,0,0,.45)'; fa.fillRect(0, 0, far.width, far.height);
  const out = mk(wf.width + Math.abs(ax) * dpx + 4, wf.height + Math.abs(ay) * dpx + 4), og = out.getContext('2d'); const ox = ax < 0 ? -ax * dpx : 0, oy = ay < 0 ? -ay * dpx : 0;
  for (let i = dpx; i >= 1; i--) og.drawImage(i > dpx * .55 ? far : side, ox + ax * i, oy + ay * i);
  og.drawImage(wf, ox, oy);
  l._k = key; l._c = out; l._o = [ox + wf.width / 2, oy + wf.height / 2]; return out;
}
L.RENDER.t3d = (ctx, l, Wd, Hd, t, box) => {
  const sc = Math.round(l.scale * 10) / 10 || .1, px = l.size * Wd * sc; const img = render3D(l, px); const o = l._o;
  const cx = l.x * Wd, cy = l.y * Hd; ctx.translate(cx, cy); ctx.rotate(l.rot || 0); const k = l.scale / sc; ctx.scale(k, k);
  const tl = t - l.start; let ry = (l.rotY || 0) * D2R; if ((l.anim || {}).loop === 'spin3d') ry += tl * 1.4;
  blockAnim(ctx, l, t, px);
  ctx.transform(Math.cos(ry), Math.sin(ry) * .18, l.tilt || 0, 1, 0, 0);
  if (l.glow) { ctx.shadowColor = l.glow; ctx.shadowBlur = px * .35; } else if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = px * .25; ctx.shadowOffsetY = px * .12; }
  ctx.drawImage(img, -o[0], -o[1]); ctx.shadowColor = 'transparent';
  if (l.reflect) { ctx.save(); ctx.globalAlpha *= .22; ctx.scale(1, -1); ctx.drawImage(img, -o[0], -o[1] - (img.height - o[1]) * 2); ctx.restore(); }
  box.push({ id: l.id, cx, cy, w: img.width * k, h: img.height * k, rot: l.rot || 0 });
};
L.EDIT.t3d = l => { W.hist();
  W.openSheet('نص 3D', '<textarea id="lTx">' + esc(l.text) + '</textarea>' + W.sl('size', 'الحجم', .05, .4, .005, l.size, v => Math.round(v * 1000)) + '<div class="lbl">الشكل (30)</div><div class="chips agrid" data-n="p3">' + P3.map(p => '<button class="chip p3' + (l.preset === p[0] ? ' on' : '') + '" data-v="' + p[0] + '" style="--a:' + p[3].c1 + ';--b:' + (p[3].c2 || p[3].c1) + ';--s:' + p[3].s1 + '">' + (en() ? p[2] : p[1]) + '</button>').join('') + '</div><div class="lbl">انحناء الكلام</div>' + L.chipsGrid('shape', SHAPES, l.shape) + W.sl('amt', 'قوة الانحناء', 0, .5, .01, l.amt || .15, v => Math.round(v * 100)), b => {
    const tx = b.querySelector('#lTx'); tx.addEventListener('input', () => { l.text = tx.value; W.need(); W.renderTL(); });
    W.wire(b, (t, n, v) => { if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = Math.round(v * (n === 'size' ? 1000 : 100)); } if (t === 'chip' && n === 'p3') apply3D(l, v); if (t === 'chip' && n === 'shape') l.shape = v; l._k = null; W.need(); });
  }); };
L.STYLE.t3d = l => { W.hist();
  W.openSheet('تحكم الـ 3D', L.colorIn('c1', 'لون الوش', l.c1) + L.colorIn('c2', 'لون الوش 2 (تدرّج)', l.c2 || l.c1) + '<div class="chips" data-n="face">' + [['solid', 'لون واحد'], ['grad', 'تدرّج'], ['metal', 'معدني']].map(x => '<button class="chip' + (l.face === x[0] ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' + L.colorIn('stroke', 'لون الحدود', l.stroke) + W.sl('sw', 'سُمك الحدود', 0, .15, .005, l.sw, v => Math.round(v * 100)) + L.colorIn('s1', 'لون الجنب', l.s1) + L.colorIn('s2', 'لون الجنب 2', l.s2) + W.sl('depth', 'العمق', 0, .5, .01, l.depth, v => Math.round(v * 100)) + W.sl('ang', 'اتجاه العمق', 0, 359, 1, l.ang, v => Math.round(v) + '°') + W.sl('rotY', 'لف حوالين نفسه', -70, 70, 1, l.rotY || 0, v => Math.round(v) + '°') + W.sl('tilt', 'ميلان', -.6, .6, .01, l.tilt || 0, v => Math.round(v * 100)) + W.tog('bevel', 'لمعة (Bevel)', !!l.bevel) + W.tog('shadow', 'ظل', !!l.shadow) + W.tog('glowOn', 'توهّج', !!l.glow) + L.colorIn('glow', 'لون التوهّج', l.glow || '#FFB800') + W.tog('reflect', 'انعكاس', !!l.reflect) + W.tog('spin', 'لف مستمر 3D', (l.anim || {}).loop === 'spin3d'), b => {
    L.onColors(b, (n, v) => { if (n === 'glow') { l._gc = v; if (l.glow) l.glow = v; } else l[n] = v; l._k = null; W.need(); });
    W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'face') l.face = v; if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = n === 'ang' || n === 'rotY' ? Math.round(v) + '°' : Math.round(v * 100); }
      if (t === 'tog') { if (n === 'glowOn') l.glow = v ? (l._gc || '#FFB800') : ''; else if (n === 'spin') l.anim.loop = v ? 'spin3d' : 'none'; else l[n] = v ? 1 : 0; } l._k = null; W.need(); });
  }); };
L.ADD.l3d = () => { const l = new3D(); L.addLayer(l); W.panel('ledit'); };

/* =====================  KINETIC TEXT  ===================== */
const KST = [['stack','ستاك (بوستر)','Stack poster'],['punch','بانش كلمة كلمة','Word punch'],['flip','قلب الكلمات','Word flip'],['slide','سلايد وبناء سطر','Slide build'],['type','كتابة كبيرة','Big type'],['zoom','زووم نفق','Zoom tunnel'],['bounce','نط الكلمات','Bouncy words'],['highlight','هايلايت','Highlighter']];
function kinWords(l) {
  const raw = String(l.text || '').trim().split(/\s+/).filter(Boolean); const words = raw.map(w => ({ w: w.replace(/^\*|\*$/g, ''), acc: /^\*.*\*$/.test(w) }));
  let times = null;
  if (l.sync === 'speech') { const ws = []; for (const k of S.caps) { if (k.hidden || !k.text.trim()) continue; const tx = k.text.trim().split(/\s+/); const tm = W.wordTimes(k, tx.length); tx.forEach((w, i) => { if (tm[i][0] >= l.start - .05 && tm[i][0] < l.start + l.dur) ws.push({ w, t: tm[i][0] }); }); } if (ws.length) { words.length = 0; ws.forEach(x => words.push({ w: x.w, acc: false, t: x.t })); times = 1; } }
  if (!times) { const span = l.dur * .82, step = span / Math.max(1, words.length); words.forEach((x, i) => x.t = l.start + .05 + i * step); }
  words.forEach((x, i) => { if (l.accEvery && !x.acc && (i + 1) % l.accEvery === 0) x.acc = true; });
  return words;
}
L.RENDER.kin = (ctx, l, Wd, Hd, t, box) => {
  const words = kinWords(l); if (!words.length) return; const cx = l.x * Wd, cy = l.y * Hd; const maxW = Wd * .86 * l.scale; const base = l.size * Wd * l.scale;
  ctx.translate(cx, cy); ctx.rotate(l.rot || 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.direction = AR.test(l.text || '') ? 'rtl' : 'ltr';
  const outA = clamp((l.start + l.dur - t) / .3, 0, 1); ctx.globalAlpha *= outA;
  const vis = words.filter(x => x.t <= t); const cur = vis.length - 1; const fx = q => L.eb(clamp(q, 0, 1));
  const paint = (w, px, acc) => { const sty = { color: acc ? l.c2 : l.c1, stroke: l.stroke || '#000', sw: l.sw ?? .08, shadow: 1, glow: '' }; ctx.font = L.fontStr(l, px); if (l.box && acc) { const tw = ctx.measureText(w).width; ctx.fillStyle = l.c3 || '#7B2FF7'; L.rr(ctx, -tw / 2 - px * .18, -px * .62, tw + px * .36, px * 1.24, px * .16); ctx.fill(); sty.color = '#fff'; } L.paintText(ctx, sty, w, px, null); };
  let bw = Wd * .8, bh = base * 2;
  if (l.style === 'stack' || l.style === 'slide' || l.style === 'type' || l.style === 'highlight') {
    const lines = []; let lnW = []; for (const x of words) { lnW.push(x); const chars = lnW.map(z => z.w).join(' ').length; if (lnW.length >= (l.per || 2) || chars > 12) { lines.push(lnW); lnW = []; } } if (lnW.length) lines.push(lnW);
    const sizes = lines.map(ln => { ctx.font = L.fontStr(l, 100); const w = ctx.measureText(ln.map(z => z.w).join(' ')).width; return Math.min(base * 1.9, 100 * maxW / Math.max(1, w)); });
    let y = 0; const ys = sizes.map(s => { const yy = y + s * .55; y += s * 1.05; return yy; }); const totalH = y;
    const shown = lines.filter(ln => ln[0].t <= t); const lastIdx = shown.length - 1; if (lastIdx < 0) return;
    const camTarget = Math.max(0, ys[lastIdx] + sizes[lastIdx] * .5 - Hd * .38 * l.scale);
    ctx.translate(0, -Math.min(totalH, Hd) * .0 - camTarget - ys[0] + sizes[0] * .5 - Math.min(totalH, Hd * .5) * .4);
    shown.forEach((ln, li) => { const px = sizes[li]; ctx.font = L.fontStr(l, px); const full = ln.map(z => z.w).join(' '); const rtl = AR.test(full); const spW = ctx.measureText(' ').width; const wsW = ln.map(z => ctx.measureText(z.w).width); const tot = wsW.reduce((a, b) => a + b, 0) + spW * (ln.length - 1); let xx = rtl ? tot / 2 : -tot / 2;
      ln.forEach((z, k) => { const w = wsW[k]; const c = rtl ? xx - w / 2 : xx + w / 2; xx += (rtl ? -1 : 1) * (w + spW); if (z.t > t) return; const q = (t - z.t) / .28; ctx.save();
        if (l.style === 'slide') { const d = (1 - L.eo(clamp(q, 0, 1))) * Wd * (k % 2 ? 1 : -1) * .6; ctx.translate(c + d, ys[li]); }
        else if (l.style === 'type') { ctx.translate(c, ys[li]); if (q < .15) { ctx.restore(); return; } }
        else { ctx.translate(c, ys[li]); const s = fx(q); ctx.scale(s, s); }
        if (l.style === 'highlight' && z.t <= t) { const hq = clamp((t - z.t) / .3, 0, 1); ctx.fillStyle = l.c3 || '#FFE45E'; ctx.globalAlpha *= .9; ctx.fillRect(-w / 2 - px * .06, -px * .1, (w + px * .12) * hq, px * .5); ctx.globalAlpha /= .9; }
        paint(z.w, px, z.acc || (l.style === 'highlight' ? false : k === ln.length - 1 && li === lastIdx && l.accLast)); ctx.restore(); }); });
    bw = maxW; bh = Math.min(totalH, Hd * .8);
  } else {
    if (cur < 0) return; const z = words[cur]; const q = (t - z.t) / .25; ctx.font = L.fontStr(l, 100); const fit = Math.min(base * 2.4, 100 * maxW / Math.max(1, ctx.measureText(z.w).width)); const px = fit;
    ctx.save();
    if (l.style === 'punch') { const s = 1 + (1 - L.eo(clamp(q, 0, 1))) * .6; ctx.rotate((cur % 2 ? 1 : -1) * .05); ctx.scale(s, s); }
    else if (l.style === 'flip') { const s = Math.max(.01, L.eo(clamp(q, 0, 1))); ctx.scale(1, s); }
    else if (l.style === 'zoom') { const life = (t - z.t) / Math.max(.2, ((words[cur + 1] || {}).t || l.start + l.dur) - z.t); const s = .3 + life * 1.2; ctx.scale(s, s); ctx.globalAlpha *= clamp(1 - (life - .8) * 5, 0, 1) * clamp(life * 8, 0, 1); }
    else if (l.style === 'bounce') { const yy = -Math.abs(Math.sin(clamp(q, 0, 1) * Math.PI * 2)) * px * .3 * (1 - clamp(q, 0, 1)); ctx.translate(0, yy); }
    paint(z.w, px, z.acc || cur % 3 === 2); ctx.restore(); bw = maxW; bh = px * 1.3;
  }
  box.push({ id: l.id, cx, cy, w: bw, h: bh, rot: l.rot || 0 });
};
L.EDIT.kin = l => { W.hist();
  W.openSheet('كاينتك تكست', '<textarea id="lTx" placeholder="اكتب الجملة… وحط *نجمة* حوالين الكلمة المهمة">' + esc(l.text) + '</textarea><p class="note">حط الكلمة بين نجمتين *كده* عشان تتلوّن.</p><div class="lbl">الستايل</div>' + L.chipsGrid('ks', KST, l.style) + '<div class="lbl">التوقيت</div><div class="chips" data-n="sync"><button class="chip' + (l.sync !== 'speech' ? ' on' : '') + '" data-v="even">متوزّع بالتساوي</button><button class="chip' + (l.sync === 'speech' ? ' on' : '') + '" data-v="speech">مع الكلام (من الكابشن)</button></div>' + W.sl('size', 'الحجم', .04, .25, .005, l.size, v => Math.round(v * 1000)) + W.sl('per', 'كلمات في السطر', 1, 4, 1, l.per || 2, v => Math.round(v)) + L.colorIn('c1', 'اللون الأساسي', l.c1) + L.colorIn('c2', 'لون الكلمات المهمة', l.c2) + L.colorIn('c3', 'لون الصندوق / الهايلايت', l.c3 || '#7B2FF7') + W.tog('box', 'صندوق ورا الكلمات المهمة', !!l.box), b => {
    const tx = b.querySelector('#lTx'); tx.addEventListener('input', () => { l.text = tx.value; W.need(); W.renderTL(); });
    L.onColors(b, (n, v) => { l[n] = v; W.need(); });
    W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'ks') { l.style = v; W.seek(l.start + .01); W.play(); } if (t === 'chip' && n === 'sync') l.sync = v; if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = n === 'per' ? Math.round(v) : Math.round(v * 1000); } if (t === 'tog') l.box = v ? 1 : 0; W.need(); });
  }); };
L.STYLE.kin = L.EDIT.kin;
L.ADD.lkin = () => { const l = L.newLayer('kin', { text: en() ? 'Make your *videos* stand out *today*' : 'اعمل *فيديوهات* تخطف *العين* من النهارده', style: 'stack', size: .1, y: .42, c1: '#FFFFFF', c2: '#FFC531', c3: '#7B2FF7', per: 2, sync: 'even', anim: { in: 'none', out: 'none', loop: 'none', inD: .3, outD: .3 } }); l.dur = Math.max(3, Math.min(6, (S.dur || 6) - l.start)); l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l); W.panel('ledit'); };

/* =====================  TEXT ON PATH  ===================== */
const PATHS = [['arc','قوس','Arc'],['circle','دايرة','Circle'],['wave','موجة','Wave'],['scurve','حرف S','S-curve'],['spiral','حلزون','Spiral'],['line','مايل','Diagonal'],['smile','ابتسامة','Smile'],['custom','مرسوم بإيدك','Hand-drawn']];
function pathPts(l, Wd) {
  const R = Wd * .32 * l.scale, n = 160, pts = [];
  if (l.path === 'custom' && l.pts && l.pts.length > 1) return l.pts.map(p => [p[0] * Wd * l.scale, p[1] * Wd * l.scale]);
  for (let i = 0; i <= n; i++) { const u = i / n; let x, y;
    switch (l.path) {
      case 'circle': { const a = -Math.PI / 2 + u * Math.PI * 2; x = Math.cos(a) * R * .8; y = Math.sin(a) * R * .8; break; }
      case 'wave': x = (u - .5) * R * 2.6; y = Math.sin(u * Math.PI * 3) * R * .18; break;
      case 'scurve': x = (u - .5) * R * 2.4; y = Math.sin((u - .5) * Math.PI * 2) * R * .35; break;
      case 'spiral': { const a = u * Math.PI * 3.2 + Math.PI; const r = R * (.2 + u * .85); x = Math.cos(a) * r; y = Math.sin(a) * r; break; }
      case 'line': x = (u - .5) * R * 2.4; y = -(u - .5) * R * 1.2; break;
      case 'smile': { const a = Math.PI * (1 - u); x = Math.cos(a) * R; y = Math.sin(a) * R * .55; break; }
      default: { const a = Math.PI + u * Math.PI; x = Math.cos(a) * R; y = Math.sin(a) * R * .75 + R * .3; }
    } pts.push([x, y]); }
  return pts;
}
function strip(l, px) { const key = [l.text, l.font, Math.round(px), l.color, l.stroke, l.sw, l.glow].join('|'); if (l._sk === key) return l._s; const m = mk(4, 4).getContext('2d'); m.font = L.fontStr(l, px); const tw = m.measureText(l.text || ' ').width + px * .4, th = px * 1.6; const c = mk(tw, th), g = c.getContext('2d'); g.font = L.fontStr(l, px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = AR.test(l.text || '') ? 'rtl' : 'ltr'; g.translate(tw / 2, th / 2); L.paintText(g, l, l.text || ' ', px, null); l._sk = key; l._s = c; return c; }
L.RENDER.path = (ctx, l, Wd, Hd, t, box) => {
  const px = l.size * Wd * l.scale, img = strip(l, px), pts = pathPts(l, Wd); const cx = l.x * Wd, cy = l.y * Hd;
  const seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const total = seg[seg.length - 1] || 1;
  const at = s => { s = l.path === 'circle' ? ((s % total) + total) % total : clamp(s, 0, total); let i = 1; while (i < seg.length - 1 && seg[i] < s) i++; const f = (s - seg[i - 1]) / Math.max(1e-6, seg[i] - seg[i - 1]); const a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  ctx.translate(cx, cy); ctx.rotate(l.rot || 0); ctx.globalAlpha *= l.op ?? 1;
  const st = L.animState(l, t); const tl = t - l.start; let reveal = 1; if (st.phase === 'in' && (l.anim || {}).in === 'draw') reveal = L.eo(st.q); else if (st.phase === 'out') ctx.globalAlpha *= st.q;
  let off = (total - img.width) / 2; if (l.scroll) off += tl * l.scroll * Wd * .25;
  if (!S.exporting && S.sel && S.sel.id === l.id) { ctx.save(); ctx.strokeStyle = 'rgba(255,197,49,.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore(); }
  const step = 2, lim = img.width * reveal;
  for (let x = 0; x < lim; x += step) { const p = at(off + x); ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); ctx.drawImage(img, x, 0, step, img.height, 0, -img.height / 2, step + .6, img.height); ctx.restore(); }
  let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9; pts.forEach(p => { mx = Math.min(mx, p[0]); Mx = Math.max(Mx, p[0]); my = Math.min(my, p[1]); My = Math.max(My, p[1]); });
  box.push({ id: l.id, cx: cx + (mx + Mx) / 2, cy: cy + (my + My) / 2, w: Mx - mx + px, h: My - my + px, rot: l.rot || 0 });
};
let drawing = null;
const cvs = W.cv;
cvs.addEventListener('pointerdown', e => { if (!drawing) return; e.stopImmediatePropagation(); const r = cvs.getBoundingClientRect(); drawing.pts = [[(e.clientX - r.left) / r.width * cvs.width, (e.clientY - r.top) / r.height * cvs.height]]; }, true);
cvs.addEventListener('pointermove', e => { if (!drawing || !drawing.pts) return; e.stopImmediatePropagation(); const r = cvs.getBoundingClientRect(); const p = [(e.clientX - r.left) / r.width * cvs.width, (e.clientY - r.top) / r.height * cvs.height]; const q = drawing.pts[drawing.pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 6) drawing.pts.push(p); const ctx = W.ctx; ctx.strokeStyle = '#FFC531'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }, true);
cvs.addEventListener('pointerup', e => { if (!drawing || !drawing.pts) return; e.stopImmediatePropagation(); const l = drawing.l, pts = drawing.pts, Wd = cvs.width; drawing = null; if (pts.length < 3) return W.need(); let sx = 0, sy = 0; pts.forEach(p => { sx += p[0]; sy += p[1]; }); sx /= pts.length; sy /= pts.length; l.x = sx / Wd; l.y = sy / cvs.height; l.scale = 1; l.pts = pts.map(p => [(p[0] - sx) / Wd, (p[1] - sy) / Wd]); l.path = 'custom'; l._sk = null; W.need(); W.toast(en() ? 'Path saved' : 'اتحفظ المسار'); }, true);
L.EDIT.path = l => { W.hist();
  W.openSheet('نص على مسار', '<textarea id="lTx">' + esc(l.text) + '</textarea><div class="lbl">المسار</div>' + L.chipsGrid('pth', PATHS, l.path) + '<div style="height:8px"></div><button class="btn ghost" data-x="draw">ارسم المسار بصباعك على الشاشة</button>' + W.sl('size', 'الحجم', .03, .2, .005, l.size, v => Math.round(v * 1000)) + W.sl('scroll', 'حركة على المسار', -1, 1, .01, l.scroll || 0, v => Math.round(v * 100)) + W.tog('drawIn', 'الكلام يترسم على المسار وهو داخل', (l.anim || {}).in === 'draw') + L.colorIn('color', 'لون الكلام', l.color) + L.colorIn('stroke', 'لون الحدود', l.stroke) + W.sl('sw', 'سُمك الحدود', 0, .3, .01, l.sw, v => Math.round(v * 100)), b => {
    const tx = b.querySelector('#lTx'); tx.addEventListener('input', () => { l.text = tx.value; l._sk = null; W.need(); W.renderTL(); });
    L.onColors(b, (n, v) => { l[n] = v; l._sk = null; W.need(); });
    W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'pth') { l.path = v; if (v === 'custom' && !(l.pts && l.pts.length)) { drawing = { l }; W.closeSheet(); W.toast(en() ? 'Draw the path on the preview' : 'ارسم المسار على الشاشة'); } }
      if (t === 'btn') { drawing = { l }; W.closeSheet(); W.toast(en() ? 'Draw the path on the preview' : 'ارسم المسار على الشاشة'); }
      if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = Math.round(v * (n === 'size' ? 1000 : 100)); }
      if (t === 'tog') l.anim.in = v ? 'draw' : 'fade'; l._sk = null; W.need(); });
  }); };
L.STYLE.path = L.EDIT.path;
L.ADD.lpath = () => { const l = L.newLayer('path', { text: en() ? 'TEXT ON A PATH • WATY •' : 'نص ماشي على مسار • واتي •', path: 'arc', size: .07, y: .4, color: '#FFFFFF', stroke: '#000000', sw: .12, glow: '', anim: { in: 'draw', out: 'fade', loop: 'none', inD: 1, outD: .35 } }); L.addLayer(l); W.panel('ledit'); };

/* =====================  FLAGS  ===================== */
const CC = 'EG SA AE KW QA BH OM YE JO PS LB SY IQ LY TN DZ MA SD MR SO DJ KM TR IR US GB FR DE IT ES PT NL BE CH AT SE NO DK FI IE PL CZ GR RU UA RO HU BG RS HR CA MX BR AR CL CO PE VE CU UY PY BO EC CN JP KR IN PK BD ID MY SG TH VN PH AF AU NZ ZA NG KE ET GH SN CI CM UG TZ RW AO MZ ZW ZM ML NE TD BF GN BJ TG SL LR GM GW CV ST GQ GA CG CD CF SS ER BI MW LS SZ BW NA MG MU SC MV LK NP BT MM KH LA MN KZ UZ TM KG TJ AZ AM GE BY LT LV EE MD SK SI BA ME MK AL XK IS LU MT CY MC AD SM VA LI JM HT DO TT BS BB GT HN SV NI CR PA BZ GY SR PG FJ'.split(' ');
let DN = null; try { DN = new Intl.DisplayNames([en() ? 'en' : 'ar'], { type: 'region' }); } catch (e) {}
const cname = cc => { try { return (W.LANG === 'en' ? new Intl.DisplayNames(['en'], { type: 'region' }) : DN).of(cc) || cc; } catch (e) { return cc; } };
const emoji = cc => String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
const FC = {};
function flagBmp(cc) { if (FC[cc]) return FC[cc]; const c = mk(300, 300), g = c.getContext('2d'); g.font = '220px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji(cc), 150, 160);
  const d = g.getImageData(0, 0, 300, 300).data; let x0 = 300, y0 = 300, x1 = 0, y1 = 0; for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) if (d[(y * 300 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) { FC[cc] = c; return c; } const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); FC[cc] = o; return o; }
const FSTY = [['wave','بيرفرف','Waving'],['flat','ثابت','Flat'],['circle','دايرة','Circle'],['heart','قلب','Heart'],['badge','شارة','Badge']];
L.RENDER.flag = (ctx, l, Wd, Hd, t, box) => {
  const img = flagBmp(l.cc || 'EG'); const w = l.size * Wd * l.scale, h = w * img.height / img.width; const cx = l.x * Wd, cy = l.y * Hd; const tl = t - l.start;
  ctx.translate(cx, cy); ctx.rotate(l.rot || 0); blockAnim(ctx, l, t, w);
  if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = w * .06; ctx.shadowOffsetY = w * .03; }
  if (l.style === 'wave' || l.style === 'flat') {
    if (l.style === 'flat') ctx.drawImage(img, -w / 2, -h / 2, w, h);
    else { const amp = h * (l.amt ?? .08); let c = l._wc; const cw = Math.ceil(w + 4), chh = Math.ceil(h + amp * 2 + 4); if (!c || c.width !== cw || c.height !== chh) { c = l._wc = mk(cw, chh); } const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const n = Math.ceil(w / 2);
      for (let i = 0; i < n; i++) { const u = i / n, ph = u * Math.PI * 2.4 - tl * 5 * (l.speed ?? 1); const dy = Math.sin(ph) * amp * (.25 + u * .75); g.drawImage(img, u * img.width, 0, img.width / n + .5, img.height, i * 2, amp + 2 + dy, 2.6, h); const sh = Math.cos(ph) * .22 * (.3 + u); g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh + ')' : 'rgba(0,0,0,' + (-sh) + ')'; g.fillRect(i * 2, 0, 2.6, c.height); g.globalCompositeOperation = 'source-over'; }
      ctx.drawImage(c, -w / 2, -h / 2 - amp); }
  } else {
    const r = Math.min(w, h * 1.2) * .5; ctx.save(); ctx.beginPath();
    if (l.style === 'circle' || l.style === 'badge') ctx.arc(0, 0, r, 0, 7);
    else { const s = r / 1.1; ctx.moveTo(0, s * .9); ctx.bezierCurveTo(-s * 1.6, -s * .1, -s * .7, -s * 1.3, 0, -s * .45); ctx.bezierCurveTo(s * .7, -s * 1.3, s * 1.6, -s * .1, 0, s * .9); }
    ctx.closePath(); ctx.clip(); const k = (r * 2.3) / Math.min(img.width, img.height); ctx.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k); ctx.restore();
    ctx.shadowColor = 'transparent'; if (l.style !== 'heart') { ctx.lineWidth = r * .1; ctx.strokeStyle = l.border || '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
  }
  ctx.shadowColor = 'transparent';
  if (l.label) { const px = w * .16; const nm = cname(l.cc); const below = l.style === 'wave' || l.style === 'flat' ? h / 2 + h * (l.amt ?? .08) + px * .2 : Math.min(w, h * 1.2) * .5 + px * .25; ctx.save(); ctx.translate(0, below + px * .55); ctx.font = L.fontStr(l, px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = AR.test(nm) ? 'rtl' : 'ltr'; L.paintText(ctx, { color: '#fff', stroke: '#000', sw: .14 }, nm, px, null); ctx.restore(); }
  box.push({ id: l.id, cx, cy, w: w * 1.05, h: h * 1.2 + (l.label ? w * .2 : 0), rot: l.rot || 0 });
};
L.EDIT.flag = l => { W.hist(); let q = '';
  const list = () => CC.filter(cc => !q || cname(cc).toLowerCase().includes(q.toLowerCase()) || cc.toLowerCase() === q.toLowerCase()).map(cc => '<button class="flagb' + (l.cc === cc ? ' on' : '') + '" data-cc="' + cc + '"><span class="fe">' + emoji(cc) + '</span><small>' + esc(cname(cc)) + '</small></button>').join('');
  W.openSheet('أعلام الدول', '<input class="inp" id="fq" placeholder="دوّر على دولة…"><div class="lbl">الشكل</div>' + L.chipsGrid('fs', FSTY, l.style) + W.sl('size', 'الحجم', .08, .9, .01, l.size, v => Math.round(v * 100)) + W.sl('amt', 'قوة الرفرفة', 0, .25, .01, l.amt ?? .08, v => Math.round(v * 100)) + W.tog('label', 'اسم الدولة تحت العلم', !!l.label) + W.tog('shadow', 'ظل', !!l.shadow) + '<div class="flags" id="fl">' + list() + '</div>', b => {
    b.querySelector('#fq').addEventListener('input', e => { q = e.target.value.trim(); b.querySelector('#fl').innerHTML = list(); });
    b.addEventListener('click', e => { const f = e.target.closest('[data-cc]'); if (!f) return; l.cc = f.dataset.cc; b.querySelectorAll('.flagb').forEach(x => x.classList.toggle('on', x === f)); W.need(); W.renderTL(); });
    W.wire(b, (t, n, v) => { if (t === 'chip') l.style = v; if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = Math.round(v * 100); } if (t === 'tog') l[n] = v ? 1 : 0; W.need(); });
  }); };
L.STYLE.flag = L.EDIT.flag;
L.ADD.lflag = () => { const l = L.newLayer('flag', { cc: 'EG', style: 'wave', size: .34, y: .3, shadow: 1, label: 0, amt: .08, anim: { in: 'pop', out: 'fade', loop: 'none', inD: .45, outD: .3 } }); L.addLayer(l); W.panel('ledit'); };

/* =====================  3D CAROUSEL  ===================== */
const CST = [['ring','حلقة 3D','3D ring'],['cover','كوفر فلو','Coverflow'],['vring','حلقة رأسية','Vertical ring'],['wall','حيطة صور','Photo wall'],['stack','كروت فوق بعض','Card stack']];
const RAT = [['9:16','9:16'],['1:1','1:1'],['4:5','4:5'],['16:9','16:9']];
/* iPhone: a video that was never played has no picture yet (readyState < 2), so the card stayed empty or the carousel
   looked missing. Wake it once (muted play → pause) and keep its last good frame to draw meanwhile. */
function mediaOf(id) { const s = W.src(id); if (!s) return null; if (s.kind === 'image') return s.img ? { img: s.img, w: s.w, h: s.h } : null; const e = s.els && s.els[0]; if (!e) return null;
  if (e.readyState < 2 || !e.videoWidth) { if (!e._woke) { e._woke = 1; e.muted = true; e.playsInline = true; const p = e.play(); if (p && p.then) p.then(() => { if (!S.playing) e.pause(); W.need(); }, () => {}); } return s._poster || null; }
  if (!s._poster && !s._posterBusy) { s._posterBusy = 1; try { const c = document.createElement('canvas'), k = 320 / Math.max(e.videoWidth, e.videoHeight); c.width = Math.round(e.videoWidth * k); c.height = Math.round(e.videoHeight * k); c.getContext('2d').drawImage(e, 0, 0, c.width, c.height); s._poster = { img: c, w: c.width, h: c.height }; } catch (x) { /* ignore */ } }
  return { img: e, w: e.videoWidth, h: e.videoHeight }; }
function card(ctx, m, cw, ch, l, dark) { ctx.save(); L.rr(ctx, -cw / 2, -ch / 2, cw, ch, cw * (l.round ?? .08)); ctx.save(); ctx.clip(); if (m) { const r = Math.max(cw / m.w, ch / m.h); ctx.drawImage(m.img, -m.w * r / 2, -m.h * r / 2, m.w * r, m.h * r); } else { ctx.fillStyle = '#2a1b55'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); } if (dark > 0) { ctx.fillStyle = 'rgba(0,0,0,' + dark + ')'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); } ctx.restore(); if (l.bw) { ctx.lineWidth = l.bw * cw * .04; ctx.strokeStyle = l.bc || '#fff'; ctx.stroke(); } ctx.restore();
  if (l.reflect && m) { ctx.save(); ctx.translate(0, ch); ctx.scale(1, -1); ctx.globalAlpha *= .18; L.rr(ctx, -cw / 2, -ch / 2, cw, ch, cw * (l.round ?? .08)); ctx.clip(); const r = Math.max(cw / m.w, ch / m.h); ctx.drawImage(m.img, -m.w * r / 2, -m.h * r / 2, m.w * r, m.h * r); ctx.restore(); } }
L.RENDER.car = (ctx, l, Wd, Hd, t, box) => {
  const items = l.items || []; const cx = l.x * Wd, cy = l.y * Hd; const tl = t - l.start;
  if (l.dim) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + l.dim + ')'; ctx.fillRect(0, 0, Wd, Hd); ctx.restore(); }
  ctx.translate(cx, cy); ctx.rotate(l.rot || 0); blockAnim(ctx, l, t, Wd * .3);
  const [ra, rb] = (l.ratio || '9:16').split(':').map(Number); const cw = Wd * (l.cw || .36) * l.scale, ch = cw * rb / ra; const n = Math.max(1, items.length);
  if (!items.length) { ctx.font = L.fontStr({ weight: 800 }, Wd * .04); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(en() ? 'Add photos / videos' : 'ضيف صور وفيديوهات', 0, 0); box.push({ id: l.id, cx, cy, w: Wd * .6, h: Wd * .2, rot: 0 }); return; }
  const list = [];
  if (l.style === 'ring' || l.style === 'vring') { const R = Wd * (l.radius || .42) * l.scale; const sp = (l.speed ?? 30) * D2R; const tilt = (l.tilt ?? 12) * D2R; const vert = l.style === 'vring';
    items.forEach((id, i) => { const th = i / n * Math.PI * 2 + tl * sp; const x = Math.sin(th) * R, z = Math.cos(th) * R; const p = 1 / (1 + (R - z) / (R * 3.2)); list.push({ id, z, draw: () => { ctx.save(); if (vert) { ctx.translate(Math.sin(tilt) * z * .3 * p, x * p); ctx.transform(p, 0, Math.sin(th) * .2 * p, p * Math.cos(th), 0, 0); } else { ctx.translate(x * p, Math.sin(tilt) * z * .35 * p); ctx.transform(p * Math.cos(th), Math.sin(th) * .2 * p, 0, p, 0, 0); } card(ctx, mediaOf(id), cw, ch, l, (1 - p) * 1.3 + (Math.cos(th) < 0 ? .25 : 0)); ctx.restore(); } }); });
  } else if (l.style === 'cover') { const c = tl * (l.speed ?? 30) / 45; items.forEach((id, i) => { let d = i - c; d = ((d % n) + n * 1.5) % n - n / 2; const ad = Math.abs(d); const ang = clamp(-d, -1, 1) * 1.05; const x = Math.sign(d) * (Math.min(ad, 1) * .62 + Math.max(ad - 1, 0) * .3) * cw * 1.05; const s = ad < 1 ? 1 - ad * .22 : .78; list.push({ id, z: -ad, draw: () => { ctx.save(); ctx.translate(x, 0); ctx.transform(s * Math.cos(ang), Math.sin(ang) * .22 * s, 0, s, 0, 0); card(ctx, mediaOf(id), cw, ch, l, Math.min(.55, ad * .3)); ctx.restore(); } }); }); }
  else if (l.style === 'wall') { const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols); const g = cw * .12; const tw = cols * cw * .7 + (cols - 1) * g, th2 = rows * ch * .7 + (rows - 1) * g; const pan = Math.sin(tl * (l.speed ?? 30) / 60) * cw * .25; items.forEach((id, i) => { const r = Math.floor(i / cols), c = i % cols; const x = -tw / 2 + c * (cw * .7 + g) + cw * .35 + pan, y = -th2 / 2 + r * (ch * .7 + g) + ch * .35; const pop = L.eb(clamp((tl - i * .12) / .5, 0, 1)); list.push({ id, z: 0, draw: () => { ctx.save(); ctx.translate(x, y); ctx.rotate((L.rnd(i, 3) - .5) * .12); ctx.scale(.7 * pop, .7 * pop); card(ctx, mediaOf(id), cw, ch, l, 0); ctx.restore(); } }); }); }
  else { const per = 60 / Math.max(5, l.speed ?? 30); const k = tl / per; items.forEach((id, i) => { let d = ((i - k) % n + n) % n; const fly = d > n - 1 ? (d - (n - 1)) : 0; list.push({ id, z: -d, draw: () => { ctx.save(); ctx.translate(-fly * Wd * 1.1, d * ch * .06 - fly * ch * .2); ctx.rotate((L.rnd(i, 7) - .5) * .18 - fly * .6); const s = 1 - Math.min(d, 4) * .05; ctx.scale(s, s); card(ctx, mediaOf(id), cw, ch, l, Math.min(.5, d * .12)); ctx.restore(); } }); }); }
  if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = cw * .12; ctx.shadowOffsetY = cw * .05; }
  list.sort((a, b) => a.z - b.z).forEach(o => { try { o.draw(); } catch (e) { S.lastErr = 'carousel: ' + String(e && e.message || e).slice(0, 80); try { ctx.restore(); } catch (x) { /* ignore */ } } }); ctx.shadowColor = 'transparent';
  box.push({ id: l.id, cx, cy, w: Math.min(Wd, cw * 3), h: ch * 1.3, rot: l.rot || 0 });
};
L.syncMedia = act => { for (const l of S.layers) { if (l.kind !== 'car') continue; const on = act.includes(l); for (const id of l.items || []) { const s = W.src(id); if (!s || s.kind !== 'video') continue; const e = s.els[0]; e.loop = true; if (on && S.playing) { if (e.paused) e.play().catch(() => {}); } else if (!e.paused) e.pause(); } } };
L.EDIT.car = l => { W.hist();
  const items = () => (l.items || []).map((id, i) => { const s = W.src(id); return '<div class="file" data-nt><span>' + esc(s ? s.name : '?') + '</span><button data-rm="' + i + '" aria-label="شيل">✕</button></div>'; }).join('');
  W.openSheet('كاروسيل 3D', '<div class="files" id="ci">' + items() + '</div><button class="add" data-x="add">ضيف صور وفيديوهات</button><div class="lbl">الستايل</div>' + L.chipsGrid('cs', CST, l.style) + '<div class="lbl">مقاس الكروت</div><div class="chips" data-n="rt">' + RAT.map(r => '<button class="chip' + (l.ratio === r[0] ? ' on' : '') + '" data-v="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>' + W.sl('cw', 'حجم الكارت', .15, .7, .01, l.cw || .36, v => Math.round(v * 100)) + W.sl('radius', 'نصف القطر', .15, .9, .01, l.radius || .42, v => Math.round(v * 100)) + W.sl('speed', 'السرعة', -120, 120, 1, l.speed ?? 30, v => Math.round(v)) + W.sl('tilt', 'ميلان الكاميرا', -40, 40, 1, l.tilt ?? 12, v => Math.round(v) + '°') + W.sl('round', 'تدوير الأركان', 0, .5, .01, l.round ?? .08, v => Math.round(v * 100)) + W.sl('bw', 'إطار', 0, 1, .01, l.bw || 0, v => Math.round(v * 100)) + L.colorIn('bc', 'لون الإطار', l.bc || '#ffffff') + W.sl('dim', 'تغميق الخلفية', 0, .9, .01, l.dim || 0, W.pct) + W.tog('reflect', 'انعكاس', !!l.reflect) + W.tog('shadow', 'ظل', !!l.shadow), b => {
    b.addEventListener('click', async e => { const rm = e.target.closest('[data-rm]'); if (rm) { l.items.splice(+rm.dataset.rm, 1); b.querySelector('#ci').innerHTML = items(); W.need(); W.renderTL(); } });
    L.onColors(b, (n, v) => { l[n] = v; W.need(); });
    W.wire(b, async (t, n, v) => { if (t === 'btn' && n === 'add') { const fs = await W.pick('#fBr'); for (const f of fs) { const s = await W.addSource(f, 'car'); if (s) (l.items = l.items || []).push(s.id); } b.querySelector('#ci').innerHTML = items(); W.need(); W.renderTL(); return; }
      if (t === 'chip' && n === 'cs') l.style = v; if (t === 'chip' && n === 'rt') l.ratio = v; if (t === 'range') { l[n] = v; const o = b.querySelector('[data-o=' + n + ']'); if (o) o.textContent = n === 'tilt' ? Math.round(v) + '°' : n === 'speed' ? Math.round(v) : n === 'dim' ? Math.round(v * 100) + '%' : Math.round(v * 100); } if (t === 'tog') l[n] = v ? 1 : 0; W.need(); });
  }); };
L.STYLE.car = L.EDIT.car;
L.ADD.lcar = async () => { const l = L.newLayer('car', { items: [], style: 'ring', ratio: '9:16', cw: .34, radius: .42, speed: 30, tilt: 12, round: .08, bw: .25, bc: '#ffffff', reflect: 1, shadow: 1, dim: .35, y: .5, anim: { in: 'zoomIn', out: 'fade', loop: 'none', inD: .6, outD: .4 } }); l.dur = Math.max(3, Math.min(8, (S.dur || 8) - l.start)); l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l);
  try { const fs = await W.pick('#fBr'); for (const f of fs) { const s = await W.addSource(f, 'car'); if (s) l.items.push(s.id); else S.lastErr = 'carousel: could not open ' + (f && f.name); } } catch (e) { S.lastErr = 'carousel add: ' + String(e && e.message || e).slice(0, 100); W.toast(en() ? 'Could not add the media' : 'مقدرناش نضيف الصور/الفيديو'); }
  if (!S.layers.includes(l)) L.addLayer(l); W.need(); W.renderTL(); W.panel('ledit'); };

/* ---------- EN strings ---------- */
const en2 = { 'نص 3D': '3D text', 'الشكل (30)': 'Style (30)', 'انحناء الكلام': 'Text shape', 'قوة الانحناء': 'Shape amount', 'تحكم الـ 3D': '3D controls', 'لون الوش': 'Face color', 'لون الوش 2 (تدرّج)': 'Face color 2 (gradient)', 'لون واحد': 'Solid', 'تدرّج': 'Gradient', 'معدني': 'Metallic', 'لون الجنب': 'Side color', 'لون الجنب 2': 'Side color 2', 'العمق': 'Depth', 'اتجاه العمق': 'Depth direction', 'لف حوالين نفسه': 'Turn (Y)', 'ميلان': 'Tilt', 'لمعة (Bevel)': 'Bevel shine', 'لون التوهّج': 'Glow color', 'انعكاس': 'Reflection', 'لف مستمر 3D': 'Continuous 3D spin', 'كاينتك تكست': 'Kinetic text', 'حط الكلمة بين نجمتين *كده* عشان تتلوّن.': 'Wrap a word in *stars* to color it.', 'التوقيت': 'Timing', 'متوزّع بالتساوي': 'Evenly spread', 'مع الكلام (من الكابشن)': 'With speech (from captions)', 'كلمات في السطر': 'Words per line', 'اللون الأساسي': 'Main color', 'لون الكلمات المهمة': 'Highlight words color', 'لون الصندوق / الهايلايت': 'Box / highlighter color', 'صندوق ورا الكلمات المهمة': 'Box behind highlight words', 'المسار': 'Path', 'ارسم المسار بصباعك على الشاشة': 'Draw the path with your finger', 'حركة على المسار': 'Move along path', 'الكلام يترسم على المسار وهو داخل': 'Text draws along the path on entry', 'أعلام الدول': 'Country flags', 'الشكل': 'Style', 'قوة الرفرفة': 'Wave strength', 'اسم الدولة تحت العلم': 'Country name under flag', 'ضيف صور وفيديوهات': 'Add photos & videos', 'مقاس الكروت': 'Card ratio', 'حجم الكارت': 'Card size', 'نصف القطر': 'Radius', 'ميلان الكاميرا': 'Camera tilt', 'تدوير الأركان': 'Corner radius', 'إطار': 'Border', 'لون الإطار': 'Border color', 'تغميق الخلفية': 'Dim background' };
P3.forEach(p => en2[p[1]] = p[2]); [SHAPES, KST, PATHS, FSTY, CST].forEach(a => a.forEach(x => en2[x[1]] = x[2])); L.A_.forEach(x => en2[x[1]] = x[2]); L.LOOPS.forEach(x => en2[x[1]] = x[2]); L.TSTY.forEach(x => { });

/* =====================  TITLE TEMPLATES  ===================== */
const TX = (o) => { const l = L.newLayer('text', o); if (o.styleId) L.applyStyle(l, o.styleId); Object.assign(l, o.after || {}); delete l.after; return l; };
const TPL = [
 ['bigpop','عنوان كبير بوب','Big pop title',()=>[TX({text:en()?'BIG TITLE':'عنوان كبير',styleId:'yellow',size:.15,y:.4,anim:{in:'pop',out:'zoomOut',loop:'pulse',inD:.5,outD:.3}})]],
 ['lower','اسم ووظيفة','Name lower third',()=>[TX({text:en()?'Mostafa Diaa':'مصطفى ضياء',styleId:'boxGrad',size:.07,y:.72,anim:{in:'slideL',out:'slideR',loop:'none',inD:.45,outD:.3}}),TX({text:en()?'Video editor':'مونتير',styleId:'boxWhite',size:.05,y:.79,anim:{in:'slideL',out:'slideR',loop:'none',inD:.6,outD:.3}})]],
 ['sub','اشترك وفعّل الجرس','Subscribe reminder',()=>[TX({text:en()?'SUBSCRIBE 🔔':'اشترك وفعّل الجرس 🔔',styleId:'red',size:.075,y:.82,anim:{in:'elastic',out:'zoomOut',loop:'shake',inD:.6,outD:.3}})]],
 ['news','خبر عاجل','Breaking news',()=>[TX({text:en()?'BREAKING':'عاجل',styleId:'red',size:.06,y:.74,x:.22,anim:{in:'flipX',out:'fade',loop:'pulse',inD:.4,outD:.3}}),TX({text:en()?'Your headline goes here':'اكتب الخبر هنا',styleId:'boxWhite',size:.05,y:.81,anim:{in:'maskL',out:'fade',loop:'none',inD:.6,outD:.3}})]],
 ['quote','اقتباس','Quote',()=>[TX({text:en()?'“The best way to start\nis to start.”':'«أحسن طريقة تبدأ بيها\nإنك تبدأ»',styleId:'shadow',size:.07,y:.45,lh:1.4,anim:{in:'cursor',out:'fade',loop:'none',inD:2,outD:.4}})]],
 ['neon','عنوان نيون','Neon title',()=>[TX({text:en()?'NEON NIGHTS':'سهرة نيون',styleId:'neon',size:.12,y:.4,anim:{in:'neon',out:'flicker',loop:'glowp',inD:1,outD:.5}})]],
 ['tip','نصيحة','Tip',()=>[TX({text:en()?'TIP':'نصيحة',styleId:'tape',size:.055,y:.3,x:.3,anim:{in:'swing',out:'fade',loop:'none',inD:.6,outD:.3}}),TX({text:en()?'Film in natural light':'صوّر في إضاءة طبيعية',styleId:'classic',size:.065,y:.38,anim:{in:'rise',out:'fade',loop:'none',inD:.7,outD:.3}})]],
 ['question','سؤال','Question',()=>[TX({text:en()?'Did you know…?':'تعرف إن…؟',styleId:'classic',size:.09,y:.35,hlc:'#7B2FF7',anim:{in:'highlight',out:'fade',loop:'none',inD:.7,outD:.3}})]],
 ['sale','خصم','Sale',()=>{const l=new3D();apply3D(l,'candy');l.text=en()?'50% OFF':'خصم 50%';l.size=.16;l.anim={in:'elastic',out:'zoomOut',loop:'float',inD:.7,outD:.3};return[l]}],
 ['loc','مكان','Location',()=>[TX({text:en()?'📍 Cairo, Egypt':'📍 القاهرة، مصر',styleId:'boxWhite',size:.055,y:.12,anim:{in:'drop',out:'fade',loop:'none',inD:.6,outD:.3}})]],
 ['ul','عنوان بخط تحت','Underlined title',()=>[TX({text:en()?'Chapter title':'عنوان الجزء',styleId:'classic',size:.1,y:.42,hlc:'#FFC531',anim:{in:'underline',out:'fade',loop:'none',inD:.8,outD:.3}})]],
 ['chapter','رقم الجزء','Chapter number',()=>{const n=new3D();apply3D(n,'chrome');n.text='01';n.size=.22;n.y=.36;n.anim={in:'zoomIn',out:'fade',loop:'none',inD:.6,outD:.3};return[n,TX({text:en()?'THE BEGINNING':'البداية',styleId:'classic',size:.07,y:.52,anim:{in:'track',out:'fade',loop:'none',inD:.8,outD:.3}})]}],
 ['intro','انت لازم تعرف ده','Hook intro',()=>{const l=L.newLayer('kin',{text:en()?'You *need* to know *this*':'انت *لازم* تعرف *ده*',style:'stack',size:.12,y:.42,c1:'#FFFFFF',c2:'#FFC531',c3:'#7B2FF7',per:2,sync:'even',anim:{in:'none',out:'none',loop:'none',inD:.3,outD:.3}});return[l]}],
 ['flagname','علم واسم دولة','Flag + country',()=>[L.newLayer('flag',{cc:'EG',style:'circle',size:.22,y:.28,shadow:1,label:1,anim:{in:'pop',out:'fade',loop:'float',inD:.5,outD:.3}})]],
 ['handle','حساب السوشيال','Social handle',()=>[TX({text:'@watytool',styleId:'boxBlack',size:.06,y:.86,anim:{in:'type',out:'fade',loop:'none',inD:.8,outD:.3}})]],
 ['ba','قبل وبعد','Before / After',()=>[TX({text:en()?'BEFORE':'قبل',styleId:'boxBlack',size:.06,x:.25,y:.1,anim:{in:'slideR',out:'fade',loop:'none',inD:.45,outD:.3}}),TX({text:en()?'AFTER':'بعد',styleId:'boxGrad',size:.06,x:.75,y:.1,anim:{in:'slideL',out:'fade',loop:'none',inD:.45,outD:.3}})]],
 ['follow','تابعني لأكتر','Follow end card',()=>{const l=new3D();apply3D(l,'neonBlue');l.text=en()?'FOLLOW\nFOR MORE':'تابعني\nلأكتر';l.size=.12;l.anim={in:'spin',out:'fade',loop:'float',inD:.7,outD:.3};return[l]}],
 ['glitch','عنوان جليتش','Glitch title',()=>[TX({text:en()?'GLITCH':'جليتش',styleId:'cyan',size:.14,y:.4,anim:{in:'glitch',out:'glitch',loop:'shake',inD:.7,outD:.4}})]],
 ['gold','عنوان دهبي فخم','Luxury gold',()=>{const l=new3D();apply3D(l,'gold');l.text=en()?'PREMIUM':'فخامة';l.size=.15;l.reflect=1;l.anim={in:'zoomBlur',out:'fade',loop:'shineL',inD:.8,outD:.3};return[l]}],
 ['arc','كلام على قوس','Arc title',()=>[L.newLayer('path',{text:en()?'• WATY MOBILE • WATY MOBILE •':'• واتي موبيل • واتي موبيل •',path:'circle',size:.055,y:.4,color:'#FFFFFF',stroke:'#000000',sw:.12,glow:'',scroll:.25,anim:{in:'draw',out:'fade',loop:'none',inD:1,outD:.35}})]],
];
L.ADD.ltpl = () => {
  W.openSheet('قوالب عناوين', '<div class="tplg">' + TPL.map(t => '<button class="tplb tplv" data-tpl="' + t[0] + '"><canvas width="180" height="240"></canvas><b>' + esc(en() ? t[2] : t[1]) + '</b></button>').join('') + '</div><p class="note">كل قالب بيتحط عند المؤشر، وتقدر تعدّل الكلام والألوان والأنيميشن بعدها.</p>', b => {
    const cells = [...b.querySelectorAll('.tplv')]; const LS = {}; cells.forEach(c => { try { const ls = TPL.find(z => z[0] === c.dataset.tpl)[3](); ls.forEach(l => { l.id = 'pv' + Math.random(); l.start = 0; l.dur = 3; try { W.ensureFont(l.font); } catch (e) {} }); LS[c.dataset.tpl] = ls; } catch (e) { LS[c.dataset.tpl] = []; } });
    const vis = new Set(); const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); cells.forEach(c => io.observe(c)); let run = true; const t0 = performance.now(); let last = 0; W.setShClose(() => { run = false; });
    const loop = now => { if (!run || !b.isConnected || !document.querySelector('#sheet.on')) { io.disconnect(); return; } requestAnimationFrame(loop); if (now - last < 55) return; last = now; const t = ((now - t0) / 1000) % 3.4;
      for (const c of vis) { const g = c.firstChild.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const gr = g.createLinearGradient(0, 0, 180, 240); gr.addColorStop(0, '#3a2d63'); gr.addColorStop(1, '#14202e'); g.fillStyle = gr; g.fillRect(0, 0, 180, 240); for (const l of LS[c.dataset.tpl]) { const r = L.RENDER[l.kind]; if (!r) continue; g.save(); try { r(g, l, 180, 240, Math.min(t, 2.6), []); } catch (e) {} g.restore(); } } };
    requestAnimationFrame(loop);
    b.addEventListener('click', e => { const x = e.target.closest('[data-tpl]'); if (!x) return; run = false; const t = TPL.find(z => z[0] === x.dataset.tpl); const ls = t[3](); const st = Math.max(0, Math.min(S.t, Math.max(0, S.dur - .5)));
      W.edit(() => { for (const l of ls) { l.start = st; l.dur = Math.max(2.5, Math.min(l.kind === 'kin' ? 4 : 3, (S.dur || 3) - st)); l.row = L.pickRow(l.start, l.start + l.dur); S.layers.push(l); W.ensureFont(l.font); } S.sel = { k: 'lay', id: ls[0].id }; });
      W.closeSheet(); W.seek(st + .01); W.play(); });
  }); };
TPL.forEach(t => en2[t[1]] = t[2]); en2['قوالب عناوين'] = 'Title templates'; en2['كل قالب بيتحط عند المؤشر، وتقدر تعدّل الكلام والألوان والأنيميشن بعدها.'] = 'Each template is placed at the playhead; edit its text, colors and animation after.';

Object.assign(W.EN, en2);
})();

{ const css = document.createElement('style'); css.textContent = '.tplv{padding:4px!important;display:flex;flex-direction:column;gap:4px;align-items:center}.tplv canvas{width:100%;border-radius:9px;display:block}'; document.head.appendChild(css); }
