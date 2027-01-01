// Title -> mode select -> stage select -> the King's briefing -> game.html. Art and text are the original's; layout, timings and transitions are guesses.
'use strict';
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const PACKS = [null, ['S001', 'S002', 'S003', 'S004', 'S005', 'S006'], ['S008', 'S009', 'S010', 'S011', 'S012', 'S013'], ['S015', 'S016', 'S017', 'S018', 'S019', 'S020']];   // S007, S014 and S021 are the extra mini-game stages, not ported
let pack = Math.min(3, Math.max(1, parseInt(qs.get('pack'), 10) || 1)); const STAGES = () => PACKS[pack];
const EXTRA = ['S007', 'S014', 'S021'];   // the mini-game stage of each pack
const PLAYABLE = 6;                                   // all six stages of every pack run (pack 1 stages 2 to 6 are bot-tested, packs 2 and 3 are not yet: flagged)
const MODES = [
  { id: 'story', name: 'Story', info: 0 },
  { id: 'timeattack', name: 'Time Attack', info: 1 },
  { id: 'eternal', name: 'Eternal', info: -1 },
  { id: 'exact', name: 'Exact Size', info: 2 },
];
// Mode button labels in each language. These are MY wording (the original draws them as pictures)
const MODE_NAMES = { en: ['Story', 'Time Attack', 'Eternal', 'Exact Size'], fr: ['Histoire', 'Contre la montre', 'Éternel', 'Taille exacte'], de: ['Geschichte', 'Zeitangriff', 'Ewig', 'Exakte Größe'], it: ['Storia', 'Contro il tempo', 'Eterno', 'Misura esatta'], es: ['Historia', 'Contrarreloj', 'Eterno', 'Tamaño exacto'], ja: ['ストーリー', 'タイムアタック', 'エターナル', 'ジャストサイズ'] };
{ const n = (window.KKo && KText.lang === 'ko' ? KKo.modes : MODE_NAMES[(window.KText && KText.lang) || 'en']) || MODE_NAMES.en; MODES.forEach((x, i) => { x.name = n[i]; }); MODES.push(MODES.splice(2, 1)[0]); }   // shown as Story, Time Attack, Exact Size, Eternal
// The Trial Level is from the free version, so its name and blurb are not in the paid game's text. {0} is the stage name in the chosen language
const TRIAL_TEXT = {
  en: ['Trial Level', 'The short version of {0}: its own object layout, 2 minutes, grow as big as you can.'],
  fr: ['Niveau d’essai', 'La version courte de {0} : des objets placés autrement, 2 minutes, grossissez au maximum.'],
  de: ['Testlevel', 'Die kurze Version von {0}: andere Objekte, 2 Minuten, werde so groß wie möglich.'],
  it: ['Livello di prova', 'La versione breve di {0}: oggetti disposti diversamente, 2 minuti, diventa più grande che puoi.'],
  es: ['Nivel de prueba', 'La versión corta de {0}: objetos colocados de otra forma, 2 minutos, crece todo lo que puedas.'],
  ja: ['トライアルレベル', '{0}の短縮版。アイテムの配置が違います。2分間でできるだけ大きくしよう。'],
};
const trialText = () => (window.KKo && KText.lang === 'ko' ? KKo.trial : TRIAL_TEXT[(window.KText && KText.lang) || 'en']) || TRIAL_TEXT.en;
let mode = qs.get('mode') || 'story', stageIdx = 0, plays = null, dlg = null;
let nav = 0;   // counts the screens shown, so something that was still loading does not open over a newer screen
const show = id => { nav++; reveal($(id)); for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id); const w = !!$(id).closest('#wbox'); document.body.classList.toggle('wide', w); document.body.classList.toggle('modes', id === 'sMode'); };
// A screen appears with all its pictures and never without them: until they are ready it stays invisible over the sky, and the first one keeps the page black. When they are ready already, which is so the second time, nothing waits
let first = true;
function reveal(e) {
  const go = () => { e.classList.remove('wait'); if (first) { first = false; document.body.classList.remove('boot'); } }; e.classList.add('wait');
  queueMicrotask(() => { const p = !window.KData ? null : first ? KData.pics(e, $('sky')) : KData.pics(e); if (!p) { go(); return; } const two = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); Promise.race([p.then(two), new Promise(r => setTimeout(r, 3000))]).then(go, go); });
}
// the size of the 16:9 menus: 1280 by 720 in the middle of the window, or 720 wide and as high as the window on a tall one
function fitWide() { const w = innerWidth, top = KSafe.t, h = innerHeight - top, tall = h > w * 1.02, s = tall ? Math.min(w / 720, h / 1310) : Math.min((w - 2 * Math.max(KSafe.l, KSafe.r)) / 1280, h / 720), W = tall ? 720 : 1280, H = tall ? h / s : 720, b = $('wbox'); document.body.classList.toggle('tall', tall); b.style.width = W + 'px'; b.style.height = H + 'px'; b.style.transform = `translate(${(w - W * s) / 2}px,${top + (h - H * s) / 2}px) scale(${s})`; }
addEventListener('resize', fitWide); fitWide();
const fitLine = (e, max) => { e.style.fontSize = ''; const w = e.scrollWidth, c = max || e.clientWidth; if (w > c + 1) e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * c / w * 10) / 10 + 'px'; };   // a long name gets smaller letters
KText.font().then(() => { for (const e of document.querySelectorAll('.scr.on .wname, .scr.on .wpack p')) fitLine(e); });   // measured again with the right letters, if they were not here yet
const node = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
let hub = () => stageScreen();   // the screen that Options, Records, Achievements, and Collection go back to: packs, stages, or extra stages
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { KSnd.se('KD_SE_common_00'); ({ opt: options, rec: () => { recSet = null; recScreen('pack'); }, ach: achScreen, alb: () => albScreen('pack') })[b.dataset.go](); };
// Options: the pause menu's settings over the sky (pause.js, options.js)
let paused = false; const tr = KLang.tr, applyFilter = () => {}, applyOptSim = () => {}, setPause = on => { if (!on && paused) { PM.close(); document.body.classList.remove('opts'); hub(); } };
function options() { paused = true; document.body.classList.add('opts'); PM.open('options'); }
const hubUrl = () => 'menu.html?screen=' + (hub === packScreen ? 'pack' : hub === extraScreen ? 'extra' : 'stage&pack=' + pack) + (qs.has('plain') ? '&plain' : '');   // the same place again, after a change of language
const KT = window.KText;

