/* Waty Mobile — audio layers, video audio, fillers, SFX, ducking, speed ramp, effects (intro/outro + CapCut-like),
   filters with previews, graphics (lower thirds, progress, counter, stickers, social, split / PiP, before-after,
   notifications, chat, logo), brand kit, cover image. Everything that has a look shows a preview tile first. */
(() => {
'use strict';
const W = window.WATY; if (!W || !W.L || !W.more) return;
const L = W.L, S = W.S, M = W.more, esc = W.esc, clamp = W.clamp;
const en = () => W.LANG === 'en';
const tr = (a, e) => en() ? e : a;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const eo = L.eo, eb = L.eb, rnd = L.rnd;
const sm = p => p * p * (3 - 2 * p);
const isAr = s => /[؀-ۿ]/.test(s || '');
const nid = W.nid;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lbl = (t, top) => '<div class="lbl"' + (top ? ' style="margin-top:0"' : '') + '>' + t + '</div>';
const rangeOut = (b, n, txt) => { const o = b.querySelector('[data-o="' + n + '"]'); if (o) o.textContent = txt; };

/* =====================  BRAND KIT  ===================== */
const BK = Object.assign({ c1: '#7B2FF7', c2: '#FFC531', c3: '#FFFFFF', font: 'Cairo', handle: '@waty', name: '' }, (() => { try { return JSON.parse(localStorage.getItem('wm_brand')) || {}; } catch (e) { return {}; } })());
const saveBK = () => { try { localStorage.setItem('wm_brand', JSON.stringify(BK)); } catch (e) { W.toast(tr('الصورة كبيرة على الحفظ', 'Image too big to keep')); } };
const IMG = {};                              // decoded images by key (never in undo snapshots)
function imgOf(key) {
  if (!key) return null; if (IMG[key]) return IMG[key].complete ? IMG[key] : null;
  const url = key === 'brand' ? BK.logo : (IMGURL[key] || null); if (!url) return null;
  const im = new Image(); im.onload = () => W.need(); im.src = url; IMG[key] = im; return null;
}
const IMGURL = {};
async function fileToURL(f, max) {
  const url = URL.createObjectURL(f); const im = new Image(); im.src = url; await im.decode().catch(() => {});
  const r = Math.min(1, max / Math.max(im.naturalWidth || 1, im.naturalHeight || 1)); const c = mk((im.naturalWidth || 1) * r, (im.naturalHeight || 1) * r);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c.toDataURL('image/png');
}

/* shared block animation (same in/out animations as text) */
function blockAnim(ctx, l, t, sizePx) {
  const st = L.animState(l, t); let a = 1;
  if (st.id && L.ANIMS[st.id]) { const f = L.ANIMS[st.id][4](st.q, 0, 1, {}) || {};
    ctx.translate((f.x || 0) * sizePx, (f.y || 0) * sizePx); if (f.r) ctx.rotate(f.r); if (f.kx) ctx.transform(1, 0, f.kx, 1, 0, 0);
    const s = f.s ?? 1; ctx.scale(s * (f.sx ?? 1), s * (f.sy ?? 1)); a = f.a ?? 1; }
  const lp = (l.anim || {}).loop, tl = t - l.start;
  if (lp === 'float') ctx.translate(0, Math.sin(tl * 2.2) * sizePx * .08); else if (lp === 'pulse') { const k = 1 + Math.sin(tl * 6) * .05; ctx.scale(k, k); } else if (lp === 'wiggle') ctx.rotate(Math.sin(tl * 7) * .08); else if (lp === 'shake') ctx.translate((rnd(1, Math.floor(tl * 30)) - .5) * sizePx * .05, (rnd(2, Math.floor(tl * 30)) - .5) * sizePx * .05); else if (lp === 'spin') ctx.rotate(tl * 2);
  ctx.globalAlpha *= clamp(a, 0, 1); return a;
}
const inOut = (l, t, a, b) => { const lt = t - l.start; return Math.min(clamp(lt / (a || .5), 0, 1), clamp((l.dur - lt) / (b || .35), 0, 1)); };
const font = (l, px, w) => (w || l.weight || 800) + ' ' + Math.round(px) + 'px "' + (l.font && l.font !== 'Cairo' ? l.font : BK.font || 'Cairo') + '", Cairo, sans-serif';
function txt(ctx, s, x, y, px, l, opt) {
  opt = opt || {}; ctx.font = font(l, px, opt.w); ctx.textAlign = opt.al || 'center'; ctx.textBaseline = 'middle'; ctx.direction = isAr(s) ? 'rtl' : 'ltr';
  if (opt.glow) { ctx.shadowColor = opt.glow; ctx.shadowBlur = px * .5; }
  if (opt.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = px * .14; ctx.strokeStyle = opt.stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = opt.c || '#fff'; ctx.fillText(s, x, y); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
}
const tw = (ctx, s, px, l, w) => { ctx.font = font(l, px, w); return ctx.measureText(s).width; };

/* =====================  TOOLS  ===================== */
const T = W.TOOLS;
const at = (arr, key) => { const i = arr.findIndex(x => x[0] === key); return i < 0 ? arr.length : i + 1; };
T.none.splice(at(T.none, 'music'), 0, ['addaud', 'ضيف صوت', 'music'], ['sfx', 'مؤثرات صوتية', 'wave', 'a']);
T.none.splice(at(T.none, 'autocap2'), 0, ['fillers', 'شيل اممم', 'wand', 'a']);
T.none.splice(at(T.none, 'look'), 0, ['filters', 'فلاتر', 'filter', 'a'], ['fx', 'إيفكتات', 'spark', 'a']);
T.none.splice(at(T.none, 'ltext'), 0, ['gfx', 'جرافيك وستيكرات', 'layers', 'a']);
T.none.push(['brand', 'براند كيت', 'spark'], ['cover', 'صورة الغلاف', 'crop']);
T.clip.splice(at(T.clip, 'speed'), 0, ['ramp', 'سبيد رامب', 'speed', 'a']);
T.clip.splice(at(T.clip, 'vol'), 0, ['clipaud', 'صوت الكليب لوحده', 'vol']);
T.clip.splice(at(T.clip, 'split'), 0, ['trimx', 'مدّ وقصّ الأطراف', 'crop', 'a'], ['unsplit', 'رجّع المقصوص', 'left', 'a']);
T.aud = [['desel', 'رجوع', 'desel', 'x'], ['avol', 'الصوت والفيد', 'vol'], ['amute', 'كتم / تشغيل', 'vol'], ['adetach', 'فصل الصوت', 'cut', 'a'], ['audio', 'تحسين الصوت', 'wave'], ['aall', 'على كل الكليبات', 'copy']];
T.vo.splice(at(T.vo, 'vovol'), 0, ['afade', 'الصوت والفيد', 'wave'], ['vdup', 'تكرار', 'copy']);
T.mus.splice(at(T.mus, 'music'), 0, ['duck', 'خفض تلقائي', 'vol', 'a']);
W.renderTools();

/* =====================  AUDIO  ===================== */
// --- sound effects, made in code (no files to download)
function synth(name) {
  const AC = M.initAudio(); if (!AC) return null; const sr = AC.sampleRate;
  const len = { whoosh: .7, swoosh: .38, swipe: .25, pop: .14, click: .05, ding: 1.3, boom: 1.4, riser: 1.6, camera: .3, glitch: .45, notif: .7, typing: 1.1, bubble: .25, impact: .9, sparkle: 1, tick: .06 }[name] || .5;
  const n = Math.round(len * sr), x = new Float32Array(n); let seed = 7; const nz = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const svf = (inp, f0, f1, q, curve) => { let lp = 0, bp = 0; const o = new Float32Array(inp.length); for (let i = 0; i < inp.length; i++) { const u = i / inp.length; const fc = f0 + (f1 - f0) * (curve ? curve(u) : u); const f = 2 * Math.sin(Math.PI * Math.min(fc, sr * .45) / sr); const hp = inp[i] - lp - q * bp; bp += f * hp; lp += f * bp; o[i] = bp; } return o; };
  const noise = () => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = nz(); return a; };
  const env = (i, a, d) => { const t = i / sr; return t < a ? t / a : Math.exp(-(t - a) / d); };
  if (name === 'whoosh' || name === 'swoosh' || name === 'swipe') {
    const b = name === 'whoosh' ? svf(noise(), 250, 2600, .55, u => Math.sin(u * Math.PI)) : name === 'swoosh' ? svf(noise(), 600, 4200, .6, u => u) : svf(noise(), 2200, 6000, .7, u => u);
    for (let i = 0; i < n; i++) { const u = i / n; x[i] = b[i] * Math.pow(Math.sin(Math.PI * Math.pow(u, name === 'whoosh' ? .8 : .5)), 1.6) * 1.6; }
  } else if (name === 'pop' || name === 'bubble') { let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; const f = name === 'pop' ? 700 - 550 * u : 300 + 900 * u; ph += 2 * Math.PI * f / sr; x[i] = Math.sin(ph) * env(i, .002, name === 'pop' ? .035 : .05) * .9; } }
  else if (name === 'click' || name === 'tick') { let ph = 0; for (let i = 0; i < n; i++) { ph += 2 * Math.PI * (name === 'tick' ? 3200 : 1800) / sr; x[i] = (nz() * .5 + Math.sin(ph) * .6) * env(i, .0005, .006); } }
  else if (name === 'ding' || name === 'notif') { for (let i = 0; i < n; i++) { const t = i / sr; const f = name === 'notif' ? (t < .18 ? 880 : 1175) : 1320; const t0 = name === 'notif' && t >= .18 ? t - .18 : t; x[i] = (Math.sin(2 * Math.PI * f * t) + .3 * Math.sin(2 * Math.PI * f * 2.01 * t)) * Math.min(1, t0 / .003) * Math.exp(-t0 / (name === 'notif' ? .18 : .35)) * .5; } }
  else if (name === 'boom' || name === 'impact') { const lo = svf(noise(), 120, 60, .9); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += 2 * Math.PI * (name === 'boom' ? 70 - 35 * u : 110 - 70 * u) / sr; x[i] = (Math.sin(ph) * .9 + lo[i] * .8) * env(i, .004, name === 'boom' ? .35 : .18); } }
  else if (name === 'riser') { const b = svf(noise(), 300, 5000, .5, u => u * u); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += 2 * Math.PI * (180 + 900 * u * u) / sr; x[i] = (b[i] * .8 + ((ph / Math.PI) % 2 - 1) * .18) * Math.pow(u, 1.6) * (u > .97 ? (1 - u) / .03 : 1); } }
  else if (name === 'camera') { for (let i = 0; i < n; i++) { const t = i / sr; const a = Math.exp(-t / .01) + (t > .09 ? Math.exp(-(t - .09) / .015) * .8 : 0); x[i] = nz() * a * .8; } }
  else if (name === 'glitch') { let ph = 0, f = 400; for (let i = 0; i < n; i++) { if (i % Math.round(sr * .03) === 0) f = 150 + Math.abs(nz()) * 2400; ph += 2 * Math.PI * f / sr; x[i] = (Math.sin(ph) > 0 ? .35 : -.35) * (Math.abs(nz()) > .1 ? 1 : 0) * (1 - i / n * .5); } }
  else if (name === 'typing') { for (let k = 0; k < 9; k++) { const st = Math.round((k * .11 + rnd(k, 3) * .05) * sr); for (let i = 0; i < sr * .03 && st + i < n; i++) x[st + i] += nz() * Math.exp(-i / (sr * .004)) * .6; } }
  else if (name === 'sparkle') { for (let k = 0; k < 7; k++) { const st = Math.round(k * .12 * sr), f = 2000 + k * 380; for (let i = 0; st + i < n; i++) { const t = i / sr; x[st + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / .12) * .18; } } }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(x[i])); const g = pk ? .9 / pk : 1;
  const buf = AC.createBuffer(1, n, sr); const ch = buf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = x[i] * g; return buf;
}
const SFX = [['whoosh', 'ووش', 'Whoosh'], ['swoosh', 'سووش سريع', 'Swoosh'], ['swipe', 'سوايب', 'Swipe'], ['pop', 'بوب', 'Pop'], ['bubble', 'فقاعة', 'Bubble'], ['click', 'كليك', 'Click'], ['tick', 'تيك', 'Tick'], ['ding', 'دينج', 'Ding'], ['notif', 'إشعار', 'Notification'], ['boom', 'بووم', 'Boom'], ['impact', 'ضربة', 'Impact'], ['riser', 'رايزر', 'Riser'], ['camera', 'كاميرا', 'Camera'], ['glitch', 'جليتش', 'Glitch'], ['typing', 'كتابة', 'Typing'], ['sparkle', 'لمعة', 'Sparkle']];
const sfxSrc = {};
function sfxSource(name) {
  const old = sfxSrc[name] && W.src(sfxSrc[name]); if (old) return old;
  const buf = synth(name); if (!buf) return null; const s = M.bufSource(buf, (SFX.find(x => x[0] === name) || [, name, name])[en() ? 2 : 1], 'sfx'); s.sfx = name; sfxSrc[name] = s.id; return s;
}
function previewBuf(buf, vol) { const AC = M.initAudio(); if (!AC || !buf) return; if (AC.state !== 'running') AC.resume().catch(() => {}); const n = AC.createBufferSource(); n.buffer = buf; const g = AC.createGain(); g.gain.value = vol || .8; n.connect(g); g.connect(AC.destination); n.start(); }

// --- extra scheduling: transition sounds + music ducking
W.extraAudio = ({ sched, now, musO, voG }) => {
  const st = S.set;
  if (st.trSfx && st.trSfx !== 'none') { const s = sfxSource(st.trSfx); const buf = s && s.abuf;
    if (buf) S.clips.forEach((c, i) => { if (!i || (!st.trSfxAll && c.tr.type === 'none')) return; const lead = st.trSfx === 'whoosh' ? .35 : st.trSfx === 'swoosh' ? .18 : st.trSfx === 'riser' ? 1.45 : .02; const t = c.s - lead; if (t + buf.duration <= S.t) return; const off = Math.max(0, S.t - t); sched(buf, voG, now + Math.max(0, t - S.t), off, buf.duration - off, 1, st.trSfxVol ?? .7); }); }
  if (st.duck && st.duck.on && musO) {
    const lvl = st.duck.lvl ?? .25, step = .05, from = S.t, to = S.dur; const nSt = Math.ceil((to - from) / step) + 1; const act = new Uint8Array(nSt);
    for (const c of S.clips) { if (!c.vol) continue; const s = W.src(c.src); const a = s && s.ana; if (!a) continue; const thr = a.lo + (a.hi - a.lo) * .3;
      for (let k = 0; k < nSt; k++) { const t = from + k * step; if (t < c.s || t >= c.s + c.d) continue; const x = c.in + (t - c.s) * c.speed; if ((a.db[Math.floor(x / a.hop)] || -200) > thr) act[k] = 1; } }
    for (const v of S.vo) { const s = W.src(v.src); if (!s || s.role === 'sfx') continue; for (let k = 0; k < nSt; k++) { const t = from + k * step; if (t >= v.start && t < v.start + v.dur) act[k] = 1; } }
    const hold = Math.round(.35 / step); const on = new Uint8Array(nSt); for (let k = 0; k < nSt; k++) if (act[k]) for (let j = Math.max(0, k - 2); j <= Math.min(nSt - 1, k + hold); j++) on[j] = 1;
    const g = musO.g.gain; g.cancelScheduledValues(0); let cur = on[0] ? lvl : 1; g.setValueAtTime(cur, now);
    for (let k = 1; k < nSt; k++) { const tg = on[k] ? lvl : 1; if (tg !== cur) { const T0 = now + k * step; g.setValueAtTime(cur, T0); g.linearRampToValueAtTime(tg, T0 + (tg < cur ? .15 : .45)); cur = tg; } }
    g.setValueAtTime(cur, now + musO.real - .05); g.linearRampToValueAtTime(0, now + musO.real);
  }
};

/* =====================  FILLERS  ===================== */
const normAr = w => w.replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[^؀-ۿa-zA-Z]/g, '').toLowerCase().replace(/(.)\1+/g, '$1');
const FILL_AR = new Set(['ام', 'اه', 'ا', 'م', 'هم', 'اهم', 'اوه', 'ه', 'امم', 'مم', 'ايه ايه']), FILL_EN = new Set(['um', 'uh', 'er', 'erm', 'ah', 'hm', 'm', 'mhm', 'uhm', 'eh', 'umm', 'uhh']);
const EXTRA_AR = new Set(['يعني', 'يعنى']), EXTRA_EN = new Set(['like', 'basically']);
const isFiller = (w, extra) => { const k = normAr(w); if (!k) return false; return FILL_AR.has(k) || FILL_EN.has(k) || (extra && (EXTRA_AR.has(k) || EXTRA_EN.has(k))); };
function tlToSrc(t) { for (const c of S.clips) if (t >= c.s - 1e-6 && t <= c.s + c.d + 1e-6) return [c.src, c.in + (t - c.s) * c.speed]; return null; }
function cutRanges(ranges) {           // ranges: [[srcId, a, b]] in source time
  const out = []; let n = 0;
  for (const c of S.clips) { const rs = ranges.filter(r => r[0] === c.src && r[2] > c.in && r[1] < c.out).sort((x, y) => x[1] - y[1]); if (!rs.length) { out.push(c); continue; }
    let p = c.in; const segs = []; for (const r of rs) { if (r[1] - p > .05) segs.push([p, r[1]]); p = Math.max(p, r[2]); } if (c.out - p > .05) segs.push([p, c.out]);
    segs.forEach((sg, j) => { const x = Object.assign({}, c, { id: j ? nid() : c.id, in: sg[0], out: sg[1], tr: j ? { type: 'none', dur: c.tr.dur } : c.tr }); delete x.el; out.push(x); }); n += rs.length; }
  S.clips = out; return n;
}
function scanFillers(extra) {
  const hits = []; for (const k of S.caps) { const w = k.text.trim().split(/\s+/).filter(Boolean); w.forEach((x, i) => { if (isFiller(x, extra)) hits.push([k, i]); }); } return hits;
}
function removeFillers(extra, cut) {
  const ranges = []; let n = 0;
  for (const k of S.caps.slice()) { const w = k.text.trim().split(/\s+/).filter(Boolean); if (!w.length) continue; const tm = W.wordTimes(k, w.length);
    const keep = []; w.forEach((x, i) => { if (!isFiller(x, extra)) { keep.push(i); return; } n++;
      if (cut) { const an = Array.isArray(k.aw) && k.aw[i]; if (an) ranges.push([an[0], an[1] - .03, an[2] + .03]); else { const a = tlToSrc(tm[i][0] + 1e-3), b = tlToSrc(tm[i][1] - 1e-3); if (a && b && a[0] === b[0]) ranges.push([a[0], a[1] - .03, b[1] + .03]); } } });
    if (keep.length === w.length) continue;
    if (!keep.length) { S.caps = S.caps.filter(x => x !== k); continue; }
    k.text = keep.map(i => w[i]).join(' '); if (k.words && k.words.length === w.length) k.words = keep.map(i => k.words[i]); else k.words = null;
    if (Array.isArray(k.aw) && k.aw.length === w.length) k.aw = keep.map(i => k.aw[i]); else if (k.aw) k.aw = null;
    if (!Array.isArray(k.aw) && k.words) { k.start = k.words[0][0]; k.end = k.words[k.words.length - 1][1]; } }
  const cuts = cut && ranges.length ? cutRanges(ranges) : 0; return { n, cuts };
}

/* =====================  SPEED RAMP  ===================== */
const RAMPS = [
  ['montage', 'مونتاج', 'Montage', u => u < .3 ? 1 : u < .45 ? 3 : u < .7 ? .35 : 2.4],
  ['hero', 'هيرو', 'Hero', u => 1.8 - 1.5 * Math.exp(-Math.pow((u - .5) / .14, 2))],
  ['bullet', 'بوليت', 'Bullet', u => 3 - 2.75 * Math.exp(-Math.pow((u - .5) / .2, 2))],
  ['jump', 'نطة', 'Jumper', u => u < .45 ? .4 : u < .55 ? 1.5 : 3.2],
  ['flashIn', 'فلاش دخول', 'Flash in', u => 3.6 - 2.7 * sm(Math.min(1, u * 1.6))],
  ['flashOut', 'فلاش خروج', 'Flash out', u => 1 + 2.8 * sm(Math.max(0, u * 1.6 - .6))],
  ['slowEnd', 'تبطيء في الآخر', 'Slow ending', u => 1.2 - .9 * sm(u)],
  ['pulse', 'نبض', 'Pulse', u => 1.9 + 1.4 * Math.sin(u * Math.PI * 4)],
];
const curveSVG = f => { let d = ''; for (let i = 0; i <= 40; i++) { const u = i / 40, v = clamp(f(u), .2, 4); d += (i ? 'L' : 'M') + (u * 100).toFixed(1) + ',' + (56 - (Math.log2(v) + 2.4) / 4.4 * 52).toFixed(1); } return '<svg viewBox="0 0 100 60" preserveAspectRatio="none" style="width:100%;height:100%;background:#120a2a"><line x1="0" x2="100" y1="' + (56 - 2.4 / 4.4 * 52).toFixed(1) + '" y2="' + (56 - 2.4 / 4.4 * 52).toFixed(1) + '" stroke="#ffffff33" stroke-dasharray="3 3"/><path d="' + d + '" fill="none" stroke="#FFC531" stroke-width="3"/></svg>'; };
function applyRamp(c, f, mute) {
  const N = 12, len = c.out - c.in, id = nid(), segs = [];
  for (let i = 0; i < N; i++) { const a = c.in + len * i / N, b = c.in + len * (i + 1) / N; const sp = Math.round(clamp(f((i + .5) / N), .2, 4) * 100) / 100; const x = Object.assign({}, c, { id: i ? nid() : c.id, in: a, out: b, speed: sp, ramp: id, tr: i ? { type: 'none', dur: c.tr.dur } : c.tr }); if (mute) x.vol = 0; delete x.el; segs.push(x); }
  const i = S.clips.indexOf(c); S.clips.splice(i, 1, ...segs);
}
function unRamp(c) { const g = S.clips.filter(x => x.ramp && x.ramp === c.ramp); if (g.length < 2) { delete c.ramp; c.speed = 1; return c; } const f = g[0], last = g[g.length - 1]; const i = S.clips.indexOf(f); const n = Object.assign({}, f, { out: last.out, speed: 1, vol: g[0].vol || 1 }); delete n.ramp; delete n.el; S.clips = S.clips.filter(x => !g.includes(x)); S.clips.splice(i, 0, n); return n; }

/* =====================  PREVIEW TILES  ===================== */
const tileWH = () => { const a = M.ASP[S.set.aspect] || M.ASP['9:16']; const w = 120; return [w, Math.round(w * a[1] / a[0])]; };
let BASE = null;
function baseFrame() {                       // the current preview frame, without selection boxes
  const cv = W.cv; const [w, h] = tileWH(); const c = mk(w * 2, h * 2); const g = c.getContext('2d');
  if (S.clips.length) { const sel = S.sel; S.sel = null; try { M.frame(); } catch (e) {} S.sel = sel; g.drawImage(cv, 0, 0, c.width, c.height); W.need(); }
  else { const gr = g.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, '#2b1a5e'); gr.addColorStop(1, '#0d3b66'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(c.width * .5, c.height * .42, c.width * .22, 0, 7); g.fill(); }
  return c;
}
function tileFromLayer(base, l, tAt) {
  const c = mk(base.width, base.height), g = c.getContext('2d'); g.drawImage(base, 0, 0);
  const t = l.start + (tAt ?? Math.min(l.dur * .55, 1.4));
  const bx = [];
  try { if (FXK.has(l.kind)) drawUnder(g, c, [l], t, base); else { const r = L.RENDER[l.kind]; if (r) { g.save(); r(g, l, c.width, c.height, t, bx); g.restore(); } } } catch (e) { console.error(e); }
  const bb = bx[0]; if (bb && bb.w < c.width * .8 && bb.h < c.height * .5) {        // small element: zoom the tile on it
    const rw = Math.min(c.width, Math.max(bb.w * 1.35, bb.h * 1.35 * c.width / c.height, c.width * .45)), rh = rw * c.height / c.width;
    const x = clamp(bb.cx - rw / 2, 0, c.width - rw), y = clamp(bb.cy - rh / 2, 0, c.height - rh); const o = mk(c.width, c.height); o.getContext('2d').drawImage(c, x, y, rw, rh, 0, 0, c.width, c.height); return o.toDataURL('image/jpeg', .78); }
  return c.toDataURL('image/jpeg', .75);
}
const tilesHTML = (n, list, cur) => '<div class="chips tgrid" data-n="' + n + '">' + list.map(x => '<button class="chip tcell' + (x[0] === cur ? ' on' : '') + '" data-v="' + x[0] + '"><span class="ti">' + (x.svg || '') + '</span><span>' + (en() ? x[2] : x[1]) + '</span></button>').join('') + '</div>';
async function fillTiles(box, make) {        // make(id) -> dataURL (or null)
  for (const cell of box.querySelectorAll('.tcell')) { if (!cell.isConnected) return; const ti = cell.querySelector('.ti'); if (!ti || ti.querySelector('img,svg')) continue; let u = null; try { u = await make(cell.dataset.v); } catch (e) {} if (u && cell.isConnected) ti.innerHTML = '<img src="' + u + '" alt="">'; await sleep(0); }
}

