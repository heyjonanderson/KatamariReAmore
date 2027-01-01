// Builds the game's data from the player's decrypted IPA, inside this browser (import.html). Nothing is sent anywhere. Messages out: { step, done, total } while working, then { ok, files, audio, mb } or { error }.
importScripts('ipa.js?v=3', 'pack.js?v=13', 'uprez.js?v=4');
const MODS = ['stage', 'models', 'strings', 'names', 'info', 'core', 'ui', 'play', 'extra'], NEEDS_TEX = new Set(['models', 'core']);
const NOSPACE = 'There is not enough free space for this site. About 250 MB is needed. Private windows often have less.';
const say = m => postMessage(m), K = self.KIpa, { build, KStore } = self.KPack;
// the modules were written for Node and for a page; here each one runs in its own scope with a tiny require()
const cache = {};
async function mod(file) {
  if (cache[file]) return cache[file].exports; const r = await fetch(file, { cache: 'no-cache' }); if (!r.ok) throw new Error('could not load ' + file); const src = await r.text(), m = cache[file] = { exports: {} };
  for (const q of src.matchAll(/require\('(\.[^']+)'\)/g)) await mod(q[1].replace(/^\.\.\//, '').replace(/^\.\//, 'imp/'));
  for (const q of src.matchAll(/need\('(\w+)'\)/g)) await mod('imp/imp_' + q[1] + '.js');
  new Function('module', 'exports', 'require', src)(m, m.exports, p => cache[p.replace(/^\.\.\//, '').replace(/^\.\//, 'imp/')].exports); return m.exports;
}
// Helpers on the other cores of the device: the same file again as a worker, for the pictures. n(): how many. A browser without workers inside workers does it all here
const cores = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2));
function helper() { try { const w = new Worker('import_worker.js?v=9'); return { ask: (m, tr) => new Promise((ok, no) => { w.onmessage = e => (e.data.error ? no(new Error(e.data.error)) : ok(e.data)); w.onerror = e => { if (e.preventDefault) e.preventDefault(); no(new Error('helper')); }; w.postMessage(m, tr || []); }), end: () => w.terminate() }; } catch (e) { return null; } }
// every picture of the app, the files dealt out to the helpers, put together in the order of the app
async function pictures(app, file) {
  const stems = app.list().filter(n => /\.dat$/.test(n) && !n.includes('/')).map(n => n.slice(0, -4)), H = cores > 1 && typeof Worker !== 'undefined' ? Array.from({ length: cores }, helper).filter(Boolean) : []; if (!H.length) return K.decodeImages(app);
  const got = {}; let i = 0; try { await Promise.all(H.map(async h => { while (i < stems.length) { const some = stems.slice(i, i += 6), r = await h.ask({ stems: some, file }); for (const n in r.tex) { const s = n.split('/')[1]; (got[s] = got[s] || []).push([n, r.tex[n]]); } } })); } catch (e) { return K.decodeImages(app); } finally { H.forEach(h => h.end()); }
  const out = {}; for (const s of stems) for (const [n, b] of got[s] || []) out[n] = b; return out;
}
// bigger menu pictures, several at once but never more than 1024 x 1024 points of originals together: each one needs much memory while it is made
async function sharper(all, each) {
  const S = self.KUprez.SHEETS.filter(n => all[n]), size = n => { const v = new DataView(all[n].buffer, all[n].byteOffset); return v.getUint32(16) * v.getUint32(20); }, left = S.slice().sort((a, b) => size(b) - size(a)), H = cores > 1 && typeof Worker !== 'undefined' ? Array.from({ length: cores }, helper).filter(Boolean) : []; let load = 0, wake = [];
  const one = async h => { while (left.length) { const k = left.findIndex(n => !load || load + size(n) <= 1048576); if (k < 0) { await new Promise(r => wake.push(r)); continue; } const n = left.splice(k, 1)[0], z = size(n); load += z; let q = null; try { q = h ? await h.ask({ sharp: n, data: all[n] }) : await self.KUprez.picture(all[n], n); } catch (e) { h = null; try { q = await self.KUprez.picture(all[n], n); } catch (x) { } } load -= z; wake.splice(0).forEach(r => r()); await each(n, q); } };
  await Promise.all((H.length ? H : [null]).map(one)); H.forEach(h => h.end());
}
async function help(m) {
  if (m.sharp) { const q = await self.KUprez.picture(m.data, m.sharp); postMessage(q, [q.buf]); return; }
  const tex = await K.decodeImages(await K.appFromBlob(m.file), m.stems); postMessage({ tex }, [...new Set(Object.values(tex).map(b => b.buffer))]);
}
async function run(file) {
  const app = await K.appFromBlob(file), list = app.list();
  if (!list.includes('S001MIS.dat') || !list.includes('S021MIS.dat')) throw new Error('This is not Katamari Amore 1.3.2.');
  const cafs = list.filter(n => /^[^/]+\.caf$/.test(n)).sort(), total = MODS.length + 1 + cafs.length + self.KUprez.SHEETS.length; let done = 0; const step = s => say({ step: s, done: ++done, total });
  say({ step: 'Building the game', done: 0, total }); await (await mod('imp_intro.js')).executable(app);   // an encrypted App Store copy stops here, before the long part
  if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (e.quota && e.quota - e.usage < 270e6) throw new Error(NOSPACE); }
  const tex = await pictures(app, file), all = {}; step('Building the game');
  for (const m of MODS) { const f = await (await mod('imp/imp_' + m + '.js')).build(app, K, NEEDS_TEX.has(m) ? { tex } : {}); for (const k in f) all[k] = f[k]; step('Building the game'); }
  const te = new TextEncoder(), pack = build(Object.keys(all).map(k => ({ name: k, data: typeof all[k] === 'string' ? te.encode(all[k]) : all[k] }))); let mb = pack.length;
  await KStore.clear(); await KStore.put('pack', pack.byteLength === pack.buffer.byteLength ? pack.buffer : pack.slice().buffer);
  // the sounds in groups of about 12 MB: one save for each took long on phones
  let some = [], sum = 0; for (const n of cafs) { const u = await app.read(n); mb += u.length; some.push(['audio/' + n, u.byteLength === u.buffer.byteLength ? u.buffer : u.slice().buffer]); sum += u.length; if (sum > 12e6) { await KStore.putAll(some); some = []; sum = 0; } step('Music and sounds'); } if (some.length) await KStore.putAll(some);
  await KStore.put('meta', { version: KStore.VERSION, audio: cafs.map(n => 'audio/' + n), files: Object.keys(all).length, bytes: mb, at: Date.now() });
  // bigger menu pictures. Without them the menus use the originals
  await sharper(all, async (n, q) => { try { if (q) { mb += q.buf.byteLength; await KStore.put('hi/' + n, q); } } catch (e) { } step('Sharper menu pictures'); });
  say({ ok: true, files: Object.keys(all).length, audio: cafs.length, mb: Math.round(mb / 1e6) });
}
onmessage = e => (e.data.stems || e.data.sharp ? help(e.data) : run(e.data)).catch(err => { const t = String((err && err.message) || err); say({ error: err && err.name === 'QuotaExceededError' || /quota/i.test(t) ? NOSPACE : /encrypted/.test(t) ? 'This IPA is still encrypted. It has to be decrypted first.' : /not a zip|no Payload|bad zip/.test(t) ? 'That file is not an IPA.' : /did not save/.test(t) ? 'The import stopped. Please try again.' : t }); });