// The two logos, half a second in, two seconds, half a second out, then the title comes out of white over a second (states 3 to 10 of FUN_0002e8d8, fade kind 0 is white). A tap goes on to the next picture, as in the original
// The languages, in a list under the button on the title. A tap beside it, Escape, or B closes it. After a choice the title comes back without the logos
function langMenu() {
  const b = $('tLang'), box = $('tLangs'), open = on => { box.hidden = !on; b.setAttribute('aria-expanded', on); if (window.KPad) KPad.focus(on ? box.querySelector('.on') : null); }; b.textContent = KT.LANGS.find(x => x[0] === KT.lang)[1] + ' \u25BE';
  for (const [id, name] of KT.LANGS) { const q = node('button', id === KT.lang ? 'on' : '', name); q.lang = id; q.setAttribute('role', 'option'); q.setAttribute('aria-selected', id === KT.lang); q.onclick = e => { e.stopPropagation(); KSnd.se('KD_SE_common_00'); open(false); if (id === KT.lang) return; try { localStorage.setItem('kl_lang', id); sessionStorage.setItem('kam_title', '1'); } catch (x) { } setTimeout(() => location.reload(), 120); }; box.append(q); }
  b.onclick = e => { e.stopPropagation(); KSnd.se('KD_SE_common_00'); open(box.hidden); }; langMenu.close = () => { if (box.hidden) return false; open(false); return true; };
  $('sTitle').addEventListener('click', e => { if (!box.hidden && !box.contains(e.target) && e.target !== b) { e.stopPropagation(); open(false); } }, true);
}
const backToTitle = () => { try { const t = sessionStorage.getItem('kam_title'); sessionStorage.removeItem('kam_title'); return !!t; } catch (e) { return false; } };
let titleArt = null;   // the Japanese logo, which is put in later
function logo() {
  show('sLogo'); const ready = Promise.race([Promise.resolve(titleArt).then(() => window.KData && KData.pics($('sTitle'))), new Promise(r => setTimeout(r, 6000))]).catch(() => { });   // the title's pictures, loaded behind the logos
  if (KSnd.preBgm) KSnd.preBgm(['KD_BGM_00', 'KD_BGM_01', 'KD_BGM_02']); const g = [$('lg1'), $('lg2')], IN = 0.5, HOLD = 2; let i = 0, t0 = performance.now(), on = true;
  const next = () => { g[i].style.opacity = 0; i++; t0 = performance.now(); if (i > 1) { on = false; $('sLogo').onclick = null; document.removeEventListener('keydown', next); const b = $('tBlk'); b.style.transition = 'none'; b.style.opacity = 1;
    ready.then(() => { if ($('sLogo').classList.contains('on')) title(); return new Promise(r => { const go = () => ($('sTitle').classList.contains('wait') ? requestAnimationFrame(go) : r()); go(); }); }).then(() => { void b.offsetWidth; b.style.transition = 'opacity 1s linear'; b.style.opacity = 0; }); } };   // the white page of the logos stays until the title is there, or a black picture came between them
  const tick = () => { if (!on) return; const t = (performance.now() - t0) / 1000; g[i].style.opacity = t < IN ? t / IN : t < IN + HOLD ? 1 : Math.max(0, 1 - (t - IN - HOLD) / IN); if (t > 2 * IN + HOLD) next(); requestAnimationFrame(tick); };
  $('sLogo').onclick = next; document.addEventListener('keydown', next); tick();
}
KSnd.quiet = () => !(window.KPad && KPad.state.connected);   // no button for the sound in the menus: every way on is a tap, a click, or a key
function title() { show('sTitle'); KSnd.bgm('KD_BGM_00'); $('sTitle').onclick = () => { KSnd.se('KD_SE_common_00'); packScreen(); }; }

