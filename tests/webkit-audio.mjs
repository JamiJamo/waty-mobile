// Checks, in Apple's WebKit, that the app can decode audio from a .MOV:
// 1) via the AAC/ADTS extractor the app uses, 2) via whole-file decodeAudioData.
import { webkit } from 'playwright';
const b = await webkit.launch();
const pg = await b.newPage();
pg.on('pageerror', e => console.log('PAGEERROR', e.message));
await pg.goto('http://127.0.0.1:8765/www/index.html');
await pg.waitForTimeout(800);
await pg.setInputFiles('#fMain', 'tests/fixture.mov');
const res = await pg.evaluate(async () => {
  const W = window.__waty, f = document.querySelector('#fMain').files[0];
  const AC = new (window.AudioContext || window.webkitAudioContext)();
  const out = {};
  try { const r = await W.aacFromMp4(f); const a = await AC.decodeAudioData(r.buf.slice(0)); out.adts = 'OK ' + a.duration.toFixed(2) + 's ' + a.numberOfChannels + 'ch'; }
  catch (e) { out.adts = 'FAIL ' + (e && (e.name + ' ' + e.message)); }
  try { const a = await AC.decodeAudioData(await f.arrayBuffer()); out.full = 'OK ' + a.duration.toFixed(2) + 's'; }
  catch (e) { out.full = 'FAIL ' + (e && (e.name + ' ' + e.message)); }
  return out;
});
console.log('WEBKIT_AUDIO_RESULT', JSON.stringify(res));
await b.close();
if (!String(res.adts).startsWith('OK')) process.exit(1);
