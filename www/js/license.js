/* Waty Mobile — subscription check, same server and protocol as Waty Tool (license.js v3.44.0).
   Each phone gets a device code. The owner approves it from the license server's /admin page; the server answers
   with a token signed by the owner's key, which the app verifies with the public key below. The token is re-checked
   every 10 minutes and on resume; without internet the app keeps working for GRACE after the last good check.
   ENFORCE=false: report-only build — everything runs and is shown in Settings, nothing is locked yet. */
(() => {
  'use strict';
  const W = window.WATY; if (!W) return;
  const ENFORCE = false;
  const APPVER = '1.6.0';
  const SERVER = 'https://waty-license.mostafajamica.workers.dev';
  const RELAYS = ['https://lic.mostafadiaa.com'];
  const WHATSAPP = '201022114168';
  const PUB_B64 = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE7i+Vh5dc+UYAMW/QOyWW/m9iKXWQl36YZOXGcp38L5c81/XGCXG7bGAsdjfyFULaG8Tkk4/egOysA0faDjuw8g==';
  const HOUR = 3600000, DAY = 24 * HOUR, GRACE = 3 * DAY, RECHECK = 10 * 60000, SKEW = HOUR;
  const KEY = 'wm_lic', SRVKEY = 'wm_lic_srv';
  const Cap = window.Capacitor;
  const platform = W.isNative && Cap && Cap.getPlatform ? Cap.getPlatform() : 'web';

  /* ---------- strings ---------- */
  const STR = {
    ar: { title: 'تفعيل واتي موبيل', code: 'كود الجهاز بتاعك', copy: 'انسخ', copied: 'اتنسخ ✓', name: 'اسمك', phone: 'رقم الواتساب',
      req: 'اطلب التفعيل', reqTrial: 'ابدأ التجربة المجانية', check: 'اتأكد من التفعيل', wa: 'كلّمنا على الواتساب', checking: 'بتأكد…',
      none: 'الجهاز ده لسه متفعلش. اكتب اسمك ورقم الواتساب ودوس الزرار البنفسجي.',
      pending: 'طلبك وصل ✓ مستنيين نأكد الاشتراك. أول ما يتفعّل دوس «اتأكد من التفعيل».',
      trial_over: 'التجربة المجانية خلصت. كلمنا على الواتساب عشان تشترك.',
      expired: 'الاشتراك خلص. كلمنا على الواتساب عشان تجدده.',
      revoked: 'الاشتراك على الجهاز ده موقوف. كلمنا على الواتساب.',
      offline: 'مش قادر أوصل للسيرفر. اتأكد إن النت شغال ودوس «اتأكد من التفعيل».',
      clock: 'ساعة الموبايل متأخرة عن الوقت الحقيقي. ظبط التاريخ والساعة واتصل بالنت.',
      noid: 'مقدرتش أقرا كود الجهاز.', nocrypto: 'الموبايل ده مش بيدعم التحقق من التوقيع.',
      needName: 'اكتب اسمك ورقمك الأول.', ok: 'اتفعّل ✓ استمتع!', waText: 'السلام عليكم، عايز أشترك في واتي موبيل.\nكود الجهاز: {code}\nالاسم: {name}',
      left: 'فاضل {n} يوم', leftH: 'فاضل {n} ساعة', trial: 'تجربة', active: 'مفعّل', sub: 'الاشتراك', testNote: 'نسخة تجربة للاشتراك: مش بيقفل التطبيق لسه.' },
    en: { title: 'Activate Waty Mobile', code: 'Your device code', copy: 'Copy', copied: 'Copied ✓', name: 'Your name', phone: 'WhatsApp number',
      req: 'Request activation', reqTrial: 'Start the free trial', check: 'Check activation', wa: 'Message us on WhatsApp', checking: 'Checking…',
      none: 'This phone is not activated yet. Type your name and WhatsApp number and press the purple button.',
      pending: 'Request received ✓ Waiting for your subscription to be confirmed. Once it is, press "Check activation".',
      trial_over: 'The free trial is over. Message us on WhatsApp to subscribe.',
      expired: 'Your subscription has ended. Message us on WhatsApp to renew it.',
      revoked: 'The subscription on this phone is stopped. Message us on WhatsApp.',
      offline: 'Cannot reach the license server. Check the internet and press "Check activation".',
      clock: 'The phone clock is behind the real time. Fix the date and time and go online.',
      noid: 'Could not read the device code.', nocrypto: 'This phone cannot verify signatures.',
      needName: 'Type your name and number first.', ok: 'Activated ✓ Enjoy!', waText: 'Hello, I want to subscribe to Waty Mobile.\nDevice code: {code}\nName: {name}',
      left: '{n} days left', leftH: '{n} hours left', trial: 'Trial', active: 'Active', sub: 'Subscription', testNote: 'Subscription test build: the app is not locked yet.' }
  };
  const tr = (k, v) => { let s = (STR[W.LANG === 'en' ? 'en' : 'ar'])[k] || k; Object.keys(v || {}).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };

  /* ---------- storage ---------- */
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const STORE = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(STORE)); } catch (e) { /* ignore */ } };
  let ACTIVE = (() => { try { const a = localStorage.getItem(SRVKEY); return a && (a === SERVER || RELAYS.includes(a)) ? a : SERVER; } catch (e) { return SERVER; } })();
  const servers = () => [ACTIVE, ...[SERVER, ...RELAYS].filter(x => x !== ACTIVE)];
  const useServer = x => { ACTIVE = x; try { localStorage.setItem(SRVKEY, x); } catch (e) { /* ignore */ } };

  /* ---------- crypto ---------- */
  const SUBTLE = window.crypto && window.crypto.subtle;
  const b64u = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  let PUBKEY = null;
  async function pubKey() { if (!PUBKEY) PUBKEY = await SUBTLE.importKey('spki', b64u(PUB_B64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return PUBKEY; }
  /** -> payload or null (token = base64url(payload) "." base64url(raw r||s ECDSA P-256 / SHA-256)) */
  async function readToken(tok, key) {
    try {
      const p = String(tok || '').split('.'); if (p.length !== 2 || !SUBTLE) return null;
      const sig = b64u(p[1]); if (sig.length !== 64) return null;
      const ok = await SUBTLE.verify({ name: 'ECDSA', hash: 'SHA-256' }, key || await pubKey(), sig, new TextEncoder().encode(p[0]));
      if (!ok) return null;
      return JSON.parse(new TextDecoder().decode(b64u(p[0])));
    } catch (e) { return null; }
  }
  async function sha256hex(s) { const d = await SUBTLE.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }

  /* ---------- device code (Keychain on iPhone, ANDROID_ID on Android; survives reinstall) ---------- */
  let MACHINE = null, MID_ERR = '';
  async function machineId() {
    if (MACHINE !== null) return MACHINE;
    let raw = '';
    try {
      if (platform === 'ios') { const r = await W.NP('WatyDevice', 'id', {}); raw = 'ios|' + r.id; }
      else if (platform === 'android') { const r = await W.NP('Device', 'getId', {}); raw = 'android|' + r.identifier; }
      else { let id = localStorage.getItem('wm_web_id'); if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem('wm_web_id', id); } raw = 'web|' + id; }
    } catch (e) { MID_ERR = String(e && e.message || e).slice(0, 120); }
    if (!raw || /\|(undefined|null)?$/.test(raw) || !SUBTLE) { MACHINE = ''; return ''; }
    const h = (await sha256hex('waty-mobile|' + raw)).slice(0, 16).toUpperCase();
    MACHINE = h.replace(/(.{4})(?=.)/g, '$1-'); return MACHINE;
  }

  /* ---------- state ---------- */
  let PL = null; // verified payload of the stored token
  let STATE = { ok: !ENFORCE, why: 'none' };
  function evaluate() {
    const now = Date.now(), m = MACHINE;
    if (!SUBTLE) return { ok: false, why: 'nocrypto' };
    if (!m) return { ok: false, why: 'noid' };
    if (STORE.seen && now < STORE.seen - 12 * HOUR) return { ok: false, why: 'clock' };
    if (!PL || PL.m !== m) return { ok: false, why: STORE.status && STORE.status !== 'active' && STORE.status !== 'trial' ? STORE.status : 'none' };
    if (now < PL.iat - SKEW) return { ok: false, why: 'clock', pl: PL };
    if (now > PL.exp) return { ok: false, why: PL.s === 'trial' ? 'trial_over' : 'expired', pl: PL };
    if (now > PL.iat + GRACE) return { ok: false, why: 'offline', pl: PL };
    return { ok: true, why: PL.s, pl: PL };
  }
  function refresh() {
    STORE.seen = Math.max(STORE.seen || 0, Date.now()); save();
    const was = STATE.ok; STATE = evaluate();
    if (ENFORCE) { if (!STATE.ok) show(); else hide(); } else if (was !== STATE.ok) { /* report-only */ }
    paintBadge(); return STATE;
  }

  /* ---------- server ---------- */
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); }
  async function postTo(base, path, body, ms) {
    const r = await withTimeout(fetch(base.replace(/\/+$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), ms);
    const j = await r.json();
    if (j && j.error === 'relay_unreachable') throw new Error('relay_unreachable');
    return j;
  }
  async function post(path, body) {
    body.ver = APPVER; body.app = 'mobile'; body.platform = platform; const list = servers(); let last;
    for (let i = 0; i < list.length; i++) { try { const j = await postTo(list[i], path, body, i < list.length - 1 ? 9000 : 15000); useServer(list[i]); return j; } catch (e) { last = e; } }
    throw last || new Error('net');
  }
  async function take(j) {
    if (!j || j.error) throw new Error(j && j.error || 'bad answer');
    STORE.status = j.status; STORE.exp = j.exp || 0; STORE.lastCheck = Date.now();
    if (j.now && Math.abs(j.now - Date.now()) < 2 * DAY) STORE.seen = Math.max(STORE.seen || 0, j.now);
    const pl = j.token ? await readToken(j.token) : null;
    if (pl && pl.m === MACHINE) { STORE.token = j.token; PL = pl; }
    else if (j.status !== 'active' && j.status !== 'trial') { delete STORE.token; PL = null; }
    save(); return refresh();
  }
  let checking = null, lastErr = '';
  async function check(kind, extra) {
    const m = await machineId(); if (!m) return refresh();
    if (checking && !extra) return checking;
    const body = Object.assign({ machine: m }, extra || {});
    checking = post(kind === 'request' ? '/api/request' : '/api/check', body).then(take, e => { lastErr = String(e && e.message || e).slice(0, 120); const s = refresh(); s.net = true; throw Object.assign(e || new Error('net'), { state: s }); })
      .finally(() => { checking = null; });
    return checking;
  }

  /* ---------- UI: lock screen (used when ENFORCE) + Settings card ---------- */
  const css = document.createElement('style');
  css.textContent = '.lic-ov{position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(8,4,24,.92);backdrop-filter:blur(6px)}.lic-ov.on{display:flex}' +
    '.lic-card{width:100%;max-width:380px;background:var(--sf);border-radius:22px;padding:20px 18px;text-align:center;box-shadow:var(--sh)}.lic-card img{width:64px}.lic-card h2{margin:6px 0 4px;font-size:20px}' +
    '.lic-msg{color:var(--mut);font-size:14px;margin:0 0 12px}.lic-msg.bad{color:#ff5d7a}.lic-msg.wait{color:#f5b100}.lic-lbl{font-size:12px;font-weight:700;color:var(--mut);margin-top:6px}' +
    '.lic-code{display:flex;gap:8px;align-items:center;justify-content:center;margin:6px 0 12px}.lic-code b{font:800 18px/1 ui-monospace,Menlo,monospace;letter-spacing:.04em;direction:ltr;padding:10px 12px;border-radius:12px;background:var(--sf2)}' +
    '.lic-card .inp{margin-bottom:8px}.lic-card .btn{margin-top:8px}.lic-note{font-size:13px;margin:10px 0 0;min-height:18px}.lic-note.good{color:var(--gr)}.lic-note.bad{color:#ff5d7a}.lic-badge{font-weight:800}';
  document.head.appendChild(css);
  function cardHTML(inSettings) {
    const why = STATE.why, known = STORE.status && STORE.status !== 'none';
    const hideForm = why === 'pending' || why === 'offline' || why === 'clock' || STATE.ok;
    return (inSettings ? '' : '<img src="logo.png" alt=""><h2>' + tr('title') + '</h2>') +
      '<p class="lic-msg' + (why === 'pending' ? ' wait' : why === 'none' || STATE.ok ? '' : ' bad') + '">' + (STATE.ok ? '<span class="lic-badge" data-lic-badge></span>' : W.esc(tr(STR.ar[why] ? why : 'none'))) + '</p>' +
      '<div class="lic-lbl">' + tr('code') + '</div><div class="lic-code"><b data-nt>' + W.esc(MACHINE || '—') + '</b><button class="btn ghost" style="width:auto;padding:0 14px;margin:0" data-lic="copy">' + tr('copy') + '</button></div>' +
      (hideForm ? '' : '<input class="inp" data-lic-in="name" maxlength="60" placeholder="' + tr('name') + '" value="' + W.esc(STORE.name || '') + '"><input class="inp" data-lic-in="phone" maxlength="24" dir="ltr" inputmode="tel" placeholder="' + tr('phone') + '" value="' + W.esc(STORE.phone || '') + '"><button class="btn" data-lic="req">' + (known ? tr('req') : tr('reqTrial')) + '</button>') +
      '<button class="btn ghost" data-lic="check">' + tr('check') + '</button><button class="btn ghost" data-lic="wa">' + tr('wa') + '</button><p class="lic-note" data-lic-note></p>' +
      (inSettings && !ENFORCE ? '<p class="note">' + tr('testNote') + '</p>' : '');
  }
  function wireCard(root, rerender) {
    root.addEventListener('click', async e => {
      const b = e.target.closest('[data-lic]'); if (!b) return; const note = (s, k) => { const n = root.querySelector('[data-lic-note]'); if (n) { n.textContent = s || ''; n.className = 'lic-note' + (k ? ' ' + k : ''); } };
      const a = b.dataset.lic;
      if (a === 'copy') { try { await navigator.clipboard.writeText(MACHINE || ''); b.textContent = tr('copied'); setTimeout(() => { b.textContent = tr('copy'); }, 1500); } catch (err) { /* ignore */ } return; }
      if (a === 'wa') { const nm = (root.querySelector('[data-lic-in=name]') || {}).value || STORE.name || '-'; const u = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(tr('waText', { code: MACHINE || '-', name: nm })); const x = document.createElement('a'); x.href = u; x.target = '_blank'; x.rel = 'noopener'; document.body.appendChild(x); x.click(); x.remove(); return; }
      let extra = null;
      if (a === 'req') { const n = (root.querySelector('[data-lic-in=name]').value || '').trim(), ph = (root.querySelector('[data-lic-in=phone]').value || '').trim(); if (!n || ph.replace(/\D/g, '').length < 8) { note(tr('needName'), 'bad'); return; } STORE.name = n; STORE.phone = ph; save(); extra = { name: n, phone: ph, host: 'Waty Mobile · ' + (platform === 'ios' ? 'iPhone' : platform === 'android' ? 'Android' : 'Web') + ' · ' + (navigator.userAgent.match(/\(([^)]+)\)/) || [, ''])[1].slice(0, 60) }; }
      root.querySelectorAll('[data-lic=req],[data-lic=check]').forEach(x => { x.disabled = true; }); note(tr('checking'));
      try { const s = await check(a === 'req' ? 'request' : 'check', extra); note(s.ok ? tr('ok') : '', s.ok ? 'good' : ''); if (s.ok && ENFORCE) setTimeout(hide, 700); rerender(); }
      catch (err) { note(tr('offline') + (lastErr ? ' (' + lastErr + ')' : ''), 'bad'); rerender(true); }
      root.querySelectorAll('[data-lic=req],[data-lic=check]').forEach(x => { x.disabled = false; });
    });
  }
  let ov = null;
  function show() { if (!ov) { ov = document.createElement('div'); ov.className = 'lic-ov'; ov.addEventListener('click', e => { if (e.target.closest('[data-lic-close]')) hide(); }); ov.innerHTML = '<div class="lic-card"></div>'; document.getElementById('app').appendChild(ov); wireCard(ov, keep => { if (!keep) { const on = ov.classList.contains('on'); show(); if (!on) hide(); } paintBadge(); }); } ov.firstChild.innerHTML = cardHTML(false) + (ENFORCE ? '' : '<button class="btn ghost" data-lic-close>' + (W.LANG === 'en' ? 'Later' : 'بعدين') + '</button>'); ov.classList.add('on'); paintBadge(); }
  function hide() { if (ov) ov.classList.remove('on'); }
  function paintBadge() {
    let txt = '';
    if (STATE.ok && STATE.pl) { const ms = STATE.pl.exp - Date.now(); txt = tr(STATE.pl.s === 'trial' ? 'trial' : 'active') + ' · ' + (ms < DAY ? tr('leftH', { n: Math.max(1, Math.ceil(ms / HOUR)) }) : tr('left', { n: Math.ceil(ms / DAY) })); }
    else txt = tr(STATE.why);
    document.querySelectorAll('[data-lic-badge]').forEach(n => { n.textContent = txt; });
  }
  W.licSettings = () => '<div class="lbl">' + tr('sub') + '</div><div class="lic-set" data-lic-root>' + cardHTML(true) + '</div>';
  W.licWire = root => { const r = root.querySelector('[data-lic-root]'); if (!r) return; wireCard(r, keep => { if (!keep) r.innerHTML = cardHTML(true); paintBadge(); }); paintBadge(); };
  W.licDiag = () => 'lic ' + (ENFORCE ? 'ON' : 'report') + ' ' + STATE.why + (STATE.pl ? '/' + STATE.pl.s : '') + ' · code ' + (MACHINE || 'none' + (MID_ERR ? ' (' + MID_ERR + ')' : '')) + ' · srv ' + ACTIVE.replace('https://', '') + ' · subtle ' + (SUBTLE ? 'yes' : 'NO') + (lastErr ? ' · licErr ' + lastErr : '');

  /* ---------- gate API ---------- */
  W.lic = { ok: () => ENFORCE ? refresh().ok : true, guard: () => { if (!ENFORCE) return true; const ok = refresh().ok; if (!ok) show(); return ok; }, state: () => STATE, machine: () => MACHINE, check: () => check('check'), _readToken: readToken, _evaluate: evaluate, _store: STORE, _setPL: p => { PL = p; } };

  /* ---------- start ---------- */
  (async () => {
    await machineId();
    if (STORE.token) { PL = await readToken(STORE.token); if (PL && PL.m !== MACHINE) PL = null; }
    refresh();
    if (!ENFORCE && !STATE.ok) setTimeout(() => { if (!STATE.ok) show(); }, 1200);
    const due = () => !STATE.ok || !STORE.lastCheck || Date.now() - STORE.lastCheck > RECHECK || Date.now() < STORE.lastCheck;
    if (MACHINE && due()) check('check').catch(() => { /* offline: grace decides */ });
    setInterval(() => { refresh(); if (MACHINE && due()) check('check').catch(() => {}); }, 2 * 60000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { refresh(); if (MACHINE && due()) check('check').catch(() => {}); } });
  })();
})();