// Pack picker: names are STAGEPACK_TYPE1, blurbs STAGEPACK_DETAIL.
function packScreen() {
  KSnd.bgm('KD_BGM_01'); show('sPack'); $('sTitle').onclick = null; KT.setPack(1); $('pkHdr').textContent = KT.group('STAGEPACK_SELECT')[0];
  const ty = KT.group('STAGEPACK_TYPE1'), box = $('pkBtns'); box.innerHTML = ''; hub = packScreen;
  const add = (name, text, ic, on, fn) => { const d = node('div', 'wpack'), b = node('button', 'btn'); b.append(node('i', 'ti ' + ic), node('span', '', name)); b.onclick = () => { KSnd.se('KD_SE_common_00'); fn(); }; d.append(b, node('p', '', text)); box.append(d); fitLine(d.lastChild); };
  for (let p = 1; p <= 3; p++) add(ty[p - 1], (KT.group('STAGEPACK_DETAIL')[p - 1] || '').replace(/\s*\n\s*/g, KT.lang === 'ja' ? '' : ' '), 'p' + p, p === pack, () => { pack = p; stageScreen(); });   // the original asks pack, then stage, then mode: the mode screen's setup turns (pack, stage slot) into the global stage index first (FUN_00038ea4 state 9)
  add(tr('Extra Stages'), tr('Roll with Pac-Man, Tekken, and Galaga!'), 'x1', false, extraScreen);
}

function modeScreen() {
  KSnd.bgm('KD_BGM_01'); show('sMode'); $('sTitle').onclick = null; KT.setPack(pack); $('mHdr').textContent = tr('Select Mode');
  const box = $('mBtns'); box.innerHTML = ''; $('mInfo').textContent = '';
  const list = MODES.concat(stageIdx === 0 && pack === 1 ? [{ id: 'trial', name: trialText()[0], info: -2 }] : []);   // the free version's stage 1 layout
  list.forEach(m => {
    const b = node('button', 'btn' + (m.off ? ' off' : '')); b.append(node('span', '', m.name));
    if (m.off) { const s = document.createElement('small'); s.textContent = KLang.tr('soon'); b.appendChild(s); }
    const info = () => { $('mInfo').textContent = m.info === -2 ? trialText()[1].replace('{0}', KT.group('STAGE_NAME')[0]) : m.info >= 0 ? KT.group('SELECT_MODEINFO')[m.info] : KT.group('SELECT_TAIL')[0]; };
    b.onmouseenter = info;
    b.onclick = () => { info(); if (m.off) return; KSnd.se('KD_SE_common_00'); mode = m.id; brief(stageIdx); };
    box.appendChild(b);
  });
  $('mBack').onclick = () => { KSnd.se('KD_SE_common_02'); stageScreen(); };
}

// Stage unlock order: stage k+1 of a pack opens when Story is cleared on stage k. Everything can be opened with the button on the stage screen or ?unlock=all
const readOpt = () => { try { return JSON.parse(localStorage.getItem('kam_opt') || '{}') || {}; } catch (e) { return {}; } };
// which records to show: those of the difficulty set now, or of the one picked on the Records screen
let recSet = null; const recOwn = () => recSet || (readOpt().classic ? 'classic' : 'amore'), recAll = () => { try { return JSON.parse(localStorage.getItem(recOwn() === 'classic' ? 'kam_rec_c' : 'kam_rec') || '{}') || {}; } catch (e) { return {}; } };
function stageOpen(i) {
  if (qs.get('unlock') === 'all' || readOpt().openAll) return true;
  try { const st = STAGES()[i - 1], r = (JSON.parse(localStorage.getItem('kam_rec') || '{}'))[st] || {}; return !!r.cleared; } catch (e) { return true; }
}
const stSay = t => { const n = $('stInfo'); n.textContent = ''; void n.offsetWidth; n.textContent = t; };   // the note over the stages, gone after 4 seconds
const score = p => { const r = recAll()[EXTRA[p - 1]] || {}; return r.score || 0; };
const extraOpen = p => { const c = albCol(); return !!(c.extra && c.extra[p - 1]) || /^(all|extra)$/.test(qs.get('unlock')) || !!readOpt().openAll; };
// the card of a pack's extra stage: the picture of its own screen (ExtEXMNU, 2, 3). Locked, it says how to open it, in the game's words
function extraCard(p, say) {
  KT.setPack(p); const open = extraOpen(p), d = node('div', 'wcard x' + p + (open ? '' : ' off')), b = node('button', 'xart'), name = KT.group('STAGE_NAME')[6] || 'Extra Stage ' + p; b.setAttribute('aria-label', name); b.append(node('i', 'xpic'));
  if (!open) { const k = node('div', 'xlock'), t = node('p', '', (KT.group('PACK_STAGE')[14] || '').replace(/\s*\n\s*/g, KT.lang === 'ja' ? '' : ' ').trim()); k.append(node('i', 'ic lock'), t); b.append(k); } else if (score(p)) b.append(node('div', 'best', tr('best') + ' ' + score(p)));
  b.onclick = () => { if (!open) { say(tr('Find the mini-game item in stage 2 of this pack, in Story mode.')); return; } KSnd.se('KD_SE_common_00'); pack = p; briefExtra(); };
  d.append(b, node('div', 'wname', name)); return d;
}
// the button that opens every stage, on the stage screen and on the one of the extra stages
function openButton(b, again) { b.lastChild.textContent = tr(readOpt().openAll ? 'Lock Stages and Extras' : 'Unlock Stages and Extras'); b.onclick = () => { KSnd.se('KD_SE_common_00'); OPT.openAll = !OPT.openAll; saveOpt(); again(); }; }
function extraScreen() {
  recSet = null; hub = extraScreen; KSnd.bgm('KD_BGM_01'); show('sExtra'); const i = $('xsInfo'), say = t => { i.textContent = ''; void i.offsetWidth; i.textContent = t; }; i.textContent = '';
  $('xsCards').replaceChildren(...[1, 2, 3].map(p => extraCard(p, say))); KT.setPack(pack); openButton($('xsOpen'), extraScreen); $('xsBack').onclick = () => { KSnd.se('KD_SE_common_02'); packScreen(); };
}
function stageScreen() {
  recSet = null; hub = stageScreen; KSnd.bgm('KD_BGM_01'); show('sStage'); KT.setPack(pack); $('stHdr').textContent = tr('Select Stage'); $('stInfo').textContent = '';
  const names = KT.group('STAGE_NAME'), box = $('stTiles'); box.innerHTML = '';
  STAGES().forEach((st, i) => {
    const locked = i > 0 && !stageOpen(i), d = node('div', 'wstage'), t = node('button', 'tile' + (locked ? ' off' : '')), k = 268 / 200;   // in each pack only stage 1 starts open; the next one opens when Story is cleared on the one before (from the original)
    t.setAttribute('aria-label', names[i] || st); t.style.backgroundImage = `url(ui/MODE/ModSTAG${pack}.png)`; t.style.setProperty('--x', (-(i % 2) * 202 - 1) * k + 'px'); t.style.setProperty('--y', (-[1, 135, 269][Math.floor(i / 2)] - 1) * k + 'px');   // thumbnails sit 2 across, 3 down in ModSTAG1 (packs 2 and 3 checked against the images, same layout)
    const r = recAll()[st] || {}; if (r.story) t.append(node('div', 'best', (r.cleared ? '\u2713 ' : '') + tr('best') + ' ' + Math.floor(r.story / 60) + ':' + String(Math.floor(r.story % 60)).padStart(2, '0')));
    if (locked) t.append(node('i', 'ic lock'));
    t.onclick = () => { if (locked) { stSay(tr('Clear Story mode on {0} to open this stage.', names[i - 1] || '')); return; } KSnd.se('KD_SE_common_00'); stageIdx = i; modeScreen(); };
    d.append(t, node('div', 'wname', names[i] || st)); box.append(d);
  });
  { const c = extraCard(pack, stSay); c.querySelector('button').id = 'stExtra'; box.append(c); }
  for (const e of box.querySelectorAll('.wname')) fitLine(e);
  openButton($('stOpen'), stageScreen);
  $('stBack').onclick = () => { KSnd.se('KD_SE_common_02'); packScreen(); }; $('stDemo').onclick = () => demo(stageScreen);
}

