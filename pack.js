// Data pack and the one data layer.
// KPack: a single file with an index and the data, looked up by name.
//   "KPK1", u32 count, u32 index byte length, then per entry: u16 name length, name (UTF-8), u32 offset (from the start of the data), u32 size
//   then the data. All numbers little endian. Names are paths like "data/S001/play.json" or "audio/bgm01.m4a".
// KData: the one place the game reads files from. A name found in the mounted pack comes from the pack, anything else falls back to fetch,
//   so the web port keeps working from its converted files. "?v=39" cache busters are ignored when looking in the pack.
//   Load a pack with ?kpk=<url> (?pack= is the stage pack 1 to 3) on any page, or KData.mount(await KPack.open(fileOrBuffer)) from code. KData.ready resolves when it is mounted.
// Works in the browser and in Node (tools/mkpack.js, tests/pack.js).
(function (root) {
  'use strict';
  // Firefox on Android puts the wrong pictures, or nothing, into a 2D canvas on some Qualcomm chips (Mozilla bug 2103000: from about 154, fixed in 163; a few versions more here to be safe). Asked for this way, the canvas does without the graphics chip, and the pictures are right.
  // On a tablet it says it is a desktop Linux ("X11; Linux x86_64"), so a touch screen or an ARM chip gives it away
  root.KSoft2d = n => { const v = +(/Firefox\/(\d+)/.exec(n.userAgent || '') || [])[1]; return v >= 154 && v <= 165 && (/Android/.test(n.userAgent) || (/Linux/.test(n.userAgent) && (n.maxTouchPoints > 0 || /arm|aarch64/i.test(n.platform || '')))); };
  if (typeof HTMLCanvasElement !== 'undefined' && root.navigator && root.KSoft2d(root.navigator)) { root.KSOFT2D = true; const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return get.call(this, t, t === '2d' ? Object.assign({}, o, { willReadFrequently: true }) : o); }; }
  const MAGIC = 0x314b504b;   // "KPK1"
  const te = new TextEncoder(), td = new TextDecoder();

  // entries: [{ name, data: Uint8Array | ArrayBuffer }]. Sorted by name so the same input gives the same bytes.
  function build(entries) {
    const list = entries.map(e => ({ name: e.name, nb: te.encode(e.name), data: e.data instanceof Uint8Array ? e.data : new Uint8Array(e.data) })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (let i = 1; i < list.length; i++) if (list[i].name === list[i - 1].name) throw new Error('duplicate name ' + list[i].name);
    let idx = 0; for (const e of list) { if (e.nb.length > 65535) throw new Error('name too long'); idx += 2 + e.nb.length + 8; }
    let total = 12 + idx, off = 0; for (const e of list) { e.off = off; off += e.data.length; } total += off;
    if (off > 0xffffffff) throw new Error('pack over 4 GB');
    const out = new Uint8Array(total), dv = new DataView(out.buffer); dv.setUint32(0, MAGIC, true); dv.setUint32(4, list.length, true); dv.setUint32(8, idx, true);
    let p = 12; for (const e of list) { dv.setUint16(p, e.nb.length, true); out.set(e.nb, p + 2); p += 2 + e.nb.length; dv.setUint32(p, e.off, true); dv.setUint32(p + 4, e.data.length, true); p += 8; }
    const base = 12 + idx; for (const e of list) out.set(e.data, base + e.off);
    return out;
  }

  // source: ArrayBuffer, Uint8Array or Blob (a File from a file input is a Blob: only the index and the files that are used get read)
  async function open(source) {
    let slice;
    if (typeof Blob !== 'undefined' && source instanceof Blob) slice = async (a, b) => new Uint8Array(await source.slice(a, b).arrayBuffer());
    else { const u = source instanceof Uint8Array ? source : new Uint8Array(source); slice = async (a, b) => u.subarray(a, b); }
    const head = await slice(0, 12), hv = new DataView(head.buffer, head.byteOffset, 12);
    if (head.length < 12 || hv.getUint32(0, true) !== MAGIC) throw new Error('not a KPK1 pack');
    const count = hv.getUint32(4, true), idxLen = hv.getUint32(8, true), ib = await slice(12, 12 + idxLen);
    if (ib.length < idxLen) throw new Error('pack index is cut off');
    const iv = new DataView(ib.buffer, ib.byteOffset, ib.length), map = new Map(), base = 12 + idxLen; let p = 0;
    for (let i = 0; i < count; i++) {
      const nl = iv.getUint16(p, true), name = td.decode(ib.subarray(p + 2, p + 2 + nl)); p += 2 + nl;
      map.set(name, { off: base + iv.getUint32(p, true), size: iv.getUint32(p + 4, true) }); p += 8;
    }
    return {
      has: n => map.has(n), names: () => [...map.keys()], size: n => (map.get(n) || {}).size,
      async bytes(n) { const e = map.get(n); if (!e) throw new Error('not in pack: ' + n); const b = await slice(e.off, e.off + e.size); if (b.length < e.size) throw new Error('pack is cut off at ' + n); return b; },
      async read(n) { const b = await this.bytes(n); return b.byteOffset === 0 && b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer; },
    };
  }

  // people's pictures with green around the mouth, and the colour of the skin there
  const LIPS = new Map('sb0037dfc5b3 sc0040d4bdad sc0041d3bbab sc0042e9cdbb sc0043d8baa5 sc0044ddc9bc sc0045d9bca9 sd0000e1ab8d sd0047e3c4af sd0048865f43 sf0000fbf7ec sf0046e8cab7 sf0047d9bca9 sf0048e9cdbb sf0050f1cdb8 si0012dbbd99 si0020d5b38d si0021d6b48e si0028d7b9a4 si0029fae0ce si00377a6149 si0039d4bdad si0047d6b48e sj0027c8a76c sj0036c8a76c sk0014e3b78b sk0057e3b78b sk0059e4bf99 sl0008d3906b sl0025e2c4af sl0027e2c4af sl0046d39c7f sl0052d49c80 so0002e8cab7 so0022a48463 so0054d9bca9 sp0015a48463 sp0032e3c4af sp0033fdd8bf sp0036fae0ce sp0037bca596 sp0038bca596 sp0039fae0ce sp0055d9bca9 sq0014e2c4af sq0017d7b9a4 sq0018fae0ce sq0034e3c4af sq00357a6149 sq0036d4bdad sq0038c9ebc8 sq0039d3bbab sq0041d3bbab sr0015debba4 sr0025e0c2ad sr0026e3c4af sr0027e9cdbb sr0028d8baa5 sr0029e2c3ae sr0030c7c7c7 sr0049d9bca9 sr0057e2c7ad ss0001b1b1b1 ss0039d4bdad ss0040ddc9bc ss0042e3b88c ss0043e3b17d ss0044d29c65 ss0045d8b298 ss0066d9bca9 st0044b1b1b1 st0076d9bca9'.split(' ').map(t => [t.slice(0, 6), parseInt(t.slice(6), 16)]));
  const MIME = { png: 'image/png', jpg: 'image/jpeg', json: 'application/json', m4a: 'audio/mp4', wav: 'audio/wav', mp3: 'audio/mpeg', bin: 'application/octet-stream' };
  let pack = null, hits = 0, misses = 0;
  // inside play.html the pictures of the menus and the screen stay with that page, one copy for all: a new copy on every page filled the browser's cache of unpacked pictures. A new import starts them afresh
  const SHELL = (() => { try { return typeof document !== 'undefined' && root.parent && root.parent !== root && root.parent.KShell ? root.parent : null; } catch (e) { return null; } })();
  const shelf = () => { const K = SHELL.KShell, at = pack && pack.meta ? pack.meta.at : K.at || 0; if (!K.pics || K.at !== at) { if (K.pics) for (const p of K.pics.values()) SHELL.URL.revokeObjectURL(p.url); K.pics = new Map(); K.at = at; } return K.pics; };
  const kept = n => (SHELL && shelf().get(n)) || null;
  function keep(n, b, type, w, h) { const k = kept(n); if (k) return k; const p = { url: SHELL.URL.createObjectURL(new SHELL.Blob([b], { type })), w, h }; p.img = new SHELL.Image(); p.img.src = p.url; shelf().set(n, p); return p; }
  const norm = u => String(u).split('?')[0].split('#')[0].replace(/^\.?\//, '');
  const fetchOk = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
  const KData = {
    ready: Promise.resolve(),
    mount(p) { pack = p; return KData; }, unmount() { pack = null; }, get mounted() { return !!pack; },
    has: u => !!pack && pack.has(norm(u)),
    stats: () => ({ hits, misses }),
    async buf(u) { if (pack && pack.has(norm(u))) { hits++; return pack.read(norm(u)); } misses++; return (await fetchOk(u)).arrayBuffer(); },
    async json(u) { if (pack && pack.has(norm(u))) { hits++; return JSON.parse(td.decode(await pack.bytes(norm(u)))); } misses++; return (await fetchOk(u)).json(); },
    // null when there is no such file (the language files and a few optional ones)
    async jsonOr(u, dflt) { try { return await KData.json(u); } catch (e) { return dflt === undefined ? null : dflt; } },
    // a dropped download must not end the load: two more tries, with a changed address so a bad cached answer is not reused
    img(u) {
      const again = (n, ms) => () => new Promise(r => setTimeout(r, ms)).then(() => KData.img1(u + (u.includes('?') ? '&' : '?') + 'retry=' + n));
      return KData.img1(u).catch(again(1, 500)).catch(again(2, 2000));
    },
    // a model's texture. Many people have bright green left around the mouth in the original's own pictures: outside Classic it becomes the skin next to it
    async tex(u) {
      const img = await KData.img(u), m = /T(s\w\d{4})\.png/.exec(u); if (!m || !LIPS.has(m[1])) return img;
      try { if (JSON.parse(localStorage.getItem('kam_opt') || '{}').classic) return img; } catch (e) {}
      try { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); KData.lips(d.data, LIPS.get(m[1])); x.putImageData(d, 0, 0); return c; } catch (e) { return img; }
    },
    lips(p, c) { for (let i = 0; i < p.length; i += 4) if (p[i + 1] > 150 && p[i] < 110 && p[i + 2] < 100 && p[i + 1] - Math.max(p[i], p[i + 2]) > 95) { p[i] = c >> 16; p[i + 1] = c >> 8 & 255; p[i + 2] = c & 255; } },
    img1(u) {
      return new Promise((res, rej) => {
        const i = new Image(); let url = null;
        i.onload = () => { if (url) URL.revokeObjectURL(url); res(i); }; i.onerror = () => { if (url) URL.revokeObjectURL(url); rej(new Error('img ' + u)); };
        const n = norm(u), mine = SHELL && /^(ui|art)\//.test(n); if (mine && kept(n)) { hits++; i.src = kept(n).url; }
        else if (pack && pack.has(n) && mine) { hits++; pack.bytes(n).then(b => { i.src = keep(n, b, MIME[n.split('.').pop()] || 'image/png').url; }).catch(rej); }
        else if (pack && pack.has(n)) { hits++; pack.bytes(n).then(b => { url = URL.createObjectURL(new Blob([b], { type: MIME[n.split('.').pop()] || 'image/png' })); i.src = url; }, rej); }
        else { misses++; i.src = u; }
      });
    },
  };
  // CSS url(...) in the HTML, in style attributes and in the style sheets cannot go through KData.img. cssFix() points them at blob URLs made from the pack
  // and keeps doing it for elements added later. It is a first step: the 404s for the first paint are still sent. A service worker (web) or the shell's
  // request hook (Android WebView, desktop webview) removes them.
  const blobs = new Map(), names = new Map(), urls = new Map(), hi = new Map();   // hi: the bigger pictures of uprez.js, with the size of the original
  function blobUrl(n) { if (!blobs.has(n)) blobs.set(n, (kept(n) ? Promise.resolve(null) : pack.bytes(n)).then(b => { const type = MIME[n.split('.').pop()] || 'application/octet-stream', u = SHELL ? keep(n, b, type).url : URL.createObjectURL(new Blob([b], { type })); names.set(u, n); urls.set(n, u); return u; })); return blobs.get(n); }
  KData.hires = (n, url, w, h) => { hi.set(n, { url, w, h }); };
  // a bigger picture from the store: q is { buf, type, w, h }, or nothing when it may be on the shelf already
  KData.hiresOf = (n, q) => { const k = SHELL ? (q ? keep('hi/' + n, q.buf, q.type, q.w, q.h) : kept('hi/' + n)) : q && { url: URL.createObjectURL(new Blob([q.buf], { type: q.type })), w: q.w, h: q.h }; if (!k) return false; KData.hires(n, k.url, k.w, k.h); return true; };
  const URLRE = /url\((['"]?)([^'")]+)\1\)/;
  // the background of an element or a rule: from the pack, or the bigger picture, which then needs the size of the original
  // Done at once when the picture is at hand (null), else a promise
  function fixStyle(st, el) {
    const v = st.backgroundImage, m = v && URLRE.exec(v); if (!m) return null; const u = m[2], n = names.get(u) || norm(u), big = hi.get(n);
    const put = url => { if (st.backgroundImage !== v) return; if (big && el && !st.backgroundSize && getComputedStyle(el).backgroundSize === 'auto') st.backgroundSize = big.w + 'px ' + big.h + 'px'; st.backgroundImage = v.replace(m[0], 'url("' + url + '")'); };
    if (big) { put(big.url); return null; } if (names.has(u) || !pack || !pack.has(n)) return null; if (urls.has(n)) { put(urls.get(n)); return null; } return blobUrl(n).then(put, () => { });
  }
  function fixEl(el) { try { if (el.style && el.style.backgroundImage) return fixStyle(el.style, el); } catch (e) { } return null; }
  // The pictures an element and everything in it are drawn with, loaded and unpacked, so that it can appear in one piece. null: nothing to wait for. Each is kept, so a second time is at once
  const unpacked = new Map();
  KData.pics = function (...els) {
    const all = []; for (const e of els) if (e) all.push(e, ...e.querySelectorAll('*')); const late = all.map(fixEl).filter(Boolean); if (late.length) return Promise.all(late).then(() => KData.pics(...els));
    const want = new Set(); for (const e of all) { if (e.tagName === 'IMG' && e.src) want.add(e.src); for (const ps of [null, '::before', '::after']) for (const m of (getComputedStyle(e, ps).backgroundImage || '').matchAll(/url\((['"]?)([^'")]+)\1\)/g)) want.add(m[2]); }
    const wait = []; for (const u of want) if (!unpacked.has(u)) { const i = new Image(); i.src = u; wait.push((i.decode ? i.decode() : new Promise(r => { i.onload = i.onerror = r; })).catch(() => { }).then(() => { unpacked.set(u, i); })); }
    return wait.length ? Promise.all(wait) : null;
  };
  KData.cssFix = async function (doc) {
    doc = doc || document; await Promise.all([...doc.querySelectorAll('[style*="url("]')].map(fixEl));
    for (const sh of [...doc.styleSheets]) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } for (const r of rules) if (r.style && r.style.backgroundImage) await fixStyle(r.style); }
    if (!KData._mo && typeof MutationObserver !== 'undefined') { KData._mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') fixEl(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1) { fixEl(n); if (n.querySelectorAll) n.querySelectorAll('[style*="url("]').forEach(fixEl); } } }); KData._mo.observe(doc.documentElement, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true }); }
  };
  // The player's own import (import.html): everything built from the IPA is kept in this browser's IndexedDB: 'pack' (a KPK1 pack, as a plain buffer: WebKit refuses Blobs in IndexedDB in private windows), 'audio/<name>.caf' (the original sound files) and 'meta'
  const idb = (mode, fn) => new Promise((ok, no) => { const q = indexedDB.open('katamari-import', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = () => no(q.error); q.onsuccess = () => { const t = q.result.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => { q.result.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { q.result.close(); no(t.error || new Error('the browser did not save the data')); }; }; });
  const KStore = { drop() { if (SHELL && SHELL.KShell.drop) SHELL.KShell.drop(); }, get: k => idb('readonly', s => s.get(k)), put: (k, v) => idb('readwrite', s => s.put(v, k)), putAll: kv => idb('readwrite', s => { let r; for (const [k, v] of kv) r = s.put(v, k); return r; }),
    // the whole database goes: emptied only, Safari keeps a file of 250 MB. Where another page holds it open, it is emptied
    clear: () => new Promise(ok => { const q = indexedDB.deleteDatabase('katamari-import'); q.onsuccess = () => ok(true); q.onerror = q.onblocked = () => ok(false); }).then(gone => gone || idb('readwrite', s => s.clear())), VERSION: 1 };
  async function openStore() {
    const meta = await KStore.get('meta'); if (!meta || meta.version !== KStore.VERSION) return null; let d = null; if (SHELL && SHELL.KShell.data) try { d = await SHELL.KShell.data(meta.at); } catch (e) { } const pk = await open(d || await KStore.get('pack')), au = new Set(meta.audio);
    return { has: n => pk.has(n) || au.has(n), names: () => pk.names().concat(meta.audio), size: n => pk.size(n), bytes: async n => au.has(n) ? new Uint8Array(await KStore.get(n)) : pk.bytes(n), async read(n) { return au.has(n) ? KStore.get(n) : pk.read(n); }, meta };
  }
  const flag = () => { try { return localStorage.getItem('kimport') === '1'; } catch (e) { return false; } };
  // The browser's tab shows the icon of the app, from the player's import, with round corners. The small picture is kept, so it is there from the start the next time
  function tabIcon(url) { for (const d of SHELL ? [document, SHELL.document] : [document]) { let l = d.querySelector('link[rel="icon"]'); if (!l) { l = d.createElement('link'); l.rel = 'icon'; d.head.append(l); } if (l.href !== url) l.href = url; } }
  async function appIcon() {
    try {
      const n = 'ui/ICON/ICON.png', key = String(pack.meta && pack.meta.at), was = JSON.parse(localStorage.getItem('kam_icon') || 'null'); if (was && was[0] === key) return; if (!pack.has(n)) { localStorage.removeItem('kam_icon'); return; }
      const i = await KData.img1(n), S = 96, c = document.createElement('canvas'), x = c.getContext('2d'), r = S * 0.2; c.width = c.height = S; x.beginPath(); x.moveTo(r, 0); x.arcTo(S, 0, S, S, r); x.arcTo(S, S, 0, S, r); x.arcTo(0, S, 0, 0, r); x.arcTo(0, 0, S, 0, r); x.closePath(); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, S, S);
      const url = c.toDataURL('image/png'); tabIcon(url); localStorage.setItem('kam_icon', JSON.stringify([key, url]));
    } catch (e) { }
  }
  if (typeof document !== 'undefined' && flag()) { try { const k = JSON.parse(localStorage.getItem('kam_icon') || 'null'); if (k) tabIcon(k[1]); } catch (e) { } }
  if (typeof indexedDB !== 'undefined' && typeof document !== 'undefined' && flag() && !/[?&](kpk|noimport)=/.test(root.location.search)) KData.ready = (async () => {
    const s = await openStore(); if (!s) { localStorage.removeItem('kimport'); return; }
    KData.imported = true; KData.mount(s); appIcon(); if (document.readyState === 'loading') await new Promise(ok => document.addEventListener('DOMContentLoaded', ok)); await KData.cssFix();
  })().catch(e => { console.error('import', e); });
  // The public release has no game files on the server (tools/make_release.js writes KNOGAME into the page): without an import, go to the import page
  if (root.KNOGAME && typeof document !== 'undefined' && !/[?&]kpk=/.test(root.location.search)) KData.ready = KData.ready.then(() => { if (!KData.imported) { root.location.replace('import.html'); return new Promise(() => { }); } });
  // ?kpk=<url> mounts a pack before the page starts; the page awaits KData.ready
  try {
    const m = root.location && /[?&]kpk=([^&]+)/.exec(root.location.search);
    if (m) KData.ready = (async () => { const r = await fetchOk(decodeURIComponent(m[1])); KData.mount(await open(await r.arrayBuffer())); if (typeof document !== 'undefined') { if (document.readyState === 'loading') await new Promise(ok => document.addEventListener('DOMContentLoaded', ok)); await KData.cssFix(); } })().catch(e => { console.error('pack', e); });
  } catch (e) { /* node */ }

  const api = { build, open, MAGIC, KData, KStore, openStore };
  root.KPack = api; root.KData = KData;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