/* =====================  LAYER KINDS  ===================== */
const FXK = new Set(['fx', 'pip', 'ba', 'img']);           // drawn under the captions
const LT = [['bar', 'شريط', 'Bar'], ['news', 'أخبار', 'News'], ['pill', 'كبسولة', 'Pills'], ['line', 'خط', 'Underline'], ['tag', 'تاج', 'Tag'], ['glass', 'زجاج', 'Glass'], ['neon', 'نيون', 'Neon'], ['minimal', 'بسيط', 'Minimal']];
L.RENDER.lt = (ctx, l, Wd, Hd, t, box) => {
  const lt = t - l.start, pin = eo(clamp(lt / .7, 0, 1)), pout = eo(clamp((l.dur - lt) / .45, 0, 1)), k = Math.min(pin, pout);
  const px = Wd * l.size * l.scale, sp = px * .62, name = l.text || '', sub = l.sub || '', c1 = l.c1, c2 = l.c2, tc = l.tc || '#fff';
  const nw = tw(ctx, name, px, l, 900), sw = sub ? tw(ctx, sub, sp, l, 600) : 0, wMax = Math.max(nw, sw), pad = px * .5;
  const bw = wMax + pad * 2, bh = px * 1.35 + (sub ? sp * 1.4 : 0);
  ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); const rtl = isAr(name);
  const reveal = (w) => { ctx.beginPath(); const ww = w * k; ctx.rect(rtl ? bw / 2 - ww : -bw / 2, -bh, ww, bh * 2); ctx.clip(); };
  const ny = sub ? -bh / 2 + px * .72 : 0, sy = bh / 2 - sp * .78, ax = rtl ? bw / 2 - pad : -bw / 2 + pad, al = rtl ? 'right' : 'left';
  ctx.globalAlpha *= clamp(k * 1.5, 0, 1);
  if (l.style === 'bar') { ctx.save(); reveal(bw + px * .3); ctx.fillStyle = 'rgba(10,6,30,.78)'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.fillStyle = c1; ctx.fillRect(rtl ? bw / 2 : -bw / 2 - px * .22, -bh / 2, px * .22, bh); ctx.restore();
    ctx.save(); reveal(bw); txt(ctx, name, ax, ny, px, l, { w: 900, al, c: tc }); if (sub) txt(ctx, sub, ax, sy, sp, l, { w: 600, al, c: c2 }); ctx.restore(); }
  else if (l.style === 'news') { const h1 = px * 1.35, h2 = sp * 1.45, w1 = nw + pad * 2, w2 = sw + pad * 2; const x1 = rtl ? bw / 2 - w1 : -bw / 2, x2 = rtl ? bw / 2 - w2 : -bw / 2;
    ctx.save(); ctx.translate((1 - k) * (rtl ? 1 : -1) * Wd * .5, 0); ctx.fillStyle = c1; ctx.fillRect(x1, -bh / 2, w1, h1); txt(ctx, name, ax, -bh / 2 + h1 / 2, px, l, { w: 900, al, c: tc }); ctx.restore();
    if (sub) { const k2 = eo(clamp((lt - .2) / .6, 0, 1)) * pout; ctx.save(); ctx.translate((1 - k2) * (rtl ? 1 : -1) * Wd * .5, 0); ctx.fillStyle = '#fff'; ctx.fillRect(x2, -bh / 2 + h1, w2, h2); txt(ctx, sub, ax, -bh / 2 + h1 + h2 / 2, sp, l, { w: 700, al, c: '#111' }); ctx.restore(); } }
  else if (l.style === 'pill') { const h1 = px * 1.3; ctx.save(); ctx.scale(k, k); ctx.fillStyle = c1; L.rr(ctx, -nw / 2 - pad, -bh / 2, nw + pad * 2, h1, h1 / 2); ctx.fill(); txt(ctx, name, 0, -bh / 2 + h1 / 2, px, l, { w: 900, c: tc });
    if (sub) { const h2 = sp * 1.4; ctx.fillStyle = c2; L.rr(ctx, -sw / 2 - pad * .7, bh / 2 - h2, sw + pad * 1.4, h2, h2 / 2); ctx.fill(); txt(ctx, sub, 0, bh / 2 - h2 / 2, sp, l, { w: 700, c: '#111' }); } ctx.restore(); }
  else if (l.style === 'line') { txt(ctx, name, ax, ny, px, l, { w: 900, al, c: tc, stroke: 'rgba(0,0,0,.35)' }); ctx.fillStyle = c1; const lw = (wMax + pad) * k; ctx.fillRect(rtl ? bw / 2 - pad - lw : -bw / 2 + pad, ny + px * .62, lw, px * .1); if (sub) txt(ctx, sub, ax, sy + sp * .25, sp, l, { w: 600, al, c: c2 }); }
  else if (l.style === 'tag') { if (sub) { const h2 = sp * 1.3, w2 = sw + pad; ctx.fillStyle = c2; ctx.fillRect(rtl ? bw / 2 - w2 : -bw / 2, -bh / 2 - h2 * .2, w2 * k, h2); txt(ctx, sub, rtl ? bw / 2 - pad / 2 : -bw / 2 + pad / 2, -bh / 2 - h2 * .2 + h2 / 2, sp, l, { w: 800, al, c: '#111' }); }
    ctx.save(); reveal(bw); txt(ctx, name, rtl ? bw / 2 : -bw / 2, bh / 2 - px * .6, px * 1.05, l, { w: 900, al, c: tc, stroke: c1 }); ctx.restore(); }
  else if (l.style === 'glass') { ctx.save(); ctx.scale(.85 + .15 * k, .85 + .15 * k); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = px * .05; L.rr(ctx, -bw / 2, -bh / 2, bw, bh, px * .35); ctx.fill(); ctx.stroke(); txt(ctx, name, ax, ny, px, l, { w: 900, al, c: tc }); if (sub) txt(ctx, sub, ax, sy, sp, l, { w: 600, al, c: c2 }); ctx.restore(); }
  else if (l.style === 'neon') { ctx.strokeStyle = c1; ctx.lineWidth = px * .06; ctx.shadowColor = c1; ctx.shadowBlur = px * .6; L.rr(ctx, -bw / 2, -bh / 2, bw * k, bh, px * .2); ctx.stroke(); ctx.shadowBlur = 0; txt(ctx, name, ax, ny, px, l, { w: 900, al, c: '#fff', glow: c1 }); if (sub) txt(ctx, sub, ax, sy, sp, l, { w: 600, al, c: c2, glow: c2 }); }
  else { txt(ctx, name, ax, ny, px, l, { w: 900, al, c: tc, stroke: 'rgba(0,0,0,.3)' }); if (sub) { txt(ctx, sub, ax, sy, sp, l, { w: 500, al, c: c2 }); } ctx.fillStyle = c1; ctx.fillRect(rtl ? bw / 2 + px * .2 : -bw / 2 - px * .3, -bh / 2, px * .08, bh * k); }
  box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: bw, h: bh, rot: l.rot || 0 });
};

const PROG = [['bottom', 'خط تحت', 'Bottom line'], ['top', 'خط فوق', 'Top line'], ['seg', 'أجزاء', 'Segments'], ['glow', 'متوهج', 'Glowing'], ['circle', 'دايرة', 'Circle'], ['dots', 'نقط', 'Dots']];
L.RENDER.prog = (ctx, l, Wd, Hd, t, box) => {
  const p = clamp((t - l.start) / Math.max(.1, l.dur), 0, 1), th = Wd * (l.th || .012) * l.scale, c1 = l.c1, c2 = l.c2 || 'rgba(255,255,255,.25)';
  if (l.style === 'circle') { const R = Wd * .07 * l.scale, x = l.x * Wd, y = l.y * Hd; ctx.lineWidth = R * .22; ctx.strokeStyle = c2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke(); ctx.strokeStyle = c1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    if (l.pct) txt(ctx, Math.round(p * 100) + '%', x, y, R * .55, l, { w: 900 }); box.push({ id: l.id, cx: x, cy: y, w: R * 2.6, h: R * 2.6, rot: 0 }); return; }
  const y = (l.style === 'top' ? .012 : l.style === 'bottom' ? .988 : l.y) * Hd, m = l.style === 'top' || l.style === 'bottom' ? 0 : Wd * .08, w = Wd - m * 2, x0 = m;
  if (l.style === 'seg') { const n = Math.max(2, l.n || 5), g = Wd * .012, sw = (w - g * (n - 1)) / n; for (let i = 0; i < n; i++) { const f = clamp(p * n - i, 0, 1); ctx.fillStyle = c2; L.rr(ctx, x0 + i * (sw + g), y - th / 2, sw, th, th / 2); ctx.fill(); if (f > 0) { ctx.fillStyle = c1; L.rr(ctx, x0 + i * (sw + g), y - th / 2, sw * f, th, th / 2); ctx.fill(); } } }
  else if (l.style === 'dots') { const n = Math.max(3, l.n || 8), gap = w / (n - 1); for (let i = 0; i < n; i++) { const on = p * (n - 1) >= i - .001; ctx.fillStyle = on ? c1 : c2; ctx.beginPath(); ctx.arc(x0 + i * gap, y, th * (on ? .9 : .6), 0, 7); ctx.fill(); } }
  else { ctx.fillStyle = c2; ctx.fillRect(x0, y - th / 2, w, th); if (l.style === 'glow') { ctx.shadowColor = c1; ctx.shadowBlur = th * 2.5; const gr = ctx.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, l.c2 && l.c2[0] === '#' ? l.c2 : c1); gr.addColorStop(1, c1); ctx.fillStyle = gr; } else ctx.fillStyle = c1;
    const ww = w * p, rtl = l.dir === 'rtl'; ctx.fillRect(rtl ? x0 + w - ww : x0, y - th / 2, ww, th); ctx.shadowBlur = 0; }
  box.push({ id: l.id, cx: Wd / 2, cy: y, w: Wd, h: Math.max(th * 3, Wd * .05), rot: 0 });
};

const NUMS = [['plain', 'كبير', 'Big'], ['box', 'بوكس', 'Box'], ['ring', 'دايرة', 'Ring'], ['glow', 'متوهج', 'Glow']];
const fmtNum = (v, d, sep) => { let s = v.toFixed(d); if (sep) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); } return s; };
L.RENDER.num = (ctx, l, Wd, Hd, t, box) => {
  const run = Math.max(.2, Math.min(l.dur, l.run || l.dur * .8)), p = eo(clamp((t - l.start) / run, 0, 1)), v = l.a + (l.b - l.a) * p;
  const s = (l.pre || '') + fmtNum(v, l.dec || 0, l.sep) + (l.suf || ''), px = Wd * l.size * l.scale;
  ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); blockAnim(ctx, l, t, px * 3);
  const w = tw(ctx, s, px, l, 900);
  if (l.style === 'box') { ctx.fillStyle = l.c2; L.rr(ctx, -w / 2 - px * .4, -px * .75, w + px * .8, px * 1.5, px * .3); ctx.fill(); txt(ctx, s, 0, 0, px, l, { w: 900, c: l.c1 }); }
  else if (l.style === 'ring') { const R = Math.max(w * .62, px * 1.3); ctx.lineWidth = px * .18; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke(); ctx.strokeStyle = l.c2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke(); txt(ctx, s, 0, 0, px, l, { w: 900, c: l.c1 }); }
  else if (l.style === 'glow') txt(ctx, s, 0, 0, px, l, { w: 900, c: '#fff', glow: l.c2 });
  else txt(ctx, s, 0, 0, px, l, { w: 900, c: l.c1, stroke: 'rgba(0,0,0,.55)' });
  if (l.cap) txt(ctx, l.cap, 0, px * 1.05 + (l.style === 'ring' ? px * .5 : 0), px * .34, l, { w: 700, c: l.c1 });
  box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: Math.max(w, px * 2) + px, h: px * 2.2, rot: l.rot || 0 });
};

const EMOJI = '😂 🤣 😍 🥰 😎 🤩 🥳 😱 😭 😡 🤯 🤔 🙄 😴 🤫 🫡 👍 👎 👏 🙌 🙏 💪 👀 👇 👉 👆 ✌️ 🤝 ❤️ 💔 💯 🔥 ✨ ⭐ 🌟 ⚡ 💥 💫 🎉 🎁 🏆 🥇 💰 💸 📈 📉 ✅ ❌ ⚠️ ❗ ❓ 💡 📌 📍 🎬 🎥 📸 🎵 🎧 📱 💻 ⏰ 🚀 🌍 🍕 ☕ 🇪🇬 🇸🇦 🇦🇪'.split(' ');
L.RENDER.stk = (ctx, l, Wd, Hd, t, box) => {
  const px = Wd * l.size * l.scale; ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); blockAnim(ctx, l, t, px * 2);
  ctx.font = Math.round(px) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (l.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = px * .15; ctx.shadowOffsetY = px * .05; } ctx.fillText(l.text, 0, 0);
  box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: px * 1.3, h: px * 1.3, rot: l.rot || 0 });
};

const SOC = [['follow', 'تابعني', 'Follow'], ['subscribe', 'اشترك', 'Subscribe'], ['like', 'لايك', 'Like'], ['comment', 'كومنت', 'Comment'], ['share', 'شير', 'Share'], ['bell', 'الجرس', 'Bell']];
function icon(ctx, type, s, c) {       // simple generic icons (no brand logos)
  ctx.save(); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = s * .12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (type === 'heart') { ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s * .9, -s * .2, -s * .35, -s * .75, 0, -s * .3); ctx.bezierCurveTo(s * .35, -s * .75, s * .9, -s * .2, 0, s * .35); ctx.fill(); }
  else if (type === 'bubble') { ctx.beginPath(); ctx.ellipse(0, -s * .05, s * .5, s * .38, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * .25, s * .2); ctx.lineTo(-s * .38, s * .48); ctx.lineTo(-s * .02, s * .3); ctx.fill(); }
  else if (type === 'share') { ctx.beginPath(); ctx.moveTo(s * .45, -s * .05); ctx.lineTo(0, -s * .45); ctx.lineTo(0, -s * .22); ctx.bezierCurveTo(-s * .35, -s * .2, -s * .5, s * .1, -s * .45, s * .42); ctx.bezierCurveTo(-s * .3, s * .12, -s * .1, s * .1, 0, s * .1); ctx.lineTo(0, s * .32); ctx.closePath(); ctx.fill(); }
  else if (type === 'bell') { ctx.beginPath(); ctx.moveTo(-s * .38, s * .25); ctx.quadraticCurveTo(-s * .3, s * .1, -s * .3, -s * .1); ctx.quadraticCurveTo(-s * .3, -s * .45, 0, -s * .45); ctx.quadraticCurveTo(s * .3, -s * .45, s * .3, -s * .1); ctx.quadraticCurveTo(s * .3, s * .1, s * .38, s * .25); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, s * .34, s * .1, 0, 7); ctx.fill(); }
  else if (type === 'user') { ctx.beginPath(); ctx.arc(0, -s * .18, s * .2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, s * .3, s * .36, s * .22, 0, Math.PI, 0); ctx.fill(); }
  else if (type === 'play') { ctx.beginPath(); ctx.moveTo(-s * .2, -s * .3); ctx.lineTo(s * .32, 0); ctx.lineTo(-s * .2, s * .3); ctx.closePath(); ctx.fill(); }
  else if (type === 'hand') { ctx.beginPath(); ctx.moveTo(-s * .1, -s * .45); ctx.lineTo(s * .05, s * .2); ctx.lineTo(s * .4, s * .05); ctx.lineTo(s * .3, s * .45); ctx.lineTo(-s * .25, s * .45); ctx.lineTo(-s * .35, s * .15); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
L.RENDER.soc = (ctx, l, Wd, Hd, t, box) => {
  const lt = t - l.start, px = Wd * l.size * l.scale, k = inOut(l, t, .45, .3); const c1 = l.c1, tc = l.tc || '#fff';
  ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); ctx.globalAlpha *= clamp(k * 1.4, 0, 1); const pop = eb(clamp(lt / .5, 0, 1)); ctx.scale(pop, pop);
  const tap = l.dur * .45, done = lt > tap; const press = Math.abs(lt - tap) < .12 ? .9 : 1;
  if (l.style === 'follow' || l.style === 'subscribe') {
    const label = l.style === 'follow' ? (done ? (l.t2 || tr('بتتابع ✓', 'Following ✓')) : (l.text || tr('تابعني', 'Follow'))) : (done ? (l.t2 || tr('مشترك ✓', 'Subscribed ✓')) : (l.text || tr('اشترك', 'Subscribe')));
    const handle = l.handle || BK.handle || ''; const w = tw(ctx, label, px, l, 900) + px * 2.2, h = px * 1.8;
    ctx.save(); ctx.scale(press, press); ctx.fillStyle = done ? 'rgba(80,80,90,.92)' : c1; L.rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill(); icon(ctx, l.style === 'follow' ? 'user' : 'bell', px * 1.1, tc); ctx.restore();
    ctx.save(); ctx.translate(-w / 2 + h * .55, 0); icon(ctx, l.style === 'follow' ? 'user' : 'bell', px * 1.1, tc); ctx.restore();
    txt(ctx, label, px * .45, 0, px, l, { w: 900, c: tc });
    if (handle) txt(ctx, handle, 0, -h * .95, px * .7, l, { w: 800, c: '#fff', stroke: 'rgba(0,0,0,.5)' });
    const cx = w * .25, cy = h * .35 + (1 - clamp((lt - tap + .5) / .5, 0, 1)) * h * 1.2; if (lt > tap - .6 && lt < tap + .5) { ctx.save(); ctx.translate(cx, cy); icon(ctx, 'hand', px * 1.3, '#fff'); ctx.restore(); }
    box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: w * 1.1, h: h * 2.6, rot: l.rot || 0 }); return;
  }
  const kind = { like: 'heart', comment: 'bubble', share: 'share', bell: 'bell' }[l.style] || 'heart'; const R = px * 1.4;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.save(); if (kind === 'bell') ctx.rotate(Math.sin(lt * 18) * .25 * Math.max(0, 1 - (lt % 1.6) / .8)); const bump = done ? 1 + .25 * Math.max(0, 1 - (lt - tap) / .3) : press; ctx.scale(bump, bump);
  icon(ctx, kind, R * 1.15, done && kind === 'heart' ? c1 : '#fff'); ctx.restore();
  if (done && kind === 'heart') for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = R * (1.1 + (lt - tap) * 2.2), al = clamp(1 - (lt - tap) / .7, 0, 1); if (al <= 0) break; ctx.globalAlpha = al; ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, R * .1, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  const cnt = l.text || ''; if (cnt) txt(ctx, cnt, 0, R * 1.55, px * .75, l, { w: 900, c: tc, stroke: 'rgba(0,0,0,.5)' });
  box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: R * 2.4, h: R * 3, rot: l.rot || 0 });
};

const NOTI = [['dark', 'غامق', 'Dark'], ['light', 'فاتح', 'Light'], ['color', 'بلون البراند', 'Brand color']];
L.RENDER.notif = (ctx, l, Wd, Hd, t, box) => {
  const lt = t - l.start, kin = eb(clamp(lt / .55, 0, 1)), kout = eo(clamp((l.dur - lt) / .4, 0, 1)), k = Math.min(kin, kout);
  const w = Wd * .9 * l.scale, px = Wd * .034 * l.scale, h = px * 4.4, x = l.x * Wd, y0 = l.y * Hd; const y = y0 - (1 - k) * (y0 + h);
  const dark = l.style !== 'light', bg = l.style === 'color' ? l.c1 : dark ? 'rgba(28,28,34,.92)' : 'rgba(250,250,252,.95)', fg = dark || l.style === 'color' ? '#fff' : '#111';
  ctx.save(); ctx.translate(x, y); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = px; ctx.fillStyle = bg; L.rr(ctx, -w / 2, -h / 2, w, h, px * 1.1); ctx.fill(); ctx.shadowBlur = 0;
  const rtl = isAr((l.app || '') + (l.text || '')), ix = rtl ? w / 2 - px * 2.4 : -w / 2 + px * 2.4, R = px * 1.45;
  ctx.fillStyle = l.c2 || '#7B2FF7'; L.rr(ctx, ix - R, -R, R * 2, R * 2, R * .45); ctx.fill(); ctx.font = Math.round(R * 1.15) + 'px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(l.icon || '💬', ix, R * .08);
  const tx = rtl ? ix - R - px * .8 : ix + R + px * .8, al = rtl ? 'right' : 'left';
  txt(ctx, l.app || 'Waty', tx, -px * 1.05, px * .8, l, { w: 600, al, c: dark ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.55)' });
  txt(ctx, l.title || '', tx, px * .05, px, l, { w: 800, al, c: fg });
  txt(ctx, (l.text || '').slice(0, 60), tx, px * 1.2, px * .9, l, { w: 500, al, c: fg });
  txt(ctx, l.when || tr('دلوقتي', 'now'), rtl ? -w / 2 + px * 1.2 : w / 2 - px * 1.2, -px * 1.05, px * .75, l, { w: 500, al: rtl ? 'left' : 'right', c: dark ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.45)' });
  ctx.restore(); box.push({ id: l.id, cx: x, cy: y, w, h, rot: 0 });
};

const CHATS = [['green', 'أخضر', 'Green'], ['blue', 'أزرق', 'Blue'], ['purple', 'بنفسجي', 'Purple'], ['dark', 'غامق', 'Dark']];
const CHC = { green: ['#25D366', '#2a2f32', '#0b141a'], blue: ['#0A84FF', '#3a3a3c', '#000000'], purple: ['#7B2FF7', '#2b2440', '#120a24'], dark: ['#3a3a40', '#1f1f24', '#0e0e12'] };
L.RENDER.chat = (ctx, l, Wd, Hd, t, box) => {
  const lt = t - l.start, lines = (l.text || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10); const col = CHC[l.style] || CHC.green;
  const w = Wd * .86 * l.scale, px = Wd * .036 * l.scale, per = Math.max(.6, (l.dur - .8) / Math.max(1, lines.length));
  const shown = lines.map((s, i) => ({ me: s[0] === '>', s: s.replace(/^[>\-]\s*/, ''), t0: .4 + i * per })).filter(m => lt >= m.t0 - (m.me ? 0 : .55));
  ctx.translate(l.x * Wd, l.y * Hd); ctx.globalAlpha *= clamp(inOut(l, t, .3, .3) * 1.5, 0, 1);
  const bubbles = []; let total = 0; const maxW = w * .72;
  for (const m of shown) { const typing = !m.me && lt < m.t0; ctx.font = font(l, px, 600); const words = m.s.split(' '); const rows = []; let row = '';
    for (const wd of words) { const tst = row ? row + ' ' + wd : wd; if (ctx.measureText(tst).width > maxW - px * 1.6 && row) { rows.push(row); row = wd; } else row = tst; } if (row) rows.push(row);
    const bw = typing ? px * 3.4 : Math.min(maxW, Math.max(...rows.map(r => ctx.measureText(r).width)) + px * 1.6), bh = typing ? px * 2 : rows.length * px * 1.35 + px * .9; bubbles.push({ m, rows, bw, bh, typing }); total += bh + px * .5; }
  const hh = px * 2.6, H = Math.max(total + hh + px, px * 8); let y = -H / 2;
  ctx.fillStyle = col[2] + 'e6'; L.rr(ctx, -w / 2, y, w, H, px); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.08)'; L.rr(ctx, -w / 2, y, w, hh, px); ctx.fill(); ctx.fillStyle = l.c1 || '#888'; ctx.beginPath(); ctx.arc(-w / 2 + px * 1.6, y + hh / 2, px * .85, 0, 7); ctx.fill();
  txt(ctx, l.who || tr('صاحبي', 'Friend'), -w / 2 + px * 3, y + hh / 2, px * .95, l, { w: 800, al: 'left' }); y += hh + px * .5;
  const skip = Math.max(0, total - (H - hh - px)); y -= skip;
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -H / 2 + hh, w, H - hh); ctx.clip();
  for (const b of bubbles) { const pop = eb(clamp((lt - (b.typing ? b.m.t0 - .55 : b.m.t0)) / .25, 0, 1)); const x = b.m.me ? w / 2 - px * .7 - b.bw : -w / 2 + px * .7;
    ctx.save(); ctx.translate(x + (b.m.me ? b.bw : 0), y); ctx.scale(pop, pop); ctx.translate(-(b.m.me ? b.bw : 0), 0); ctx.fillStyle = b.m.me ? col[0] : col[1]; L.rr(ctx, 0, 0, b.bw, b.bh, px * .7); ctx.fill();
    if (b.typing) for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (.35 + .65 * Math.max(0, Math.sin(lt * 8 - i))) + ')'; ctx.beginPath(); ctx.arc(px * (1 + i * .7), b.bh / 2, px * .22, 0, 7); ctx.fill(); }
    else b.rows.forEach((r, i) => { const rtl = isAr(r); txt(ctx, r, rtl ? b.bw - px * .8 : px * .8, px * .45 + px * .68 + i * px * 1.35, px, l, { w: 600, al: rtl ? 'right' : 'left' }); });
    ctx.restore(); y += b.bh + px * .5; }
  ctx.restore(); box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w, h: H, rot: 0 });
};

