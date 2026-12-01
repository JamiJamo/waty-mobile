/* Waty Mobile — music library.
   1) "Waty music": tracks generated on the phone (free to use anywhere, no copyright), any length, 10 styles.
   2) "From your site": tracks listed in music.json on the owner's site (preview streams, add downloads it).
   3) "From the phone": pick a file, listen to it, then add it. */
(() => {
'use strict';
const W = window.WATY; if (!W || !W.more) return;
const S = W.S, M = W.more, esc = W.esc;
const en = () => W.LANG === 'en';
const tr = (a, e) => en() ? e : a;
const SITE_DEFAULT = 'https://mostafadiaa.com/watytool/music/music.json';

/* =====================  GENERATOR  ===================== */
const STY = [
  ['lofi', 'لو-فاي هادي', 'Lo-fi chill', 78], ['pop', 'بوب مبهج', 'Upbeat pop', 118], ['cine', 'سينمائي', 'Cinematic', 70], ['corp', 'ملهم', 'Inspiring', 100], ['trap', 'تراب', 'Trap', 140],
  ['house', 'هاوس', 'House', 124], ['amb', 'هادي جداً', 'Ambient', 60], ['funk', 'فانكي', 'Funky', 105], ['sharqi', 'شرقي', 'Oriental', 95], ['sus', 'تشويق', 'Suspense', 90],
];
const CH = { lofi: [[57, 'm7'], [50, 'm7'], [55, '7'], [48, 'maj7']], pop: [[48, 'maj'], [55, 'maj'], [57, 'min'], [53, 'maj']], cine: [[50, 'min'], [46, 'maj'], [53, 'maj'], [48, 'maj']], corp: [[48, 'maj'], [57, 'min'], [53, 'maj'], [55, 'maj']],
  trap: [[49, 'min'], [49, 'min'], [45, 'maj'], [44, 'maj']], house: [[50, 'm7'], [53, 'maj7'], [48, 'maj'], [55, 'maj']], amb: [[48, 'maj7'], [53, 'maj7'], [45, 'm7'], [50, 'sus']], funk: [[52, 'm7'], [52, 'm7'], [57, '7'], [55, '7']],
  sharqi: [[50, 'hij'], [50, 'hij'], [48, 'min'], [50, 'hij']], sus: [[45, 'min'], [45, 'min'], [46, 'maj'], [44, 'maj']] };
const IV = { maj: [0, 4, 7], min: [0, 3, 7], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], '7': [0, 4, 7, 10], sus: [0, 5, 7], hij: [0, 1, 4, 7] };
const SCALE = { sharqi: [0, 1, 4, 5, 7, 8, 10], def: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11] };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }; }

