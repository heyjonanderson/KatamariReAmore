// The note over the stages (why the extra stage is locked) fits on the screen, upright and sideways, in every language. Server on 8123
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[430, 932], [390, 664], [820, 1106], [932, 430], [1280, 720]]) for (const l of ['en', 'fr', 'de', 'it', 'es', 'ja']) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await c.addInitScript(l => { window.KALONE = true; localStorage.setItem('kl_lang', l); }, l);
    await p.goto('http://localhost:8123/menu.html?screen=stage&pack=1'); await p.waitForFunction(() => window.KText && document.querySelector('.scr.on:not(.wait)')); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { stSay(KLang.tr('Find the mini-game item in stage 2 of this pack, in Story mode.')); const e = document.querySelector('#stInfo'), q = e.getBoundingClientRect(); return [q.left, innerWidth - q.right, e.scrollWidth - e.clientWidth, e.textContent].map(x => typeof x === 'number' ? Math.round(x) : x); });
    const k = r[0] >= 4 && r[1] >= 4 && Math.abs(r[0] - r[1]) < 3 && r[2] <= 0 && r[3].length > 5; if (!k) bad++; console.log(k ? 'ok  ' : 'FAIL', w + 'x' + h, l, k ? '' : JSON.stringify(r)); if (l === 'en' && w === 430 && process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/note.png' }); await c.close(); }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