// Records: the clipboard art of SCORE.dat with the stage bests kept by game.js (kam_rec)
// Exact Size records: the original shows Not Good, Almost or Great (SCORE_SIZE strings 0 to 2) with the miss: Great = exact, Almost = inside the stage's tolerance, Not Good = outside it (0x414bc, the same split as the result texts SIZE_RES03, 01 and 02).
// Optional (kam_opt perfect): Far-off, Close and Perfect
function exLabel(r) {
  const o = (() => { try { return JSON.parse(localStorage.getItem('kam_opt') || '{}') || {}; } catch (e) { return {}; } })(), g = KT.group('SCORE_SIZE'), k = r.exactMm === 0 || r.exactPerfect ? 2 : r.exactTol !== undefined && r.exactMm <= r.exactTol ? 1 : 0;
  const txt = o.perfect || r.exactPerfect ? KLang.tr(['Far-off!', 'Close!', 'Perfect!'][k]) : (g[k] || '').replace(/[^!\uFF01]$/, '$&!'); return txt + ' ';
}
// The original's screen (FUN_00043a0c, FUN_00043b98, FUN_00043f18): pack, then stage, on the left; the clipboard shows the four modes of the chosen stage at once, names in black and results in red, a question mark where there is none. The extra stage has one line, the score
function recScreen(si) {
  show('sRec'); KT.setPack(pack); const names = KT.group('STAGE_NAME'), sc = KT.group('SCORE_CONT'), Q = KT.group('QUESTION')[0] || '\uFF1F', packs = si === 'pack';
  const rec = recAll(); { const b = $('rcSet'); b.style.display = packs ? 'none' : ''; b.textContent = KLang.tr(recOwn() === 'classic' ? 'Classic' : 'Amore') + ' \u25B8'; b.onclick = () => { KSnd.se('KD_SE_common_00'); recSet = recOwn() === 'classic' ? 'amore' : 'classic'; recScreen(si); }; }
  const box = $('rcLst'), out = $('rcRows'); box.innerHTML = out.innerHTML = ''; $('rcHdr').textContent = sc[0]; $('rcMode').textContent = ''; $('rcT').textContent = packs ? KT.group('STAGEPACK_SELECT')[0] : '';
  const add = (txt, y, on, fn) => { const b = document.createElement('div'); b.className = 'abbtn' + (on ? ' sel' : ''); b.style.left = '7px'; b.style.width = '172px'; b.style.top = y + 'px'; b.textContent = txt; b.onclick = () => { KSnd.se('KD_SE_common_00'); fn(); }; box.appendChild(b); };
  $('rcBack').onclick = () => { KSnd.se('KD_SE_common_02'); if (packs) hub(); else recScreen('pack'); };
  if (packs) { KT.group('STAGEPACK_TYPE1').slice(0, 3).forEach((n, p) => add(n, 110 + p * 48, false, () => { pack = p + 1; recScreen(); })); return; }
  for (let i = 0; i <= PLAYABLE; i++) add(names[i] || STAGES()[i] || 'Extra Stage', 54 + i * 36, i === si, () => recScreen(i));
  if (si === undefined) return;
  const extra = si >= PLAYABLE, r = rec[extra ? EXTRA[pack - 1] : STAGES()[si]] || {}, line = (txt, y, red) => { const d = document.createElement('div'); d.className = 'clip' + (red ? ' red' : ''); d.style.top = y + 'px'; d.textContent = txt; out.appendChild(d); };
  $('rcMode').textContent = names[si] || '';
  if (extra) { for (const [y, h] of [[158, 30], [222, 72]]) { const w = document.createElement('div'); w.className = 'rcwipe'; w.style.top = y + 'px'; w.style.height = h + 'px'; out.appendChild(w); } line(sc[5], 191); line(r.score ? r.score + ' pt' : Q, 207, true); return; }
  ['story', 'timeattack', 'exact', 'eternal'].forEach((m, k) => { line(sc[1 + k], 159 + 32 * k); line(m === 'story' ? (r.story ? KT.fmtTime(r.story) : Q) : m === 'exact' ? (r.exactMm !== undefined ? exLabel(r) + '\u00b1' + KT.fmtSize(r.exactPerfect ? 0 : r.exactMm / 10) : Q) : r[m] ? KT.fmtSize(r[m]) : Q, 175 + 32 * k, true); });
}

