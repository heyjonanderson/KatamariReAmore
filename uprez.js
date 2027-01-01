// The menu pictures at three times the size. They are drawn for a small phone screen and look jagged on a big one. Each sheet is enlarged and its edges are pulled together, on the player's device: at the end of the import (import_worker.js),
// or once in the background when the import is older. The results are kept in this browser next to the import, and pack.js puts them in place of the originals before the menu appears. Pictures made while the menu is open are used from the next time on: a picture that changes in front of the player looks like a flash. Runs in the page and, through importScripts or as a worker, off it.
(function (root) {
  'use strict';
  const K = 3, VERSION = 1, SHEETS = ['MODE/ModMBG', 'MODE/ModK&R', 'SELECT/SelSICON', 'SELECT/SelICON', 'SELECT/SelVCUP', 'IMAGE/SYSBTN', 'MODE/ModSTAG1', 'EXTRA/ExtEXMNU', 'MODE/ModSTAG2', 'EXTRA/ExtEXMN2', 'MODE/ModSTAG3', 'EXTRA/ExtEXMN3', 'KING/KinSKING', 'KING/KinSKNG2', 'TITLE/TITLE001', 'TITLE/TITLE000', 'LOGOE/TITLE_L',
    'ALBUM/AlbSPC', 'ALBUM/AlbBG0', 'ALBUM/AlbBG1', 'SCORE/ScoSPC2', 'SCORE/ScoSCORE', 'GAMEDT2x/GiRes00', 'GAMEDT2x/GiRes01'].map(n => 'ui/' + n + '.png');
  // a blur over one channel, along x and then y
  function blur(a, w, h, sigma) {   // at most three points to each side
    const r = Math.min(3, Math.ceil(sigma * 2.5)), g = [0, 1, 2, 3].map(i => (i > r ? 0 : Math.exp(-i * i / (2 * sigma * sigma)))), n = g[0] + 2 * (g[1] + g[2] + g[3]), A = g[0] / n, B = g[1] / n, C = g[2] / n, D = g[3] / n, t = new Float32Array(a.length), o = new Float32Array(a.length), at = (y, x) => a[y * w + (x < 0 ? 0 : x >= w ? w - 1 : x)], row = y => (y < 0 ? 0 : y >= h ? h - 1 : y) * w;
    for (let y = 0; y < h; y++) {
      const q = y * w, edge = x => { t[q + x] = at(y, x) * A + (at(y, x - 1) + at(y, x + 1)) * B + (at(y, x - 2) + at(y, x + 2)) * C + (at(y, x - 3) + at(y, x + 3)) * D; }; for (let x = 0; x < 3 && x < w; x++) edge(x); for (let x = Math.max(3, w - 3); x < w; x++) edge(x);
      if (r < 3) for (let p = q + 3, e = q + w - 3; p < e; p++) t[p] = a[p] * A + (a[p - 1] + a[p + 1]) * B + (a[p - 2] + a[p + 2]) * C; else for (let p = q + 3, e = q + w - 3; p < e; p++) t[p] = a[p] * A + (a[p - 1] + a[p + 1]) * B + (a[p - 2] + a[p + 2]) * C + (a[p - 3] + a[p + 3]) * D;
    }
    for (let y = 0; y < h; y++) {
      const q = y * w, a1 = row(y - 1), b1 = row(y + 1), a2 = row(y - 2), b2 = row(y + 2), a3 = row(y - 3), b3 = row(y + 3);
      if (r < 3) for (let x = 0; x < w; x++) o[q + x] = t[q + x] * A + (t[a1 + x] + t[b1 + x]) * B + (t[a2 + x] + t[b2 + x]) * C; else for (let x = 0; x < w; x++) o[q + x] = t[q + x] * A + (t[a1 + x] + t[b1 + x]) * B + (t[a2 + x] + t[b2 + x]) * C + (t[a3 + x] + t[b3 + x]) * D;
    }
    return o;
  }
  // one channel, K times larger, with a cubic (Catmull-Rom)
  function grow(a, w, h) {
    const W = w * K, H = h * K, t = new Float32Array(W * h), o = new Float32Array(W * H), F = [];
    for (let i = 0; i < K; i++) { const u = (i + 0.5) / K - 0.5, d = u < 0 ? -1 : 0, f = u - d; F.push([d - 1, -0.5 * f + f * f - 0.5 * f * f * f, 1 - 2.5 * f * f + 1.5 * f * f * f, 0.5 * f + 2 * f * f - 1.5 * f * f * f, -0.5 * f * f + 0.5 * f * f * f]); }
    const c = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let i = 0; i < K; i++) { const f = F[i], b = x + f[0], r = y * w; t[y * W + x * K + i] = a[r + c(b, w)] * f[1] + a[r + c(b + 1, w)] * f[2] + a[r + c(b + 2, w)] * f[3] + a[r + c(b + 3, w)] * f[4]; }
    for (let y = 0; y < h; y++) for (let i = 0; i < K; i++) { const f = F[i], b = y + f[0], q0 = c(b, h) * W, q1 = c(b + 1, h) * W, q2 = c(b + 2, h) * W, q3 = c(b + 3, h) * W, p = (y * K + i) * W; for (let x = 0; x < W; x++) { const v = t[q0 + x] * f[1] + t[q1 + x] * f[2] + t[q2 + x] * f[3] + t[q3 + x] * f[4]; o[p + x] = v < 0 ? 0 : v > 1 ? 1 : v; } }
    return o;
  }
  // rgba, 8 bits, colours not multiplied by alpha: in and out
  function enlarge(d, w, h, soft) {   // soft: for the sky, whose rainbow has hard steps: smoothed more before it is enlarged
   
    const n = w * h, W = w * K, H = h * K, N = W * H, C = [0, 1, 2, 3].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; C[3][i] = a; for (let c = 0; c < 3; c++) C[c][i] = d[i * 4 + c] / 255 * a; }
    const full = C[3].every(v => v === 1), B = C.map((c, i) => (full && i === 3 ? new Float32Array(N).fill(1) : grow(blur(c, w, h, soft ? 0.72 : 0.45), w, h))), L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = 0.3 * B[0][i] + 0.59 * B[1][i] + 0.11 * B[2][i] + 0.5 * B[3][i];
    // how much of an edge every place is, then each point takes its colour from a little farther away from the nearest edge: the soft step between two colours gets narrow
    const g = blur(L, W, H, 0.75), e = new Float32Array(N); for (let y = 1; y < H - 1; y++) for (let x = 1, p = y * W + 1; x < W - 1; x++, p++) { const gx = (g[p + 1] - g[p - 1]) / 2, gy = (g[p + W] - g[p - W]) / 2; e[p] = Math.min(0.5, Math.sqrt(gx * gx + gy * gy) * K); }
    const s = blur(e, W, H, soft ? 1.15 : 0.9), out = new Uint8ClampedArray(N * 4), far = (soft ? 1.7 : 0.875) * K * K, max = 0.6 * K, lim = v => (v > max ? max : v < -max ? -max : v);
    for (let y = 0; y < H; y++) for (let x = 0, p = y * W; x < W; x++, p++) {
      let X = x, Y = y; if (x && y && x < W - 1 && y < H - 1) { X -= lim((s[p + 1] - s[p - 1]) / 2 * far); Y -= lim((s[p + W] - s[p - W]) / 2 * far); } X = X < 0 ? 0 : X > W - 1.001 ? W - 1.001 : X; Y = Y < 0 ? 0 : Y > H - 1.001 ? H - 1.001 : Y;
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, q = y0 * W + x0, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, f = fx * fy, at = m => m[q] * a + m[q + 1] * b + m[q + W] * c + m[q + W + 1] * f, al = at(B[3]), o = p * 4;
      if (al > 0.002) { const v = 255 / al; out[o] = at(B[0]) * v; out[o + 1] = at(B[1]) * v; out[o + 2] = at(B[2]) * v; out[o + 3] = al * 255; }
    }
    return { data: out, w: W, h: H };
  }
  // a picture file in, a bigger one out: { buf, type, w, h } with the size of the original
  async function picture(bytes, name) {
    const b = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = b.width, h = b.height, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0);
    const r = enlarge(x.getImageData(0, 0, w, h).data, w, h, /ModMBG/.test(name)), c2 = new OffscreenCanvas(r.w, r.h); c2.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(r.data, r.w, r.h), 0, 0); const f = await c2.convertToBlob({ type: 'image/webp', quality: 0.93 });   // Safari has no webp here and gives a png
    return { buf: await f.arrayBuffer(), type: f.type, w, h, v: VERSION };
  }
  // the page: puts the big pictures in place, those that are there; gives the names of the others
  async function use(only) {
    const D = root.KData, S = root.KPack && root.KPack.KStore; if (!D || !D.hires || !S) return []; await D.ready; const left = [];
    await Promise.all(SHEETS.filter(n => !only || only.test(n)).map(async n => { if (D.hiresOf(n)) return; let q = null; try { q = await S.get('hi/' + n); } catch (e) {} if (q && q.v === VERSION) D.hiresOf(n, q); else left.push(n); }));
    await D.cssFix(); return left;
  }
  // makes the ones that are missing, for the next time
  async function make(left) {
    const D = root.KData, S = root.KPack && root.KPack.KStore; if (!left.length || !D || !S || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
    const w = new Worker('uprez.js?v=4'), next = () => new Promise((ok, no) => { w.onmessage = e => (e.data.error ? no(new Error(e.data.error)) : ok(e.data)); w.onerror = no; });
    try { for (const n of SHEETS) { if (!left.includes(n)) continue; let b; try { b = await D.buf(n); } catch (e) { continue; } const r = next(); w.postMessage([b, n]); const q = await r; try { await S.put('hi/' + n, q); } catch (e) {} } } catch (e) { console.warn('pictures', e); } w.terminate();
  }
  const api = { SHEETS, K, enlarge, picture, use, make };
  root.KUprez = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined' && typeof root.importScripts === 'function' && /uprez/.test(root.location.pathname)) root.onmessage = e => picture(...e.data).then(r => postMessage(r, [r.buf]), x => postMessage({ error: String(x) }));
})(typeof self !== 'undefined' ? self : globalThis);