const LOGOA = [['pop', 'بوب', 'Pop'], ['spin', 'لفة', 'Spin'], ['blur', 'بلور', 'Blur in'], ['glitch', 'جليتش', 'Glitch'], ['sweep', 'لمعة', 'Light sweep'], ['drop', 'وقعة', 'Drop'], ['zoomOut', 'زووم أوت', 'Zoom out'], ['circle', 'دايرة', 'Circle reveal']];
L.RENDER.logo = (ctx, l, Wd, Hd, t, box) => {
  const im = imgOf(l.key || 'brand'); const lt = t - l.start, p = clamp(lt / (l.inD || 1), 0, 1), out = eo(clamp((l.dur - lt) / .4, 0, 1));
  const S0 = Wd * l.size * l.scale; let w = S0, h = S0; if (im) { const r = im.naturalWidth / im.naturalHeight; if (r > 1) h = S0 / r; else w = S0 * r; }
  ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); ctx.globalAlpha *= out;
  const draw = () => { if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h); else { ctx.fillStyle = BK.c1; L.rr(ctx, -w / 2, -h / 2, w, h, w * .2); ctx.fill(); txt(ctx, tr('لوجو', 'LOGO'), 0, 0, w * .22, l, { w: 900 }); } };
  if (l.glow) { ctx.shadowColor = l.glowC || BK.c1; ctx.shadowBlur = S0 * .15; }
  const a = l.style;
  if (a === 'pop') { const s = eb(p); ctx.scale(s, s); draw(); }
  else if (a === 'spin') { const q = eo(p); ctx.rotate((1 - q) * Math.PI * 2); ctx.scale(q, q); draw(); }
  else if (a === 'blur') { const q = eo(p); ctx.globalAlpha *= q; ctx.scale(1.25 - .25 * q, 1.25 - .25 * q); if (q < 1) { const c = mk(w / 6 + 2, h / 6 + 2), g = c.getContext('2d'); if (im) g.drawImage(im, 0, 0, c.width, c.height); ctx.globalAlpha *= 1 - q; ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.globalAlpha /= Math.max(.01, 1 - q); ctx.globalAlpha *= q; } draw(); }
  else if (a === 'glitch') { if (p < 1) { for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha *= .6; ctx.translate((rnd(i, Math.floor(lt * 20)) - .5) * w * .3 * (1 - p), 0); ctx.globalCompositeOperation = 'lighter'; draw(); ctx.restore(); } } draw(); }
  else if (a === 'sweep') { ctx.globalAlpha *= eo(clamp(p * 2, 0, 1)); draw(); const sx = -w + 3 * w * clamp((lt - .3) / .8, 0, 1); ctx.save(); ctx.globalCompositeOperation = 'source-atop'; const gr = ctx.createLinearGradient(sx - w * .3, 0, sx + w * .3, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); }
  else if (a === 'drop') { const q = L.el ? L.el(p) : eb(p); ctx.translate(0, -(1 - q) * Hd * .5); draw(); }
  else if (a === 'zoomOut') { const q = eo(p); ctx.globalAlpha *= q; ctx.scale(3 - 2 * q, 3 - 2 * q); draw(); }
  else { const q = eo(p); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Math.hypot(w, h) * .55 * q, 0, 7); ctx.clip(); draw(); ctx.restore(); ctx.strokeStyle = l.glowC || BK.c1; ctx.lineWidth = S0 * .03; ctx.beginPath(); ctx.arc(0, 0, Math.hypot(w, h) * .55 * q, 0, 7); if (q < 1) ctx.stroke(); }
  ctx.shadowBlur = 0; box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w: w * 1.1, h: h * 1.1, rot: l.rot || 0 });
};

/* ---------- drawn under captions: effects, split / PiP, before-after, images ---------- */
const PIPL = [['free', 'أوفرلاي حر', 'Free overlay'], ['top', 'نص فوق', 'Top half'], ['bottom', 'نص تحت', 'Bottom half'], ['left', 'نص شمال', 'Left half'], ['right', 'نص يمين', 'Right half'], ['pipTR', 'صغير فوق يمين', 'PiP top right'], ['pipTL', 'صغير فوق شمال', 'PiP top left'], ['pipBR', 'صغير تحت يمين', 'PiP bottom right'], ['circle', 'دايرة', 'Circle']];
function pipRect(l, Wd, Hd) {
  const st = l.style;
  if (st === 'free') { const m = mediaImg(l.src); const ar = m ? m[2] / m[1] : 1; const w = Wd * .5 * l.scale, h = w * ar; return [l.x * Wd - w / 2, l.y * Hd - h / 2, w, h]; } if (st === 'top') return [0, 0, Wd, Hd / 2]; if (st === 'bottom') return [0, Hd / 2, Wd, Hd / 2]; if (st === 'left') return [0, 0, Wd / 2, Hd]; if (st === 'right') return [Wd / 2, 0, Wd / 2, Hd];
  const w = Wd * .38 * l.scale, h = st === 'circle' ? w : w * 16 / 9 * .75; return [l.x * Wd - w / 2, l.y * Hd - h / 2, w, h];
}
function coverDraw(g, img, iw, ih, x, y, w, h) { const r = Math.max(w / iw, h / ih), dw = iw * r, dh = ih * r; g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
function mediaImg(id) { const s = W.src(id); if (!s) return null; if (s.kind === 'image') return s.img && [s.img, s.w, s.h]; const e = s.els[0]; if (!e || e.readyState < 2 || !e.videoWidth) return null; return [e, e.videoWidth, e.videoHeight]; }
let KEYC = null;
function keyed(m, l, w, h) { if (l.rmbg && W.seg) { const r0 = W.seg(m, l); if (r0) return r0; } if (!l.key) return null; const mx = 420, r = Math.min(1, mx / Math.max(w, h)); const cw = Math.max(2, Math.round(w * r)), ch = Math.max(2, Math.round(h * r)); if (!KEYC) KEYC = mk(cw, ch); if (KEYC.width !== cw || KEYC.height !== ch) { KEYC.width = cw; KEYC.height = ch; } const g = KEYC.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, cw, ch); coverDraw(g, m[0], m[1], m[2], 0, 0, cw, ch);
  let d; try { d = g.getImageData(0, 0, cw, ch); } catch (e) { return KEYC; } const px = d.data, kc = (l.kc || '#00ff00').replace('#', ''), kr = parseInt(kc.slice(0, 2), 16), kg = parseInt(kc.slice(2, 4), 16), kb = parseInt(kc.slice(4, 6), 16); const tol = (l.kt ?? .35) * 255, soft = tol * .5;
  for (let i = 0; i < px.length; i += 4) { const dr = px[i] - kr, dg = px[i + 1] - kg, db = px[i + 2] - kb; const dist = Math.sqrt(dr * dr + dg * dg + db * db) * .58; if (dist < tol) px[i + 3] = 0; else if (dist < tol + soft) { px[i + 3] = Math.round(255 * (dist - tol) / soft); if (kg > kr && kg > kb) px[i + 1] = Math.min(px[i + 1], (px[i] + px[i + 2]) / 2 + 20); } }
  g.putImageData(d, 0, 0); return KEYC; }