// Collection: the album book of ALBUM.dat. Items stuck on the ball when a story stage was cleared; the achievement and Extra stage counts come from the pickup rules in MonoHit.cppi.
// Layout from the reference video: a cover page with the stage, then 6 names a page on the left and the picture and text of the selected one on the right.
let albSt = null;   // the stage being shown: { si, st, items:[{name, label, model, desc, got, mm}], page, sel }
function albCol() { let col = { ach: {}, extra: [0, 0, 0], alb: {} }; try { col = Object.assign(col, JSON.parse(localStorage.getItem('kam_col') || '{}')); } catch (e) {} return col; }
function albScreen(step, arg) {
  show('sAlb'); KSnd.bgm('KD_BGM_05'); KT.setPack(pack); const al = KT.group('ALBUM'), col = albCol();
  $('abCover').style.display = ''; $('abItems').style.display = 'none'; $('abBg1').style.display = 'none';
  $('abHdr').textContent = al[1] || 'Collection'; $('abInfo').textContent = al[0] || '';
  const box = $('abLst'); box.innerHTML = ''; const add = (txt, y, fn) => { const b = document.createElement('div'); b.className = 'abbtn'; b.style.left = '34px'; b.style.width = '176px'; b.style.top = y + 'px'; b.textContent = txt; b.onclick = fn; box.appendChild(b); };
  if (step === 'stage') {
    const names = KT.group('STAGE_NAME'), n = STAGES().length;
    $('abLt').textContent = tr('Select Stage'); $('abLt').style.top = '14px'; $('abPill').textContent = KT.group('STAGEPACK_TYPE1')[pack - 1] || '';
    for (let i = 0; i <= PLAYABLE; i++) add(names[i] || STAGES()[i] || 'Extra Stage', 42 + i * 36, () => { KSnd.se('KD_SE_common_00'); albItems(i); });   // the seventh is the extra stage (video of the original's collection)
    $('abBack').onclick = () => { KSnd.se('KD_SE_common_02'); albScreen('pack'); };
  } else {
    const ty = KT.group('STAGEPACK_TYPE1'); $('abLt').textContent = KT.group('STAGEPACK_SELECT')[0]; $('abLt').style.top = '70px'; $('abPill').textContent = '';
    for (let p = 1; p <= 3; p++) add(ty[p - 1], 110 + (p - 1) * 48, () => { KSnd.se('KD_SE_common_00'); pack = p; albScreen('stage'); });
    $('abBack').onclick = () => { KSnd.se('KD_SE_common_02'); hub(); };
  }
}
async function albItems(si) {
  const st = si < PLAYABLE ? STAGES()[si] : EXTRA[pack - 1], col = albCol(), nav0 = ++nav;
  const [sj, nm, nmEn, inf] = await Promise.all([KData.json('data/' + st + '/stage.json?v=13'), KT.names(st), KData.jsonOr('data/' + st + '/names_en.json'), KT.info(st)]);
  if (nav !== nav0) return; const got = (col.alb || {})[st] || {}, seen = new Set(), items = [];
  for (const m of sj.mono) { if (seen.has(m.name) || (nmEn && !nmEn[m.name])) continue; seen.add(m.name);   // the last 5 (Pac-Man) and 6 (Galaga) entries have no name and are left out, as in the original (state 8 of FUN_00047ff0)
    const en = (nmEn || {})[m.name] || m.name; items.push({ name: m.name, label: (nm || {})[m.name] || en, model: m.model, desc: ((inf || {})[m.name] || '').replace(/\s+/g, ' '), got: !!(got[en] || got[(nm || {})[m.name]]) }); }
  albOpen({ si, st, items, page: 0, sel: 0 }, () => albScreen('stage'));
}
function albOpen(book, back) {
  albSt = book; show('sAlb'); KSnd.bgm('KD_BGM_05'); $('abTitle').textContent = book.title || '';
  $('abCover').style.display = 'none'; $('abItems').style.display = ''; $('abBg1').style.display = '';
  $('abRet').onclick = () => { KSnd.se('KD_SE_common_02'); back(); }; $('abPrev').onclick = () => { KSnd.se('KD_SE_common_00'); albPage(-1); }; $('abNext').onclick = () => { KSnd.se('KD_SE_common_00'); albPage(1); };
  const box = $('abBtns'); box.innerHTML = '';
  for (let i = 0; i < 6; i++) { const b = document.createElement('div'); b.className = 'abbtn'; b.style.left = '12px'; b.style.width = '214px'; b.style.top = (52 + i * 35.8) + 'px'; b.onclick = () => { KSnd.se('KD_SE_common_01'); albSt.sel = albSt.page * 6 + i; albDraw(); }; box.appendChild(b); }
  if (window.KThumb) KThumb.init($('abPic'));
  albDraw();
}
// Achievements: the original keeps this list in Game Center and has no page for it, so this one uses the Collection's book. All 43 in one list: the 13 objects of each pack and one for the pack, then one for everything. What the last ones ask for is not in the program: here it is every object
async function achScreen() {
  const nav0 = ++nav, was = pack, from = hub === stageScreen ? (was - 1) * 14 : 0, ST = (p, i) => 'S' + String(p * 7 + 1 + (i >> 1)).padStart(3, '0'), nm = {}, inf = {};
  await Promise.all([...new Set(KT.ACH.flatMap((L, p) => L.map((a, i) => ST(p, i))))].map(async st => { [nm[st], inf[st]] = await Promise.all([KT.names(st), KT.info(st)]); })); if (nav !== nav0) return;
  const ach = albCol().ach || {}, md = KT.group('SCORE_CONT'), have = p => KT.ACH[p].filter(a => ach[a[0]]).length, all = have(0) + have(1) + have(2), of = KT.ACH[0].length, items = [];
  const low = t => t.length > 4 && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t, whole = (t, w, n, k) => items.push({ ach: true, st: 'S001', name: 'TROPHY01_C', label: t, got: n === k, desc: '', todo: w, where: n + ' / ' + k });   // low: STRAWBERRY, as the Pac-Man stage writes it
  KT.ACH.forEach((L, p) => { KT.setPack(p + 1); const stn = KT.group('STAGE_NAME');
    L.forEach(([id, m], i) => { const st = ST(p, i), key = Object.keys(nm[st] || {}).find(k => k.startsWith(id)) || id, name = low((nm[st] || {})[key] || id); items.push({ ach: true, st, name: key, label: name, got: !!ach[id], desc: ((inf[st] || {})[key] || '').replace(/\s+/g, ' ') || '', todo: KLang.tr('Roll up a {0}', [name]).replace(/^(Roll up a)(?= [AEIO])/, '$1n'), where: stn[i >> 1] + (m ? '\n' + md[1 + 'STJE'.indexOf(m)] : '') }); });
    whole(KLang.tr('Exquisite Collection {0}', [p + 1]), KLang.tr('Complete the "{0}" Exquisite Collection', [KT.group('STAGEPACK_TYPE1')[p] || '']), have(p), of); });
  KT.setPack(was); whole(KLang.tr('All Exquisite Collections'), KLang.tr('Complete all Exquisite Collections'), all, of * 3);
  albOpen({ si: 0, st: 'S001', items, page: Math.floor(from / 6), sel: from, title: KLang.tr('Achievements') + '  ' + items.filter(i => i.got).length + ' / ' + items.length }, () => hub());   // from the stages of a pack: at the first one of that pack
}
function albPage(d) { const n = Math.max(1, Math.ceil(albSt.items.length / 6)); albSt.page = Math.min(n - 1, Math.max(0, albSt.page + d)); albSt.sel = albSt.page * 6; albDraw(); }
let albTok = 0; const albMmC = {}, albInfC = {};
const albInfo = st => albInfC[st] || (albInfC[st] = KData.json('data/' + st + '/play.json?v=40').then(p => p.info, () => { delete albInfC[st]; return {}; }));   // animated items (the Cell Phone, people, animals) name an animation set in stage.json, not a model: play.json has the model to draw
// the size to roll up each item, from the item's volume with the formula the pickup test uses (sim.js engineCatchMm), per object name
async function albMm(st) {
  if (albMmC[st]) return albMmC[st];
  const info = await albInfo(st);
  const o = {}; for (const key in info) { const q = info[key]; o[key] = Math.floor(2000 * Math.cbrt(3 * q.boxvol * q.vol_ratio / 0.1 / (4 * Math.PI))); }
  return albMmC[st] = o;
}
// the object turns, 3 degrees a frame at 30 frames as in the original's video, and goes on turning when another one is chosen
let albPic = null, albRun = false;
function albTurn() {
  if (albRun) return; albRun = true; let busy = false;
  const step = async now => { const cv = $('abPic'); if (!cv || !cv.offsetParent) { albRun = false; return; } requestAnimationFrame(step); if (busy || !albPic) return; busy = true; try { await KThumb.draw(albPic.st, albPic.model, -now / 1000 * Math.PI / 2, albPic.dark); } catch (e) {} busy = false; }; requestAnimationFrame(step);
}
async function albDraw() {
  const A = albSt, n = Math.max(1, Math.ceil(A.items.length / 6)), rows = $('abBtns').children;
  for (let i = 0; i < 6; i++) { const it = A.items[A.page * 6 + i], b = rows[i]; b.style.display = it ? '' : 'none'; if (!it) continue; b.textContent = it.ach ? (it.got ? '\u2605 ' : '') + it.label : it.got ? it.label : (KT.group('QUESTION')[0] || '\uFF1F'); b.classList.toggle('sel', A.page * 6 + i === A.sel); b.classList.toggle('no', !it.got); }
  $('abPg').textContent = (A.page + 1) + ' / ' + n; $('abPrev').classList.toggle('off', A.page === 0); $('abNext').classList.toggle('off', A.page >= n - 1);
  const it = A.items[A.sel], tok = ++albTok; const none = readOpt().classic ? '' : KLang.tr('Not rolled yet'), st = it && it.st || A.st, txt = !it ? '' : it.ach ? (it.got && it.desc ? it.desc + '\n' : it.todo) + '\n' + it.where : it.got ? it.desc : none; $('abDesc').textContent = txt;   // the original (Classic) shows nothing for a missing one
  if (it && readOpt().sizeroll && st !== 'S007' && it.name !== 'TROPHY01_C') albMm(st).then(mm => { const m = mm[it.name]; if (m !== undefined && tok === albTok) $('abDesc').textContent = (txt ? txt + '\n' : '') + '\u2265 ' + KT.fmtSize(m / 10); });   // optional: the size to roll it up
  const cv = $('abPic'); albPic = null; if (window.KThumb && cv) { if (it && (it.got || none || it.ach)) { const dk = !it.got, yw = -performance.now() / 1000 * Math.PI / 2, show = model => { if (tok === albTok) { albPic = { st, model, dark: dk }; albTurn(); } }; if (it.ach) { const g = cv.getContext('webgl'); if (g) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } } try { if (it.model && await KThumb.draw(st, it.model, yw, dk)) show(it.model); else { const q = (await albInfo(st))[it.name], m = q && (q.anim && q.anim.frames ? q.anim.frames[0] : q.model); if (q && tok === albTok && await KThumb.draw(st, m, yw, dk)) show(m); } } catch (e) {} } else { const g = cv.getContext('webgl'); if (g) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } } }
}

