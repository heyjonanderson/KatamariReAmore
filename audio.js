// Web Audio for the port. Files are the game's own CAF audio converted to AAC (.m4a).
// The context can only start after a tap or key press, so everything waits for the first gesture.
(function (root) {
  const BASE = 'audio/';
  // inside play.html the context belongs to that page and goes on from page to page: once a tap has allowed sound it stays allowed. Each page hangs its own nodes on it and takes them off when it goes
  const SHELL = (() => { try { return root.parent && root.parent !== root && root.parent.KShell ? root.parent : null; } catch (e) { return null; } })(), HOST = SHELL || root;
  let ctx = null, master = null, bgmGain = null, seGain = null, muted = false, started = false, bgmNodes = [], bgmTg = null, wantBgm = null;
  const buf = new Map(), pending = new Map(); let bgmCall = 0;
  try { muted = localStorage.getItem('kmute') === '1'; } catch (e) { }
  const vol = { music: 10, sfx: 10 }; try { const v = JSON.parse(localStorage.getItem('kam_vol')) || {}; for (const k in vol) if (v[k] >= 0 && v[k] <= 10) vol[k] = Math.round(v[k]); } catch (e) { }
  function ensure() {
    if (ctx) return ctx;
    const AC = HOST.AudioContext || HOST.webkitAudioContext; if (!AC) return null;
    // iOS 17+: Web Audio is 'ambient' by default and the ring/silent switch mutes it. 'playback' ignores the switch, like a video does: the player taps Start to opt in, the sound setting still mutes). Older browsers have no audioSession and skip this
    try { if (HOST.navigator && HOST.navigator.audioSession) HOST.navigator.audioSession.type = 'playback'; } catch (e) { }
    if (SHELL) { const K = SHELL.KShell; ctx = K.ctx && K.ctx.state !== 'closed' ? K.ctx : K.make(); } else ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = BGMV(); bgmGain.connect(master); seGain = ctx.createGain(); seGain.gain.value = 0.9 * vol.sfx / 10; seGain.connect(master);
    // where the browser lets a page play at once (the page before it was tapped), the music does not wait for the next key or tap
    ctx.onstatechange = () => { if (started && ctx && ctx.state !== 'running' && ctx.state !== 'closed' && root.document && !root.document.hidden) { started = false; revive(); } else settle(); }; setTimeout(settle, 0); return ctx;
  }
  // The shortest sounds (under 0.2 s) are plain WAV: Firefox on Android gave no sound for the 0.1 s Pac-Man dot sounds as AAC
  const WAVS = new Set(['galaga_21', 'KD_SE_oujih_00', 's11', 's12', 'KD_SE_common_00', 'KD_SE_common_02', 'KD_SE_game_02', 'galaga_04']);
  function load(name) {
    const E1 = WAVS.has(name) ? '.wav' : '.m4a', E2 = WAVS.has(name) ? '.m4a' : '.wav';
    if (buf.has(name)) return Promise.resolve(buf.get(name)); if (pending.has(name)) return pending.get(name);
    // imported from the player's IPA: the original CAF file, unpacked by imp/audio_caf.js, no browser codec needed
    const caf = () => root.KData.buf(BASE + name + '.caf').then(a => unpack(a, /BGM/.test(name) ? 0 : 1)).then(async c => { const b = ctx.createBuffer(c.channels, c.frames, c.sampleRate); await fill(b, c); buf.set(name, b); return b; }).catch(() => null);
    const D = root.KData, web = () => (D ? D.ready.then(() => D.buf(BASE + name + E1).catch(() => D.buf(BASE + name + E2))) : fetch(BASE + name + E1).then(r => r.ok ? r : fetch(BASE + name + E2)).then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }))   // AAC; the .wav is only a fallback
      .then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { buf.set(name, b); return b; }).catch(() => null);
    const p = D ? D.ready.then(() => D.has(BASE + name + '.caf') ? caf() : D.imported ? null : web()) : web();
    pending.set(name, p); p.then(b => { if (!b) setTimeout(() => { if (pending.get(name) === p) pending.delete(name); }, 4000); }); return p;   // a failed download is tried again the next time, not silent for good
  }
  const PLAIN = new Set(['BGM_ST04', 'BGM_ST17', 'KD_BGM_00', 'KD_BGM_01', 'KD_BGM_05', 'KD_BGM_06']);   // music in one piece; the rest is an intro (_A) and a loop (_B)
  // The long menu tracks (3 and 4.5 minutes) are streamed: decoding a whole one took seconds on every page before its first note. Not for imported data (CAF), and if the browser refuses the element, the old way
  const LONG = new Set(['KD_BGM_01', 'KD_BGM_05']), els = new Map();
  function streamOf(stem) { const D = root.KData; if (!LONG.has(stem) || typeof Audio === 'undefined' || SHELL || els.get(stem) === null || (D && D.imported)) return null; let e = els.get(stem); if (!e) { const el = new Audio(BASE + stem + '.m4a'); el.loop = true; el.preload = 'auto'; try { e = { el, node: ctx.createMediaElementSource(el) }; } catch (x) { els.set(stem, null); return null; } els.set(stem, e); } return e; }
  // The unpacking runs in two workers, one for the music and one for the sounds, so a sound never waits for a long track. Without workers it is done here
  let cafP = null; const men = [], jobs = new Map(); let jobN = 0;
  function cafLib() { return root.KImp_caf ? Promise.resolve() : cafP || (cafP = new Promise((ok, no) => { const s = root.document.createElement('script'); s.src = 'imp/audio_caf.js?v=2'; s.onload = ok; s.onerror = no; root.document.head.appendChild(s); })); }
  function man(k) {
    if (men[k] !== undefined) return men[k]; if (typeof Worker === 'undefined') return men[k] = null; const w = men[k] = new Worker('imp/audio_caf.js?v=2'), end = (id, c) => { const j = jobs.get(id); if (j) { jobs.delete(id); j.ok(c); } };
    w.onmessage = e => end(e.data[0], e.data[1]); w.onerror = () => { men[k] = null; for (const [id, j] of [...jobs]) if (j.k === k) end(id, null); }; return w;
  }
  async function unpack(a, k) {
    let w = null; try { w = man(k); } catch (e) { men[k] = null; } if (w) { const c = await new Promise(ok => { const id = ++jobN; jobs.set(id, { ok, k }); w.postMessage([id, a]); }); if (c) return c; }
    await cafLib(); return root.KImp_caf.decodeCaf(new Uint8Array(a));
  }
  // a long track is many megabytes: copied piece by piece, 3 ms at a time
  async function fill(b, c) { const N = 1 << 17; let t = performance.now(); for (let k = 0; k < c.channels; k++) for (let i = 0; i < c.frames; i += N) { b.copyToChannel(c.data[k].subarray(i, i + N), k, i); if (performance.now() - t > 3) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } }
  // Cutting a source in the middle of a sample made a short odd tone: the track gain ramps to zero over 0.15 s and the sources stop after that
  function dropBgm() { const ns = bgmNodes, tg = bgmTg; bgmNodes = []; bgmTg = null; if (!ns.length) return; if (tg && ctx) { try { const t = ctx.currentTime; tg.gain.cancelScheduledValues(t); tg.gain.setValueAtTime(tg.gain.value, t); tg.gain.linearRampToValueAtTime(0, t + 0.15); } catch (e) { } setTimeout(() => { for (const n of ns) { try { n.stop(); } catch (e) { } } }, 200); } else for (const n of ns) { try { n.stop(); } catch (e) { } } }
  function stopBgm() { dropBgm(); wantBgm = null; }
  // intro (A) once, then the loop (B), scheduled back to back so there is no gap
  async function bgm(stem) {
    if (wantBgm === stem && bgmNodes.length) return;   // already playing: do not restart on every screen
    wantBgm = stem; if (!ensure()) return;   // the context can be made and can decode before the first tap (it stays suspended), so the music is ready the moment the tap unlocks it
    // The intro is short (2 to 15 s) and the loop is long: Firefox on an Android tablet takes 4 to 5 s to decode a loop, and nothing played until both were ready. The intro now starts as soon as it is there and the loop is hung on its end; a loop that comes too late starts at once
    const sm = streamOf(stem);
    if (sm) { if (!started) return; const c0 = ++bgmCall; dropBgm(); const g = ctx.createGain(); g.connect(bgmGain); sm.node.disconnect(); sm.node.connect(g); try { sm.el.currentTime = 0; } catch (e) { } const n = { stop() { if (sm.cur === n) sm.el.pause(); } }; sm.cur = n; bgmNodes.push(n); bgmTg = g; try { await sm.el.play(); return; } catch (e) { if (wantBgm !== stem || c0 !== bgmCall) return; els.set(stem, null); bgmNodes = []; bgmTg = null; } }
    const call = ++bgmCall, plain = PLAIN.has(stem), pb = plain ? load(stem) : load(stem + '_B'), a = plain ? null : await load(stem + '_A'), live = () => started && wantBgm === stem && call === bgmCall; let tg = null, t = 0;
    const open = () => { dropBgm(); tg = ctx.createGain(); tg.connect(bgmGain); bgmTg = tg; t = ctx.currentTime + 0.05; }, intro = () => { const s = ctx.createBufferSource(); s.buffer = a; s.connect(tg); s.start(t); bgmNodes.push(s); t += a.duration; };
    if (a && live()) { open(); intro(); }
    const b = await pb || (a ? null : await load(stem)); if (!live() || !b) return;   // a plain file loops by itself
    if (!tg) { open(); if (a) intro(); }
    t = Math.max(t, ctx.currentTime + 0.02);
    const l = ctx.createBufferSource(); l.buffer = b; l.loop = true; l.connect(tg); l.start(t); bgmNodes.push(l);
  }
  const jingleSrc = new Set();
  function stopJingles() { for (const n of jingleSrc) { try { n.stop(); } catch (e) { } } jingleSrc.clear(); for (let i = pendingSe.length - 1; i >= 0; i--) if (JINGLES.has(pendingSe[i][0])) pendingSe.splice(i, 1); }
  let lastSe = {};
  const JINGLES = new Set(['s00', 'galaga_11', 'galaga_13', 'galaga_20']), pendingSe = [];
  async function se(name, vol) {
    if (!started && JINGLES.has(name)) { for (let i = pendingSe.length - 1; i >= 0; i--) if (JINGLES.has(pendingSe[i][0])) pendingSe.splice(i, 1); pendingSe.push([name, vol, Date.now()]); return; }   // one waiting jingle only: restarts before the first tap used to queue one copy each and all of them played at the tap   // the stage start jingles are not lost when the first tap comes late
    if (!started || !ensure()) return; const now = ctx.currentTime; if (lastSe[name] && now - lastSe[name] < 0.06) return; lastSe[name] = now;
    const b = await load(name); if (!b) return; const s = ctx.createBufferSource(); s.buffer = b;
    if (JINGLES.has(name)) { stopJingles(); jingleSrc.add(s); s.onended = () => jingleSrc.delete(s); }   // a stage jingle replaces the one still playing, so restarts and new waves never stack them
    const g = ctx.createGain(); g.gain.value = vol === undefined ? 1 : vol; s.connect(g); g.connect(seGain); if (/^KD_SE_over_0/.test(name)) fade(e => e.name === name);   // the original has one player for each sound, which starts over: the 9 second thunder does not pile up
    const e = { s, g, name }; live.add(e); s.addEventListener('ended', () => live.delete(e)); s.start();
  }
  // the opening stories stop their sounds at set moments: the thunder is 9 seconds long and has to end after 5
  const live = new Set();
  function fade(which) { if (!ctx) return; const t = ctx.currentTime; for (const e of [...live]) if (which(e)) { live.delete(e); try { e.g.gain.setValueAtTime(e.g.gain.value, t); e.g.gain.linearRampToValueAtTime(0, t + 0.08); e.s.stop(t + 0.1); } catch (x) { } } }
  function stopSe(scene) { fade(e => !scene || !/^KD_SE_common/.test(e.name)); }   // scene: a new scene begins, only the button's own click plays on
  // The King's voice: game_21 runs while his text is being written and stops with the last letter (the text writer FUN_0003fa9c plays and stops sound 3)
  let talkOn = false, talkSrc = null, talkWant = false;
  async function talk(on) {
    on = talkWant = !!on; if (on === talkOn) return; talkOn = on; if (!on) { if (talkSrc) { try { talkSrc.stop(); } catch (e) { } talkSrc = null; } return; }
    if (!started || !ensure()) { talkOn = false; return; } const b = await load('KD_SE_game_21'); if (!b || !talkOn || talkSrc) return; talkSrc = ctx.createBufferSource(); talkSrc.buffer = b; talkSrc.loop = true; talkSrc.connect(seGain); talkSrc.start();
  }
  // iOS Safari only unlocks audio from 'touchend' or 'click' (not touchstart or pointerdown) and can re-suspend or 'interrupt' the context, so every gesture tries to resume it until it reports running,
  // and a silent buffer is played in the same gesture. Only then are the pending music and effects started
  const slept = new Set();
  function start() {
    if (root.document && root.document.hidden) return;
    if (started && ctx && ctx.state === 'running') return; if (!ensure()) return;
    if (ctx.state !== 'running') { try { const r = SHELL ? SHELL.KShell.wake() : ctx.resume(); if (r && r.then) r.then(settle, () => { }); } catch (e) { } try { const b = ctx.createBuffer(1, 1, 22050), n = ctx.createBufferSource(); n.buffer = b; n.connect(ctx.destination); n.start(0); } catch (e) { } }
    settle();
  }
  function settle() { if (started || !ctx || ctx.state !== 'running') return; started = true; hidePrompt(); for (const el of slept) { const r = el.play(); if (r && r.catch) r.catch(() => { }); } slept.clear(); if (wantBgm) bgm(wantBgm); if (talkWant) talk(true); for (const [n, v, t] of pendingSe.splice(0)) if (Date.now() - t < 8000) se(n, v); }
  // iOS Safari only unlocks audio from a touchend or click, and a finger held on the stick never ends. If nothing has unlocked it after a moment, a small button asks for one tap
  // Not where the next tap comes anyway (the page says so in KSnd.quiet): the menus, and while the King speaks
  let prompt = null, promptTimer = null;
  function hidePrompt() { if (promptTimer) { clearTimeout(promptTimer); promptTimer = null; } if (prompt) { prompt.remove(); prompt = null; } }
  function showPrompt() {
    promptTimer = null; if (!started && root.KSnd.quiet && root.KSnd.quiet()) { hidePrompt(); promptTimer = setTimeout(showPrompt, 500); return; } if (started || muted || prompt || !root.document || !root.document.body) return;
    prompt = root.document.createElement('button'); prompt.className = 'sndTap'; prompt.textContent = root.KLang ? root.KLang.tr('Tap for sound') : 'Tap for sound';
    prompt.style.cssText = 'position:fixed;left:50%;top:calc(62px + var(--st, 0px));transform:translateX(-50%);z-index:99;padding:8px 14px;border-radius:16px;border:0;background:rgba(0,0,0,.65);color:#fff;font:600 14px system-ui,sans-serif';
    prompt.addEventListener('click', start); root.document.body.appendChild(prompt);
  }
  if (root.document && root.addEventListener) root.addEventListener('load', () => { promptTimer = setTimeout(showPrompt, 1500); });
  let ducked = false; const BGMV = () => (ducked ? 0.2 : 0.55) * vol.music / 10;
  // the player's mix, 0 to 10 each; the King's voice counts as an effect
  function setVol(k, n) { vol[k] = Math.max(0, Math.min(10, Math.round(n))); try { localStorage.setItem('kam_vol', JSON.stringify(vol)); } catch (e) { } if (k === 'music') duck(ducked); else if (seGain) seGain.gain.value = 0.9 * vol.sfx / 10; }
  function duck(on) { ducked = !!on; if (bgmGain) { try { bgmGain.gain.setTargetAtTime(BGMV(), ctx.currentTime, 0.08); } catch (e) { bgmGain.gain.value = BGMV(); } } }   // quieter music under the pause menu
  function setMuted(m) { muted = !!m; try { localStorage.setItem('kmute', muted ? '1' : '0'); } catch (e) { } if (master) master.gain.value = muted ? 0 : 1; }
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'click', 'mousedown']) root.addEventListener(ev, start, { passive: true });
  // leaving the page (a stage starts with location.href): stop the music and suspend the context at once, so the menu music cannot go on under the stage on iOS Safari, which keeps the old page alive for a moment or in its back-forward cache. Coming back restarts what was wanted
  root.addEventListener('pagehide', () => { for (const n of bgmNodes) { try { n.stop(); } catch (e) { } } bgmNodes = [];
    if (SHELL) { if (ctx) { ctx.onstatechange = null; for (const e of live) { try { e.s.stop(); } catch (x) { } } live.clear(); try { if (talkSrc) talkSrc.stop(); } catch (e) { } try { master.disconnect(); } catch (e) { } } ctx = null; }
    else try { if (ctx && ctx.state !== 'closed') ctx.close(); } catch (e) { }
    started = false; buf.clear(); pending.clear();
    // The browser keeps the last pages for the Back button (Firefox up to eight). A stage kept that way held all its pictures, models, and sounds, about 80 MB for each level played, so the game got slower from level to level. They are let go here, and a page that comes back loads again
    for (const c of root.document ? root.document.querySelectorAll('canvas') : []) if (c.kgl) { try { c.kgl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) { } c.width = c.height = 1; } });
  root.addEventListener('pageshow', e => { if (e.persisted) root.location.reload(); });
  // a hidden page (another tab, a sleeping iPad) is silent: the music and the King's looping voice went on with the screen off. What was playing goes on from the same place
  if (root.document) root.document.addEventListener('visibilitychange', () => {
    if (!ctx || ctx.state === 'closed') return;
    if (root.document.hidden) { for (const e of els.values()) if (e && !e.el.paused) { e.el.pause(); slept.add(e.el); } started = false; try { ctx.suspend(); } catch (e) { } }
    else { started = false; revive(); } });
  // Back in front: an iPad is often not ready to play yet, refuses, and says nothing later, or it says it plays while its clock stands still. So it is asked again a few times, until the clock runs
  let reviver = null; const TRY = [150, 400, 800, 1500, 2500, 4000];
  function revive() {
    clearTimeout(reviver); let i = 0, was = -1; const go = () => {
      if (!ctx || ctx.state === 'closed' || root.document.hidden) return; const on = ctx.state === 'running', now = ctx.currentTime;
      if (on && was >= 0 && now > was) { settle(); return; } if (on && was >= 0) { started = false; try { ctx.suspend().then(start, start); } catch (e) { } was = -1; } else { start(); was = ctx.state === 'running' ? now : -1; }
      if (i < TRY.length) reviver = setTimeout(go, TRY[i++]); }; go();
  }
  root.KSnd = { tap: () => master, info: () => (ctx ? ctx.state : 'none') + (started ? ', on' : ', off') + (SHELL ? ', outer page, made ' + SHELL.KShell.made : ''), ready: async ns => { if (ensure()) for (const n of ns) await load(n); }, duck, setVol, vol: k => vol[k], bgm, talk, preBgm: ns => { if (ensure()) (async () => { for (const n of ns) { if (streamOf(n)) continue; if (PLAIN.has(n)) await load(n); else { await load(n + '_A'); await load(n + '_B'); } } })(); }, stopBgm, stopJingles, stopSe, se, start, setMuted, isMuted: () => muted, preload: names => { if (ensure()) names.forEach(load); } };
})(typeof window !== 'undefined' ? window : globalThis);