let NOISE = null; const noiseC = () => { if (NOISE) return NOISE; NOISE = mk(256, 256); const g = NOISE.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return NOISE; };
let TMP = null, SMALL = null;
function tmpOf(cv) { if (!TMP || TMP.width !== cv.width || TMP.height !== cv.height) TMP = mk(cv.width, cv.height); const g = TMP.getContext('2d'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(cv, 0, 0); return TMP; }
function blurInto(g, src, Wd, Hd, k) { const f = Math.max(2, Math.round(2 + k * 22)); if (!SMALL) SMALL = mk(8, 8); SMALL.width = Math.max(2, Math.round(Wd / f)); SMALL.height = Math.max(2, Math.round(Hd / f)); const s = SMALL.getContext('2d'); s.imageSmoothingEnabled = true; s.drawImage(src, 0, 0, SMALL.width, SMALL.height); g.imageSmoothingEnabled = true; g.drawImage(SMALL, 0, 0, Wd, Hd); }
function tint(g, src, Wd, Hd, color, dx) { const c = mk(Wd, Hd), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, Wd, Hd); x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(c, dx, 0); g.restore(); }
function rgbSplit(g, src, Wd, Hd, d) { g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); tint(g, src, Wd, Hd, '#ff0000', -d); tint(g, src, Wd, Hd, '#00ff00', 0); tint(g, src, Wd, Hd, '#0000ff', d); g.restore(); }
function particles(g, Wd, Hd, lt, n, kind, amt) {
  for (let i = 0; i < n; i++) { const sp = .3 + rnd(i, 1) * .7; let x = rnd(i, 2) * Wd, y; const s = Wd * (kind === 'bokeh' ? .03 + rnd(i, 3) * .06 : kind === 'snow' ? .004 + rnd(i, 3) * .008 : .008 + rnd(i, 3) * .01);
    if (kind === 'snow') { y = ((rnd(i, 4) + lt * sp * .15) % 1) * Hd; x += Math.sin(lt * sp * 2 + i) * Wd * .02; g.fillStyle = 'rgba(255,255,255,' + (.5 + .5 * sp) * amt + ')'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    else if (kind === 'confetti') { y = ((rnd(i, 4) + lt * sp * .3) % 1.1 - .05) * Hd; g.save(); g.translate(x + Math.sin(lt * 3 + i) * Wd * .03, y); g.rotate(lt * 4 * sp + i); g.globalAlpha = amt; g.fillStyle = ['#FF3B5C', '#FFC531', '#2EE59D', '#38D7FF', '#B47BFF'][i % 5]; g.fillRect(-s, -s * .5, s * 2, s); g.restore(); }
    else if (kind === 'bokeh') { y = (rnd(i, 4) + Math.sin(lt * .4 * sp + i) * .05) * Hd; g.globalAlpha = (.12 + .18 * (.5 + .5 * Math.sin(lt * sp * 2 + i))) * amt; g.fillStyle = ['#FFD27A', '#FF9AE0', '#9AD8FF', '#FFFFFF'][i % 4]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.globalAlpha = 1; }
    else { const tw2 = Math.max(0, Math.sin(lt * (2 + sp * 4) + i * 1.7)); if (tw2 < .2) continue; y = rnd(i, 4) * Hd; g.save(); g.translate(x, y); g.globalAlpha = tw2 * amt; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = s * 3; g.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s * .35 : s * 2.2 * tw2, a = k / 8 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); } }
}
const FX = [
  // intro / outro
  ['fadeB', 'من أسود', 'From black', 'in'], ['fadeW', 'من أبيض', 'From white', 'in'], ['blurIn', 'بلور دخول', 'Blur in', 'in'], ['zoomIn', 'زووم دخول', 'Zoom in', 'in'], ['flashIn', 'فلاش دخول', 'Flash in', 'in'], ['irisIn', 'فتحة دايرة', 'Iris open', 'in'], ['barsIn', 'ستارة', 'Curtain open', 'in'], ['glitchIn', 'جليتش دخول', 'Glitch in', 'in'], ['spinIn', 'لف دخول', 'Spin in', 'in'],
  ['toB', 'لأسود', 'To black', 'out'], ['toW', 'لأبيض', 'To white', 'out'], ['blurOut', 'بلور خروج', 'Blur out', 'out'], ['zoomOut', 'زووم خروج', 'Zoom out', 'out'], ['irisOut', 'قفلة دايرة', 'Iris close', 'out'], ['barsOut', 'ستارة تقفل', 'Curtain close', 'out'], ['glitchOut', 'جليتش خروج', 'Glitch out', 'out'],
  // effects
  ['shake', 'اهتزاز', 'Shake', 'fx'], ['pulse', 'نبض زووم', 'Zoom pulse', 'fx'], ['beat', 'دقة قلب', 'Heartbeat', 'fx'], ['glitch', 'جليتش', 'Glitch', 'fx'], ['rgb', 'فصل ألوان', 'RGB split', 'fx'], ['vhs', 'VHS', 'VHS', 'fx'], ['film', 'فيلم قديم', 'Old film', 'fx'], ['grain', 'حبيبات', 'Film grain', 'fx'],
  ['vig', 'فينيت', 'Vignette', 'fx'], ['leak', 'تسريب ضوء', 'Light leak', 'fx'], ['strobe', 'ستروب', 'Strobe', 'fx'], ['blur', 'بلور', 'Blur', 'fx'], ['pixel', 'بكسل', 'Pixelate', 'fx'], ['mirror', 'مراية', 'Mirror', 'fx'], ['three', '3 شاشات', '3 screens', 'fx'], ['bw', 'أبيض وأسود', 'Black & white', 'fx'],
  ['push', 'زووم بطيء', 'Slow push', 'fx'], ['rainbow', 'قوس قزح', 'Rainbow', 'fx'], ['snow', 'تلج', 'Snow', 'fx'], ['confetti', 'كونفيتي', 'Confetti', 'fx'], ['sparkle', 'لمعة', 'Sparkles', 'fx'], ['bokeh', 'بوكيه', 'Bokeh', 'fx'], ['scan', 'شاشة قديمة', 'CRT', 'fx'], ['dream', 'حلم', 'Dreamy', 'fx'],
];
['shake','pulse','beat'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = k === 'shake' ? 'shake' : 'zoom'; }); ['glitch','rgb','strobe'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'flash'; }); ['vhs','film','grain','scan'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'retro'; }); ['vig','leak','dream'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'light'; }); ['blur','pixel'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'blur'; }); ['mirror','three'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'distort'; }); ['bw','rainbow'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'color'; }); ['snow','confetti','sparkle','bokeh'].forEach(k => { const f = FX.find(x => x[0] === k); if (f) f[4] = 'parts'; }); FX.find(x => x[0] === 'push')[4] = 'zoom';
FX.push(
  ['zoomLens', 'زووم لينس', 'Zoom lens', 'fx', 'zoom'], ['zoomBlur', 'زووم بلور', 'Zoom blur', 'fx', 'zoom'], ['zoomShake', 'زووم واهتزاز', 'Zoom shake', 'fx', 'zoom'], ['zoomBounce', 'زووم نطّاط', 'Zoom bounce', 'fx', 'zoom'], ['dolly', 'دولي', 'Dolly in', 'fx', 'zoom'], ['zoomOutP', 'زووم أوت نبض', 'Zoom-out pulse', 'fx', 'zoom'],
  ['retro', 'ريترو', 'Retro', 'fx', 'retro'], ['vhs2', 'VHS تراكينج', 'VHS tracking', 'fx', 'retro'], ['polaroid', 'بولارويد', 'Polaroid', 'fx', 'retro'], ['sepia', 'سيبيا', 'Sepia', 'fx', 'retro'], ['film8', 'فيلم 8 ملي', '8mm film', 'fx', 'retro'], ['lofi', 'لو-فاي', 'Lo-fi', 'fx', 'retro'], ['burn', 'حرق فيلم', 'Film burn', 'fx', 'retro'],
  ['flicker', 'فليكر', 'Flicker', 'fx', 'flash'], ['flickB', 'فليكر أسود', 'Black flicker', 'fx', 'flash'], ['strobeC', 'ستروب ألوان', 'Colour strobe', 'fx', 'flash'], ['flashW', 'فلاش أبيض', 'White flash', 'fx', 'flash'], ['flashBeat', 'فلاش مع البيت', 'Beat flash', 'fx', 'flash'], ['lightF', 'لمبة بتترعش', 'Light flicker', 'fx', 'flash'],
  ['leak2', 'تسريب وردي', 'Pink leak', 'fx', 'light'], ['leakSide', 'تسريب جانبي', 'Side leak', 'fx', 'light'], ['flare', 'فلير عدسة', 'Lens flare', 'fx', 'light'], ['prism', 'بريزم', 'Prism', 'fx', 'light'], ['glow', 'توهج', 'Glow', 'fx', 'light'], ['sunrays', 'أشعة', 'Sun rays', 'fx', 'light'],
  ['motion', 'موشن بلور', 'Motion blur', 'fx', 'blur'], ['radial', 'بلور دايري', 'Radial blur', 'fx', 'blur'], ['tilt', 'تلت شيفت', 'Tilt-shift', 'fx', 'blur'], ['blurP', 'بلور نبض', 'Blur pulse', 'fx', 'blur'], ['focus', 'فوكس', 'Focus pull', 'fx', 'blur'],
  ['wobble', 'تموّج', 'Wobble', 'fx', 'distort'], ['ripple', 'موج مية', 'Ripple', 'fx', 'distort'], ['kaleido', 'كاليدوسكوب', 'Kaleidoscope', 'fx', 'distort'], ['mirrorV', 'مراية فوق وتحت', 'Mirror vertical', 'fx', 'distort'], ['four', '4 شاشات', '4 screens', 'fx', 'distort'], ['slices', 'شرايح', 'Slices', 'fx', 'distort'],
  ['invert', 'عكس الألوان', 'Invert', 'fx', 'color'], ['duo', 'لونين', 'Duotone', 'fx', 'color'], ['hue', 'ألوان متغيرة', 'Hue cycle', 'fx', 'color'], ['night', 'رؤية ليلية', 'Night vision', 'fx', 'color'], ['thermal', 'حراري', 'Thermal', 'fx', 'color'], ['bars', 'سينما (شرايط)', 'Cinema bars', 'fx', 'color'],
  ['hearts', 'قلوب', 'Hearts', 'fx', 'parts'], ['stars', 'نجوم', 'Stars', 'fx', 'parts'], ['rain', 'مطر', 'Rain', 'fx', 'parts'], ['dust', 'غبار', 'Dust', 'fx', 'parts'], ['rec', 'كاميرا REC', 'REC camera', 'fx', 'parts'], ['count', 'عدّ تنازلي', 'Countdown', 'fx', 'parts'],
  ['quake', 'زلزال', 'Earthquake', 'fx', 'shake'], ['hand', 'كاميرا في الإيد', 'Handheld', 'fx', 'shake']
);
const FXCAT = [['all', 'الكل', 'All'], ['zoom', 'زووم', 'Zoom'], ['retro', 'ريترو', 'Retro'], ['flash', 'فلاش وفليكر', 'Flash'], ['light', 'إضاءة', 'Light'], ['blur', 'بلور', 'Blur'], ['distort', 'تشويه', 'Distort'], ['color', 'ألوان', 'Colour'], ['parts', 'جزيئات', 'Particles'], ['shake', 'اهتزاز', 'Shake']];
const FXO = {}; FX.forEach(f => FXO[f[0]] = f);
function applyFx(g, cv, l, t, Wd, Hd) {
  const f = FXO[l.type]; if (!f) return; const lt = clamp(t - l.start, 0, l.dur), p = clamp(lt / Math.max(.05, l.dur), 0, 1), amt = l.amt ?? 1;
  const kIn = 1 - eo(p), kOut = eo(p); const k = f[3] === 'in' ? kIn : f[3] === 'out' ? kOut : amt; const ty = l.type;
  if (!k && f[3] !== 'fx') return;
  const src = tmpOf(cv); g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const redraw = (fn) => { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); g.save(); fn(); g.drawImage(src, 0, 0); g.restore(); };
  switch (ty) {
    case 'fadeB': case 'toB': g.fillStyle = 'rgba(0,0,0,' + k + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'fadeW': case 'toW': g.fillStyle = 'rgba(255,255,255,' + k + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'blurIn': case 'blurOut': blurInto(g, src, Wd, Hd, k); break;
    case 'zoomIn': case 'zoomOut': { const s = 1 + .45 * k; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); g.fillStyle = 'rgba(0,0,0,' + k * .35 + ')'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'flashIn': g.fillStyle = 'rgba(255,255,255,' + Math.pow(k, .6) + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'irisIn': case 'irisOut': { const R = Math.hypot(Wd, Hd) * .52 * (1 - k); g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, Wd, Hd); g.arc(Wd / 2, Hd / 2, Math.max(0, R), 0, Math.PI * 2, true); g.fill('evenodd'); break; }
    case 'barsIn': case 'barsOut': { const h = Hd / 2 * k; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, h); g.fillRect(0, Hd - h, Wd, h); break; }
    case 'spinIn': { const q = k; redraw(() => { g.translate(Wd / 2, Hd / 2); g.rotate(q * Math.PI * .5); g.scale(1 + q * .6, 1 + q * .6); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'glitchIn': case 'glitchOut': case 'glitch': { const fr = Math.floor(lt * 24), on = f[3] !== 'fx' ? k > .02 : rnd(fr, 9) < .35 + .4 * amt; if (!on) break; const s = f[3] === 'fx' ? amt : k;
      rgbSplit(g, src, Wd, Hd, Wd * .02 * s * (rnd(fr, 1) + .3)); for (let i = 0; i < 6; i++) { const y = rnd(fr, i + 3) * Hd, h = Hd * (.02 + rnd(fr, i + 11) * .08), dx = (rnd(fr, i + 21) - .5) * Wd * .2 * s; g.drawImage(src, 0, y, Wd, h, dx, y, Wd, h); } break; }
    case 'shake': { const fr = Math.floor(lt * 30), d = Wd * .025 * amt; redraw(() => { g.translate((rnd(fr, 1) - .5) * d * 2, (rnd(fr, 2) - .5) * d * 2); g.translate(Wd / 2, Hd / 2); g.scale(1.06, 1.06); g.rotate((rnd(fr, 3) - .5) * .02 * amt); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'pulse': { const s = 1 + .08 * amt * Math.pow(Math.abs(Math.sin(lt * Math.PI * 1.6)), 4); redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'beat': { const ph = lt % 1, b = Math.max(Math.exp(-Math.pow((ph - .05) / .05, 2)), .7 * Math.exp(-Math.pow((ph - .25) / .05, 2))); const s = 1 + .07 * amt * b; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); g.fillStyle = 'rgba(255,40,80,' + .12 * b * amt + ')'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'rgb': rgbSplit(g, src, Wd, Hd, Wd * .012 * amt * (1 + .5 * Math.sin(lt * 5))); break;
    case 'vhs': { rgbSplit(g, src, Wd, Hd, Wd * .006 * amt); g.globalAlpha = .18 * amt; g.fillStyle = '#000'; for (let y = 0; y < Hd; y += 4) g.fillRect(0, y, Wd, 1.5); g.globalAlpha = .12 * amt; g.drawImage(noiseC(), (lt * 997) % 256, (lt * 613) % 256, 128, 128, 0, 0, Wd, Hd); const by = ((lt * .35) % 1.2 - .1) * Hd; g.globalAlpha = .25 * amt; g.drawImage(src, 0, by, Wd, Hd * .05, Wd * .03, by, Wd, Hd * .05); g.globalAlpha = 1; txt(g, 'PLAY ▶', Wd * .08, Hd * .06, Wd * .045, { font: 'Cairo' }, { w: 800, al: 'left', c: 'rgba(255,255,255,.85)' }); break; }
    case 'film': { g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(112,66,20,' + .55 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .2 * amt; g.drawImage(noiseC(), (lt * 997) % 128, (lt * 431) % 128, 128, 128, 0, 0, Wd, Hd); g.globalAlpha = .5 * amt; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Wd * .002; for (let i = 0; i < 2; i++) { const x = rnd(Math.floor(lt * 12), i) * Wd; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Wd * .01, Hd); g.stroke(); } g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,' + (rnd(Math.floor(lt * 15), 5) * .12 * amt) + ')'; g.fillRect(0, 0, Wd, Hd); vign(g, Wd, Hd, .6 * amt); break; }
    case 'grain': g.globalAlpha = .22 * amt; g.globalCompositeOperation = 'overlay'; g.drawImage(noiseC(), (lt * 997) % 128, (lt * 431) % 128, 128, 128, 0, 0, Wd, Hd); break;
    case 'vig': vign(g, Wd, Hd, .85 * amt); break;
    case 'leak': { g.globalCompositeOperation = 'screen'; const x = Wd * (.2 + .6 * (.5 + .5 * Math.sin(lt * .8))), y = Hd * (.3 + .2 * Math.sin(lt * .5)); const gr = g.createRadialGradient(x, y, 0, x, y, Wd * .9); gr.addColorStop(0, 'rgba(255,150,60,' + .65 * amt + ')'); gr.addColorStop(.5, 'rgba(255,60,120,' + .25 * amt + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); break; }
    case 'strobe': if (Math.floor(lt * 8) % 2 === 0) { g.fillStyle = 'rgba(255,255,255,' + .55 * amt + ')'; g.fillRect(0, 0, Wd, Hd); } break;
    case 'blur': blurInto(g, src, Wd, Hd, .35 * amt); break;
    case 'pixel': { const n = Math.max(8, Math.round(70 - 55 * amt)); const c = mk(n, n * Hd / Wd); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, Wd, Hd); g.imageSmoothingEnabled = true; break; }
    case 'mirror': g.save(); g.translate(Wd, 0); g.scale(-1, 1); g.drawImage(src, 0, 0, Wd / 2, Hd, 0, 0, Wd / 2, Hd); g.restore(); break;
    case 'three': { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); for (let i = 0; i < 3; i++) g.drawImage(src, 0, Hd * .333, Wd, Hd * .333, 0, i * Hd / 3, Wd, Hd / 3); break; }
    case 'bw': g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,' + amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'push': { const s = 1 + .18 * eo(p) * amt; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'rainbow': { g.globalCompositeOperation = 'overlay'; const gr = g.createLinearGradient(0, 0, Wd, Hd); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, 'hsla(' + ((i * 60 + lt * 120) % 360) + ',100%,55%,' + .45 * amt + ')'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); break; }
    case 'snow': case 'confetti': case 'sparkle': case 'bokeh': particles(g, Wd, Hd, lt, ty === 'bokeh' ? 18 : ty === 'sparkle' ? 26 : 60, ty, amt); break;
    case 'scan': { g.globalAlpha = .28 * amt; g.fillStyle = '#000'; for (let y = 0; y < Hd; y += 3) g.fillRect(0, y, Wd, 1); g.globalAlpha = 1; g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(0,255,120,' + .06 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; vign(g, Wd, Hd, .7 * amt); break; }
    case 'zoomLens': { const s = 1.15 + .1 * Math.sin(lt * 2) * amt; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); g.save(); g.beginPath(); g.arc(Wd / 2, Hd / 2, Wd * .32, 0, 7); g.clip(); g.translate(Wd / 2, Hd / 2); g.scale(1.25, 1.25); g.translate(-Wd / 2, -Hd / 2); g.drawImage(src, 0, 0); g.restore(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Wd * .006; g.beginPath(); g.arc(Wd / 2, Hd / 2, Wd * .32, 0, 7); g.stroke(); vign(g, Wd, Hd, .5); break; }
    case 'zoomBlur': case 'radial': { const n = 6, k2 = ty === 'zoomBlur' ? .12 * amt * (.5 + .5 * Math.sin(lt * 3)) : .05 * amt; for (let i = 1; i <= n; i++) { const s = 1 + k2 * i / n; g.globalAlpha = .22; g.save(); g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); g.drawImage(src, 0, 0); g.restore(); } break; }
    case 'zoomShake': { const fr = Math.floor(lt * 30), s = 1.12 + .05 * Math.sin(lt * 9); redraw(() => { g.translate(Wd / 2 + (rnd(fr, 1) - .5) * Wd * .03 * amt, Hd / 2 + (rnd(fr, 2) - .5) * Wd * .03 * amt); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'zoomBounce': { const ph = lt % .8 / .8, s = 1 + .12 * amt * Math.abs(Math.sin(ph * Math.PI)) * (1 - ph); redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(1 + .12 * amt * Math.exp(-ph * 4), 1 + .12 * amt * Math.exp(-ph * 4)); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'dolly': { const s = 1 + .35 * eo(p) * amt; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); vign(g, Wd, Hd, .35); break; }
    case 'zoomOutP': { const ph = lt % 1, s = 1.2 - .2 * eo(ph) * amt; redraw(() => { g.translate(Wd / 2, Hd / 2); g.scale(s, s); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'retro': { g.globalCompositeOperation = 'overlay'; g.fillStyle = 'rgba(255,140,60,' + .35 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .15 * amt; g.fillStyle = '#000'; for (let y = 0; y < Hd; y += 4) g.fillRect(0, y, Wd, 1.5); g.globalAlpha = .18 * amt; g.drawImage(noiseC(), (lt * 997) % 128, 0, 128, 128, 0, 0, Wd, Hd); g.globalAlpha = 1; vign(g, Wd, Hd, .55 * amt); break; }
    case 'vhs2': { const fr = Math.floor(lt * 20); rgbSplit(g, src, Wd, Hd, Wd * .008 * amt); for (let i = 0; i < 3; i++) { const y = ((rnd(fr, i) + lt * .3) % 1) * Hd, h = Hd * .015; g.drawImage(src, 0, y, Wd, h, (rnd(fr, i + 5) - .5) * Wd * .08, y, Wd, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y + h, Wd, 1.5); } txt(g, '▶ PLAY  SP', Wd * .06, Hd * .05, Wd * .04, { font: 'Cairo' }, { w: 800, al: 'left', c: 'rgba(255,255,255,.85)' }); txt(g, '0:' + String(Math.floor(lt)).padStart(2, '0'), Wd * .94, Hd * .95, Wd * .04, { font: 'Cairo' }, { w: 800, al: 'right', c: 'rgba(255,255,255,.85)' }); break; }
    case 'polaroid': { const m = Wd * .06; g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, Wd, Hd); g.drawImage(src, Wd * .1, Hd * .08, Wd * .8, Wd * .8 * Hd / Wd * .78, m, m, Wd - 2 * m, Hd - m - Hd * .14); g.globalCompositeOperation = 'overlay'; g.fillStyle = 'rgba(255,200,120,.25)'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'sepia': g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(112,66,20,' + .8 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'film8': { const fr = Math.floor(lt * 18); redraw(() => { g.translate((rnd(fr, 1) - .5) * Wd * .01, (rnd(fr, 2) - .5) * Hd * .008); }); g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(160,110,50,' + .4 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .25; g.drawImage(noiseC(), (lt * 997) % 128, (lt * 331) % 128, 128, 128, 0, 0, Wd, Hd); g.globalAlpha = 1; vign(g, Wd, Hd, .8); g.fillStyle = 'rgba(255,255,255,' + rnd(fr, 9) * .08 + ')'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'lofi': g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,' + .45 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,230,240,' + .14 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'burn': { const a = (.4 + .4 * Math.sin(lt * 5 + Math.sin(lt * 13))) * amt; g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(Wd * (.1 + .8 * (.5 + .5 * Math.sin(lt * .7))), Hd * .2, 0, Wd / 2, Hd / 2, Hd * .8); gr.addColorStop(0, 'rgba(255,170,40,' + a + ')'); gr.addColorStop(.4, 'rgba(255,60,0,' + a * .6 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); break; }
    case 'flicker': g.fillStyle = 'rgba(255,255,255,' + rnd(Math.floor(lt * 20), 4) * .25 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = 'rgba(0,0,0,' + rnd(Math.floor(lt * 20), 6) * .25 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'flickB': if (rnd(Math.floor(lt * 14), 3) < .25 * amt) { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); } break;
    case 'strobeC': if (Math.floor(lt * 8) % 2 === 0) { g.globalCompositeOperation = 'screen'; g.fillStyle = 'hsla(' + (Math.floor(lt * 4) * 70 % 360) + ',100%,55%,' + .5 * amt + ')'; g.fillRect(0, 0, Wd, Hd); } break;
    case 'flashW': g.fillStyle = 'rgba(255,255,255,' + Math.pow(Math.max(0, 1 - (lt % 1.2) / .25), 2) * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'flashBeat': { const ph = lt % .5; g.fillStyle = 'rgba(255,255,255,' + Math.max(0, 1 - ph / .12) * .7 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'lightF': { const on = rnd(Math.floor(lt * 10), 2) > .3 || Math.sin(lt * 40) > .8; g.fillStyle = 'rgba(0,0,0,' + (on ? .05 : .55) * amt + ')'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'leak2': case 'leakSide': { g.globalCompositeOperation = 'screen'; const x = ty === 'leakSide' ? Wd * (.5 + .5 * Math.sin(lt)) : Wd * .5 + Math.sin(lt * .6) * Wd * .4; const gr = g.createLinearGradient(x - Wd * .5, 0, x + Wd * .5, Hd); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.45, 'rgba(255,90,180,' + .5 * amt + ')'); gr.addColorStop(.55, 'rgba(90,160,255,' + .4 * amt + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); break; }
    case 'flare': { const x = Wd * (.25 + .5 * (.5 + .5 * Math.sin(lt * .8))), y = Hd * .25; g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const k3 = i / 4, px2 = x + (Wd / 2 - x) * k3 * 2, py = y + (Hd / 2 - y) * k3 * 2, r = Wd * (.05 + .06 * ((i * 7) % 3)); const gr = g.createRadialGradient(px2, py, 0, px2, py, r); gr.addColorStop(0, 'rgba(255,230,180,' + .4 * amt + ')'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px2, py, r, 0, 7); g.fill(); } break; }
    case 'prism': { g.globalCompositeOperation = 'screen'; g.globalAlpha = .45 * amt; g.drawImage(src, Wd * .015, 0); g.globalCompositeOperation = 'overlay'; const gr = g.createLinearGradient(0, 0, Wd, 0); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, 'hsla(' + (i * 60) + ',100%,60%,.5)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); break; }
    case 'glow': g.globalCompositeOperation = 'screen'; g.globalAlpha = .55 * amt; blurInto(g, src, Wd, Hd, .2); break;
    case 'sunrays': { g.globalCompositeOperation = 'screen'; g.save(); g.translate(Wd * .8, -Hd * .05); g.rotate(lt * .1); for (let i = 0; i < 9; i++) { g.rotate(Math.PI / 18); g.fillStyle = 'rgba(255,230,160,' + .08 * amt + ')'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Hd * 1.5, -Wd * .04); g.lineTo(Hd * 1.5, Wd * .04); g.fill(); } g.restore(); break; }
    case 'motion': for (let i = 1; i <= 5; i++) { g.globalAlpha = .2; g.drawImage(src, i * Wd * .012 * amt, 0); } break;
    case 'tilt': { g.save(); g.beginPath(); g.rect(0, 0, Wd, Hd * .32); g.rect(0, Hd * .68, Wd, Hd * .32); g.clip(); blurInto(g, src, Wd, Hd, .3 * amt); g.restore(); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(255,0,0,.12)'; g.fillRect(0, 0, Wd, Hd); break; }
    case 'blurP': blurInto(g, src, Wd, Hd, .3 * amt * Math.pow(Math.abs(Math.sin(lt * 2)), 3)); break;
    case 'focus': blurInto(g, src, Wd, Hd, .35 * amt * (1 - eo(clamp(p * 2, 0, 1)))); break;
    case 'wobble': case 'ripple': { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); const n = 40, h = Hd / n; for (let i = 0; i < n; i++) { const dx = Math.sin(i * (ty === 'ripple' ? .6 : .25) + lt * (ty === 'ripple' ? 6 : 3)) * Wd * .02 * amt; g.drawImage(src, 0, i * h, Wd, h + 1, dx, i * h, Wd, h + 1); } break; }
    case 'kaleido': case 'four': { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); for (let q = 0; q < 4; q++) { g.save(); const fx2 = q % 2, fy = q > 1; g.translate(fx2 ? Wd : 0, fy ? Hd : 0); if (ty === 'kaleido') g.scale(fx2 ? -1 : 1, fy ? -1 : 1); g.drawImage(src, Wd * .25, Hd * .25, Wd * .5, Hd * .5, ty === 'kaleido' ? 0 : (fx2 ? -Wd / 2 : 0), ty === 'kaleido' ? 0 : (fy ? -Hd / 2 : 0), Wd / 2, Hd / 2); g.restore(); } break; }
    case 'mirrorV': g.save(); g.translate(0, Hd); g.scale(1, -1); g.drawImage(src, 0, 0, Wd, Hd / 2, 0, 0, Wd, Hd / 2); g.restore(); break;
    case 'slices': { const n = 8, w = Wd / n; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Hd); for (let i = 0; i < n; i++) g.drawImage(src, i * w, 0, w, Hd, i * w, Math.sin(lt * 3 + i) * Hd * .03 * amt, w, Hd); break; }
    case 'invert': g.globalCompositeOperation = 'difference'; g.fillStyle = 'rgba(255,255,255,' + amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'duo': g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(123,47,247,' + .7 * amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(0,229,200,' + .3 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'hue': g.globalCompositeOperation = 'hue'; g.fillStyle = 'hsla(' + (lt * 90 % 360) + ',100%,50%,' + .7 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break;
    case 'night': g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(60,255,90,' + amt + ')'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .2; g.drawImage(noiseC(), (lt * 997) % 128, 0, 128, 128, 0, 0, Wd, Hd); g.globalAlpha = 1; vign(g, Wd, Hd, .85); break;
    case 'thermal': g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, Wd, Hd); g.globalCompositeOperation = 'overlay'; { const gr = g.createLinearGradient(0, 0, Wd, Hd); gr.addColorStop(0, 'rgba(0,0,255,' + amt + ')'); gr.addColorStop(.5, 'rgba(255,0,120,' + amt + ')'); gr.addColorStop(1, 'rgba(255,220,0,' + amt + ')'); g.fillStyle = gr; } g.fillRect(0, 0, Wd, Hd); break;
    case 'bars': { const h = Hd * .12 * amt; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, h); g.fillRect(0, Hd - h, Wd, h); break; }
    case 'hearts': case 'stars': case 'rain': case 'dust': { const n = ty === 'rain' ? 70 : 26; for (let i = 0; i < n; i++) { const sp = .4 + rnd(i, 1) * .6, x = rnd(i, 2) * Wd; if (ty === 'rain') { const y = ((rnd(i, 4) + lt * sp * 1.4) % 1) * Hd; g.strokeStyle = 'rgba(200,220,255,' + .45 * amt + ')'; g.lineWidth = Wd * .002; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Wd * .01, y + Hd * .04); g.stroke(); continue; }
        const y = ty === 'hearts' ? (1 - (rnd(i, 4) + lt * sp * .25) % 1) * Hd : ty === 'dust' ? (rnd(i, 4) + Math.sin(lt * sp + i) * .05) * Hd : rnd(i, 4) * Hd; const sz = Wd * (ty === 'dust' ? .004 : .025 + rnd(i, 3) * .02);
        g.globalAlpha = (ty === 'stars' ? Math.max(0, Math.sin(lt * 3 + i * 2)) : ty === 'dust' ? .5 : .8) * amt; g.save(); g.translate(x + Math.sin(lt * 2 + i) * Wd * .02, y);
        if (ty === 'hearts') icon(g, 'heart', sz * 2, ['#FF3B5C', '#FF7AB6', '#fff'][i % 3]); else { g.fillStyle = '#fff'; g.beginPath(); if (ty === 'stars') for (let k3 = 0; k3 < 10; k3++) { const r = k3 % 2 ? sz * .4 : sz, a = k3 / 10 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } else g.arc(0, 0, sz, 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; } break; }
    case 'rec': { const m = Wd * .06, L2 = Wd * .1; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Wd * .006; [[m, m, 1, 1], [Wd - m, m, -1, 1], [m, Hd - m, 1, -1], [Wd - m, Hd - m, -1, -1]].forEach(([x, y, a, b2]) => { g.beginPath(); g.moveTo(x, y + b2 * L2); g.lineTo(x, y); g.lineTo(x + a * L2, y); g.stroke(); }); if (Math.floor(lt * 2) % 2 === 0) { g.fillStyle = '#ff2d2d'; g.beginPath(); g.arc(m * 1.9, m * 1.9, Wd * .018, 0, 7); g.fill(); } txt(g, 'REC', m * 2.4, m * 1.9, Wd * .04, { font: 'Cairo' }, { w: 800, al: 'left' }); txt(g, '00:00:' + String(Math.floor(lt)).padStart(2, '0'), Wd - m * 1.6, m * 1.9, Wd * .035, { font: 'Cairo' }, { w: 700, al: 'right' }); break; }
    case 'count': { const n = 3 - Math.floor(lt); if (n < 1) break; const f2 = lt % 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, Wd, Hd); g.strokeStyle = '#fff'; g.lineWidth = Wd * .01; g.beginPath(); g.arc(Wd / 2, Hd / 2, Wd * .22, -Math.PI / 2, -Math.PI / 2 + f2 * Math.PI * 2); g.stroke(); txt(g, String(n), Wd / 2, Hd / 2, Wd * .25 * (1.2 - f2 * .2), { font: 'Cairo' }, { w: 900 }); break; }
    case 'quake': { const fr = Math.floor(lt * 40), d = Wd * .04 * amt; redraw(() => { g.translate((rnd(fr, 1) - .5) * d * 2, (rnd(fr, 2) - .5) * d * 2); g.translate(Wd / 2, Hd / 2); g.scale(1.1, 1.1); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'hand': { const x = (Math.sin(lt * 1.3) + Math.sin(lt * 2.1) * .5) * Wd * .012 * amt, y = (Math.sin(lt * 1.7) + Math.sin(lt * 2.9) * .4) * Hd * .008 * amt; redraw(() => { g.translate(Wd / 2 + x, Hd / 2 + y); g.rotate(Math.sin(lt * 1.1) * .008 * amt); g.scale(1.06, 1.06); g.translate(-Wd / 2, -Hd / 2); }); break; }
    case 'dream': { g.globalAlpha = .5 * amt; g.globalCompositeOperation = 'screen'; blurInto(g, src, Wd, Hd, .25); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,200,240,' + .08 * amt + ')'; g.fillRect(0, 0, Wd, Hd); break; }
  }
  g.restore();
}
function vign(g, Wd, Hd, a) { const gr = g.createRadialGradient(Wd / 2, Hd / 2, Math.min(Wd, Hd) * .3, Wd / 2, Hd / 2, Math.hypot(Wd, Hd) * .55); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + a + ')'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd); }
function currentClipImg(t) { for (const c of S.clips) if (t >= c.s && t < c.s + c.d) { const s = W.src(c.src); if (!s) return null; if (s.kind === 'image') return [s.img, s.w, s.h, c]; const e = c.el; if (!e || e.readyState < 2 || !e.videoWidth) return null; return [e, e.videoWidth, e.videoHeight, c]; } return null; }
function drawUnder(g, cv, list, t, rawBase) {
  const Wd = cv.width, Hd = cv.height;
  for (const l of list) {
    if (l.kind === 'fx') applyFx(g, cv, l, t, Wd, Hd);
    else if (l.kind === 'img') { const im = imgOf(l.key); if (im) { g.save(); g.globalAlpha = inOut(l, t, .15, .15); coverDraw(g, im, im.naturalWidth, im.naturalHeight, 0, 0, Wd, Hd); g.restore(); } }
    else if (l.kind === 'pip') { const m = rawBase ? [rawBase, rawBase.width, rawBase.height] : mediaImg(l.src); const [x, y, w, h] = pipRect(l, Wd, Hd); const k = inOut(l, t, .35, .3);
      g.save(); g.globalAlpha *= k * (l.op ?? 1); if (l.blend) g.globalCompositeOperation = l.blend; const split = ['top', 'bottom', 'left', 'right'].includes(l.style); const free = l.style === 'free'; if (free && l.rot) { g.translate(x + w / 2, y + h / 2); g.rotate(l.rot); g.translate(-(x + w / 2), -(y + h / 2)); }
      if (!split && !free) { g.translate(x + w / 2, y + h / 2); g.scale(.7 + .3 * eo(k), .7 + .3 * eo(k)); g.translate(-(x + w / 2), -(y + h / 2)); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = w * .08; }
      g.beginPath(); if (free) { L.rr(g, x, y, w, h, l.key ? 0 : w * (l.round || 0)); g.clip(); } else { if (l.style === 'circle') g.arc(x + w / 2, y + h / 2, w / 2, 0, 7); else if (split) g.rect(x, y, w, h); else L.rr(g, x, y, w, h, w * (l.round ?? .08)); g.fillStyle = '#000'; g.fill(); g.shadowBlur = 0; g.clip(); }
      if (m) { if (l.key || l.rmbg) { const k = keyed(m, l, w, h); if (k) g.drawImage(k, x, y, w, h); else coverDraw(g, m[0], m[1], m[2], x, y, w, h); } else coverDraw(g, m[0], m[1], m[2], x, y, w, h); } g.restore();
      if (l.bw) { g.save(); g.globalAlpha *= k; g.strokeStyle = l.bc || '#fff'; g.lineWidth = Wd * .006 * l.bw; g.beginPath(); if (l.style === 'circle') g.arc(x + w / 2, y + h / 2, w / 2, 0, 7); else if (split) { if (l.style === 'top') { g.moveTo(0, Hd / 2); g.lineTo(Wd, Hd / 2); } else if (l.style === 'bottom') { g.moveTo(0, Hd / 2); g.lineTo(Wd, Hd / 2); } else { g.moveTo(Wd / 2, 0); g.lineTo(Wd / 2, Hd); } } else L.rr(g, x, y, w, h, w * (l.round ?? .08)); g.stroke(); g.restore(); } }
    else if (l.kind === 'ba') { const raw = rawBase ? null : currentClipImg(t); const lt = t - l.start; let pos = l.style === 'sweep' ? .5 + .45 * Math.sin(lt * 1.6) : l.pos ?? .5; pos = clamp(pos, 0, 1); const x = Wd * pos;
      g.save(); g.beginPath(); g.rect(0, 0, x, Hd); g.clip(); if (raw) coverDraw(g, raw[0], raw[1], raw[2], 0, 0, Wd, Hd); else if (rawBase) { g.filter = 'grayscale(1)'; g.drawImage(rawBase, 0, 0, Wd, Hd); g.filter = 'none'; } g.restore();
      g.fillStyle = '#fff'; g.fillRect(x - Wd * .004, 0, Wd * .008, Hd); g.beginPath(); g.arc(x, Hd / 2, Wd * .04, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '900 ' + Math.round(Wd * .035) + 'px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⇆', x, Hd / 2);
      const px = Wd * .038; txt(g, l.t1 || tr('قبل', 'Before'), Wd * .04, Hd * .08, px, l, { w: 900, al: 'left', stroke: 'rgba(0,0,0,.6)' }); txt(g, l.t2 || tr('بعد', 'After'), Wd * .96, Hd * .08, px, l, { w: 900, al: 'right', stroke: 'rgba(0,0,0,.6)' }); }
  }
}
W.drawFx = () => {
  const t = S.t; const list = S.layers.filter(l => !l.hidden && FXK.has(l.kind) && t >= l.start && t < l.start + l.dur).sort((a, b) => a.row - b.row); if (!list.length) return;
  drawUnder(W.ctx, W.cv, list, t);
};
// gesture boxes for PiP (split / before-after are full screen and are picked from the timeline)
L.RENDER.pip = (ctx, l, Wd, Hd, t, box) => { if (['top', 'bottom', 'left', 'right'].includes(l.style)) return; const [x, y, w, h] = pipRect(l, Wd, Hd); box.push({ id: l.id, cx: x + w / 2, cy: y + h / 2, w, h, rot: l.style === 'free' ? l.rot || 0 : 0 }); };
L.RENDER.fx = L.RENDER.ba = L.RENDER.img = () => {};
const prevSync = L.syncMedia;
L.syncMedia = act => { if (prevSync) prevSync(act); for (const l of S.layers) { if (l.kind !== 'pip') continue; const s = W.src(l.src); if (!s || s.kind !== 'video') continue; const e = s.els[0]; const on = S.t >= l.start && S.t < l.start + l.dur; const w = (l.in || 0) + (S.t - l.start); e.muted = true;
  if (on && S.playing) { if (e.paused) { e.currentTime = w; e.play().catch(() => {}); } else if (Math.abs(e.currentTime - w) > .35) e.currentTime = w; } else { if (!e.paused) e.pause(); if (on && Math.abs(e.currentTime - w) > .05) e.currentTime = w; } } };

/* =====================  NEW LAYERS + PANELS  ===================== */
const KINDS = {
  lt: { name: ['لوير ثيرد', 'Lower third'], list: LT, make: st => L.newLayer('lt', { text: BK.name || tr('مصطفى ضياء', 'Mostafa Diaa'), sub: tr('مونتير ومصمم', 'Video editor'), style: st || 'bar', size: .05, x: .5, y: .78, c1: BK.c1, c2: BK.c2, tc: '#ffffff', anim: { in: 'none', out: 'none', loop: 'none' } }) },
  prog: { name: ['شريط تقدم', 'Progress bar'], list: PROG, make: st => { const l = L.newLayer('prog', { text: tr('شريط التقدم', 'Progress'), style: st || 'bottom', th: .012, c1: BK.c1, c2: 'rgba(255,255,255,.25)', n: 5, pct: 1, x: .85, y: .12, anim: { in: 'none', out: 'none', loop: 'none' } }); l.start = 0; l.dur = Math.max(1, S.dur || 5); return l; } },
  num: { name: ['عداد أرقام', 'Counter'], list: NUMS, make: st => L.newLayer('num', { text: tr('عداد', 'Counter'), style: st || 'plain', a: 0, b: 1000, dec: 0, sep: 1, pre: '', suf: '+', cap: tr('متابع', 'followers'), size: .14, y: .42, c1: '#ffffff', c2: BK.c1, anim: { in: 'pop', out: 'fade', loop: 'none', inD: .4, outD: .3 } }) },
  stk: { name: ['ستيكر وإيموجي', 'Sticker / emoji'], list: EMOJI.slice(0, 24).map(e => [e, e, e]), make: st => L.newLayer('stk', { text: st || '🔥', size: .22, y: .45, shadow: 1, anim: { in: 'pop', out: 'fade', loop: 'float', inD: .45, outD: .3 } }) },
  soc: { name: ['سوشيال', 'Social'], list: SOC, make: st => L.newLayer('soc', { style: st || 'follow', text: '', size: .05, y: .72, c1: st === 'subscribe' ? '#E5303A' : st === 'like' ? '#FF3B5C' : BK.c1, tc: '#ffffff', handle: BK.handle, anim: { in: 'none', out: 'none', loop: 'none' } }) },
  pip: { name: ['أوفرلاي وسبليت وجرين سكرين', 'Overlay, split & green screen'], list: PIPL, make: st => L.newLayer('pip', { text: st === 'free' ? tr('أوفرلاي', 'Overlay') : tr('سبليت', 'Split'), style: st || 'top', src: null, in: 0, x: st === 'free' ? .5 : .74, y: st === 'free' ? .4 : .2, bw: st === 'free' ? 0 : 1, op: 1, bc: '#ffffff', round: .08, anim: { in: 'none', out: 'none', loop: 'none' } }) },
  ba: { name: ['قبل وبعد', 'Before / after'], list: [['sweep', 'متحرك', 'Moving'], ['fixed', 'ثابت', 'Still']], make: st => L.newLayer('ba', { text: tr('قبل وبعد', 'Before / after'), style: st || 'sweep', pos: .5, t1: tr('قبل', 'Before'), t2: tr('بعد', 'After'), anim: { in: 'none', out: 'none', loop: 'none' } }) },
  notif: { name: ['إشعار', 'Notification'], list: NOTI, make: st => L.newLayer('notif', { style: st || 'dark', app: 'Waty', title: tr('رسالة جديدة', 'New message'), text: tr('الفيديو بتاعك عمل مليون مشاهدة 🔥', 'Your video just hit 1M views 🔥'), icon: '💬', y: .1, c1: BK.c1, c2: BK.c1, anim: { in: 'none', out: 'none', loop: 'none' } }) },
  chat: { name: ['شات', 'Chat'], list: CHATS, make: st => { const l = L.newLayer('chat', { style: st || 'green', who: tr('صاحبي', 'Friend'), text: tr('إزيك؟\n> تمام الحمد لله\nشفت الفيديو الجديد؟\n> لسه، ابعتهولي!', 'Hey!\n> Hi 👋\nDid you see the new video?\n> Not yet, send it!'), y: .45, c1: BK.c1, anim: { in: 'none', out: 'none', loop: 'none' } }); l.dur = Math.max(4, Math.min(8, (S.dur || 6) - l.start)); return l; } },
  logo: { name: ['ظهور اللوجو', 'Logo reveal'], list: LOGOA, make: st => L.newLayer('logo', { text: tr('اللوجو', 'Logo'), style: st || 'pop', key: 'brand', size: .4, y: .45, glow: 1, inD: 1, anim: { in: 'none', out: 'none', loop: 'none' } }) },
};
const GFX = Object.keys(KINDS);
function addKind(kind, st) { const l = KINDS[kind].make(st); if (kind !== 'prog') l.row = L.pickRow(l.start, l.start + l.dur); else l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l); return l; }
function presetSheet(kind, onPick, cur) {
  const K = KINDS[kind]; const base = BASE || (BASE = baseFrame());
  W.openSheet(en() ? K.name[1] : K.name[0], tilesHTML('pk', K.list, cur), b => {
    fillTiles(b, id => { const l = K.make(id); l.start = 0; l.dur = kind === 'chat' ? 6 : 3; if (kind === 'pip' && !l.src) { l._demo = 1; } return tileFromLayer(base, l, kind === 'chat' ? 4.2 : kind === 'soc' ? 2.2 : kind === 'logo' ? 1.3 : kind === 'ba' ? .4 : undefined); });
    W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'pk') onPick(v); });
  });
}
function gfxHub() {
  BASE = baseFrame();
  const list = GFX.map(k => [k, KINDS[k].name[0], KINDS[k].name[1]]);
  W.openSheet(tr('جرافيك وستيكرات', 'Graphics & stickers'), tilesHTML('g', list), b => {
    fillTiles(b, k => { const l = KINDS[k].make(); l.start = 0; l.dur = k === 'chat' ? 6 : 3; return tileFromLayer(BASE, l, k === 'chat' ? 4.2 : k === 'soc' ? 2.2 : k === 'logo' ? 1.3 : k === 'ba' ? .4 : undefined); });
    W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'g') presetSheet(v, async st => { const l = addKind(v, st); W.closeSheet(); if (v === 'pip') { const fs = await W.pick('#fBr'); if (fs[0]) { const s = await W.addSource(fs[0], 'pip'); if (s) { l.src = s.id; W.need(); } } } if (v === 'logo' && !BK.logo) { W.toast(tr('ضيف اللوجو بتاعك من «براند كيت»', 'Add your logo in "Brand kit"')); } W.panel('ledit'); }); });
  });
}
// edit panels for the new kinds (one panel: style tiles + fields + colors)
const field = (id, label, v, ph) => '<label class="sl"><span>' + label + '</span></label><input class="inp" data-f="' + id + '" value="' + esc(v ?? '') + '" placeholder="' + esc(ph || '') + '">';
const area = (id, label, v, ph) => '<label class="sl"><span>' + label + '</span></label><textarea data-f="' + id + '" placeholder="' + esc(ph || '') + '">' + esc(v ?? '') + '</textarea>';
function editKind(l) {
  W.hist(); const K = KINDS[l.kind]; const parts = [];
  parts.push(lbl(tr('الشكل', 'Style'), 1) + '<button class="btn ghost" data-x="style">' + tr('غيّر الشكل (بالمعاينة)', 'Change style (with previews)') + '</button>');
  if (l.kind === 'lt') parts.push(field('text', tr('الاسم', 'Name'), l.text) + field('sub', tr('الوظيفة أو الوصف', 'Title / description'), l.sub) + W.sl('size', tr('الحجم', 'Size'), .03, .1, .002, l.size, v => Math.round(v * 1000)) + L.colorIn('c1', tr('اللون الأساسي', 'Main color'), l.c1) + L.colorIn('c2', tr('اللون التاني', 'Second color'), l.c2) + L.colorIn('tc', tr('لون الكلام', 'Text color'), l.tc));
  if (l.kind === 'prog') parts.push(W.sl('th', tr('السُمك', 'Thickness'), .004, .04, .001, l.th, v => Math.round(v * 1000)) + W.sl('n', tr('عدد الأجزاء / النقط', 'Segments / dots'), 2, 12, 1, l.n || 5, v => v) + L.colorIn('c1', tr('لون التقدم', 'Progress color'), l.c1) + W.tog('pct', tr('اكتب النسبة (للدايرة)', 'Show % (circle)'), !!l.pct) + W.tog('rtl', tr('من اليمين للشمال', 'Right to left'), l.dir === 'rtl') + '<button class="btn ghost" data-x="whole">' + tr('خليه طول الفيديو كله', 'Make it the whole video') + '</button>');
  if (l.kind === 'num') parts.push('<div class="row2">' + field('a', tr('من', 'From'), l.a) + field('b', tr('لحد', 'To'), l.b) + '</div>' + field('pre', tr('قبل الرقم', 'Prefix'), l.pre, '$') + field('suf', tr('بعد الرقم', 'Suffix'), l.suf, '+ / % / K') + field('cap', tr('كلمة تحت الرقم', 'Caption under it'), l.cap) + W.sl('dec', tr('أرقام عشرية', 'Decimals'), 0, 2, 1, l.dec || 0, v => v) + W.tog('sep', tr('فاصلة الآلاف', 'Thousands separator'), !!l.sep) + W.sl('size', tr('الحجم', 'Size'), .05, .3, .005, l.size, v => Math.round(v * 1000)) + L.colorIn('c1', tr('لون الرقم', 'Number color'), l.c1) + L.colorIn('c2', tr('اللون التاني', 'Accent color'), l.c2));
  if (l.kind === 'stk') parts.push('<div class="emogrid">' + EMOJI.map(e => '<button data-emo="' + e + '">' + e + '</button>').join('') + '</div>' + field('text', tr('أو اكتب/الصق إيموجي', 'Or type / paste an emoji'), l.text) + W.sl('size', tr('الحجم', 'Size'), .06, .5, .01, l.size, v => Math.round(v * 100)) + W.tog('shadow', tr('ظل', 'Shadow'), !!l.shadow));
  if (l.kind === 'soc') parts.push(field('handle', tr('اسم الحساب', 'Handle'), l.handle, '@name') + field('text', l.style === 'follow' || l.style === 'subscribe' ? tr('كلمة الزرار', 'Button text') : tr('رقم تحت الأيقونة', 'Count under the icon'), l.text, l.style === 'like' ? '12K' : '') + field('t2', tr('الكلمة بعد الضغط', 'Text after the tap'), l.t2) + W.sl('size', tr('الحجم', 'Size'), .03, .1, .002, l.size, v => Math.round(v * 1000)) + L.colorIn('c1', tr('لون الزرار', 'Button color'), l.c1));
  if (l.kind === 'pip') parts.push((l.style === 'free' ? W.sl('op', tr('الشفافية', 'Opacity'), .05, 1, .01, l.op ?? 1, W.pct) + W.chips('blend', [['', tr('عادي', 'Normal')], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay'], ['lighter', tr('إضاءة', 'Add')]], l.blend || '') + W.tog('rmbg', tr('✨ شيل الخلفية أوتوماتيك (ذكاء اصطناعي)', '✨ Auto remove background (AI)'), !!l.rmbg) + W.tog('key', tr('جرين سكرين (شيل لون الخلفية)', 'Green screen (remove a colour)'), !!l.key) + L.colorIn('kc', tr('اللون اللي يتشال', 'Colour to remove'), l.kc || '#00ff00') + W.sl('kt', tr('قوة الإزالة', 'Removal strength'), .05, .8, .01, l.kt ?? .35, W.pct) + '<p class="note">' + tr('حرّك وكبّر ولفّ الأوفرلاي بصباعك على الفيديو.', 'Move, resize and rotate the overlay with your fingers on the video.') + '</p>' : '') + '<button class="btn ghost" data-x="pick">' + (l.src ? tr('غيّر الفيديو أو الصورة', 'Change video / photo') : tr('اختار فيديو أو صورة', 'Pick a video / photo')) + '</button>' + W.sl('scale', tr('الحجم (للصغير)', 'Size (PiP)'), .4, 2, .01, l.scale, v => Math.round(v * 100) + '%') + W.sl('bw', tr('الإطار', 'Border'), 0, 3, .1, l.bw || 0, v => (+v).toFixed(1)) + L.colorIn('bc', tr('لون الإطار', 'Border color'), l.bc) + W.sl('round', tr('الحواف', 'Corners'), 0, .5, .01, l.round ?? .08, v => Math.round(v * 100)) + W.sl('in', tr('يبدأ من الثانية', 'Starts at second'), 0, Math.max(1, ((W.src(l.src) || {}).dur || 10)), .1, l.in || 0, v => (+v).toFixed(1)));
  if (l.kind === 'ba') parts.push(field('t1', tr('كلمة قبل', '"Before" label'), l.t1) + field('t2', tr('كلمة بعد', '"After" label'), l.t2) + W.sl('pos', tr('مكان الخط (للثابت)', 'Line position (still)'), 0, 1, .01, l.pos ?? .5, W.pct) + '<p class="note">' + tr('«قبل» بيعرض الكليب من غير ألوان ولا فلاتر، و«بعد» بالتعديلات بتاعتك.', '"Before" shows the clip without colour edits, "After" with them.') + '</p>');
  if (l.kind === 'notif') parts.push(field('app', tr('اسم التطبيق', 'App name'), l.app) + field('title', tr('العنوان', 'Title'), l.title) + field('text', tr('الرسالة', 'Message'), l.text) + field('icon', tr('الأيقونة (إيموجي)', 'Icon (emoji)'), l.icon) + field('when', tr('الوقت', 'Time'), l.when, tr('دلوقتي', 'now')) + L.colorIn('c2', tr('لون الأيقونة', 'Icon color'), l.c2) + L.colorIn('c1', tr('لون البراند', 'Brand color'), l.c1));
  if (l.kind === 'chat') parts.push(field('who', tr('اسم الشخص', 'Contact name'), l.who) + area('text', tr('الرسايل (كل سطر رسالة، وابدأ رسايلك إنت بـ >)', 'Messages (one per line, start yours with >)'), l.text) + L.colorIn('c1', tr('لون الصورة', 'Avatar color'), l.c1));
  if (l.kind === 'logo') parts.push((BK.logo ? '' : '<p class="note">' + tr('مفيش لوجو لسه — ضيفه من «براند كيت».', 'No logo yet — add it in "Brand kit".') + '</p>') + '<button class="btn ghost" data-x="brand">' + tr('براند كيت', 'Brand kit') + '</button>' + W.sl('size', tr('الحجم', 'Size'), .1, .9, .01, l.size, v => Math.round(v * 100)) + W.sl('inD', tr('مدة الظهور', 'Reveal time'), .3, 3, .1, l.inD || 1, v => (+v).toFixed(1) + 's') + W.tog('glow', tr('توهّج', 'Glow'), !!l.glow));
  W.openSheet(en() ? K.name[1] : K.name[0], parts.join(''), b => {
    b.addEventListener('input', e => { const f = e.target.closest('[data-f]'); if (!f) return; const k = f.dataset.f; let v = f.value; if (k === 'a' || k === 'b') v = parseFloat(v.replace(/,/g, '')) || 0; l[k] = v; W.need(); W.renderTL(); });
    b.addEventListener('click', e => { const em = e.target.closest('[data-emo]'); if (em) { l.text = em.dataset.emo; const i = b.querySelector('[data-f=text]'); if (i) i.value = l.text; W.need(); W.renderTL(); } });
    L.onColors(b, (n, v) => { l[n] = v; W.need(); });
    W.wire(b, async (t, n, v) => {
      if (t === 'range') { l[n] = v; rangeOut(b, n, n === 'scale' || n === 'op' || n === 'kt' ? Math.round(v * 100) + '%' : n === 'pos' ? Math.round(v * 100) + '%' : n === 'inD' ? (+v).toFixed(1) + 's' : n === 'bw' || n === 'in' ? (+v).toFixed(1) : n === 'n' || n === 'dec' ? v : Math.round(v * 1000)); }
      if (t === 'chip' && n === 'blend') { l.blend = v || ''; W.need(); return; }
      if (t === 'tog') { if (n === 'rtl') l.dir = v ? 'rtl' : 'ltr'; else l[n] = v ? 1 : 0; }
      if (t === 'btn') { if (n === 'style') return presetSheet(l.kind, st => { l.style = st; if (l.kind === 'stk') l.text = st; W.need(); editKind(l); }, l.style); if (n === 'whole') { l.start = 0; l.dur = Math.max(1, S.dur); W.renderTL(); } if (n === 'brand') return brandKit(); if (n === 'pick') { const fs = await W.pick('#fBr'); if (fs[0]) { const s = await W.addSource(fs[0], 'pip'); if (s) l.src = s.id; } } }
      W.need();
    });
  });
}
Object.keys(KINDS).forEach(k => { L.EDIT[k] = editKind; L.STYLE[k] = editKind; });

/* ---------- effects (intro / outro / CapCut-like) ---------- */
function fxSheet(onPick, cur, cat0) {
  let cat = cat0 || (cur ? (FXO[cur] || [])[3] : 'fx') || 'fx', sub = 'all'; const base = baseFrame();
  const list = () => FX.filter(f => f[3] === cat && (cat !== 'fx' || sub === 'all' || f[4] === sub));
  const body = () => W.chips('cat', [['in', tr('إنترو (بداية)', 'Intro')], ['out', tr('أوترو (نهاية)', 'Outro')], ['fx', tr('إيفكتات', 'Effects') + ' (' + FX.filter(f => f[3] === 'fx').length + ')']], cat) + (cat === 'fx' ? '<div style="height:6px"></div>' + W.chips('sub', FXCAT.map(x => [x[0], en() ? x[2] : x[1]]), sub) : '') + '<div style="height:8px"></div><div class="chips tgrid" data-n="fxp">' + list().map(f => '<button class="chip tcell fxt' + (f[0] === cur ? ' on' : '') + '" data-v="' + f[0] + '"><canvas class="ti" width="' + Math.round(base.width / 2) + '" height="' + Math.round(base.height / 2) + '"></canvas><span>' + (en() ? f[2] : f[1]) + '</span></button>').join('') + '</div>';
  let run = 0;
  const anim = b => { const my = ++run; const cells = [...b.querySelectorAll('.fxt')]; const vis = new Set(); const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)), { root: b.closest('#sheet') || null }); cells.forEach(c => io.observe(c)); const t0 = performance.now(); let last = 0;
    const loop = now => { if (my !== run || !b.isConnected || !document.querySelector('#sheet.on')) { io.disconnect(); return; } requestAnimationFrame(loop); if (now - last < 66) return; last = now; const T = ((now - t0) / 1000) % 2.4;
      for (const c of vis) { const cvs = c.querySelector('canvas'), g = cvs.getContext('2d'), f = FXO[c.dataset.v]; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(base, 0, 0, cvs.width, cvs.height); const l = { kind: 'fx', type: f[0], start: 0, dur: f[3] === 'fx' ? 2.4 : 1.2, amt: 1, row: 0 }; const t = f[3] === 'fx' ? T : Math.min(1.2, T % 1.6); try { applyFx(g, cvs, l, t, cvs.width, cvs.height); } catch (e) {} } };
    requestAnimationFrame(loop); };
  W.openSheet(tr('إيفكتات', 'Effects'), body(), b => { anim(b); W.setShClose(() => { run++; }); W.wire(b, (t, n, v) => { if (t === 'chip' && (n === 'cat' || n === 'sub')) { if (n === 'cat') { cat = v; sub = 'all'; } else sub = v; b.innerHTML = body(); anim(b); return; } if (t === 'chip' && n === 'fxp') { run++; onPick(v); } }); });
}
function addFx(type) {
  const f = FXO[type]; const l = L.newLayer('fx', { type, text: (en() ? f[2] : f[1]), amt: 1, anim: { in: 'none', out: 'none', loop: 'none' } });
  if (f[3] === 'in') { l.start = 0; l.dur = Math.min(1, Math.max(.3, S.dur)); } else if (f[3] === 'out') { l.dur = Math.min(1, Math.max(.3, S.dur)); l.start = Math.max(0, S.dur - l.dur); } else { l.dur = Math.min(3, Math.max(.5, S.dur - l.start)); }
  l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l); W.seek(f[3] === 'out' ? l.start + .05 : l.start + .01); return l;
}
L.EDIT.fx = L.STYLE.fx = l => { W.hist(); const f = FXO[l.type] || FX[0];
  W.openSheet(en() ? f[2] : f[1], '<button class="btn ghost" data-x="type">' + tr('غيّر الإيفكت (بالمعاينة)', 'Change effect (with previews)') + '</button>' + (f[3] === 'fx' ? W.sl('amt', tr('القوة', 'Strength'), .1, 1.5, .05, l.amt ?? 1, W.pct) : '') + W.sl('dur', tr('المدة', 'Duration'), .2, Math.max(.5, S.dur), .1, l.dur, v => (+v).toFixed(1) + 's'), b => W.wire(b, (t, n, v) => {
    if (t === 'btn') return fxSheet(id => { l.type = id; l.text = en() ? FXO[id][2] : FXO[id][1]; W.need(); W.renderTL(); L.EDIT.fx(l); }, l.type);
    if (t === 'range') { if (n === 'dur') { l.dur = v; if ((FXO[l.type] || [])[3] === 'out') l.start = Math.max(0, S.dur - v); W.renderTL(); rangeOut(b, n, (+v).toFixed(1) + 's'); } else { l[n] = v; rangeOut(b, n, W.pct(v)); } } W.need(); })); };

/* ---------- filters with previews ---------- */
const MORE_F = {
  film: { con: .12, sat: -.12, fade: .12, grain: .25, splitS: [0, .04, .07], splitH: [.08, .05, 0] }, kodak: { tmp: .3, con: .14, sat: .12, hl: .08, splitH: [.08, .04, 0] }, fuji: { tmp: -.1, tint: -.12, con: .1, sat: .05, splitS: [0, .05, .04] },
  matte: { fade: .35, con: -.08, sat: -.05, sh: .15 }, sunset: { tmp: .6, tint: .15, sat: .15, splitH: [.12, .03, 0], vig: .25 }, neon: { con: .2, sat: .45, tint: .25, splitS: [.06, 0, .12], splitH: [0, .08, .1] },
  forest: { tint: -.25, sat: .1, con: .08, splitS: [0, .06, .02] }, desert: { tmp: .5, sat: -.1, fade: .12, hl: .1 }, rose: { tint: .35, tmp: .1, fade: .15, bri: .06 }, ice: { tmp: -.7, sat: -.15, bri: .08, fade: .1 },
  retro: { fade: .3, tmp: .25, sat: -.2, grain: .3, vig: .3, splitS: [0, .05, .08] }, summer: { tmp: .35, sat: .25, bri: .1, vib: .2 }, autumn: { tmp: .45, tint: .08, sat: .1, splitH: [.1, .05, 0], con: .08 },
  night: { exp: -.35, tmp: -.45, con: .15, sat: -.15, vig: .4 }, dramatic: { con: .45, sat: -.2, sh: -.15, vig: .55 }, soft: { con: -.15, fade: .15, bri: .08, sat: -.05 },
};
const MORE_N = [['film', 'فيلم'], ['kodak', 'كوداك'], ['fuji', 'فوجي'], ['matte', 'مات'], ['sunset', 'غروب'], ['neon', 'نيون'], ['forest', 'غابة'], ['desert', 'صحرا'], ['rose', 'وردي'], ['ice', 'تلج'], ['retro', 'ريترو'], ['summer', 'صيف'], ['autumn', 'خريف'], ['night', 'ليل'], ['dramatic', 'دراما'], ['soft', 'ناعم']];
const FEN = { none: 'Natural', vivid: 'Vivid', cine: 'Cinematic', teal: 'Teal & orange', warm: 'Warm', cool: 'Cool', golden: 'Golden hour', pastel: 'Pastel', vintage: 'Vintage', moody: 'Moody', cyber: 'Cyber', fade: 'Faded', bw: 'B&W', noir: 'Noir', film: 'Film', kodak: 'Kodak', fuji: 'Fuji', matte: 'Matte', sunset: 'Sunset', neon: 'Neon', forest: 'Forest', desert: 'Desert', rose: 'Rose', ice: 'Ice', retro: 'Retro', summer: 'Summer', autumn: 'Autumn', night: 'Night', dramatic: 'Drama', soft: 'Soft' };
Object.assign(M.PRESETS, MORE_F); MORE_N.forEach(x => { if (!M.PRESET_N.some(y => y[0] === x[0])) M.PRESET_N.push(x); }); Object.assign(W.EN, Object.fromEntries(M.PRESET_N.map(x => [x[1], FEN[x[0]] || x[1]])));
async function filtersSheet() {
  W.hist(); const it = S.sel && S.sel.k === 'clip' ? S.clips.find(c => c.id === S.sel.id) : null; let tg = it ? 'clip' : 'all';
  const obj = () => tg === 'clip' ? (it.adj || (it.adj = Object.assign({}, S.set.adj))) : S.set.adj; const cur = () => obj().preset || 'none';
  const [w, h] = tileWH(); let frame = null;
  try { const c = it || S.clips[M.clipAt(S.t)]; const s = c && W.src(c.src); if (s) frame = await M.grabFrame(s, c.in + (it ? (c.out - c.in) / 2 : (S.t - c.s) * c.speed), w * 2, h * 2); } catch (e) {}
  const list = M.PRESET_N.map(x => [x[0], x[1], FEN[x[0]] || x[1]]);
  const body = () => (it ? W.chips('tgt', [['clip', tr('الكليب ده بس', 'This clip')], ['all', tr('كل الفيديو', 'Whole video')]], tg) : '') + tilesHTML('fl', list, cur()) + W.sl('amt', tr('قوة الفلتر', 'Filter strength'), 0, 1, .01, obj().amt ?? 1, W.pct) + '<p class="note">' + tr('تظبيط الإضاءة والألوان بالتفصيل في «الألوان والإضاءة».', 'Fine-tune light and colour in "Colors & light".') + '</p>';
  const fill = b => { if (!frame || !M.GL_OK) return; fillTiles(b, id => M.glThumb({ A: frame, type: 0, p: 1, w: w * 2, h: h * 2, adj: Object.assign({}, M.ADJ0, { preset: id, amt: 1 }) })); };
  W.openSheet(tr('فلاتر', 'Filters'), body(), b => { fill(b); W.wire(b, (t, n, v) => {
    if (t === 'chip' && n === 'tgt') { tg = v; b.innerHTML = body(); fill(b); return; }
    if (t === 'chip' && n === 'fl') { const o = obj(); o.preset = v; if (o.amt == null || +o.amt === 0) o.amt = 1; const r = b.querySelector('[data-r=amt]'); if (r) { r.value = o.amt; rangeOut(b, 'amt', W.pct(o.amt)); } }
    if (t === 'range') { obj().amt = v; rangeOut(b, 'amt', W.pct(v)); }
    W.need(); }); });
}

/* ---------- brand kit ---------- */
function brandKit() {
  const body = () => lbl(tr('اللوجو', 'Logo'), 1) + (BK.logo ? '<div class="bklogo"><img src="' + BK.logo + '" alt=""></div>' : '') + '<button class="btn ghost" data-x="logo">' + (BK.logo ? tr('غيّر اللوجو', 'Change logo') : tr('ضيف اللوجو (PNG شفاف أحسن)', 'Add your logo (transparent PNG is best)')) + '</button>' +
    lbl(tr('ألوانك', 'Your colors')) + L.colorIn('c1', tr('اللون الأساسي', 'Main color'), BK.c1) + L.colorIn('c2', tr('اللون التاني', 'Second color'), BK.c2) + L.colorIn('c3', tr('لون الكلام', 'Text color'), BK.c3) +
    lbl(tr('الخط', 'Font')) + '<button class="btn ghost" data-x="font" style="font-family:\'' + esc(BK.font) + '\',Cairo">' + esc(BK.font) + '</button>' +
    field('name', tr('اسمك (للوير ثيرد)', 'Your name (lower thirds)'), BK.name) + field('handle', tr('اسم حسابك', 'Your handle'), BK.handle, '@name') +
    '<div style="height:10px"></div><button class="btn" data-x="apply">' + tr('طبّق على النصوص والجرافيك الموجودين', 'Apply to the texts and graphics already added') + '</button><p class="note">' + tr('أي جرافيك جديد هياخد ألوانك وخطك ولوجوك لوحده.', 'New graphics use your colors, font and logo automatically.') + '</p>';
  W.openSheet(tr('براند كيت', 'Brand kit'), body(), b => {
    b.addEventListener('input', e => { const f = e.target.closest('[data-f]'); if (f) { BK[f.dataset.f] = f.value; saveBK(); } });
    L.onColors(b, (n, v) => { BK[n] = v; saveBK(); });
    W.wire(b, async (t, n) => { if (t !== 'btn') return;
      if (n === 'logo') { const fs = await W.pick('#fImg'); if (!fs[0]) return; BK.logo = await fileToURL(fs[0], 600); delete IMG.brand; saveBK(); brandKit(); W.need(); }
      if (n === 'font') W.fontPicker(BK.font, f => { BK.font = f; saveBK(); });
      if (n === 'apply') { W.edit(() => { for (const l of S.layers) { if (['text', 'kin', 'path', 't3d'].includes(l.kind)) { l.font = BK.font; l._k = null; } if (l.kind === 'text' || l.kind === 'kin') { l.color = BK.c3; l.hlc = BK.c2; } if (['lt', 'num', 'soc', 'notif', 'prog'].includes(l.kind)) { l.c1 = BK.c1; if (l.kind === 'lt') { l.c2 = BK.c2; l.tc = BK.c3; } l.font = BK.font; } } S.set.capFont = BK.font; }); W.toast(tr('اتطبّق ✓', 'Applied ✓')); }
    });
  });
}

/* ---------- cover image ---------- */
const COV = [['big', 'كبير أصفر', 'Big yellow'], ['box', 'بوكس', 'Boxed'], ['neon', 'نيون', 'Neon'], ['banner', 'شريط تحت', 'Bottom banner'], ['none', 'من غير كلام', 'No text']];
function drawCover(g, Wd, Hd, base, o) {
  g.drawImage(base, 0, 0, Wd, Hd); const s = (o.text || '').trim(); if (!s || o.style === 'none') return; const l = { font: BK.font }; const px = Wd * .11; const lines = s.split('\n').slice(0, 3);
  if (o.style === 'banner') { const h = px * 1.5 * lines.length + px * .6; g.fillStyle = BK.c1; g.fillRect(0, Hd - h - Hd * .08, Wd, h); lines.forEach((x, i) => txt(g, x, Wd / 2, Hd - h - Hd * .08 + px * .3 + px * .75 + i * px * 1.5, px, l, { w: 900, c: '#fff' })); return; }
  const y0 = Hd * .5 - (lines.length - 1) * px * .6;
  lines.forEach((x, i) => { const y = y0 + i * px * 1.25; if (o.style === 'box') { const w = tw(g, x, px, l, 900); g.fillStyle = BK.c2; g.fillRect(Wd / 2 - w / 2 - px * .35, y - px * .65, w + px * .7, px * 1.3); txt(g, x, Wd / 2, y, px, l, { w: 900, c: '#111' }); } else if (o.style === 'neon') txt(g, x, Wd / 2, y, px, l, { w: 900, c: '#fff', glow: BK.c1, stroke: BK.c1 }); else txt(g, x, Wd / 2, y, px * 1.1, l, { w: 900, c: '#FFD400', stroke: '#000' }); });
}
function coverSheet() {
  const cv = W.cv, sel = S.sel; S.sel = null; try { M.frame(); } catch (e) {} const base = mk(cv.width, cv.height); base.getContext('2d').drawImage(cv, 0, 0); S.sel = sel; W.need();
  const o = { text: '', style: 'big' }; const pv = mk(cv.width / 3, cv.height / 3);
  const paint = b => { drawCover(pv.getContext('2d'), pv.width, pv.height, base, o); const im = b.querySelector('#covI'); if (im) im.src = pv.toDataURL('image/jpeg', .8); };
  W.openSheet(tr('صورة الغلاف', 'Cover image'), '<p class="note" style="margin-top:0">' + tr('الغلاف بياخد الكادر اللي واقف عليه دلوقتي. لو عايز كادر تاني، اقفل وحرّك المؤشر وافتح تاني.', 'The cover uses the frame you are on now. For another frame, close, move the playhead and open again.') + '</p><div class="covpv"><img id="covI" alt=""></div>' + area('text', tr('العنوان', 'Title'), '', tr('مثلاً: 3 أسرار في المونتاج', 'e.g. 3 editing secrets')) + W.chips('cs', COV.map(x => [x[0], en() ? x[2] : x[1]]), o.style) +
    W.tog('first', tr('حطه أول كادر في الفيديو (عشان يبان غلاف في الريلز)', 'Put it as the first frame of the video (shows as the reel cover)'), false) + '<div style="height:10px"></div><button class="btn" data-x="save">' + tr('احفظ الصورة', 'Save the image') + '</button>', b => {
    paint(b); let first = false;
    b.addEventListener('input', e => { if (e.target.closest('[data-f=text]')) { o.text = e.target.value; paint(b); } });
    W.wire(b, async (t, n, v) => { if (t === 'chip') { o.style = v; paint(b); } if (t === 'tog') first = v;
      if (t === 'btn') { const full = mk(cv.width, cv.height); drawCover(full.getContext('2d'), full.width, full.height, base, o);
        if (first) { const key = 'cov' + nid(); IMGURL[key] = full.toDataURL('image/jpeg', .9); W.edit(() => { const l = L.newLayer('img', { key, text: tr('الغلاف', 'Cover'), anim: { in: 'none', out: 'none', loop: 'none' } }); l.start = 0; l.dur = .2; l.row = L.pickRow(0, .2); S.layers.push(l); }); }
        full.toBlob(async bl => { try { await M.saveVideo(bl, 'waty-cover-' + Date.now() + '.jpg'); W.toast(tr('اتحفظت الصورة ✓', 'Image saved ✓')); } catch (e) { W.showErr(e, tr('حفظ الصورة', 'Saving the image')); } }, 'image/jpeg', .92); } });
  });
}

/* =====================  PANEL ROUTER  ===================== */
const prev = W.panel;
W.panel = async (name, it) => {
  const sel = S.sel ? M.item(S.sel.k, S.sel.id) : null;
  switch (name) {
    case 'addaud': {
      const fs = await W.pick('#fAud'); if (!fs.length) return; M.initAudio();
      for (const f of fs) { W.busy(tr('بنجهّز الصوت…', 'Preparing the audio…')); let s = null;
        try { if ((f.type || '').startsWith('video') || /\.(mp4|mov|m4v)$/i.test(f.name)) { const buf = await M.decodeVideoAudio({ file: f }); s = M.bufSource(buf, f.name, 'aud'); } else s = await W.addSource(f, 'aud'); } catch (e) { W.proc(false); W.showErr(e, tr('ملف الصوت', 'Audio file')); continue; }
        W.proc(false); if (!s || !s.abuf) { W.toast(tr('الملف ده مش مدعوم: ', 'Unsupported file: ') + f.name); continue; }
        W.edit(() => { const v = { id: nid(), src: s.id, start: Math.min(S.t, Math.max(0, S.dur - .5)), dur: s.abuf.duration, in: 0, vol: 1, fi: 0, fo: 0 }; S.vo.push(v); S.sel = { k: 'vo', id: v.id }; }); }
      W.toast(tr('اتضاف الصوت على طبقة لوحده', 'Added on its own audio layer')); return;
    }
    case 'clipaud': if (!sel) return; S.sel = { k: 'aud', id: sel.id }; W.renderAll(); return W.panel('avol');
    case 'avol': case 'afade': {
      const a = name === 'avol' || (S.sel && S.sel.k === 'aud') ? M.item('aud', S.sel.id) : sel; if (!a) return; W.hist(); const isV = S.sel.k === 'vo'; const len = isV ? a.dur : a.d;
      W.openSheet(isV ? tr('الصوت والفيد', 'Volume & fades') : tr('صوت الكليب', 'Clip audio'), W.sl('vol', tr('مستوى الصوت', 'Volume'), 0, 2, .05, a.vol ?? 1, W.pct) + W.sl('fi', tr('فيد دخول', 'Fade in'), 0, Math.min(5, len / 2), .05, a.fi || 0, v => (+v).toFixed(2) + 's') + W.sl('fo', tr('فيد خروج', 'Fade out'), 0, Math.min(5, len / 2), .05, a.fo || 0, v => (+v).toFixed(2) + 's') + (isV ? '' : '<p class="note">' + tr('بيأثر على صوت الكليب بس، من غير ما يلمس الصورة.', 'Only changes the clip sound, the picture stays as it is.') + '</p>'),
        b => W.wire(b, (t, n, v) => { if (t === 'range') { a[n] = v; rangeOut(b, n, n === 'vol' ? W.pct(v) : (+v).toFixed(2) + 's'); if (S.playing) { W.pause(); } W.renderTL(); } })); return;
    }
    case 'amute': { const a = sel; if (!a) return; W.edit(() => { if (a.vol) { a._vol = a.vol; a.vol = 0; } else a.vol = a._vol || 1; }); W.toast(a.vol ? tr('الصوت رجع', 'Sound on') : tr('الصوت اتكتم', 'Muted')); return; }
    case 'aall': { const a = sel; if (!a) return; W.edit(() => S.clips.forEach(c => { c.vol = a.vol; c.fi = a.fi || 0; c.fo = a.fo || 0; })); W.toast(tr('اتطبّق على كل الكليبات', 'Applied to all clips')); return; }
    case 'adetach': { const a = sel; if (!a) return; if (a.speed !== 1) return W.toast(tr('رجّع سرعة الكليب لـ 1x الأول', 'Set the clip speed to 1x first')); if (!a.vol) return W.toast(tr('صوت الكليب ده مكتوم', 'This clip is muted'));
      W.edit(() => { const v = { id: nid(), src: a.src, start: a.s, dur: a.d, in: a.in, vol: a.vol, fi: a.fi || 0, fo: a.fo || 0 }; S.vo.push(v); a.vol = 0; S.sel = { k: 'vo', id: v.id }; }); W.toast(tr('الصوت بقى طبقة لوحده — حرّكه أو قصّه زي ما تحب', 'The sound is now its own layer — move or trim it')); return; }
    case 'vdup': { const v = sel; if (!v) return; W.edit(() => { const n = Object.assign({}, v, { id: nid(), start: v.start + v.dur }); S.vo.push(n); S.sel = { k: 'vo', id: n.id }; }); return; }
    case 'sfx': {
      M.initAudio(); const st = S.set; const list = () => SFX.map(x => '<div class="sfxrow"><button class="chip" data-play="' + x[0] + '">▶</button><span>' + (en() ? x[2] : x[1]) + '</span><button class="chip" data-add="' + x[0] + '">' + tr('ضيف', 'Add') + '</button></div>').join('');
      W.openSheet(tr('مؤثرات صوتية', 'Sound effects'), lbl(tr('صوت مع الترانزيشن', 'Sound on transitions'), 1) + W.chips('tsfx', [['none', tr('بدون', 'None')], ...SFX.filter(x => ['whoosh', 'swoosh', 'swipe', 'pop', 'click', 'glitch', 'camera', 'impact', 'riser'].includes(x[0])).map(x => [x[0], en() ? x[2] : x[1]])], st.trSfx || 'none') + W.tog('all', tr('على كل قطع (مش بس اللي عليها ترانزيشن)', 'On every cut (not only transitions)'), !!st.trSfxAll) + W.sl('tv', tr('صوت المؤثر', 'Effect volume'), 0, 1.5, .05, st.trSfxVol ?? .7, W.pct) + lbl(tr('ضيف مؤثر عند المؤشر', 'Add an effect at the playhead')) + '<div class="sfxlist">' + list() + '</div>', b => {
        b.addEventListener('click', e => { const p = e.target.closest('[data-play]'); if (p) { const s = sfxSource(p.dataset.play); if (s) previewBuf(s.abuf, .8); return; } const a = e.target.closest('[data-add]'); if (a) { const s = sfxSource(a.dataset.add); if (!s) return; W.edit(() => { const v = { id: nid(), src: s.id, start: Math.min(S.t, Math.max(0, S.dur - .2)), dur: s.abuf.duration, in: 0, vol: .8 }; S.vo.push(v); }); W.toast(tr('اتضاف ✓', 'Added ✓')); } });
        W.wire(b, (t, n, v) => { if (t === 'chip' && n === 'tsfx') { st.trSfx = v; if (v !== 'none') { const s = sfxSource(v); if (s) previewBuf(s.abuf, .8); } } if (t === 'tog') st.trSfxAll = v; if (t === 'range') { st.trSfxVol = v; rangeOut(b, 'tv', W.pct(v)); } });
      }); return;
    }
    case 'duck': { const st = S.set; st.duck = st.duck || { on: false, lvl: .25 };
      W.openSheet(tr('خفض المزيكا أوتوماتيك', 'Auto music ducking'), W.tog('on', tr('وطّي المزيكا لما حد يتكلم', 'Lower the music while someone talks'), st.duck.on) + W.sl('lvl', tr('المزيكا بتوطى لحد', 'Music goes down to'), 0, .8, .05, st.duck.lvl, W.pct) + '<p class="note">' + tr('بيعرف الكلام من صوت الفيديو والتعليق الصوتي، ويرجّع المزيكا لوحدها في السكتات.', 'Speech is found from the video sound and the voice-over; the music comes back in the pauses.') + '</p>',
        b => W.wire(b, (t, n, v) => { if (t === 'tog') st.duck.on = v; if (t === 'range') { st.duck.lvl = v; rangeOut(b, 'lvl', W.pct(v)); } if (S.playing) W.pause(); })); return; }
    case 'fillers': {
      if (!S.caps.length) return W.toast(tr('اعمل كابشن أوتوماتيك الأول', 'Make auto captions first'));
      let extra = false, cut = true; const count = () => scanFillers(extra).length;
      const body = () => '<p class="note" style="margin-top:0">' + tr('بيدوّر في الكابشن على «اممم» و«آآه» و«uh» و«um» ويشيلها.', 'Finds "um", "uh", "اممم" and "آآه" in the captions and removes them.') + '</p>' + W.tog('cut', tr('اقصها من الفيديو كمان', 'Cut them from the video too'), cut) + W.tog('extra', tr('كمان «يعني» و«like»', 'Also "يعني" and "like"'), extra) + '<p class="note" data-cnt>' + tr('لقينا: ', 'Found: ') + count() + '</p><button class="btn" data-x="go">' + tr('شيلهم', 'Remove them') + '</button><p class="note">' + tr('لو مالقاش حاجة: ElevenLabs بيكتب الكلمات دي أحسن من Groq.', 'If nothing is found: ElevenLabs keeps these words better than Groq.') + '</p>';
      W.openSheet(tr('شيل اممم وآآه', 'Remove filler words'), body(), b => W.wire(b, (t, n, v) => { if (t === 'tog') { if (n === 'cut') cut = v; else extra = v; const c = b.querySelector('[data-cnt]'); if (c) c.textContent = tr('لقينا: ', 'Found: ') + count(); return; }
        if (t === 'btn') { let r; W.edit(() => { r = removeFillers(extra, cut); }); W.closeSheet(); W.toast(r.n ? tr('اتشال ' + r.n + ' كلمة', r.n + ' words removed') + (r.cuts ? tr(' واتقصوا من الفيديو', ' and cut from the video') : '') : tr('مالقيناش كلام زي ده', 'No filler words found')); } })); return;
    }
    case 'ramp': { const c = sel; if (!c) return; let mute = false; const list = RAMPS.map(r => Object.assign([r[0], r[1], r[2]], { svg: curveSVG(r[3]) }));
      W.openSheet(tr('سبيد رامب', 'Speed ramp'), (c.ramp ? '<button class="btn ghost" data-x="off">' + tr('شيل الرامب ورجّع سرعة عادية', 'Remove the ramp (normal speed)') + '</button><div style="height:8px"></div>' : '') + tilesHTML('rp', list) + W.tog('mute', tr('اكتم صوت الكليب أثناء الرامب', 'Mute the clip during the ramp'), false) + '<p class="note">' + tr('الخط الأصفر هو السرعة: فوق الخط المتقطع أسرع، وتحته أبطأ.', 'The yellow line is the speed: above the dashed line is faster, below is slower.') + '</p>', b => {
        b.querySelectorAll('.ti').forEach(x => { x.style.aspectRatio = '5/3'; });
        W.wire(b, (t, n, v) => { if (t === 'tog') { mute = v; return; } if (t === 'btn' && n === 'off') { W.edit(() => unRamp(c)); W.closeSheet(); return; }
          if (t === 'chip' && n === 'rp') { const r = RAMPS.find(x => x[0] === v); let first = null; W.edit(() => { const cc = c.ramp ? unRamp(c) : c; if (S.clips.indexOf(cc) < 0) return; applyRamp(cc, r[3], mute); first = cc; }); W.closeSheet(); if (first) { S.sel = { k: 'clip', id: first.id }; W.renderAll(); W.seek(first.s); W.play(); } } });
      }); return; }
    case 'trimx': { const c = sel; if (!c) return; const s = W.src(c.src); if (!s) return; const max = s.kind === 'image' ? 600 : s.dur; W.hist();
      const f2 = v => (+v).toFixed(2) + 's';
      const body = () => '<p class="note" style="margin-top:0">' + tr('حرّك البداية لورا أو النهاية لقدام عشان ترجّع ثواني اتقصت زيادة.', 'Move the start back or the end forward to bring back seconds that were cut too much.') + '</p>' +
        W.sl('in', tr('البداية (من الفيديو الأصلي)', 'Start (in the original video)'), 0, max, .05, c.in, f2) + '<div class="nudge" data-e="in"><button data-d="-1">−1s</button><button data-d="-.1">−0.1</button><button data-d=".1">+0.1</button><button data-d="1">+1s</button></div>' +
        W.sl('out', tr('النهاية (من الفيديو الأصلي)', 'End (in the original video)'), 0, max, .05, c.out, f2) + '<div class="nudge" data-e="out"><button data-d="-1">−1s</button><button data-d="-.1">−0.1</button><button data-d=".1">+0.1</button><button data-d="1">+1s</button></div>';
      const set = (e, v, b) => { if (e === 'in') c.in = clamp(v, 0, c.out - .1); else c.out = clamp(v, c.in + .1, max); M.layout(); W.renderTL(); W.seek(e === 'in' ? c.s + .01 : c.s + c.d - .03); const r = b.querySelector('[data-r=' + e + ']'); if (r) r.value = c[e]; rangeOut(b, e, f2(c[e])); };
      W.openSheet(tr('مدّ وقصّ الأطراف', 'Extend / trim the edges'), body(), b => { b.addEventListener('click', e => { const x = e.target.closest('[data-d]'); if (!x) return; const ed = x.parentNode.dataset.e; set(ed, c[ed] + parseFloat(x.dataset.d), b); }); W.wire(b, (t, n, v) => { if (t === 'range') set(n, v, b); }); }); return; }
    case 'unsplit': { const c = sel; if (!c) return; const i = S.clips.indexOf(c), n = S.clips[i + 1];
      if (!n || n.src !== c.src || n.in < c.out - .05) return W.toast(tr('مفيش جزء مقصوص بين الكليب ده واللي بعده', 'Nothing was cut between this clip and the next one'));
      W.edit(() => { const gap = n.in - c.out; c.out = n.out; S.clips.splice(i + 1, 1); if (n.speed !== c.speed) c.speed = 1; W.toast(tr('رجع ' + gap.toFixed(1) + ' ثانية', gap.toFixed(1) + 's restored')); }); return; }
    case 'fx': fxSheet(id => { W.closeSheet(); addFx(id); W.play(); }); return;
    case 'filters': return filtersSheet();
    case 'gfx': return gfxHub();
    case 'brand': return brandKit();
    case 'cover': return coverSheet();
    default: if (prev) return prev(name, it);
  }
};

// the graphic being edited shows its finished look while paused (not its first, still-invisible animation frame)
['lt', 'num', 'soc', 'notif', 'chat', 'logo'].forEach(k => { const f = L.RENDER[k]; L.RENDER[k] = (ctx, l, Wd, Hd, t, box) => { if (!S.playing && !S.exporting && S.sel && S.sel.k === 'lay' && S.sel.id === l.id && document.querySelector('#sheet.on')) t = l.start + Math.min(k === 'chat' ? l.dur - .5 : 1.2, l.dur * .6); return f(ctx, l, Wd, Hd, t, box); }; });
W.synthSfx = synth; W.imgStore = v => { if (v) { Object.assign(IMGURL, v); return IMGURL; } return Object.assign({}, IMGURL); };

/* ---------- live preview while typing (the keyboard covers the video) ---------- */
(() => {
  const mir = document.createElement('canvas'); mir.className = 'typemir'; document.body.appendChild(mir); let on = false;
  const place = () => { const vv = window.visualViewport; const top = (vv ? vv.offsetTop : 0) + 8; const h = Math.round((vv ? vv.height : innerHeight) * .3); mir.style.top = top + 'px'; mir.style.height = h + 'px'; mir.style.width = Math.round(h * W.cv.width / W.cv.height) + 'px'; };
  const loop = () => { if (!on) return; try { if (mir.width !== W.cv.width / 2) { mir.width = W.cv.width / 2; mir.height = W.cv.height / 2; } mir.getContext('2d').drawImage(W.cv, 0, 0, mir.width, mir.height); } catch (e) {} place(); requestAnimationFrame(loop); };
  document.addEventListener('focusin', e => { const t = e.target; if (!t.closest || !t.closest('#sheet') || !(t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /text|search|^$/.test(t.type || '')))) return;
    if (!S.sel || !['lay', 'cap'].includes(S.sel.k)) return;
    const it = S.sel && M.item(S.sel.k, S.sel.id); if (it) { const a = it.start ?? it.s, b = S.sel.k === 'cap' ? it.end : a + (it.dur ?? it.d); if (a != null && (S.t < a || S.t >= b)) W.seek(a + Math.min(.6, Math.max(.01, (b - a) / 2))); }
    on = true; mir.classList.add('on'); loop(); });
  document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.closest || !a.closest('#sheet') || !/INPUT|TEXTAREA/.test(a.tagName)) { on = false; mir.classList.remove('on'); } }, 120));
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#sheet')) W.need(); });
})();