// Opening story: played from the original's script tables by intro.js (data/intro.json). The strings are STORY_DEMO1 to 3 (16, 18 and 16 strings: the last two or so are the lines shown during the ending scroll)
let intro = null;
function demo(next) {
  show('sDemo'); KT.setPack(pack);
  const texts = KT.groupN('STORY_DEMO', [0, 16, 18, 16][pack]).map(s => KT.clean(s));
  let over = false; const go = () => { over = true; if (intro) { intro.stop(); intro = null; } try { localStorage.setItem(demoKey(), '1'); } catch (e) {} next(); };
  intro = null; KIntro.play({ pack, canvas: $('dCv'), texts, done: go }).then(p => { if (over) p.stop(); else intro = p; });
  $('dSkip').onclick = () => { if (intro) intro.skip(); else go(); };
}
const demoKey = () => pack === 1 ? 'kam_demo' : 'kam_demo' + pack;   // each pack's story plays once before its first Story stage
const demoSeen = () => { try { return !!localStorage.getItem(demoKey()); } catch (e) { return true; } };

// the King's lines for a stage and mode. [GOAL] is the stage's target (TARGET_ID), [TIME] the mode's time limit from the stage's MIS file
async function brief(i) {
  if (mode === 'story' && i === 0 && !demoSeen() && !qs.get('nodemo')) { demo(() => brief(0)); return; }
  const st = STAGES()[i], nav0 = nav; KT.setPack(pack); plays = plays || {};
  if (!plays[st]) { const t = KLoad.begin('Loading stage data', { expect: 1, now: true }); try { plays[st] = JSON.parse(new TextDecoder().decode(await KLoad.fetchBuf(`data/${st}/play.json?v=40`, (d, n) => t.set(d / n)))); } finally { t.end(); } }
  if (nav !== nav0) return; const p = plays[st];
  const goal = KT.group('TARGET_ID')[i] || '', tl = p.mis.time_limit_n || [], v = { goal };
  let pages;
  if (mode === 'story') { v.time = KT.fmtTime(tl[2] || 300); pages = KT.pages([[KT.group('STORY_INFO')[i]], 'STORY_INFO_COM'], v); }
  else if (mode === 'timeattack' || mode === 'trial') { v.time = KT.fmtTime((mode === 'trial' ? tl[1] : tl[3]) || 240); const ti = KT.group('TIME_INFO'), tc = KT.group('TIME_INFO_COM'); pages = KT.pages([[ti[i * 2], ti[i * 2 + 1]], tc], v); }
  else if (mode === 'exact') { v.size = KT.fmtSize(p.mis.exact_mm / 10); pages = KT.pages([[KT.group('SIZE_INFO')[i]], 'SIZE_INFO_COM'], v); }
  else { const ei = KT.group('ETER_INFO'); pages = KT.pages([[ei[i * 2]], 'ETER_INFO_COM', [ei[i * 2 + 1]]], v); }   // the original's own tables of what follows what: 0x88080 story, 0x880e2 time, 0x88144 size, 0x881a6 eternal
  KSnd.bgm('KD_BGM_02'); show('sKing');   // the King's stage intro plays BGM2 Fugue #7777
  const go = () => { if (dlg) dlg.stop(); location.href = `game.html?stage=${st}&mode=${mode}&king=1`; };   // king=1: the King speaks inside the stage before and after the run
  dlg = KT.dialog($('kDlg'), pages, go); $('kSkip').onclick = go; $('sKing').onclick = e => { if (dlg && e.target !== $('kSkip') && !$('kDlg').contains(e.target)) dlg.next(); };   // a tap anywhere goes on, like the original (FUN_00030600)
}