async function generate(style, seconds, seed) {
  const sr = 44100, len = Math.ceil(seconds * sr); const ctx = new OfflineAudioContext(2, len, sr); const rnd = rng(seed || 7);
  const st = STY.find(x => x[0] === style) || STY[0]; const bpm = st[3], beat = 60 / bpm, step = beat / 4, bar = beat * 4;
  const master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; const out = ctx.createGain(); out.gain.value = .9; master.connect(out); out.connect(ctx.destination);
  out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(.9, 1.2); out.gain.setValueAtTime(.9, Math.max(1.3, seconds - 2.5)); out.gain.linearRampToValueAtTime(0, seconds);
  const nb = ctx.createBuffer(1, sr, sr); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const bus = (g, pan) => { const x = ctx.createGain(); x.gain.value = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; x.connect(p); p.connect(master); } else x.connect(master); return x; };
  const drums = bus(.9), bassB = bus(.75), padB = bus(.35), keysB = bus(.4, -.15), leadB = bus(.28, .2);
  const noise = (t, d, f, q, g, type, dest) => { const n = ctx.createBufferSource(); n.buffer = nb; const fl = ctx.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1; const e = ctx.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(fl); fl.connect(e); e.connect(dest || drums); n.start(t, rnd() * .5); n.stop(t + d + .02); };
  const kick = (t, g = 1) => { const o = ctx.createOscillator(); const e = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(e); e.connect(drums); o.start(t); o.stop(t + .42); };
  const snare = (t, g = .6) => { noise(t, .18, 1900, .8, g); const o = ctx.createOscillator(); const e = ctx.createGain(); o.frequency.value = 185; e.gain.setValueAtTime(g * .5, t); e.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(e); e.connect(drums); o.start(t); o.stop(t + .12); };
  const clap = (t, g = .5) => { for (let i = 0; i < 3; i++) noise(t + i * .011, .12, 1500, 1.5, g); };
  const hat = (t, g = .18, open) => noise(t, open ? .22 : .045, 8000, .7, g, 'highpass');
  const doum = (t) => { const o = ctx.createOscillator(); const e = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(70, t + .2); e.gain.setValueAtTime(.9, t); e.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(e); e.connect(drums); o.start(t); o.stop(t + .5); };
  const tak = (t, g = .45) => noise(t, .07, 3200, 2, g);
  const note = (t, m, d, o) => { o = o || {}; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut || 2000; f.Q.value = o.q || .7;
    const oscs = (o.det || [0]).map(dt => { const x = ctx.createOscillator(); x.type = o.type || 'sawtooth'; x.frequency.value = hz(m); x.detune.value = dt; x.connect(f); return x; });
    if (o.glide) oscs.forEach(x => { x.frequency.setValueAtTime(hz(o.glide), t); x.frequency.exponentialRampToValueAtTime(hz(m), t + .08); });
    if (o.fenv) { f.frequency.setValueAtTime(o.fenv, t); f.frequency.exponentialRampToValueAtTime(o.cut || 600, t + Math.min(d, .25)); }
    const a = o.a ?? .005, r = o.r ?? .08, peak = o.g ?? .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); if (o.pluck) g.gain.exponentialRampToValueAtTime(.001, t + d); else { g.gain.setValueAtTime(peak, t + Math.max(a, d - r)); g.gain.linearRampToValueAtTime(0, t + d); }
    f.connect(g); g.connect(o.dest || keysB); oscs.forEach(x => { x.start(t); x.stop(t + d + .05); }); };
  const chordAt = t => { const ch = CH[style] || CH.lofi; return ch[Math.floor(t / bar) % ch.length]; };
  const scale = SCALE[style === 'sharqi' ? 'sharqi' : ['pop', 'corp', 'house'].includes(style) ? 'maj' : 'def'];
  const bars = Math.ceil(seconds / bar);
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar; const [root, ty] = chordAt(t0 + .01); const iv = IV[ty]; const intro = b === 0 && bars > 3, out = b >= bars - 1 && bars > 3;
    // chords
    if (style === 'lofi') iv.forEach(i => note(t0, root + 12 + i, bar, { type: 'triangle', cut: 1400, a: .02, r: .4, g: .09, det: [-6, 6], dest: keysB }));
    else if (['cine', 'amb', 'sus'].includes(style)) iv.forEach(i => note(t0, root + 12 + i, bar + .3, { type: 'sawtooth', cut: style === 'sus' ? 600 : 1100, a: 1.2, r: 1, g: .06, det: [-10, 0, 10], dest: padB }));
    else if (style === 'corp') for (let k = 0; k < 8; k++) note(t0 + k * beat / 2, root + 12 + iv[k % iv.length] + (k >= 4 ? 12 : 0), beat * .9, { type: 'triangle', cut: 3000, pluck: 1, g: .14, dest: keysB });
    else if (style === 'house') for (const k of [2, 6, 10, 14]) iv.forEach(i => note(t0 + k * step, root + 12 + i, step * 1.6, { type: 'sawtooth', cut: 900, fenv: 3500, pluck: 1, g: .07, det: [-8, 8], dest: keysB }));
    else if (style === 'pop') for (const k of [0, 3, 6, 8, 11, 14]) iv.forEach(i => note(t0 + k * step, root + 12 + i, step * 2.2, { type: 'square', cut: 2200, pluck: 1, g: .045, dest: keysB }));
    else if (style === 'funk') for (const k of [1, 4, 7, 10, 13]) iv.forEach(i => note(t0 + k * step, root + 12 + i, step * .8, { type: 'square', cut: 1800, fenv: 4000, pluck: 1, g: .05, dest: keysB }));
    else if (style === 'trap') iv.forEach(i => note(t0, root + 24 + i, bar, { type: 'triangle', cut: 2500, a: .3, r: .5, g: .05, dest: padB }));
    else if (style === 'sharqi') { const mel = [0, 1, 4, 5, 7, 5, 4, 1]; for (let k = 0; k < 8; k++) if (rnd() > .2) note(t0 + k * beat / 2, root + 12 + scale[(mel[k] + Math.floor(rnd() * 2)) % scale.length], beat * .45, { type: 'triangle', cut: 2600, pluck: 1, g: .2, dest: leadB }); note(t0, root + 12, bar, { type: 'sawtooth', cut: 700, a: .6, r: .6, g: .05, det: [-8, 8], dest: padB }); }
    // bass
    if (style === 'trap') { for (const k of [0, 7, 10]) note(t0 + k * step, root - 12, step * (k ? 3 : 6), { type: 'sine', cut: 400, g: .55, r: .2, glide: k === 7 ? root - 7 : 0, dest: bassB }); }
    else if (style === 'house') { for (let k = 2; k < 16; k += 4) note(t0 + k * step, root - 12, step * 1.5, { type: 'sawtooth', cut: 500, fenv: 1500, g: .3, dest: bassB }); }
    else if (style === 'funk') { for (const k of [0, 3, 6, 8, 10, 14]) note(t0 + k * step, root - 12 + (k === 10 ? 7 : k === 14 ? 12 : 0), step * .9, { type: 'square', cut: 700, fenv: 2500, g: .28, pluck: 1, dest: bassB }); }
    else if (!['amb'].includes(style)) { const pat = style === 'lofi' ? [0, 10] : style === 'cine' || style === 'sus' ? [0] : [0, 6, 8, 14]; for (const k of pat) note(t0 + k * step, root - 12, style === 'cine' || style === 'sus' ? bar : step * 3, { type: style === 'lofi' ? 'sine' : 'sawtooth', cut: 450, g: style === 'lofi' ? .4 : .26, r: .1, dest: bassB }); }
    if (style === 'sus') for (let k = 0; k < 16; k += 2) note(t0 + k * step, root - 12, step * .7, { type: 'sawtooth', cut: 300, pluck: 1, g: .25, dest: bassB });
    // drums
    if (intro && ['pop', 'house', 'trap', 'funk'].includes(style)) { for (let k = 0; k < 16; k += 2) hat(t0 + k * step, .12); continue; }
    for (let k = 0; k < 16; k++) { const t = t0 + k * step + (style === 'lofi' && k % 2 ? step * .18 : 0);
      if (style === 'lofi') { if (k === 0 || k === 10) kick(t, .8); if (k === 4 || k === 12) snare(t, .35); if (k % 2 === 0) hat(t, .08); }
      else if (style === 'pop') { if (k % 4 === 0) kick(t); if (k === 4 || k === 12) clap(t); if (k % 2 === 0) hat(t, .12, k % 4 === 2); }
      else if (style === 'house') { if (k % 4 === 0) kick(t); if (k === 4 || k === 12) clap(t, .4); if (k % 4 === 2) hat(t, .16, true); }
      else if (style === 'trap') { if (k === 0 || k === 7 || k === 10) kick(t, .9); if (k === 8) clap(t, .55); hat(t, .1); if (k === 14 && b % 2) { hat(t + step / 3, .08); hat(t + step * 2 / 3, .08); } }
      else if (style === 'funk') { if (k === 0 || k === 6 || k === 10) kick(t, .85); if (k === 4 || k === 12) snare(t, .5); hat(t, k % 2 ? .06 : .12); }
      else if (style === 'corp') { if (k === 0 || k === 8) kick(t, .7); if (k === 4 || k === 12) clap(t, .3); if (k % 4 === 2) hat(t, .08); }
      else if (style === 'cine') { if (k === 0 && b % 2 === 0) { kick(t, 1); noise(t, 1.2, 120, .5, .3, 'lowpass'); } }
      else if (style === 'sharqi') { const m = { 0: 'D', 3: 't', 6: 'D', 8: 't', 12: 't', 14: 't' }[k]; if (m === 'D') doum(t); if (m === 't') tak(t); if (k % 2 === 1 && rnd() > .55) tak(t, .18); }
      else if (style === 'sus') { if (k % 4 === 0) noise(t, .03, 5000, 3, .1); if (k === 0) kick(t, .6); }
    }
    if (out) continue;
  }
  if (style === 'lofi') { const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3000; const g = ctx.createGain(); g.gain.value = .015; n.connect(f); f.connect(g); g.connect(out); n.start(0); n.stop(seconds); }
  if (['amb', 'cine', 'corp'].includes(style)) { for (let t = 0; t < seconds - 1; t += bar / 2) if (rnd() > .35) { const [root] = chordAt(t + .01); note(t + beat * Math.floor(rnd() * 4), root + 24 + scale[Math.floor(rnd() * scale.length)], beat * 1.5, { type: 'sine', cut: 4000, pluck: 1, g: .07, dest: leadB }); } }
  return ctx.startRendering();
}
function wav(buf) {
  const ch = 2, n = buf.length, sr = buf.sampleRate, ab = new ArrayBuffer(44 + n * ch * 2), v = new DataView(ab); const w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a; let o = 44; for (let i = 0; i < n; i++) { let x = Math.max(-1, Math.min(1, a[i])); v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); x = Math.max(-1, Math.min(1, b[i])); v.setInt16(o + 2, x < 0 ? x * 32768 : x * 32767, true); o += 4; }
  return new Blob([ab], { type: 'audio/wav' });
}