/* ---------- styles + English labels ---------- */
const css = document.createElement('style');
css.textContent = '.sfxlist{display:flex;flex-direction:column;gap:6px}.sfxrow{display:flex;align-items:center;gap:8px}.sfxrow span{flex:1;font-weight:700}.sfxrow .chip{flex:none;min-width:44px}' +
  '.emogrid{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-bottom:8px}.emogrid button{font-size:24px;background:none;border:0;padding:4px;border-radius:8px}.emogrid button:active{background:var(--sf2)}' +
  '.row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bklogo{background:repeating-conic-gradient(#ffffff22 0 25%,transparent 0 50%) 0 0/16px 16px;border-radius:12px;padding:10px;margin-bottom:8px;text-align:center}.bklogo img{max-height:90px;max-width:100%}' +
  '.fxt canvas{width:100%;height:auto;max-height:150px;object-fit:cover;border-radius:9px;display:block;background:#000}.clip.rs{border-radius:0!important;margin:0!important}.clip.rs:not(.rf) .lab{display:none}.clip.rs:not(.rf) .hd.l,.clip.rs:not(.rl) .hd.r{display:none}.clip.rf{border-top-left-radius:8px!important;border-bottom-left-radius:8px!important}.clip.rl{border-top-right-radius:8px!important;border-bottom-right-radius:8px!important}.clip.rs::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,197,49,.18),rgba(255,197,49,0));pointer-events:none}' +
  '.typemir{position:fixed;left:50%;transform:translateX(-50%);z-index:90;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.5);display:none;background:#000}.typemir.on{display:block}.nudge{display:flex;gap:6px;margin:-2px 0 10px}.nudge button{flex:1;border:0;border-radius:10px;padding:8px 0;background:var(--sf2);color:var(--tx);font-weight:800;direction:ltr}.hd{width:26px!important}.hd.l{left:-15px!important}.hd.r{right:-15px!important}' +
  '.covpv{border-radius:12px;overflow:hidden;margin:6px auto 10px;max-width:180px;background:#000}.covpv img{display:block;width:100%}.inp+.lbl,.inp+label{margin-top:8px}';