// Extra stages: the mini-game guide text (EXTRA_GUIDE1 to 3) is the briefing, then START
async function briefExtra() {
  const st = EXTRA[pack - 1]; KT.setPack(pack);
  // The original shows a picture screen (art ExtEXMNU / EXMN2 / EXMN3 with the guide text in its box and a START button), not the King (reference videos)
  const art = ['ExtEXMNU', 'ExtEXMN2', 'ExtEXMN3'][pack - 1];
  $('xbArt').style.backgroundImage = `url(ui/EXTRA/${art}.png)`;
  $('xbTxt').textContent = (KT.group('EXTRA_GUIDE')[0] || '').replace(/\u3000/g, ' ').replace(/\n \n/g, '\n\n');
  $('xbGo').textContent = (KT.group('EXTRA_BTN')[0] || 'START').replace(/\n/g, ' ');
  // the title of the game above the other game's logo, where the original has its own (at 47, 23 in the video of the Pac-Man stage). Put together like the title screen, so nothing new is drawn
  { const L = $('xbLogo'), ja = KT.lang === 'ja', from = ja ? [$('tLogoJ') || $('tLogoJa'), $('tEnc')] : [$('tLogo')]; L.replaceChildren(...from.map(e => { const c = e.cloneNode(true); c.removeAttribute('id'); if (e.id === 'tLogoJa') c.style.display = 'block'; return c; })); L.style.transform = ja ? 'translate(72px, 15px) scale(.35)' : 'translate(50px, 26px) scale(.346)'; }
  show('sXB'); KSnd.stopBgm();   // silent until the stage starts, as in all recordings of the original
  $('xbGo').onclick = () => { KSnd.se('KD_SE_common_00'); location.href = `game.html?stage=${st}&mode=extra&king=1`; };
  $('xbBack').onclick = () => { KSnd.se('KD_SE_common_02'); hub(); };
}

