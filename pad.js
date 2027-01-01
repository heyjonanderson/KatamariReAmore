// Gamepad support. One poller for both pages. Layout follows the console games (We Love Katamari and Beautiful Katamari on Xbox, Katamari Damacy REROLL):
//   left stick = the left side of the ball, right stick = the right side: both pushed the same way roll the ball that way, at any angle, one stick turns, opposite sticks spin
//   dash = quickly push the sticks up and down (alternating), also RT or A. RB held = Royal Look, LB held = Prince Look. In the Collection LB and RB turn the pages
//   quick 180 degree turn = press both sticks in (L3 + R3), also LT or B
//   X (Square on PlayStation) = Stop rolling, Stop with this size. Start = pause. In menus: D-pad or left stick moves, A picks, B goes back.
// Standard mapping (Xbox layout) only. On first use the body gets the class noscreen, which hides the touch buttons (game.html).
// What each key and button does: KKeys below, changed in the pause menu (Options, Controls). The menus keep their own fixed keys.
(function (root) {
  'use strict';
  const KDEF = {   // two keys or mouse buttons, then two gamepad buttons (numbers of the standard mapping). The sticks always roll and steer
    up: ['KeyW', 'ArrowUp', null, null], down: ['KeyS', 'ArrowDown', null, null], left: ['KeyA', 'ArrowLeft', null, null], right: ['KeyD', 'ArrowRight', null, null],
    dash: ['Shift', 'Space', 7, 0], turn: ['KeyQ', 'KeyE', 6, 1], look: ['KeyV', 'Mouse2', 5, null], eyes: ['KeyC', null, 4, null], stop: ['KeyX', null, 2, null], pause: ['KeyP', null, 9, null], again: ['KeyR', null, null, null], sound: ['KeyM', null, null, null] };
  const KK = {
    DEF: KDEF, map: {}, cap: null, layout: null,
    norm: c => c.replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, '$1'),
    load() { let o = {}; try { o = JSON.parse(localStorage.getItem('kam_keys')) || {}; } catch (e) {} for (const a in KDEF) { const v = o[a]; KK.map[a] = KDEF[a].map((d, i) => { if (!Array.isArray(v) || v.length !== 4) return d; return v[i] === null || typeof v[i] === (i < 2 ? 'string' : 'number') ? v[i] : d; }); }
      for (const a in KDEF) if (!o[a]) KK.map[a] = KK.map[a].map((v, i) => (v !== null && Object.keys(o).some(b => KDEF[b] && KK.map[b].some((x, j) => x === v && j < 2 === i < 2)) ? null : v)); },   // an action that is newer than the saved keys does not take one of them
    save() { try { if (JSON.stringify(KK.map) === JSON.stringify(KDEF)) localStorage.removeItem('kam_keys'); else localStorage.setItem('kam_keys', JSON.stringify(KK.map)); } catch (e) {} },
    reset() { for (const a in KDEF) KK.map[a] = KDEF[a].slice(); KK.save(); },
    of(v, pad) { for (const a in KDEF) if (KK.map[a][pad ? 2 : 0] === v || KK.map[a][pad ? 3 : 1] === v) return a; return null; },
    set(a, i, v) { const m = KK.map; if (v !== null) for (const b in KDEF) for (const j of i < 2 ? [0, 1] : [2, 3]) if (m[b][j] === v) m[b][j] = m[a][i]; m[a][i] = v; KK.save(); },   // a key that was taken changes places
    capture(a, i, done) { KK.cap = { a, i, done }; }, end(v) { const c = KK.cap; KK.cap = null; if (!c) return; if (v !== undefined) KK.set(c.a, c.i, v); c.done(); },
    name(v) {
      if (v === null || v === undefined) return '\u2013'; if (typeof v === 'number') return ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '\u2191', '\u2193', '\u2190', '\u2192'][v] || String(v);
      const t = root.KLang ? KLang.tr : x => x, q = { ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', Space: t('Space'), Control: 'Ctrl', Mouse1: t('Middle click'), Mouse2: t('Right click') }[v]; if (q) return q;
      if (v.startsWith('Mouse')) return t('Mouse') + ' ' + (+v.slice(5) + 1); const l = KK.layout && KK.layout.get(v); if (l) return l.toUpperCase(); return v.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
    },
  };
  KK.load(); root.KKeys = KK;
  if (typeof navigator !== 'undefined' && navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { KK.layout = m; }).catch(() => {});   // the letters as they are on this keyboard (AZERTY and the like)
  const DZ = 0.18, st = { lx: 0, ly: 0, rx: 0, ry: 0, l: [0, 0], r: [0, 0], lt: 0, rt: 0, b: [], force: () => 0, dash: false, used: 0, connected: false }, handlers = {};
  let prev = [], flips = [], lastSign = 0, dashUntil = 0, navCool = 0, sndTry = 0, navRootFn = null, focusEl = null; const held = new Set();
  const dz = v => { const a = Math.abs(v); return a < DZ ? 0 : Math.sign(v) * Math.min(1, (a - DZ) / (1 - DZ)); };
  // a stick as a vector [right, forward], 0 to 1: a round dead zone, full at 0.9, and a direction within 6 degrees of an axis counts as the axis, since no thumb points exactly up
  const SNAP = 6 * Math.PI / 180, stick = (x, y) => { const m = Math.hypot(x, y); if (m < DZ) return [0, 0]; const k = Math.min(1, (m - DZ) / (0.9 - DZ)), ax = Math.abs(x), ay = Math.abs(y), a = Math.atan2(Math.min(ax, ay), Math.max(ax, ay)), b = a < SNAP ? 0 : (a - SNAP) * (Math.PI / 4) / (Math.PI / 4 - SNAP), q = [Math.sin(b) * k, Math.cos(b) * k]; return [Math.sign(x) * (ax < ay ? q[0] : q[1]), -Math.sign(y) * (ax < ay ? q[1] : q[0])]; };
  const on = (n, f) => { (handlers[n] = handlers[n] || []).push(f); };
  const fire = n => { for (const f of handlers[n] || []) { try { f(); } catch (e) {} } };
  function touchUsed() { if (typeof document !== 'undefined' && document.body) document.body.classList.add('noscreen'); }
  function pick() { const g = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of g) if (p && p.connected) return p; return null; }
  function visible(el) { if (!el || !el.getBoundingClientRect) return false; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none' && !el.classList.contains('off') && !el.disabled; }
  // Skip cannot be reached with the arrows or a stick, or it is picked by mistake: Start does it, or a click
  function targets(rootEl) { return [...rootEl.querySelectorAll('button, .btn, .tile, .small, .gbtn, .abbtn, .abcir, [data-pad]')].filter(e => !/Skip$/.test(e.id) && visible(e)); }
  function setFocus(el) { if (focusEl) focusEl.classList.remove('padfocus'); focusEl = el; if (el) { el.classList.add('padfocus'); try { el.dispatchEvent(new MouseEvent('mouseenter')); el.scrollIntoView({ block: 'nearest' }); } catch (e) {} } }
  function move(dx, dy) {
    const rootEl = navRootFn && navRootFn(); if (!rootEl) { setFocus(null); return; }
    const list = targets(rootEl); if (!list.length) return;
    if (!focusEl || !list.includes(focusEl)) { setFocus(list[0]); return; }
    const c = r => [r.left + r.width / 2, r.top + r.height / 2], f = focusEl.getBoundingClientRect(), [fx, fy] = c(f); let best = null, bs = 1e9;
    for (const el of list) { if (el === focusEl) continue; const r = el.getBoundingClientRect(), [x, y] = c(r), ax = x - fx, ay = y - fy, along = ax * dx + ay * dy; if (along <= 2) continue; const across = Math.abs(ax * dy) + Math.abs(ay * dx), gap = dx ? Math.max(0, r.top - f.bottom, f.top - r.bottom) : Math.max(0, r.left - f.right, f.left - r.right), over = Math.max(0, dx > 0 ? f.right - r.left : dx < 0 ? r.right - f.left : dy > 0 ? f.bottom - r.top : r.bottom - f.top), s = along + 2 * (Math.min(across, gap + across / 2) + over);   /* counted from the edges: a tall card beside a small one is straight ahead, a button above it that reaches a little farther is not */ if (s < bs) { bs = s; best = el; } }
    if (best) setFocus(best);
  }
  function press() {
    const rootEl = navRootFn && navRootFn(); if (!rootEl) return;
    const list = targets(rootEl); if (focusEl && list.includes(focusEl)) { focusEl.click(); return; }
    const dlg = [...rootEl.querySelectorAll('.dlg')].find(visible); (dlg || rootEl).click();
  }
  function poll(now) {
    requestAnimationFrame(poll);
    const p = pick(); st.connected = !!p; if (!p) { prev = []; st.l = st.r = [0, 0]; st.lx = st.ly = st.rx = st.ry = st.lt = st.rt = 0; st.dash = st.flip = false; st.b = []; st.force = () => 0; return; }
    const a = p.axes, bt = p.buttons.map(x => (typeof x === 'object' ? x.pressed : x === 1)), val = i => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
    st.lx = dz(a[0] || 0); st.ly = dz(a[1] || 0); st.rx = dz(a[2] || 0); st.ry = dz(a[3] || 0); st.l = stick(a[0] || 0, a[1] || 0); st.r = stick(a[2] || 0, a[3] || 0); st.lt = val(6); st.rt = val(7); st.b = bt;
    const edge = i => bt[i] && !prev[i]; let any = false;
    for (const i of [0, 1]) if (!bt[i]) held.delete(i); else if (navRootFn && navRootFn()) held.add(i);   // A and B pressed in a menu do nothing in the stage until they are let go: B closes the pause menu and is the U-turn too
    if (KK.cap) { const i = bt.findIndex((x, i) => edge(i)); st.dash = st.flip = false; if (i >= 0 && KK.cap.i >= 2) KK.end(i); prev = bt; return; }   // the next button is the new one
    for (let i = 0; i < bt.length; i++) if (edge(i)) any = true;
    if (any || Math.max(Math.abs(st.lx), Math.abs(st.ly), Math.abs(st.rx), Math.abs(st.ry)) > 0.35) { st.used = now; touchUsed(); }
    if ((any || Math.max(Math.abs(st.lx), Math.abs(st.ly), Math.abs(st.rx), Math.abs(st.ry)) > 0.5) && now > sndTry && root.KSnd && KSnd.start) { sndTry = now + 700; KSnd.start(); }   // any button or stick may start the sound, not only the one that picks things
    // dash gesture: the sticks go up and down in turns, one up while the other is down (the console games' dash). Both sticks moving together do not count: up, down is a brake
    { const d = st.ry - st.ly, sg = Math.abs(d) > 1 ? Math.sign(d) : 0; if (sg && lastSign && sg !== lastSign) flips.push(now); if (sg) lastSign = sg; }
    flips = flips.filter(t => now - t < 600); if (flips.length >= 2) dashUntil = now + 450;
    const force = a => Math.max(...KK.map[a].slice(2).map(i => (i === null || held.has(i) ? 0 : val(i)))), hit = a => KK.map[a].slice(2).some(i => i !== null && edge(i));
    st.force = force; st.dash = now < dashUntil || force('dash') > 0.4; st.flip = force('turn') > 0.45 || (bt[10] && bt[11] && !KK.of(10, true) && !KK.of(11, true));
    for (const a of ['stop', 'pause', 'again', 'sound']) if (a === 'pause' ? KK.map[a].slice(2).some(i => i !== null && i !== 9 && edge(i)) : hit(a)) fire(a); if (edge(9) && (KK.of(9, true) === 'pause' || !KK.of(9, true))) fire('start');
    if (edge(1)) fire('back');
    if (edge(8)) fire('select');
    if (edge(4)) fire('lb');
    if (edge(5)) fire('rb');
    // menus
    const menuMode = !!(navRootFn && navRootFn());
    if (menuMode) {
      if (edge(0)) press();
      const dx = (bt[15] ? 1 : 0) - (bt[14] ? 1 : 0) || (Math.abs(st.lx) > 0.6 ? Math.sign(st.lx) : 0), dy = (bt[13] ? 1 : 0) - (bt[12] ? 1 : 0) || (Math.abs(st.ly) > 0.6 ? Math.sign(st.ly) : 0);
      if ((dx || dy) && now > navCool) { move(dx, dy); navCool = now + (edge(12) || edge(13) || edge(14) || edge(15) ? 220 : 170); }
      if (!bt[12] && !bt[13] && !bt[14] && !bt[15] && Math.abs(st.lx) < 0.4 && Math.abs(st.ly) < 0.4) navCool = 0;
      if (edge(1)) fire('menuback');
    } else setFocus(null);
    prev = bt;
  }
  // rumble, where the browser has it (Chrome, Edge, Safari): a weak one does not cut off a strong one that is still going
  let shakeT = 0, shakeP = 0;
  function rumble(strong, weak, ms) {
    const p = pick(), v = p && p.vibrationActuator, now = performance.now(), power = Math.max(strong, weak * 0.6); if (!v || !v.playEffect || (now < shakeT && power < shakeP)) return; shakeT = now + ms; shakeP = power;
    try { const q = v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }); if (q && q.catch) q.catch(() => {}); } catch (e) {}
  }
  // the menus with the keyboard: arrows or WASD, Enter or Space, Esc or Backspace, Page Up and Page Down (Collection)
  const NAV = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, typing = e => e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName);
  if (typeof document !== 'undefined') {
    const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    addEventListener('keydown', e => { if (!KK.cap) return; eat(e); if (e.repeat) return; if (e.code === 'Escape') KK.end(); else if (e.code === 'Delete') KK.end(null); else if (KK.cap.i < 2 && e.code) KK.end(KK.norm(e.code)); }, true);
    addEventListener('mousedown', e => { if (!KK.cap) return; eat(e); if (e.button === 0) KK.eatClick = true, KK.end(); else if (KK.cap.i < 2) { KK.noMenu = performance.now(); KK.end('Mouse' + e.button); } }, true);
    addEventListener('click', e => { if (KK.eatClick) { KK.eatClick = false; eat(e); } }, true);
    addEventListener('contextmenu', e => { if (performance.now() - (KK.noMenu || -9999) < 800) eat(e); }, true);
    addEventListener('keydown', e => {
      const r = navRootFn && navRootFn(); if (!r || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const d = NAV[e.code], a = document.activeElement;
      if (d) { e.preventDefault(); move(...d); } else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { if (!focusEl && a && a !== document.body && a.matches(':focus-visible')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(); }   // the stage does not see it: Space on Continue would dash
      else if (e.code === 'Backspace' || (e.code === 'Escape' && !root.KPad.ownEsc)) { e.preventDefault(); fire('menuback'); } else if (e.code === 'PageUp') fire('lb'); else if (e.code === 'PageDown') fire('rb');
    });
    addEventListener('keyup', e => { if (e.code === 'Space' && focusEl && navRootFn && navRootFn() && !typing(e)) e.preventDefault(); });
  }
  root.KPad = { state: st, on, navRoot: f => { navRootFn = f; }, start() { if (!root.__kpadLoop) { root.__kpadLoop = true; requestAnimationFrame(poll); } }, touchUsed, rumble, nav: move, press, focus: setFocus };
  KPad.start();
})(typeof window !== 'undefined' ? window : globalThis);