document.head.appendChild(css);
Object.assign(W.EN, {
  'ضيف صوت': 'Add audio', 'مؤثرات صوتية': 'Sound FX', 'شيل اممم': 'Remove ums', 'فلاتر': 'Filters', 'إيفكتات': 'Effects', 'جرافيك وستيكرات': 'Graphics', 'براند كيت': 'Brand kit', 'صورة الغلاف': 'Cover', 'سبيد رامب': 'Speed ramp', 'مدّ وقصّ الأطراف': 'Extend / trim', 'رجّع المقصوص': 'Restore cut',
  'صوت الكليب لوحده': 'Clip audio', 'الصوت والفيد': 'Volume & fades', 'كتم / تشغيل': 'Mute', 'فصل الصوت': 'Detach audio', 'على كل الكليبات': 'Apply to all', 'خفض تلقائي': 'Auto ducking', 'تكرار': 'Duplicate',
  'لوير ثيرد': 'Lower third', 'شريط تقدم': 'Progress', 'عداد أرقام': 'Counter', 'ستيكر وإيموجي': 'Sticker', 'سوشيال': 'Social', 'سبليت سكرين وصورة في صورة': 'Split / PiP', 'قبل وبعد': 'Before / after', 'إشعار': 'Notification', 'شات': 'Chat', 'ظهور اللوجو': 'Logo reveal'
});
})();

