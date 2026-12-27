// Checks Lares' page: no errors; the side folds and comes back (kept across a new start); the top fold; About; Help; the narrow widths.
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nx_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 400))); c ? pass++ : fail++; };
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  // the door stands over the page at each start; these checks are of the page behind it (tests/check_door.js checks the door)
  const noDoor = async () => { await p.evaluate(() => { const d = document.getElementById('introDoor'); if (d) d.hidden = true; }); await sleep(300); };
  await p.goto(URL_); await sleep(2500); await noDoor();
  await p.screenshot({ path: OUT + 'day.png' });
  const box = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), d: c.display }; }, sel);
  ok((await box('.top')).h === 46, 'the top bar is 46 pixels tall', await box('.top'));
  const keys = await p.evaluate(() => [...document.querySelectorAll('#topTools > *')].map(k => ({ id: k.id, h: Math.round(k.getBoundingClientRect().height), vis: getComputedStyle(k).display !== 'none', text: k.innerText.trim() })));
  // the person key (from 0.8) stands in the cluster only while someone is in (tests/check_signin.js checks it then)
  const shown = keys.filter(k => k.id !== 'sgKey'), person = keys.find(k => k.id === 'sgKey');
  // from 0.17 the Author Studio's own key stands in the cluster too, just before Display (tests/check_author_studio.js checks it)
  const ids = shown.map(k => k.id), au = ids.indexOf('lrAuKey');
  ok(shown.length === 9 && shown.every(k => k.vis) && !!person && !person.vis && au >= 0 && ids[au + 1] === 'dispKey', 'nine keys in the cluster, the Author Studio\'s beside Display, all shown; the person key waits for someone to be in', keys.map(k => k.id + ':' + k.text));
  ok(shown.filter(k => k.id !== 'topChevron').every(k => k.h === 21), 'every key is 21 pixels tall', shown.map(k => k.h));
  // the side folds
  const side0 = await box('#side'), main0 = await box('#main');
  await p.click('#navChevron'); await sleep(500);
  const side1 = await box('#side'), main1 = await box('#main'), h1 = await box('#navHandle');
  ok(side1.d === 'none', 'the side bar goes when its key is pressed');
  ok(h1 && h1.d !== 'none' && h1.x === 12 && h1.y === 54, 'its key waits at the left under the top bar', h1);
  ok(main1.w > main0.w + 150, 'the page takes the room the side leaves', { before: main0.w, after: main1.w });
  await p.screenshot({ path: OUT + 'folded.png' });
  const focusOk = await p.evaluate(() => document.activeElement && document.activeElement.id);
  ok(focusOk === 'navHandle', 'the focus moves to the key that brings it back', focusOk);
  // kept across a new start
  await p.reload(); await sleep(2000); await noDoor();
  ok((await box('#side')).d === 'none', 'the fold is kept across a new start');
  await p.click('#navHandle'); await sleep(600);
  ok((await box('#side')).d !== 'none' && (await box('#navHandle')).d === 'none', 'the handle brings the side back');
  // the top fold
  await p.click('#topChevron'); await sleep(400);
  const kf = await p.evaluate(() => [...document.querySelectorAll('#topTools > *')].filter(k => getComputedStyle(k).display !== 'none').map(k => k.id));
  ok(JSON.stringify(kf) === JSON.stringify(['topChevron', 'helpKey']), 'folded, the cluster keeps its fold key and Help', kf);
  ok((await p.textContent('#topChevron')) === '‹', 'the fold key turns to ‹');
  await p.screenshot({ path: OUT + 'topfold.png', clip: { x: 0, y: 0, width: 1440, height: 60 } });
  await p.click('#topChevron'); await sleep(300);
  // readings open their rooms
  await p.click('#tunnelKey'); await sleep(500);
  ok(await p.evaluate(() => window.__nx.st.room === 'away' && !document.getElementById('room').hidden), 'Tunnel opens Away');
  await p.click('#lastKey'); await sleep(400);
  ok(await p.evaluate(() => window.__nx.st.room === 'backups'), 'Last copy opens Backups');
  await p.click('#homeKey'); await sleep(400);
  ok(await p.evaluate(() => window.__nx.st.room === 'devices'), 'At home opens Devices');
  await p.keyboard.press('F1'); await sleep(400);
  ok(await p.evaluate(() => window.__nx.st.room === 'guide'), 'F1 opens the Guide');
  await p.evaluate(() => window.__nx.room('home')); await sleep(600);
  // About
  await p.click('#aboutKey'); await sleep(500);
  const ab = await p.evaluate(() => ({ open: !document.getElementById('about').hidden, ver: document.getElementById('abVer').textContent, page: document.querySelector('meta[name="version"]').content, where: document.getElementById('abWhere').textContent, focus: document.activeElement.id }));
  ok(ab.open && ab.ver && ab.ver === ab.page && ab.focus === 'abClose', 'About opens with the page\'s version, its Close key in hand', ab);
  await p.screenshot({ path: OUT + 'about.png' });
  await p.keyboard.press('Escape'); await sleep(300);
  ok(await p.evaluate(() => document.getElementById('about').hidden && document.activeElement.id === 'aboutKey'), 'Escape closes About and gives the focus back');
  // night
  await p.evaluate(() => { window.__nx.st.mode = 'night'; window.__nx.apply(); }); await sleep(700);
  await p.screenshot({ path: OUT + 'night.png' });
  await p.evaluate(() => { window.__nx.st.mode = 'day'; window.__nx.apply(); }); await sleep(300);
  // narrow widths
  for (const w of [1000, 860, 760, 560, 430, 390]) {
    await p.setViewportSize({ width: w, height: 860 }); await sleep(500);
    const over = await p.evaluate(() => { const t = document.querySelector('.top'); return { sw: t.scrollWidth, cw: t.clientWidth, doc: document.documentElement.scrollWidth, vw: innerWidth }; });
    ok(over.sw <= over.cw + 1 && over.doc <= over.vw + 1, 'at ' + w + ' pixels the bar fits and nothing spills sideways', over);
    await p.screenshot({ path: OUT + 'w' + w + '.png', clip: { x: 0, y: 0, width: w, height: 200 } });
  }
  // narrow fold
  await p.setViewportSize({ width: 760, height: 860 }); await sleep(400);
  await p.click('#navChevron'); await sleep(500);
  const hn = await box('#navHandle'), mn = await box('#main');
  ok(hn.d !== 'none' && Math.abs(hn.x + hn.w / 2 - 380) < 3, 'narrow: the folded line\'s key waits centred', hn);
  await p.screenshot({ path: OUT + 'w760folded.png', clip: { x: 0, y: 0, width: 760, height: 200 } });
  await p.click('#navHandle'); await sleep(400);
  ok((await box('#side')).d !== 'none', 'narrow: it comes back');
  ok(!errs.length, 'no errors on the page', errs.slice(0, 5));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