/* =====================  LIBRARY UI  ===================== */
let player = null, playingKey = null;
function stopPreview() { if (player) { try { player.pause(); } catch (e) {} if (player._url) URL.revokeObjectURL(player._url); } player = null; playingKey = null; document.querySelectorAll('[data-pv].on').forEach(x => { x.classList.remove('on'); x.textContent = '▶'; }); }
function playURL(url, key, btn, own) { if (playingKey === key) { stopPreview(); return; } stopPreview(); if (W.pause) W.pause(); player = new Audio(); player.src = url; player._url = own ? url : null; player.play().catch(() => {}); playingKey = key; if (btn) { btn.classList.add('on'); btn.textContent = '■'; } player.onended = stopPreview; }
async function useFile(file, how, done) {
  stopPreview(); if (done) return done(file);
  W.busy(tr('بنضيف المزيكا…', 'Adding the music…')); M.initAudio();
  try { const s = await W.addSource(file, how === 'layer' ? 'aud' : 'music'); W.proc(false); if (!s) return;
    if (how === 'layer') W.edit(() => { const v = { id: W.nid(), src: s.id, start: Math.min(S.t, Math.max(0, S.dur - .5)), dur: s.abuf ? s.abuf.duration : s.dur, in: 0, vol: .6 }; S.vo.push(v); S.sel = { k: 'vo', id: v.id }; });
    else W.edit(() => { S.music = { src: s.id, vol: .18 }; });
    W.closeSheet(); W.toast(tr('اتضافت المزيكا ✓', 'Music added ✓'));
  } catch (e) { W.proc(false); W.showErr(e, tr('المزيكا', 'Music')); }
}
const cache = {}; let ASL = false;
async function genFile(style, seed) {
  const sec = Math.round(Math.min(240, Math.max(20, (S.dur || 30) + 2))); const key = style + ':' + seed + ':' + sec; if (cache[key]) return cache[key];
  const buf = await generate(style, sec, seed); const st = STY.find(x => x[0] === style); const f = new File([wav(buf)], 'Waty ' + st[2] + ' ' + seed + '.wav', { type: 'audio/wav' }); cache[key] = f; return f;
}
let siteList = null;
async function loadSite() {
  if (siteList) return siteList; const url = (W.CFG && W.CFG.musicUrl) || SITE_DEFAULT;
  try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); const j = await r.json(); siteList = (j.tracks || j.music || []).filter(x => x && x.url).map(x => ({ title: String(x.title || x.name || 'Track'), artist: String(x.artist || ''), url: String(new URL(x.url, url)), mood: String(x.mood || ''), dur: +x.dur || 0 })); }
  catch (e) { siteList = []; }
  return siteList;
}
function lib(done, tab) {
  tab = tab || localStorage.getItem('waty.mtab') || 'gen'; const seeds = {};
  const row = (key, name, sub, extra) => '<div class="mrow"><button class="mpv" data-pv="' + key + '">▶</button><div class="mtx"><b data-nt>' + esc(name) + '</b><small data-nt>' + esc(sub || '') + '</small></div>' + (extra || '') + '<button class="chip" data-use="' + key + '"' + (ASL ? ' data-how="layer"' : '') + '>' + tr('ضيف', 'Add') + '</button></div>';
  const body = async () => {
    let h = W.chips('tab', [['gen', tr('مزيكا واتي (مجانية)', 'Waty music (free)')], ['site', tr('من الموقع', 'From the site')], ['phone', tr('من الموبايل', 'From your phone')]], tab) + '<div style="height:10px"></div>';
    if (tab === 'gen') h += '<p class="note" style="margin-top:0">' + tr('بتتعمل على موبايلك بطول الفيديو، ومجانية تستخدمها في أي مكان من غير حقوق. دوس ▶ تسمع، و🎲 لنسخة تانية من نفس الستايل.', 'Made on your phone to fit the video length, free to use anywhere. ▶ to listen, 🎲 for another version of the style.') + '</p>' + STY.map(x => row('g:' + x[0], en() ? x[2] : x[1], x[3] + ' BPM', '<button class="mpv" data-dice="' + x[0] + '" aria-label="' + tr('نسخة تانية', 'Another version') + '">🎲</button>')).join('');
    else if (tab === 'site') { const l = await loadSite(); h += l.length ? l.map((x, i) => row('s:' + i, x.title, [x.artist, x.mood, x.dur ? W.fmt(x.dur) : ''].filter(Boolean).join(' · '))).join('') : '<p class="note">' + tr('مفيش مزيكا على الموقع لسه. صاحب التطبيق يقدر يرفع ملف music.json على موقعه وفيه لينكات المزيكا.', 'No music on the site yet. The app owner can upload a music.json file with the track links.') + '</p>'; }
    else h += '<p class="note" style="margin-top:0">' + tr('اختار ملف واحد أو كذا ملف مرة واحدة (دوس مطوّل لاختيار أكتر من واحد)، وهتظهر هنا تسمعها قبل ما تضيف.', 'Pick one or several files at once (long-press to select more); they show up here so you can listen before adding.') + '</p><button class="btn ghost" data-x="pickm">' + tr('اختار مزيكا من الموبايل', 'Pick music from your phone') + '</button><div id="mph"></div>'; if (tab === 'phone') { const rec = await recentAll(); phoneFiles = rec.map(x => new File([x.blob], x.name, { type: x.type || 'audio/mpeg' })); if (rec.length) h += '<div class="lbl">' + tr('آخر مزيكا استخدمتها', 'Recent music') + '</div>' + phoneFiles.map((f, i) => row('p:' + i, f.name, (f.size / 1048576).toFixed(1) + ' MB', done ? '' : '<button class="chip" data-lay="' + i + '">' + tr('طبقة صوت', 'Audio layer') + '</button>')).join(''); }
    return h;
  };
  let phoneFiles = [];
  const render = async b => { b.innerHTML = await body(); };
  W.openSheet(tr('المزيكا', 'Music'), '<p class="note">…</p>', async b => {
    W.setShClose(() => { stopPreview(); ASL = false; }); await render(b);
    b.addEventListener('click', async e => {
      const d = e.target.closest('[data-dice]'); if (d) { const k = d.dataset.dice; seeds[k] = (seeds[k] || 1) + 1; const pv = b.querySelector('[data-pv="g:' + k + '"]'); if (pv) { stopPreview(); pv.click(); } return; }
      const pv = e.target.closest('[data-pv]'); if (pv) { const key = pv.dataset.pv;
        if (key.startsWith('g:')) { const st = key.slice(2); if (playingKey === key) return stopPreview(); pv.textContent = '…'; try { const f = await genFile(st, seeds[st] || 1); playURL(URL.createObjectURL(f), key, pv, true); } catch (err) { pv.textContent = '▶'; W.showErr(err, tr('المزيكا', 'Music')); } return; }
        if (key.startsWith('s:')) { const x = siteList[+key.slice(2)]; playURL(x.url, key, pv); return; }
        if (key.startsWith('p:')) { const f = phoneFiles[+key.slice(2)]; if (f) playURL(URL.createObjectURL(f), key, pv, true); } return; }
      const u = e.target.closest('[data-use]'); if (u) { const key = u.dataset.use, how = u.dataset.how || 'music';
        if (key.startsWith('g:')) { const st = key.slice(2); u.textContent = '…'; const f = await genFile(st, seeds[st] || 1); return useFile(f, how, done); }
        if (key.startsWith('s:')) { const x = siteList[+key.slice(2)]; u.textContent = '…'; try { const r = await fetch(x.url); if (!r.ok) throw new Error('HTTP ' + r.status); const bl = await r.blob(); return useFile(new File([bl], x.title + '.' + ((/\.(\w{2,4})(\?|$)/.exec(x.url) || [, 'mp3'])[1]), { type: bl.type || 'audio/mpeg' }), how, done); } catch (err) { u.textContent = tr('ضيف', 'Add'); W.showErr(err, tr('تحميل المزيكا', 'Downloading the music')); } return; }
        if (key.startsWith('p:')) { const f = phoneFiles[+key.slice(2)]; if (f) return useFile(f, how, done); } }
      const lay = e.target.closest('[data-lay]'); if (lay) { const f = phoneFiles[+lay.dataset.lay]; if (f) return useFile(f, 'layer', done); }
    });
    W.wire(b, async (t, n, v) => {
      if (t === 'chip' && n === 'tab') { stopPreview(); tab = v; try { localStorage.setItem('waty.mtab', v); } catch (e) {} await render(b); return; }
      if (t === 'btn' && n === 'pickm') { const inp = document.querySelector('#fMus'); inp.multiple = true; let fs = []; try { fs = await W.pick('#fMus'); } finally { inp.multiple = false; } if (!fs.length) return; phoneFiles = fs; recentAdd(fs); stopPreview();
        b.querySelector('#mph').innerHTML = '<p class="note">' + tr('دوس ▶ تسمع أي واحد، وبعدين ضيف اللي يعجبك.', 'Press ▶ to listen to any of them, then add the one you like.') + '</p>' + fs.map((f, i) => row('p:' + i, f.name, (f.size / 1048576).toFixed(1) + ' MB', done ? '' : '<button class="chip" data-lay="' + i + '">' + tr('طبقة صوت', 'Audio layer') + '</button>')).join(''); }
    });
  });
}
W.musicLib = (d, t) => { ASL = false; lib(d, t); }; W.audioLayerLib = () => { ASL = true; lib(null); };
const css = document.createElement('style');
css.textContent = '.mrow{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)}.mtx{flex:1;min-width:0}.mtx b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mtx small{color:var(--mut);font-size:12px}.mpv{flex:none;width:40px;height:40px;border-radius:50%;border:0;background:var(--sf2);color:var(--tx);font-size:15px;font-weight:900}.mpv.on{background:var(--ac,#7B2FF7);color:#fff}.mrow .chip{flex:none}';
document.head.appendChild(css);
Object.assign(W.EN, { 'المزيكا': 'Music' });
})();