/* ---------- full-screen preview ---------- */
(() => {
  const W = window.WATY; if (!W) return; const S = W.S; const tr = (a, e) => W.LANG === 'en' ? e : a;
  const stage = document.querySelector('#editor .stage'); if (!stage) return;
  const btn = document.createElement('button'); btn.className = 'fsbtn'; btn.setAttribute('aria-label', tr('ملء الشاشة', 'Full screen'));
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'; stage.appendChild(btn);
  const bar = document.createElement('div'); bar.className = 'fsbar';
  bar.innerHTML = '<button class="fsb" data-f="play"></button><span class="fst" dir="ltr"></span><input type="range" dir="ltr" min="0" max="1" step="0.01" value="0" class="fsr"><button class="fsb" data-f="x" aria-label="' + tr('خروج', 'Exit') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg></button>';
  stage.appendChild(bar); const tap = document.createElement('div'); tap.className = 'fstap'; stage.appendChild(tap);
  const ICP = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>', ICS = '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  let on = false, hideT = 0, drag = false; const r = bar.querySelector('.fsr'), tm = bar.querySelector('.fst'), pb = bar.querySelector('[data-f=play]');
  const SB = (m) => { try { if (W.isNative) W.NP('StatusBar', m, {}).catch(() => {}); } catch (e) {} };
  const show = () => { bar.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => { if (S.playing && !drag) bar.classList.remove('on'); }, 2800); };
  const loop = () => { if (!on) return; pb.innerHTML = S.playing ? ICS : ICP; r.max = Math.max(.01, S.dur); if (!drag) r.value = S.t; tm.textContent = W.fmt(S.t) + ' / ' + W.fmt(S.dur); requestAnimationFrame(loop); };
  function enter() { if (!S.clips.length) return; on = true; stage.classList.add('fs'); document.body.classList.add('fsmode'); SB('hide'); try { if (document.documentElement.requestFullscreen && !W.isNative) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} show(); loop(); W.need(); }
  function exit() { on = false; stage.classList.remove('fs'); document.body.classList.remove('fsmode'); bar.classList.remove('on'); SB('show'); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} W.need(); }
  btn.addEventListener('click', e => { e.stopPropagation(); enter(); });
  tap.addEventListener('click', () => { if (bar.classList.contains('on') && !S.playing) { W.play(); show(); } else if (bar.classList.contains('on')) { W.pause(); show(); } else show(); });
  pb.addEventListener('click', e => { e.stopPropagation(); if (S.playing) W.pause(); else { if (S.t >= S.dur - .05) W.seek(0); W.play(); } show(); });
  bar.querySelector('[data-f=x]').addEventListener('click', e => { e.stopPropagation(); exit(); });
  r.addEventListener('pointerdown', () => { drag = true; if (S.playing) W.pause(); }); r.addEventListener('input', () => { W.seek(+r.value); show(); }); const up = () => { drag = false; show(); }; r.addEventListener('pointerup', up); r.addEventListener('change', up);
  document.addEventListener('keydown', e => { if (on && e.key === 'Escape') exit(); });
  document.addEventListener('fullscreenchange', () => { if (on && !document.fullscreenElement && !W.isNative) exit(); });
  const css = document.createElement('style');
  css.textContent = '.fsbtn{position:absolute;bottom:16px;inset-inline-end:16px;width:38px;height:38px;border-radius:12px;border:0;background:rgba(0,0,0,.5);color:#fff;display:grid;place-items:center;z-index:4}.fsbtn svg{width:20px;height:20px}' +
    '.stage.fs{position:fixed;inset:0;z-index:85;background:#000;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}.stage.fs #cv{border-radius:0;box-shadow:none;max-height:100vh;max-width:100vw}.stage.fs .fsbtn,.stage.fs .hint{display:none}' +
    '.fstap{display:none}.stage.fs .fstap{display:block;position:absolute;inset:0;z-index:2}.fsbar{display:none}.stage.fs .fsbar{display:flex;position:absolute;left:0;right:0;bottom:0;z-index:3;align-items:center;gap:10px;padding:14px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.75));opacity:0;transition:opacity .25s;pointer-events:none}' +
    '.stage.fs .fsbar.on{opacity:1;pointer-events:auto}.fsb{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;display:grid;place-items:center;flex:none}.fsb svg{width:22px;height:22px}.fst{color:#fff;font-size:13px;font-weight:700;flex:none}.fsr{flex:1;accent-color:#B53CF5}';
  document.head.appendChild(css);
  W.fullscreen = { enter, exit };
  Object.assign(W.EN, { 'ملء الشاشة': 'Full screen' });
})();

/* ---------- black gaps on the main track, side scrollbar, animated text gallery ---------- */
(() => {
  const W = window.WATY; if (!W || !W.more) return; const S = W.S, M = W.more, L = W.L, tr = (a, e) => W.LANG === 'en' ? e : a;
  let making = null;
  const blankSrc = () => S.sources.find(s => s.role === 'blank');
  async function ensureBlank() { if (blankSrc() || making) return making; making = (async () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 32, 32); const bl = await new Promise(r => c.toBlob(r, 'image/png')); const s = await W.addSource(new File([bl], tr('مسافة سودا', 'Black gap') + '.png', { type: 'image/png' }), 'blank'); making = null; return s; })(); return making; }
  setInterval(() => { if (S.clips.length && !blankSrc()) ensureBlank(); }, 1500);
  W.isBlank = c => { const s = W.src(c.src); return !!(s && s.role === 'blank'); };
  W.blankClip = g => { const s = blankSrc(); if (!s) { ensureBlank(); return null; } const c = M.mkClip(s, 0, g); c.vol = 0; return c; };
  const T = W.TOOLS; T.clip.splice(1, 0, ['gapb', 'مسافة سودا قبله', 'left', 'a']); W.renderTools();
  Object.assign(W.EN, { 'مسافة سودا قبله': 'Black gap before' });
  const prev = W.panel;
  W.panel = async (name, it) => {
    if (name === 'gapb') { const c = S.sel && S.clips.find(x => x.id === S.sel.id); if (!c) return; await ensureBlank(); W.hist(); const i = S.clips.indexOf(c), p = S.clips[i - 1]; let gp = p && W.isBlank(p) ? p : null;
      W.openSheet(tr('مسافة سودا قبل الكليب', 'Black gap before the clip'), '<p class="note" style="margin-top:0">' + tr('بتبعد الكليب لقدام وتسيب مكانه أسود. وتقدر كمان تسحب الكليب نفسه يمين وشمال بعد ما تختاره.', 'Pushes the clip later and leaves black before it. You can also drag the selected clip left and right.') + '</p>' + W.sl('g', tr('المدة', 'Length'), 0, 10, .05, gp ? gp.out - gp.in : 0, v => (+v).toFixed(2) + 's'), b => W.wire(b, (t, n, v) => { if (t !== 'range') return;
        if (v > .04) { if (!gp) { gp = W.blankClip(v); if (!gp) return; S.clips.splice(S.clips.indexOf(c), 0, gp); } gp.in = 0; gp.out = v; } else if (gp) { S.clips = S.clips.filter(x => x !== gp); gp = null; }
        M.layout(); W.renderTL(); W.seek(c.s + .01); const o = b.querySelector('[data-o=g]'); if (o) o.textContent = (+v).toFixed(2) + 's'; })); return; }
    if (name === 'tgal') return gallery();
    return prev(name, it);
  };
  // side scrollbar for the timeline rows (fingers only scroll sideways)
  const tl = document.getElementById('tl'), wrap = tl && tl.parentNode;
  if (wrap) { const bar = document.createElement('div'); bar.className = 'vbar'; bar.innerHTML = '<i></i>'; wrap.appendChild(bar); const th = bar.firstChild;
    const upd = () => { const h = tl.clientHeight, sh = tl.scrollHeight; if (sh <= h + 4) { bar.style.display = 'none'; return; } bar.style.display = ''; const bh = bar.clientHeight, t = Math.max(24, bh * h / sh); th.style.height = t + 'px'; th.style.top = ((bh - t) * tl.scrollTop / (sh - h)) + 'px'; };
    tl.addEventListener('scroll', upd); setInterval(upd, 700);
    let y0 = null, s0 = 0; bar.addEventListener('pointerdown', e => { y0 = e.clientY; s0 = tl.scrollTop; bar.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    bar.addEventListener('pointermove', e => { if (y0 == null) return; const k = (tl.scrollHeight - tl.clientHeight) / Math.max(1, bar.clientHeight - th.clientHeight); tl.scrollTop = s0 + (e.clientY - y0) * k; });
    const end = () => { y0 = null; }; bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end); }
  // animated text gallery
  const WORDS = ['ترند', 'رائع', 'بداية', 'Today', 'CINEMA', 'القمر', 'اقتباسات', 'ZEST', 'الصيف', 'Wow', 'واتي', 'NEW', 'تابعني', 'Nostalgia', 'خصم', 'LIVE'];
  const ANI = ['pop', 'typewriter', 'bounce', 'slideUp', 'zoomIn', 'blurIn', 'flip', 'wave', 'glitch', 'drop', 'stretch', 'spin', 'elastic', 'rise', 'swing', 'fade'];
  const FONTS = ['Cairo', 'Lalezar', 'Rakkas', 'Reem Kufi', 'Changa', 'Marhey', 'Lemonada', 'Aref Ruqaa'];
  function presets() { const st = L.TSTY.map(x => x[0]), an = Object.keys(L.ANIMS), lp = ['none', 'pulse', 'float', 'wiggle']; const out = [];
    for (let i = 0; i < 32; i++) out.push({ text: WORDS[i % WORDS.length], style: st[i % st.length], anim: an.includes(ANI[i % ANI.length]) ? ANI[i % ANI.length] : an[(i * 7) % an.length], loop: lp[i % 4], font: FONTS[i % FONTS.length] }); return out; }
  function mkLayer(p) { const l = L.newLayer('text', { text: p.text }); L.applyStyle(l, p.style); l.font = p.font; l.anim = Object.assign({}, l.anim, { in: p.anim, out: 'fade', loop: p.loop, inD: .7, outD: .3 }); return l; }
  function gallery() { const P = presets(); if (W.ensureFont) FONTS.forEach(f => { try { W.ensureFont(f); } catch (e) {} });
    W.openSheet(tr('معرض النصوص', 'Text gallery'), '<p class="note" style="margin-top:0">' + tr('دوس على أي شكل يتحط على الفيديو، وبعدين غيّر الكلام.', 'Tap a look to add it, then change the words.') + '</p><div class="tgal">' + P.map((p, i) => '<button class="tg" data-i="' + i + '"><canvas width="200" height="120"></canvas></button>').join('') + '</div>', b => {
      const cvs = [...b.querySelectorAll('.tg canvas')], LS = P.map(p => { const l = mkLayer(p); l.x = .5; l.y = .5; l.scale = 1; l.size = .2; l.start = 0; l.dur = 2.4; return l; }); let run = true; const t0 = performance.now();
      const loop = () => { if (!run || !b.isConnected || !document.querySelector('#sheet.on')) return; const t = ((performance.now() - t0) / 1000) % 2.6; cvs.forEach((c, i) => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a1530'; g.fillRect(0, 0, 200, 120); g.save(); try { L.RENDER.text(g, LS[i], 200, 120, Math.min(t, 2.35), []); } catch (e) {} g.restore(); }); requestAnimationFrame(loop); }; loop();
      W.setShClose(() => { run = false; });
      b.addEventListener('click', e => { const x = e.target.closest('.tg'); if (!x) return; run = false; const l = mkLayer(P[+x.dataset.i]); l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l); W.panel('ledit'); });
    }); }
  T.none.splice(T.none.findIndex(x => x[0] === 'ltext') + 1, 0, ['tgal', 'معرض النصوص', 'spark', 'a']); W.renderTools();
  Object.assign(W.EN, { 'معرض النصوص': 'Text gallery' });
  const css = document.createElement('style'); css.textContent = '.tgal{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.tg{padding:0;border:0;border-radius:12px;overflow:hidden;background:#1a1530}.tg canvas{width:100%;display:block}'; document.head.appendChild(css);
})();