(async function () {
  KLang.dom(document.body); document.documentElement.lang = KT.lang; KT.fit($('box')); const late = ms => new Promise(r => setTimeout(r, ms)), big = window.KUprez && !qs.has('plain') ? KUprez.use() : null;
  await Promise.all([KT.load(), Promise.race([Promise.all([big, KT.font()]).catch(() => {}), late(4000)])]); if (big) big.then(left => setTimeout(() => KUprez.make(left), 1500)).catch(() => {});
  if (KT.lang === 'ja') { $('tLogo').style.display = $('tLogoJa').style.display = 'none'; $('tEnc').style.display = 'block'; const put = (i, css) => { i.id = 'tLogoJ'; i.style.cssText = 'position:absolute;pointer-events:none;' + css; $('sTitle').insertBefore(i, $('tEnc')); };
    titleArt = KData.ready.then(() => KData.has('ui/LOGOJ/TITLE_L.png') ? KData.img1('ui/LOGOJ/TITLE_L.png').then(i => put(i, 'left:113px;top:0;width:256px;height:256px')) : KData.img1('art/nonny/TITLE_LJ.png').then(i => put(i, 'left:113px;top:-2px;width:408px;height:408px'))).catch(() => { $('tLogoJa').style.display = 'block'; }); }   // from the player's import; else the traced one; else plain text
  if (KT.lang === 'ko') { const L = $('tLogo').children; L[0].style.cssText = 'left:66px;top:4px;width:118px;height:92px;background-image:url(art/nonny/KO.png)'; L[1].style.left = '173px'; L[2].style.left = '254px'; }   // Nonny's Korean lettering
  langMenu();
  if (qs.get('screen')) KSnd.bgm('KD_BGM_00'); if (qs.get('screen') === 'pack') packScreen(); else if (qs.get('screen') === 'stage') stageScreen(); else if (qs.get('screen') === 'extra') extraScreen(); else if (qs.get('screen') === 'mode') modeScreen(); else if (qs.get('screen') === 'demo') demo(stageScreen); else if (backToTitle()) Promise.resolve(titleArt).then(title); else logo();
  { let p = null; try { p = sessionStorage.getItem('kam_optpage'); sessionStorage.removeItem('kam_optpage'); } catch (e) { } if (p && qs.get('screen')) { options(); PM.page(p); } }   // the language was changed in the options
})();

// gamepad (pad.js): D-pad or left stick moves between the buttons, A picks, B goes back
if (window.KPad) {
  KPad.navRoot(() => (paused ? $('pause') : !$('tLangs').hidden ? $('tLangs') : document.querySelector('.scr.on')));
  { const skip = () => { const r = document.querySelector('.scr.on'), b = r && r.querySelector('[id$="Skip"]'); if (b && b.offsetParent !== null) b.click(); }; KPad.on('start', skip); addEventListener('keydown', e => { if (!KKeys.cap && !e.repeat && KKeys.of(KKeys.norm(e.code)) === 'pause') skip(); }); }   // Skip: Start, or the key for pause
  for (const [b, id] of [['lb', 'abPrev'], ['rb', 'abNext']]) KPad.on(b, () => { const e = $(id); if (e.offsetParent !== null && !e.classList.contains('off')) e.click(); });   // pages of the Collection
  KPad.on('menuback', () => { if (langMenu.close && langMenu.close()) return; if (paused) { PM.leave(); return; } const r = document.querySelector('.scr.on'); const b = r && [...r.querySelectorAll('[id$="Back"], #abRet, .back')].find(e => e.offsetParent !== null); if (b) b.click(); });
}