/* ---------- 100 two-line badge text presets (animated) ---------- */
(() => {
  const W = window.WATY; if (!W || !W.L) return; const L = W.L, tr = (a, e) => W.LANG === 'en' ? e : a;
  const PAIRS = [['GOOD', 'VIBES'], ['BREAKING', 'NEWS'], ['SUBSCRIBE', 'NOW'], ['عرض', 'خاص'], ['NEW', 'VIDEO'], ['تابعني', 'دلوقتي'], ['BIG', 'SALE'], ['خصم', '50%'], ['LIVE', 'NOW'], ['الحلقة', 'الجاية'], ['TOP', '10'], ['اعرف', 'السر'], ['DON\'T', 'MISS'], ['جديد', 'حصري'], ['STAY', 'TUNED'], ['ملخص', 'سريع'], ['WOW', 'MOMENT'], ['شوف', 'للآخر'], ['HOT', 'DEAL'], ['THE', 'END']];
  const PAL = [['#FFC531', '#111111', '#FFFFFF'], ['#FF3B5C', '#FFFFFF', '#111111'], ['#2EE59D', '#0B1A12', '#FFFFFF'], ['#38D7FF', '#00121F', '#FFFFFF'], ['#7B2FF7', '#FFFFFF', '#FFC531'], ['#FFFFFF', '#111111', '#FF3B5C'], ['#FF8A00', '#FFFFFF', '#1A0B00'], ['#FF5FD2', '#FFFFFF', '#25001C'], ['#111111', '#FFFFFF', '#FFC531'], ['#E8FF3B', '#111111', '#7B2FF7']];
  const LAY = ['pill', 'stack', 'script', 'outline', 'ribbon', 'marker', 'sticker', 'tape', 'split', 'neon'];
  const F1 = ['Changa', 'Cairo', 'Aref Ruqaa', 'Reem Kufi', 'Changa', 'Marhey', 'Lalezar', 'Cairo', 'Rakkas', 'Reem Kufi'], F2 = ['Lalezar', 'Lalezar', 'Lalezar', 'Rakkas', 'Lalezar', 'Lalezar', 'Lalezar', 'Changa', 'Lalezar', 'Lalezar'];
  const AR = /[؀-ۿ]/;
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const eb = q => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2); };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function drawBadge(g, l, Wd, Hd, t, box) {
    const B = l.badge, lay = LAY[B.lay], [A, Bc, Cc] = PAL[B.pal]; const raw = (l.text || '').split('\n'); let a1 = raw[0] || '', a2 = raw[1];
    if (a2 == null) { const w = a1.split(' '); a2 = w.slice(1).join(' '); a1 = w[0] || ''; if (!a2) { a2 = a1; a1 = ''; } }
    const fs = l.size * Wd * (l.scale || 1), lt = t - l.start, left = l.dur - lt; const ed = W.S && W.S.sel && W.S.sel.id === l.id && !W.S.playing && !W.S.exporting && !!document.querySelector('#sheet.on') && !/^pv/.test(l.id);
    const an = l.anim || {}, ai = an.in || 'pop', ao = an.out || 'fade', iD = an.inD || .55, oD = an.outD || .3; const qin = ed || ai === 'none' ? 1 : cl(lt / iD, 0, 1), qout = ed || ao === 'none' ? 1 : cl(left / oD, 0, 1); if (qout <= 0 || (lt < 0)) return;
    const cx = l.x * Wd, cy = l.y * Hd; g.save(); g.translate(cx, cy); g.rotate(l.rot || 0); g.globalAlpha *= (l.op ?? 1);
    const mv = (id, q) => { if (q >= 1 || id === 'pop') return; const e = 1 - Math.pow(1 - q, 3), r = 1 - e; if (/fade|blur|type|neon|flick|blink/i.test(id)) g.globalAlpha *= e; else if (/up|rise/i.test(id)) { g.translate(0, r * Hd * .25); g.globalAlpha *= e; } else if (/drop|down|fall/i.test(id)) { g.translate(0, -r * Hd * .3); } else if (/left|L$/i.test(id)) g.translate(-r * Wd * .6, 0); else if (/right|R$/i.test(id)) g.translate(r * Wd * .6, 0); else if (/zoomOut|out/i.test(id)) { const k = 1 + r * 1.5; g.scale(k, k); g.globalAlpha *= e; } else if (/zoom|scale|stretch|elastic/i.test(id)) { g.scale(e, e); } else if (/spin|rot|3d|flip/i.test(id)) { g.rotate(r * Math.PI); g.scale(e, e); } else if (/glitch|shake/i.test(id)) { g.translate((Math.sin(lt * 70) * r) * Wd * .05, 0); g.globalAlpha *= e; } else g.globalAlpha *= e; };
    mv(ai, qin); if (qout < 1) mv(ao, qout); const lp = an.loop || 'none'; if (lp === 'float') g.translate(0, Math.sin(lt * 2) * Hd * .015); else if (lp === 'pulse') { const k = 1 + Math.sin(lt * 4) * .05; g.scale(k, k); } else if (lp === 'shake') g.translate(Math.sin(lt * 40) * Wd * .006, 0); else if (lp === 'wiggle') g.rotate(Math.sin(lt * 3) * .06); else if (lp === 'bounceL') g.translate(0, -Math.abs(Math.sin(lt * 3)) * Hd * .03);
    const s1 = fs * .5, s2 = fs; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fn2 = l.font && l.font !== B.f0 ? l.font : F2[B.lay], fn1 = l.font1 || F1[B.lay]; const f1 = '800 ' + s1 + 'px "' + fn1 + '",Cairo,sans-serif', f2 = '900 ' + s2 + 'px "' + fn2 + '",Cairo,sans-serif';
    g.font = f1; const w1 = a1 ? g.measureText(a1).width : 0; g.font = f2; const w2 = g.measureText(a2).width;
    const y1 = -s2 * .62, y2 = s2 * .18; const pq = ai === 'pop' ? qin : 1; const q1 = cl(pq * 1.6, 0, 1), q2 = cl(pq * 1.6 - .45, 0, 1); const wig = Math.sin(lt * 3) * .02;
    const line = (txt, f, y, q, draw) => { if (!txt || q <= 0) return; g.save(); g.translate(0, y); const k = eb(q); g.scale(k, k); g.rotate(wig * (y < 0 ? -1 : 1)); g.font = f; g.direction = AR.test(txt) ? 'rtl' : 'ltr'; draw(); g.restore(); };
    const pad = s2 * .25;
    const T1 = (bg, fg, rot) => line(a1, f1, y1, q1, () => { if (rot) g.rotate(rot); if (bg) { g.fillStyle = bg; rr(g, -w1 / 2 - pad, -s1 * .62, w1 + pad * 2, s1 * 1.24, s1 * .3); g.fill(); } g.fillStyle = fg; g.fillText(a1, 0, 0); });
    const T2 = (fn) => line(a2, f2, y2, q2, fn);
    switch (lay) {
      case 'pill': T1(A, Bc); T2(() => { g.lineWidth = s2 * .14; g.strokeStyle = Bc === '#FFFFFF' ? '#111' : Bc; g.lineJoin = 'round'; g.strokeText(a2, 0, 0); g.fillStyle = Cc === '#111111' ? A : Cc; g.fillText(a2, 0, 0); }); break;
      case 'stack': T1(Bc, A, -.04); T2(() => { g.rotate(.03); g.fillStyle = A; rr(g, -w2 / 2 - pad, -s2 * .58, w2 + pad * 2, s2 * 1.12, s2 * .12); g.fill(); g.fillStyle = Bc; g.fillText(a2, 0, 0); }); break;
      case 'script': T1(null, A); T2(() => { g.fillStyle = Bc === '#FFFFFF' ? '#FFFFFF' : Cc; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowOffsetY = s2 * .07; g.fillText(a2, 0, 0); }); break;
      case 'outline': T1(A, Bc); T2(() => { g.lineWidth = s2 * .06; g.strokeStyle = A; g.strokeText(a2, 0, 0); g.globalAlpha *= .9; g.lineWidth = s2 * .02; g.strokeStyle = '#fff'; g.strokeText(a2, s2 * .04, s2 * .04); }); break;
      case 'ribbon': T1(null, A); T2(() => { const w = w2 + pad * 3, h = s2 * 1.1; g.fillStyle = A; g.beginPath(); g.moveTo(-w / 2 - h * .35, -h / 2); g.lineTo(w / 2 + h * .35, -h / 2); g.lineTo(w / 2, 0); g.lineTo(w / 2 + h * .35, h / 2); g.lineTo(-w / 2 - h * .35, h / 2); g.lineTo(-w / 2, 0); g.closePath(); g.fill(); g.fillStyle = Bc; g.fillText(a2, 0, 0); }); break;
      case 'marker': T1(null, Cc === '#111111' ? '#fff' : Cc); T2(() => { const q = cl(pq * 1.6 - .7, 0, 1); g.fillStyle = A; g.globalAlpha *= .9; g.fillRect(-w2 / 2 - pad * .5, -s2 * .05, (w2 + pad) * q, s2 * .5); g.globalAlpha = 1 * qout; g.lineWidth = s2 * .1; g.strokeStyle = '#111'; g.lineJoin = 'round'; g.strokeText(a2, 0, 0); g.fillStyle = '#fff'; g.fillText(a2, 0, 0); }); break;
      case 'sticker': T1(Bc, A, .05); T2(() => { g.rotate(-.04); g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowOffsetY = s2 * .08; g.lineWidth = s2 * .32; g.strokeStyle = '#fff'; g.strokeText(a2, 0, 0); g.shadowColor = 'transparent'; g.lineWidth = s2 * .12; g.strokeStyle = Bc === '#FFFFFF' ? '#111' : Bc; g.strokeText(a2, 0, 0); g.fillStyle = A; g.fillText(a2, 0, 0); }); break;
      case 'tape': T1(null, A, -.03); T2(() => { g.rotate(-.05); g.fillStyle = A; g.globalAlpha *= .92; g.fillRect(-w2 / 2 - pad * 1.5, -s2 * .55, w2 + pad * 3, s2 * 1.1); g.globalAlpha = qout; g.fillStyle = Bc; g.fillText(a2, 0, 0); }); break;
      case 'split': T1(null, Cc); T2(() => { g.lineWidth = s2 * .16; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.strokeText(a2, 0, 0); g.save(); g.beginPath(); g.rect(-w2, -s2, w2 * 2, s2 * .95); g.clip(); g.fillStyle = A; g.fillText(a2, 0, 0); g.restore(); g.save(); g.beginPath(); g.rect(-w2, -s2 * .05, w2 * 2, s2); g.clip(); g.fillStyle = Bc === '#111111' ? '#fff' : Bc; g.fillText(a2, 0, 0); g.restore(); }); break;
      case 'neon': T1(null, '#fff'); T2(() => { const fl = .8 + .2 * Math.sin(lt * 17) * Math.sin(lt * 5); g.shadowColor = A; g.shadowBlur = s2 * .5; g.strokeStyle = A; g.lineWidth = s2 * .05; rr(g, -w2 / 2 - pad * 1.4, -s2 * .66, w2 + pad * 2.8, s2 * 1.32, s2 * .3); g.stroke(); g.globalAlpha *= fl; g.fillStyle = A; g.fillText(a2, 0, 0); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha *= .6; g.fillText(a2, 0, 0); }); break;
    }
    const extra = raw.slice(2).filter(x => x.trim()); extra.forEach((tx, k) => { const q3 = cl(pq * 1.6 - .7 - k * .15, 0, 1); line(tx, f1, y2 + s2 * (.95 + k * .7), q3, () => { g.lineWidth = s1 * .18; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(tx, 0, 0); g.fillStyle = '#fff'; g.fillText(tx, 0, 0); }); });
    g.restore(); if (box) box.push({ id: l.id, cx, cy: cy + extra.length * s2 * .35, w: Math.max(w1, w2) + pad * 3, h: s2 * (2.1 + extra.length * .7), rot: l.rot || 0 });
  }
  const aps = L.applyStyle; L.applyStyle = (l, id) => { if (l) delete l.badge; return aps(l, id); };
  const base = L.RENDER.text; L.RENDER.text = (g, l, Wd, Hd, t, box) => l.badge ? drawBadge(g, l, Wd, Hd, t, box) : base(g, l, Wd, Hd, t, box);
  const P = []; for (let i = 0; i < 100; i++) { const lay = i % 10, pal = (Math.floor(i / 10) + lay * 3) % 10, pr = PAIRS[(i * 7 + Math.floor(i / 10)) % PAIRS.length]; P.push({ lay, pal, text: pr[0] + '\n' + pr[1] }); }
  W.badgePresets = P;
  function sheet() { [...new Set(F1.concat(F2))].forEach(f => { try { W.ensureFont && W.ensureFont(f); } catch (e) {} });
    W.openSheet(tr('بادجات نص (100)', 'Text badges (100)'), '<p class="note" style="margin-top:0">' + tr('دوس على أي شكل، وبعدين غيّر الكلام: كل سطر في سطر، وتقدر تزود سطور. وزرار «الخط» بيغيّر خط السطر الكبير.', 'Tap one, then edit the words — one line each, add as many lines as you like. The Font button changes the big line font.') + '</p><div class="tgal">' + P.map((p, i) => '<button class="tg bdg" data-i="' + i + '"><canvas width="200" height="120"></canvas></button>').join('') + '</div>', b => {
      const cells = [...b.querySelectorAll('.bdg')]; const LS = P.map(p => ({ id: 'pv', kind: 'text', badge: { lay: p.lay, pal: p.pal }, text: p.text, x: .5, y: .5, size: .19, scale: 1, start: 0, dur: 2.6, rot: 0 }));
      const vis = new Set(); const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); cells.forEach(c => io.observe(c)); let run = true; const t0 = performance.now(); let last = 0;
      const loop = now => { if (!run || !b.isConnected || !document.querySelector('#sheet.on')) { io.disconnect(); return; } requestAnimationFrame(loop); if (now - last < 50) return; last = now; const t = ((now - t0) / 1000) % 2.9;
        for (const c of vis) { const i = +c.dataset.i, g = c.firstChild.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const gr = g.createLinearGradient(0, 0, 200, 120); gr.addColorStop(0, '#3a2d63'); gr.addColorStop(1, '#14202e'); g.fillStyle = gr; g.fillRect(0, 0, 200, 120); try { drawBadge(g, LS[i], 200, 120, Math.min(t, 2.55), null); } catch (e) {} } };
      requestAnimationFrame(loop); W.setShClose(() => { run = false; });
      b.addEventListener('click', e => { const x = e.target.closest('.bdg'); if (!x) return; run = false; const p = P[+x.dataset.i]; const l = L.newLayer('text', { text: p.text }); l.badge = { lay: p.lay, pal: p.pal, f0: l.font }; l.size = .11; l.dur = Math.max(l.dur || 3, 3); l.row = L.pickRow(l.start, l.start + l.dur); L.addLayer(l); W.panel('ledit'); });
    }); }
  const prev = W.panel; W.panel = async (name, it) => name === 'badges' ? sheet() : prev(name, it);
  const T = W.TOOLS; T.none.splice(T.none.findIndex(x => x[0] === 'tgal') + 1, 0, ['badges', 'بادجات نص', 'spark', 'a']); W.renderTools();
  Object.assign(W.EN, { 'بادجات نص': 'Text badges' });
})();

/* ---------- video stabilizer (3 levels): global-motion estimation + smoothing ---------- */
(() => {
  const W = window.WATY; if (!W || !W.more) return; const S = W.S, tr = (a, e) => W.LANG === 'en' ? e : a;
  const GW = 96, GH = 54;
  async function analyze(c, lvl, prog) {
    const s = W.src(c.src); if (!s || s.kind === 'image') return null;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = s.url;
    await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; setTimeout(r, 6000); });
    const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH; const g = cv.getContext('2d', { willReadFrequently: true });
    const t0 = c.in, t1 = c.out, n = Math.max(2, Math.round((t1 - t0) * 10)); let prev = null; const tx = [0], ty = [0]; const R = 6;
    for (let i = 0; i <= n; i++) {
      const t = Math.min(t1 - .02, t0 + i / 10); await new Promise(r => { const d = () => { v.removeEventListener('seeked', d); r(); }; v.addEventListener('seeked', d); v.currentTime = t; setTimeout(d, 800); });
      g.drawImage(v, 0, 0, GW, GH); const px = g.getImageData(0, 0, GW, GH).data; const Y = new Float32Array(GW * GH); for (let k = 0; k < GW * GH; k++) Y[k] = px[k * 4] * .3 + px[k * 4 + 1] * .59 + px[k * 4 + 2] * .11;
      if (prev) { let best = 1e18, bx = 0, by = 0; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { let sum = 0; for (let y = R + 2; y < GH - R - 2; y += 2) { const o = y * GW, o2 = (y + dy) * GW + dx; for (let x = R + 2; x < GW - R - 2; x += 2) sum += Math.abs(Y[o + x] - prev[o2 + x]); } if (sum < best) { best = sum; bx = dx; by = dy; } }
        tx.push(tx[tx.length - 1] + bx); ty.push(ty[ty.length - 1] + by); }
      prev = Y; if (prog) prog(i / n);
    }
    v.removeAttribute('src'); v.load();
    const win = [0, 4, 9, 18][lvl], sm = a => a.map((_, i) => { let s2 = 0, k = 0; for (let j = Math.max(0, i - win); j <= Math.min(a.length - 1, i + win); j++) { s2 += a[j]; k++; } return s2 / k; });
    const sx = sm(tx), sy = sm(ty); const P = []; for (let i = 0; i < tx.length; i++) P[Math.round((t0 + i / 10) * 10)] = [(tx[i] - sx[i]) / GW, (ty[i] - sy[i]) / GH].map(x => Math.round(x * 1e4) / 1e4);
    return P;
  }
  const T = W.TOOLS; T.clip.splice(2, 0, ['stab', 'ثبات الفيديو', 'spark', 'a']); W.renderTools(); Object.assign(W.EN, { 'ثبات الفيديو': 'Stabilize' });
  const prev = W.panel;
  W.panel = async (name, it) => {
    if (name !== 'stab') return prev(name, it);
    const c = S.sel && S.clips.find(x => x.id === S.sel.id); if (!c) return; const s = W.src(c.src); if (!s || s.kind === 'image') { W.toast && W.toast(tr('الثبات للفيديو بس', 'Video clips only')); return; }
    const body = msg => '<p class="note" style="margin-top:0">' + tr('بيحلل حركة الكاميرا ويلغي الرعشة، وبيعمل زووم بسيط عشان الحواف متبانش.', 'Analyses camera motion, removes shake and zooms slightly to hide the edges.') + '</p>' + W.chips('lv', [['0', tr('مقفول', 'Off')], ['1', tr('خفيف', 'Light')], ['2', tr('متوسط', 'Medium')], ['3', tr('قوي', 'Strong')]], String(c.stab || 0)) + '<div class="note" data-st>' + (msg || '') + '</div>';
    W.openSheet(tr('ثبات الفيديو', 'Stabilize'), body(), b => W.wire(b, async (t, n, v) => { if (t !== 'chip' || n !== 'lv') return; const lv = +v; W.hist(); if (!lv) { c.stab = 0; c.stabP = null; b.innerHTML = body(); W.seek(S.t); return; }
      b.innerHTML = body(tr('بيحلل… 0%', 'Analysing… 0%')); const st = () => b.querySelector('[data-st]');
      try { const P = await analyze(c, lv, q => { const e = st(); if (e) e.textContent = tr('بيحلل… ', 'Analysing… ') + Math.round(q * 100) + '%'; }); if (P) { c.stab = lv; c.stabP = P; } b.innerHTML = body(tr('تمام ✓', 'Done ✓')); } catch (e) { b.innerHTML = body(tr('محصلش تحليل، جرّب تاني', 'Analysis failed, try again')); }
      W.seek(S.t); }));
  };
})();

/* ---------- GIPHY stickers (animated, transparent) ---------- */
(() => {
  const W = window.WATY; if (!W || !W.L) return; const S = W.S, L = W.L, tr = (a, e) => W.LANG === 'en' ? e : a;
  const C = {}; // url -> {frames:[{b,d}], tot, img}
  function load(url) { if (C[url]) return C[url]; const e = C[url] = { frames: [], tot: 0, img: null };
    (async () => { try { const r = await fetch(url); const buf = await r.arrayBuffer(); const type = /\.webp/.test(url) ? 'image/webp' : 'image/gif';
        if (window.ImageDecoder) { const dec = new ImageDecoder({ data: buf, type }); await dec.tracks.ready; const n = dec.tracks.selectedTrack.frameCount; for (let i = 0; i < n; i++) { const { image } = await dec.decode({ frameIndex: i }); const d = (image.duration || 100000) / 1e6; const b = await createImageBitmap(image); image.close(); e.frames.push({ b, d: Math.max(.02, d) }); e.tot += Math.max(.02, d); } W.need && W.need(); return; }
        const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { e.img = im; W.need && W.need(); }; im.src = URL.createObjectURL(new Blob([buf], { type })); } catch (er) { console.warn('gif', er); } })(); return e; }
  function frameAt(l, t) { const e = load(l.gif); if (e.frames.length) { let x = ((t - l.start) % e.tot + e.tot) % e.tot; for (const f of e.frames) { if (x < f.d) return f.b; x -= f.d; } return e.frames[0].b; } return e.img; }
  const base = L.RENDER.logo; L.RENDER.logo = (ctx, l, Wd, Hd, t, box) => { if (!l.gif) return base(ctx, l, Wd, Hd, t, box);
    const im = frameAt(l, t); const lt = t - l.start, p = Math.min(1, Math.max(0, lt / .4)), out = Math.min(1, Math.max(0, (l.dur - lt) / .3)); const S0 = Wd * l.size * l.scale; let w = S0, h = S0;
    if (im) { const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight; const r = iw / ih; if (r > 1) h = S0 / r; else w = S0 * r; }
    ctx.save(); ctx.translate(l.x * Wd, l.y * Hd); ctx.rotate(l.rot || 0); ctx.globalAlpha *= out * (l.op ?? 1); const s = l.style === 'none' ? 1 : (p < 1 ? 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2) : 1); ctx.scale(s, s);
    if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h); else { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([6, 6]); ctx.strokeRect(-w / 2, -h / 2, w, h); }
    ctx.restore(); if (box) box.push({ id: l.id, cx: l.x * Wd, cy: l.y * Hd, w, h, rot: l.rot || 0 }); };
  const KEY = 'waty.giphy'; const getK = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  function sheet() {
    const k = getK(); let q = '';
    const head = () => k ? '<div class="row2"><input class="inp" data-q placeholder="' + tr('ابحث: wow, fire, love, ضحك…', 'Search: wow, fire, love…') + '"><button class="btn" data-go>' + tr('بحث', 'Search') + '</button></div><div class="chips" data-n="tr">' + ['trending', 'wow', 'fire', 'love', 'subscribe', 'arrow', 'like', 'laugh', 'money', 'party'].map(x => '<button class="chip" data-v="' + x + '">' + x + '</button>').join('') + '</div><div class="gph" data-res></div><p class="note">Powered by GIPHY</p>'
      : '<p class="note" style="margin-top:0">' + tr('عشان ستيكرز جيفي تشتغل محتاج مفتاح API مجاني من developers.giphy.com (اعمل App نوعه API وانسخ المفتاح). بيتحفظ على الجهاز بس.', 'GIPHY needs a free API key from developers.giphy.com (create an API app and copy the key). It stays on this device.') + '</p><input class="inp" data-k placeholder="API key"><div style="height:8px"></div><button class="btn" data-save>' + tr('حفظ', 'Save') + '</button>';
    W.openSheet(tr('ستيكرز GIPHY', 'GIPHY stickers'), head(), b => {
      const res = () => b.querySelector('[data-res]');
      const search = async term => { const el = res(); if (!el) return; el.innerHTML = '<p class="note">…</p>'; try { const u = term === 'trending' ? 'https://api.giphy.com/v1/stickers/trending?limit=30&rating=g&api_key=' + encodeURIComponent(k) : 'https://api.giphy.com/v1/stickers/search?limit=30&rating=g&lang=' + (W.LANG === 'en' ? 'en' : 'ar') + '&api_key=' + encodeURIComponent(k) + '&q=' + encodeURIComponent(term); const j = await (await fetch(u)).json();
          if (!j.data) { el.innerHTML = '<p class="note">' + tr('المفتاح غلط أو مفيش نت', 'Bad key or no connection') + '</p>'; return; }
          el.innerHTML = j.data.map(d => { const im = d.images || {}; const pv = (im.fixed_width_small || im.fixed_width || {}).webp || (im.fixed_width || {}).url; const full = (im.fixed_width || {}).webp || (im.fixed_width || {}).url; return pv ? '<button class="gp" data-u="' + W.esc(full) + '"><img loading="lazy" src="' + W.esc(pv) + '"></button>' : ''; }).join('') || '<p class="note">' + tr('مفيش نتايج', 'No results') + '</p>'; } catch (e) { el.innerHTML = '<p class="note">' + tr('مفيش نت', 'No connection') + '</p>'; } };
      if (k) search('trending');
      b.addEventListener('click', e => { if (e.target.closest('[data-save]')) { const v = (b.querySelector('[data-k]').value || '').trim(); if (v) { try { localStorage.setItem(KEY, v); } catch (er) {} sheet(); } return; }
        if (e.target.closest('[data-go]')) { q = b.querySelector('[data-q]').value.trim(); if (q) search(q); return; }
        const c = e.target.closest('[data-n=tr] .chip'); if (c) { search(c.dataset.v); return; }
        const g = e.target.closest('.gp'); if (g) { W.edit(() => { const l = L.newLayer('logo', { gif: g.dataset.u, key: 'gif', style: 'pop', size: .35, y: .45, text: 'GIF', anim: { in: 'none', out: 'none', loop: 'none' } }); L.addLayer ? L.addLayer(l) : S.layers.push(l); S.sel = { k: 'lay', id: l.id }; }); load(g.dataset.u); W.closeSheet(); W.renderAll(); } });
      b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-q]')) { q = e.target.value.trim(); if (q) search(q); } });
    });
  }
  const prev = W.panel; W.panel = async (name, it) => name === 'giphy' ? sheet() : prev(name, it);
  const T = W.TOOLS; T.none.splice(T.none.findIndex(x => x[0] === 'badges') + 1, 0, ['giphy', 'ستيكرز GIPHY', 'spark', 'a']); W.renderTools();
  Object.assign(W.EN, { 'ستيكرز GIPHY': 'GIPHY stickers' });
  const css = document.createElement('style'); css.textContent = '.gph{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.gp{padding:0;border:0;border-radius:10px;background:repeating-conic-gradient(#2a2340 0 25%,#1e1a30 0 50%) 0 0/16px 16px;aspect-ratio:1;overflow:hidden}.gp img{width:100%;height:100%;object-fit:contain}'; document.head.appendChild(css);
})();

/* ---------- AI background removal (MediaPipe selfie segmentation, loaded on first use) ---------- */
(() => {
  const W = window.WATY; if (!W) return; let seg = null, loading = null, failed = false; const out = document.createElement('canvas'), tmp = document.createElement('canvas');
  const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  function boot() { if (loading || failed) return; loading = (async () => { try { const v = await import(CDN + '/vision_bundle.mjs'); const fs = await v.FilesetResolver.forVisionTasks(CDN + '/wasm');
        seg = await v.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: 'GPU' }, runningMode: 'VIDEO', outputConfidenceMasks: true }); W.need && W.need(); }
      catch (e) { console.warn('seg', e); failed = true; W.toast && W.toast(W.LANG === 'en' ? 'AI background removal needs internet the first time' : 'شيل الخلفية بالذكاء الاصطناعي محتاج نت أول مرة'); } })(); }
  let lastTs = 0;
  W.seg = (m) => { if (!seg) { boot(); return null; } const [img, iw, ih] = m; const mx = 256, r = Math.min(1, mx / Math.max(iw, ih)); const cw = Math.round(iw * r), ch = Math.round(ih * r);
    tmp.width = cw; tmp.height = ch; const tg = tmp.getContext('2d', { willReadFrequently: true }); tg.drawImage(img, 0, 0, cw, ch);
    let ts = performance.now(); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts; let res; try { res = seg.segmentForVideo(tmp, ts); } catch (e) { return null; }
    const mk = res.confidenceMasks && res.confidenceMasks[0]; if (!mk) return null; const a = mk.getAsFloat32Array(); const d = tg.getImageData(0, 0, cw, ch), px = d.data;
    for (let i = 0, j = 3; i < a.length; i++, j += 4) { const q = Math.min(1, Math.max(0, (a[i] - .35) / .3)); px[j] = px[j] * q; } try { res.close && res.close(); } catch (e) {}
    tg.putImageData(d, 0, 0); out.width = cw; out.height = ch; const og = out.getContext('2d'); og.clearRect(0, 0, cw, ch); og.drawImage(tmp, 0, 0); return out; };
})();
