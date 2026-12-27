// Checks Lares' Guide page and its guided tour (from 0.9). No one in: the door's two keys (Take the tour, Read the Guide); the Guide at
// its start; its head, its counts and its keys; the open golden book (its contents, the chapter to take next, its gold plaque, its lean
// toward the pointer); the tour, chapter by chapter, and What is new; the parts under their divider tabs, with Show me and the keys that
// open each room; Help and F1 (the part of the room in hand); Show me, and End the tour (everything put back); Home's step Copy, which the
// tour presses; the tour from the Guide
// (the arrows, the cards between chapters, what it presses, Chapters, Escape, Back, a card moved by hand, Home's choices and both folds
// put back); Carry on; the end and its first steps (Choose your look; Make Lares yours, which opens the door at You); Motion: Still. Then
// an invented household made through the sign-in: the owner's Who is in; a person at A little (a shorter tour; the parts beyond her level
// say so); a person at Some, by night; each one's place in the tour their own; a phone's width; no errors; nothing asked of anywhere else.
// Every person here is invented: Mira (the owner), Pip (A little, straight away) and Wren (Some, with a passkey of her own).
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nx_guide_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 500))); c ? pass++ : fail++; };
async function waitFor(p, fn, arg, ms = 20000) { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } }
// each sign-out and switch starts the page again: wait for the new page, not the one that was there
async function restarted(p, act, ms = 30000) { await p.evaluate(() => { window.__old = 1; }); await act();
  for (let t = 0; t < ms; t += 100) { try { if (await p.evaluate(() => !window.__old && !!window.__sg && window.__sg.ready)) return true; } catch (e) { } await sleep(100); } return false; }
const ready = p => waitFor(p, () => window.__sg && window.__sg.ready, null, 30000);
const doorGone = p => waitFor(p, () => document.getElementById('introDoor').hidden);
const card = (p, re) => waitFor(p, re => { const c = document.querySelector('#sgCard'); return !!c && new RegExp(re).test(c.textContent); }, re.source);
const said = (p, re) => waitFor(p, re => new RegExp(re).test(document.getElementById('toast').textContent), re.source, 6000);
async function star(p, name) { const i = await p.evaluate(n => [...document.querySelectorAll('#ndStars .star')].findIndex(b => b.querySelector('.plate b').textContent === n), name);
  await p.click(`#ndStars .star[data-i="${i}"]`); }
const words = p => p.$$eval('#sgCard .sg-words li', l => l.map(x => x.textContent.trim()));
// a first passkey, chosen twice, then the ten words and two of them asked back
async function choose(p, key) { await p.fill('#sgCard [name=p1]', key); await p.fill('#sgCard [name=p2]', key); await p.click('#sgCard button[type=submit]');
  await waitFor(p, () => document.querySelectorAll('#sgCard .sg-words li').length === 10); const w = await words(p); await p.click('#sgCard button[type=submit]');
  await waitFor(p, () => document.querySelector('#sgCard [name=w1]'));
  const ab = await p.evaluate(() => [...document.querySelectorAll('#sgCard .sg-f>span:first-child')].map(e => +e.textContent.replace(/\D/g, '')));
  await p.fill('#sgCard [name=w1]', w[ab[0] - 1]); await p.fill('#sgCard [name=w2]', w[ab[1] - 1]); await p.click('#sgCard button[type=submit]'); return doorGone(p); }
async function passkey(p, name, key) { await star(p, name); await waitFor(p, () => document.querySelector('#sgCard [name=p]')); await p.fill('#sgCard [name=p]', key);
  await p.click('#sgCard button[type=submit]'); return doorGone(p); }
async function menu(p, a) { await p.click('#sgKey'); await sleep(250); return restarted(p, () => p.click(`#sgMenu [data-sgm="${a}"]`)); }
const txt = (p, sel) => p.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
const all = (p, sel) => p.$$eval(sel, l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
const shot = (p, n) => p.screenshot({ path: OUT + n + '.png' });
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const S = p => p.evaluate(() => window.__nx.st);
const toGuide = async p => { await p.evaluate(() => window.__nx.room('guide')); await waitFor(p, () => window.__nx.st.room === 'guide' && !!document.getElementById('gdBook')); await sleep(300); };
// the tour as it stands: its stop, its card and its ring, and how much of the ring the card covers
const tour = p => p.evaluate(() => { const T = window.__sg.tour.state(), c = document.getElementById('gtCard'), R = document.getElementById('gtRing');
  if (!c) return { on: false };
  const cr = c.getBoundingClientRect(), rr = !R || R.hidden ? null : R.getBoundingClientRect();
  const ov = rr && !c.hidden ? Math.max(0, Math.min(cr.right, rr.right) - Math.max(cr.left, rr.left)) * Math.max(0, Math.min(cr.bottom, rr.bottom) - Math.max(cr.top, rr.top)) : 0;
  return { on: T.on, mode: T.mode, key: T.cur && T.cur.k, stops: T.flat.length, room: window.__nx.st.room, eb: (c.querySelector('.eyebrow') || {}).textContent, title: (c.querySelector('.gt-title') || {}).textContent,
    body: (c.querySelector('.gt-body') || {}).textContent, n: (c.querySelector('.gt-n') || {}).textContent, hidden: c.hidden,
    ring: rr ? [Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), Math.round(rr.height)] : null,
    card: [Math.round(cr.left), Math.round(cr.top), Math.round(cr.width), Math.round(cr.height)], ov: Math.round(ov), vw: innerWidth, vh: innerHeight }; });
// does the ring go round the part its stop names?
const ringed = (p, sel) => p.evaluate(sel => { const R = document.getElementById('gtRing'), e = document.querySelector(sel); if (!R || R.hidden || !e) return false;
  const a = R.getBoundingClientRect(), b = e.getBoundingClientRect(); return a.left <= Math.max(2, b.left) + 1 && a.top <= Math.max(2, b.top) + 1 && a.right >= Math.min(innerWidth - 2, b.right) - 1 && a.bottom >= b.bottom - 1; }, sel);
// the ring glides to its part (about a third of a second): wait for it to arrive
const ringedSoon = (p, sel, ms = 3000) => waitFor(p, sel => { const R = document.getElementById('gtRing'), e = document.querySelector(sel); if (!R || R.hidden || !e) return false;
  const a = R.getBoundingClientRect(), b = e.getBoundingClientRect(); return a.left <= Math.max(2, b.left) + 1 && a.top <= Math.max(2, b.top) + 1 && a.right >= Math.min(innerWidth - 2, b.right) - 1 && a.bottom >= b.bottom - 1; }, sel, ms);
const next = p => p.click('#gtCard [data-gt="next"]');
const settle = p => waitFor(p, () => { const c = document.getElementById('gtCard'); if (!c || c.hidden) return true; const r = c.getBoundingClientRect();
  return Math.abs(r.left - parseFloat(c.style.left || 0)) < 2 && Math.abs(r.top - parseFloat(c.style.top || 0)) < 2; }, null, 10000);
const tourSet = async p => { await settle(p); return tour(p); };
async function at(p, key, ms = 9000) { return waitFor(p, k => { const T = window.__sg.tour.state(); return T.on && T.mode === 'step' && T.cur && T.cur.k === k; }, key, ms); }
async function inter(p, ms = 6000) { return waitFor(p, () => { const T = window.__sg.tour.state(); return T.on && T.mode === 'inter'; }, null, ms); }
const ended = p => waitFor(p, () => !window.__sg.tour.state().on);
// the book sways a little as it waits (but in Still): a press in it is made where it stands, as a hand makes it
const inBook = (p, sel) => p.click(sel, { force: true });
// the page's place, once it has come to rest
const restY = async p => { let a = -1; for (let k = 0; k < 30; k++) { const b = await p.evaluate(() => Math.round(scrollY)); if (b === a) return b; a = b; await sleep(120); } return a; };
const guideKeys = p => all(p, '.gd-head .keys .key');
const counts = p => all(p, '.gd-head .counts .count');
// the book: its contents (numeral, name, seen L or not p, the next chapter marked *), and its right page
const contents = p => p.$$eval('#gdBook .gb-ch', l => l.map(b => b.querySelector('.gb-no').textContent + ' ' + b.querySelector('.gb-nm').textContent
  + ' ' + (b.querySelector('.jewel').classList.contains('lapis') ? 'L' : 'p') + (b.classList.contains('next') ? '*' : '')));
const right = p => p.evaluate(() => { const r = document.querySelector('#gdBook .gb-half.r'), k = r.querySelector('.gb-key'), q = s => (r.querySelector(s) || {}).textContent || '';
  return { eb: q('.gb-eb'), big: q('.gb-big'), ti: q('.gb-ti'), key: k.textContent, label: k.getAttribute('aria-label'), seen: q('.gb-seen') }; });
// the divider tabs: the one in front, its parts, and the part whose words are read
const tabs = p => p.evaluate(() => { const ts = [...document.querySelectorAll('#rv-guide [role="tab"]')], on = ts.find(t => t.getAttribute('aria-selected') === 'true'),
  pg = document.getElementById('gx-page'), sl = pg && pg.querySelector('.gx-slip');
  return { n: ts.length, on: on ? on.querySelector('span').textContent : '', parts: pg ? [...pg.querySelectorAll('.gx-it')].map(b => b.getAttribute('data-v')) : [],
    read: sl ? sl.id.replace('rv-ga-', '') : '', hi: !!sl && sl.classList.contains('rv-hi'), top: sl ? Math.round(sl.getBoundingClientRect().top) : null }; });
const part = async (p, id) => { const g = await p.evaluate(id => { const ts = ['door', 'top', 'side', 'home', 'sphere'], m = { 0: ts, 1: ['backups', 'files', 'storage', 'photos'],
  2: ['devices', 'people', 'away', 'services', 'models'], 3: ['alerts', 'record', 'security'], 4: ['guide', 'settings'], 5: ['display', 'sound'], 6: ['keys', 'example', 'data'] };
  for (const k in m) if (m[k].includes(id)) return k; return -1; }, id);
  await p.click(`#rv-guide [role="tab"][data-v="${g}"]`); await sleep(120); await p.click(`#gx-page .gx-it[data-v="${id}"]`); await sleep(150); };
// every part, by every tab: what it holds (Show me, its key, and the note of a level that does not reach it)
const everyPart = p => p.evaluate(async () => { const out = [];
  for (const t of [...document.querySelectorAll('#rv-guide [role="tab"]')]) { t.click(); await new Promise(r => setTimeout(r, 40));
    for (const v of [...document.querySelectorAll('#gx-page .gx-it')].map(e => e.getAttribute('data-v'))) {  // each press draws the sheet again: find each part afresh
      document.querySelector('#gx-page .gx-it[data-v="' + v + '"]').click(); await new Promise(r => setTimeout(r, 30));
      const sl = document.querySelector('#gx-page .gx-slip'), lv = sl.querySelector('.gd-lvl'), op = sl.querySelector('.gd-act [data-go],.gd-act [data-a="door"],.gd-act [data-a="display"]');
      out.push({ id: v, read: sl.id === 'rv-ga-' + v, show: !!sl.querySelector('[data-a="gdShow"]'), open: op ? op.textContent.trim() : '', lvl: lv ? lv.textContent.trim() : '' }); } }
  document.querySelector('#rv-guide [role="tab"][data-v="0"]').click(); await new Promise(r => setTimeout(r, 40)); return out; });

(async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [], asked = [], origin = new URL(URL_).origin;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('request', r => asked.push(r.url()));
  await p.goto(URL_); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await ready(p); await sleep(700);

  // 1. the door: Take the tour beside Read the Guide; Take the tour opens the door and begins; Read the Guide opens the Guide at its start
  const dk = await p.$$eval('#introDoor .nd-tour button', l => l.filter(e => e.offsetWidth).map(e => e.textContent));
  ok(dk.join() === 'Take the tour,Read the Guide', 'the door: Take the tour, beside Read the Guide', dk);
  await p.click('#introDoor [data-nd-tour] >> visible=true'); ok(await doorGone(p) && await at(p, 'welcome.hello'), 'Take the tour: the door opens, and the tour begins at Welcome');
  await p.click('#gtCard [data-gt="end"]'); ok(await ended(p), 'and it ends by its own key');
  ok(((await S(p)).tour || {}).last === 'welcome.hello', 'its place is kept: Welcome', (await S(p)).tour);
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await ready(p); await sleep(600);
  // the book's opening lasts 1.7 seconds: watch for it as it comes, as a slow machine may look after it has ended
  await p.evaluate(() => { window.__gbEnter = false; new MutationObserver(ms => { for (const m of ms) if (m.target.id === 'gdBook' && m.target.classList.contains('enter')) window.__gbEnter = true; })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
  await p.click('#introDoor [data-nd-guide] >> visible=true'); ok(await doorGone(p), 'Read the Guide: the door opens');
  ok(await waitFor(p, () => window.__nx.st.room === 'guide') && await said(p, /^The Guide: how each part works, in plain words\.$/), 'the Guide, at its start, and says so');
  ok(await p.evaluate(() => scrollY) === 0, 'at its top');

  // 2. the Guide page: its head, the book, the tour and What is new, the parts under their tabs
  ok(await txt(p, '#rvH') === 'Guide' && await txt(p, '.gd-head .eyebrow') === 'How each part works', 'its head: Guide, how each part works');
  ok((await counts(p)).join('|') === '9chapters in the tour|24parts in the Guide|0chapters seen', 'nine chapters, 24 parts, none seen yet', await counts(p));
  ok((await guideKeys(p)).join('|') === 'Take the tour', 'its key: Take the tour', await guideKeys(p));
  ok(await p.evaluate(() => window.__gbEnter || document.getElementById('gdBook').classList.contains('enter')), 'the book opens as the Guide is entered');
  const toc = await contents(p);
  ok(toc.join('|') === 'I Welcome p*|II Home p|III The top bar p|IV The side bar p|V Keep p|VI Join p|VII Watch p|VIII Make Lares yours p|IX Look and help p',
    'the book\'s left page: nine chapters, none seen, the first to take next', toc);
  let rp = await right(p);
  ok(rp.eb === 'Chapter one' && rp.big === 'I' && rp.ti === 'Welcome' && rp.key === 'Begin' && rp.label === 'Take the tour' && rp.seen === 'No chapter seen yet', 'its right page: chapter one, Welcome, the plaque Begin', rp);
  const rows = await all(p, '#rv-tour .gx-ch .gx-tx b'); ok(rows.length === 9 && rows[0] === 'Welcome' && rows[8] === 'Look and help', 'the tour, chapter by chapter: nine names to press', rows);
  const stops = await all(p, '#rv-tour .gx-ch small'); ok(/· 2 stops$/.test(stops[0]) && /· 4 stops$/.test(stops[1]) && /· 3 stops$/.test(stops[6]) && /· 1 stop$/.test(stops[7]), 'each with its stops', stops);
  const news = await all(p, '#rv-new .svc'); ok(news.length === 17 && /^Its own Author Studio/.test(news[0]) && /0\.17$/.test(news[0]) && /^The window kept at its size, and the knot whole on a Mac/.test(news[1]) && /0\.16$/.test(news[1]) && /^The device as part of the lock/.test(news[2]) && /0\.15$/.test(news[2]) && /^Hardware keys, for whoever wishes/.test(news[3]) && /0\.14$/.test(news[3]) && /^The recovery sheet/.test(news[4]) && /0\.13$/.test(news[4]) && /^The sign-in made stronger/.test(news[5]) && /0\.12$/.test(news[5]) && /^Nexus is now Lares/.test(news[6]) && /0\.11$/.test(news[6]) && /^The ten words checked one by one/.test(news[7]) && /0\.10$/.test(news[7]) && /0\.1$/.test(news[16]), 'What is new: 0.17, then 0.16 to 0.1', news.map(x => x.slice(0, 50)));
  let tb = await tabs(p); ok(tb.n === 7 && tb.on === 'Getting about' && tb.parts.join() === 'door,top,side,home,sphere' && tb.read === 'door', 'the parts: seven tabs, Getting about in front, The door read', tb);
  const ev = await everyPart(p);
  ok(ev.length === 24 && ev.every(x => x.read), 'every part, pressed under its tab, has its words read', ev.filter(x => !x.read).map(x => x.id));
  ok(ev.length === 24 && ev.filter(x => x.show).length === 22 && !ev.find(x => x.id === 'keys').show && !ev.find(x => x.id === 'data').show, 'Show me on each part the tour goes to: 22 of the 24', ev.filter(x => !x.show).map(x => x.id));
  const opk = ev.map(x => x.open).filter(Boolean);
  ok(opk.join('|') === 'Open the door|Open Home|Open Home|Open Backups|Open Files and sync|Open Storage|Open Photos|Open Devices|Open People|Open Away|Open Services|Open Models|Open Alerts|Open Record|Open Security|Open Settings|Open Display|Open Display', 'and a key that opens each room, the door and Display: 18', opk);
  ok(!ev.some(x => x.lvl), 'no one in: no part says it is beyond a level');
  await sleep(1400); await shot(p, '01_guide');
  await p.mouse.move(1000, 260); await sleep(400); await p.mouse.move(1150, 330); await sleep(600);
  const lean = await p.$eval('#gdBook .gb-tilt', e => [e.style.getPropertyValue('--gx'), e.style.getPropertyValue('--gy')]);
  ok(lean[0] && lean[0] !== '0deg' && lean[1] && lean[1] !== '0deg', 'the book leans toward the pointer', lean);
  await p.mouse.move(700, 880); await sleep(300);
  await part(p, 'storage'); tb = await tabs(p); ok(tb.on === 'Keep' && tb.read === 'storage', 'the tab Keep, and Storage read', tb);
  await p.click('#rv-ga-storage [data-go="storage"]'); ok(await waitFor(p, () => window.__nx.st.room === 'storage'), 'Open Storage: the room');

  // 3. Help and F1: the Guide, at the part of the room in hand
  await p.click('#helpKey');
  ok(await waitFor(p, () => window.__nx.st.room === 'guide') && await said(p, /^The Guide, at Storage: how it works, in plain words\.$/), 'Help in Storage: the Guide, at Storage');
  await sleep(900); tb = await tabs(p); ok(tb.on === 'Keep' && tb.read === 'storage' && tb.hi && tb.top >= 40 && tb.top < 700, 'its tab in front, its words risen, and in view', tb);
  await p.click('#nav button[data-room="alerts"]'); await waitFor(p, () => window.__nx.st.room === 'alerts'); await p.keyboard.press('F1');
  ok(await waitFor(p, () => window.__nx.st.room === 'guide') && await said(p, /^The Guide, at Alerts/), 'F1 in Alerts: the Guide, at Alerts');
  await sleep(900); tb = await tabs(p); ok(tb.on === 'Watch' && tb.read === 'alerts', 'the tab Watch in front, Alerts read', tb);

  // 4. Show me: the tour, from that part; End the tour puts everything back
  await part(p, 'storage');
  await p.$eval('#rv-ga-storage [data-a="gdShow"]', e => e.scrollIntoView({ block: 'center' })); await sleep(300); const y0 = await p.evaluate(() => scrollY);
  await p.click('#rv-ga-storage [data-a="gdShow"]');
  ok(await at(p, 'keep.storage'), 'Show me in Storage\'s words: the tour, at Storage');
  await sleep(2400); let t = await tourSet(p);
  ok(t.room === 'storage' && t.eb === 'Chapter 5 of 9 · Keep' && t.title === 'Storage: the drives' && t.n === '3 of 4', 'the card: chapter 5, Keep; Storage, 3 of 4', t);
  ok(await ringed(p, '#rv-drives') && t.ov === 0, 'the ring round the drives, the card beside it, covering none of it', t);
  ok(await said(p, /drive/i), 'and the drives shown working: the tour pressed their key');
  await p.click('#gtCard [data-gt="end"]');
  ok(await waitFor(p, () => !window.__sg.tour.state().on && window.__nx.st.room === 'guide'), 'End the tour: back in the Guide, where it began');
  ok(await said(p, /^The tour has ended, and everything it pressed is back as it was\. The Guide carries it on from here\.$/), 'and says so');
  const y1 = await restY(p); tb = await tabs(p);
  ok(Math.abs(y1 - y0) < 4 && y0 > 400 && tb.on === 'Keep' && tb.read === 'storage', 'at the same place, the same tab in front and the same part read', [y0, y1, tb.on, tb.read]);
  ok(await p.evaluate(() => document.getElementById('gtCard').hidden && document.getElementById('gtRing').hidden && !document.documentElement.classList.contains('gt-on')), 'the card and the ring are gone');
  rp = await right(p);
  ok((await guideKeys(p)).join('|') === 'Carry on the tour|Start from the beginning' && rp.key === 'Carry on' && rp.ti === 'Keep', 'the Guide offers to carry the tour on, at Keep', [await guideKeys(p), rp]);
  ok((await counts(p))[2] === '0chapters seen', 'one stop of Keep is not Keep seen', await counts(p));

  // 4b. Home's second step, Copy, which the tour presses (from 0.9): its walk through the devices goes back to the device in hand, and a device
  // pressed meanwhile ends it there
  await p.click('#nav button[data-room="home"]'); await sleep(500);
  await p.click('#devList [data-i="2"]'); await sleep(150); await p.click('#steps .step[data-i="1"]');
  const walked = []; for (let k = 0; k < 24; k++) { walked.push((await S(p)).sel); await sleep(100); }  // the device in hand, read every tenth of a second
  await sleep(1200); const back = (await S(p)).sel;
  ok(walked.some(v => v !== 2) && back === 2, 'Home: Copy walks through the devices, then goes back to the one in hand', [[...new Set(walked)].join(''), back]);
  await p.click('#steps .step[data-i="1"]'); await sleep(600); await p.click('#devList [data-i="4"]'); await sleep(3000);
  ok((await S(p)).sel === 4, 'a device pressed during the walk ends it, and stays in hand', (await S(p)).sel);

  // 5. the tour from the Guide: what the tour presses, and what it must put back
  await p.click('#nav button[data-room="home"]'); await sleep(500);
  await p.click('#devTabs button[data-t="comp"]'); await p.click('#devList [data-i="1"]'); await p.click('#navChevron'); await p.click('#topChevron'); await sleep(500);
  const st0 = await S(p); ok(st0.tab === 'comp' && st0.sel === 1 && st0.navCollapsed === true && st0.topCollapsed === true, 'Home: computers only, the Mac in hand, both bars folded', [st0.tab, st0.sel, st0.navCollapsed, st0.topCollapsed]);
  await p.keyboard.press('F1'); await waitFor(p, () => window.__nx.st.room === 'guide'); await sleep(500);
  await p.click('.gd-head [data-a="gdTour"]');
  ok(await at(p, 'welcome.hello'), 'Start from the beginning: Welcome');
  await sleep(700); t = await tourSet(p);
  ok(!t.ring && Math.abs(t.card[0] + t.card[2] / 2 - t.vw / 2) < 3 && Math.abs(t.card[1] + t.card[3] / 2 - t.vh / 2) < 3 && t.stops === 25, 'the welcome: the card in the middle, no ring; 25 stops in all', t);
  await shot(p, '02_welcome');
  await p.keyboard.press('ArrowRight'); ok(await at(p, 'welcome.example'), 'the right arrow goes on');
  await p.keyboard.press('ArrowLeft'); ok(await at(p, 'welcome.hello'), 'the left arrow goes back');
  await p.keyboard.press('ArrowRight'); await at(p, 'welcome.example'); await sleep(1500); ok(await said(p, /example/i), 'An example home: the mark pressed, and its note shown');
  await next(p); ok(await inter(p), 'between chapters: a card of its own');
  t = await tour(p); ok(t.title === 'That is Lares, and its example home.' && t.body === 'Next, chapter 2: Home. The sphere, the four steps and your devices.' && t.eb === 'Chapter 1 of 9 · done', 'what the chapter held, and what the next holds', t);
  ok((await txt(p, '#gtCard [data-gt="next"]')) === 'Go on', 'Go on');
  await next(p); ok(await at(p, 'home.words'), 'chapter 2: How the house is'); await next(p); ok(await at(p, 'home.sphere'), 'the sphere');
  await next(p); ok(await at(p, 'home.steps'), 'the four steps'); await sleep(2600); ok(await said(p, /./), 'a step pressed: its note');
  await next(p); ok(await at(p, 'home.devices'), 'your devices'); await sleep(400);
  ok((await S(p)).tab === 'all', 'the tour shows every device'); for (let i = 0; i < 40 && (await S(p)).sel !== 3; i++) await sleep(200); await sleep(1700); // the press comes when it comes; then it must stay
  ok((await S(p)).sel === 3, 'and presses one: the iPhone, which stays in hand (the walk of the step Copy ends with its stop)', (await S(p)).sel);
  t = await tourSet(p); ok(t.ov === 0 && await ringed(p, '#home .panels > section:first-child'), 'the ring round the list, the card off it', t);
  await next(p); ok(await inter(p), 'Home done'); await next(p); ok(await at(p, 'top.bar'), 'chapter 3: the top bar');
  ok(await ringedSoon(p, '#topTools') && (await S(p)).topCollapsed === false, 'its row unfolded, and ringed');
  // Chapters: the card's own menu; Escape closes it first
  await p.click('#gtCard [data-gt="menu"]'); await sleep(250);
  const mi = await p.$$eval('#gtMenu .gt-mi', l => l.map(e => (e.getAttribute('aria-current') ? '>' : '') + e.querySelector('.n').textContent + (e.querySelector('.jewel').classList.contains('lapis') ? 'L' : 'p')));
  ok(mi.join(' ') === '1L 2L >3p 4p 5p 6p 7p 8p 9p', 'Chapters: nine, this one marked; Welcome and Home seen', mi);
  const mr = await p.evaluate(() => { const m = document.getElementById('gtMenu').getBoundingClientRect(); return [m.left >= 0, m.right <= innerWidth, m.top >= 50, m.bottom <= innerHeight]; });
  ok(mr.every(Boolean), 'the menu stands inside the window', mr); await shot(p, '03_chapters');
  await p.keyboard.press('Escape'); await sleep(200);
  ok(await p.evaluate(() => { const m = document.getElementById('gtMenu'); return m.hidden && getComputedStyle(m).display === 'none' && window.__sg.tour.state().on; }), 'Escape closes the menu, out of sight, and the tour goes on');
  await p.click('#gtCard [data-gt="menu"]'); await sleep(250); await p.click('#gtMenu [data-gtc="5"]');
  ok(await at(p, 'join.devices') && (await S(p)).room === 'devices', 'chapter 6 chosen: Join, at Devices');
  await p.click('#gtCard [data-gt="back"]'); ok(await at(p, 'keep.photos') && (await S(p)).room === 'photos', 'Back: the last stop of Keep, Photos');
  // a card moved by hand keeps its place while it covers nothing the ring holds
  await sleep(1600); const eb = await p.$eval('#gtCard .gt-top .eyebrow', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const cb0 = (await tour(p)).card; const tx = 240 - cb0[0], ty = 470 - cb0[1];
  await p.mouse.move(eb[0], eb[1]); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(eb[0] + tx * k / 8, eb[1] + ty * k / 8); await p.mouse.up();
  const cb1 = (await tour(p)).card; ok(Math.abs(cb1[0] - 240) < 6 && Math.abs(cb1[1] - 470) < 6 && await p.$eval('#gtCard', e => e.classList.contains('moved')), 'the card goes where its top is dragged', cb1);
  await next(p); await inter(p); await next(p); await at(p, 'join.devices'); await sleep(1800); t = await tourSet(p);
  ok(t.ov === 0, 'a card moved by hand never covers the ring: it keeps its place, or steps aside', t);
  await sleep(600); ok(await said(p, /tone|sound/i), 'Find it: the device sounds a tone');
  await p.keyboard.press('Escape');
  ok(await ended(p), 'Escape ends the tour');
  const st1 = await S(p);
  ok(st1.room === 'guide' && st1.tab === 'comp' && st1.sel === 1 && st1.navCollapsed === true && st1.topCollapsed === true, 'all put back: the Guide, where it began; Home\'s computers only, the Mac in hand; both bars folded', [st1.room, st1.tab, st1.sel, st1.navCollapsed, st1.topCollapsed]);
  ok(await p.evaluate(() => document.body.classList.contains('nav-collapsed') && document.body.classList.contains('top-collapsed')), 'the bars are folded on the page too');
  ok(st1.tour && st1.tour.last === 'join.devices' && !st1.tour.done && st1.tour.stops['welcome.hello'] === 1 && st1.tour.stops['home.devices'] === 1, 'its place in the tour is kept: Join, Devices', st1.tour);
  await p.click('#navHandle'); await p.click('#topChevron'); await sleep(300);
  await p.click('#nav button[data-room="home"]'); await sleep(300); await p.click('#nav button[data-room="guide"]'); await sleep(700);
  ok((await counts(p))[2] === '2chapters seen' && (await contents(p)).map(x => x.split(' ').pop()).join('') === 'LLpppp*ppp', 'the Guide: two chapters seen, Join next', [await counts(p), await contents(p)]);
  ok(await p.$$eval('#rv-tour .gx-ch .jewel', l => l.slice(0, 3).map(j => j.classList.contains('lapis') ? 'L' : 'p').join('')) === 'LLp', 'its chapters below the book mark them too');
  rp = await right(p); ok(rp.eb === 'Chapter six' && rp.big === 'VI' && rp.ti === 'Join' && rp.key === 'Carry on' && rp.seen === '2 of 9 chapters seen', 'the right page: chapter six, Join, Carry on', rp);
  await shot(p, '04_guide_seen');

  // 6. Carry on, by the gold plaque; the last chapter; the end and its first steps
  await inBook(p, '#gdBook .gb-key'); ok(await waitFor(p, () => document.getElementById('gdBook').classList.contains('riffle')), 'the plaque pressed: the book turns its leaves');
  ok(await at(p, 'join.devices'), 'then the tour carries on where it was left');
  await p.click('#gtCard [data-gt="menu"]'); await sleep(250); await p.click('#gtMenu [data-gtc="8"]'); ok(await at(p, 'yours.display'), 'chapter 9: Display');
  await sleep(2300); t = await tourSet(p);
  ok(await p.evaluate(() => document.getElementById('menu').classList.contains('on')) && await ringed(p, '#menu') && t.ov === 0, 'Display opens, ringed; the card stands clear of it', t);
  await shot(p, '05_display');
  await next(p); ok(await at(p, 'yours.settings') && !(await p.evaluate(() => document.getElementById('menu').classList.contains('on'))), 'Settings: Display closed again');
  await next(p); ok(await at(p, 'yours.guide') && (await S(p)).room === 'guide', 'the Guide');
  await next(p); ok(await waitFor(p, () => window.__sg.tour.state().mode === 'end'), 'the end');
  await sleep(900); t = await tour(p);
  ok(t.room === 'home' && t.title === 'You know your way around' && Math.abs(t.card[0] + t.card[2] / 2 - t.vw / 2) < 3, 'You know your way around: on Home, in the middle', t);
  let tries = await all(p, '#gtCard .gt-tries .key'); ok(tries.join('|') === 'Make Lares yours|Choose your look|Read the Guide', 'three good first steps, with no one in', tries);
  await shot(p, '06_end');
  await p.click('#gtCard [data-gt="f-look"]');
  ok(await waitFor(p, () => !window.__sg.tour.state().on && document.getElementById('menu').classList.contains('on')), 'Choose your look: the tour ends, and Display opens');
  const st2 = await S(p); ok(st2.tour.done === true && st2.tour.last === null, 'the tour is kept as taken', st2.tour);
  await p.keyboard.press('Escape'); await sleep(300);
  await toGuide(p); rp = await right(p);
  ok((await guideKeys(p))[0] === 'Take the tour again' && rp.eb === 'The tour, taken' && rp.key === 'Again' && !(await contents(p)).some(x => x.endsWith('*')), 'the Guide: Take the tour again, and the book says the tour is taken', [await guideKeys(p), rp]);
  const seenNow = (await counts(p))[2]; ok(/^[0-9]+chapters seen$/.test(seenNow) && seenNow !== '9chapters seen', 'chapters skipped are not counted seen', seenNow);

  // 7. Motion: Still: the book stays still, a chapter pressed in it begins at once, and the ring jumps
  await p.click('#dispKey'); await sleep(300); await p.click('#mMotion button:has-text("Still")'); await p.keyboard.press('Escape'); await sleep(300);
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-motion')) === 'minimal', 'Motion: Still');
  await p.click('#nav button[data-room="home"]'); await sleep(200); await toGuide(p);
  ok(!(await p.evaluate(() => document.getElementById('gdBook').classList.contains('enter'))), 'the book is open, and still, as the Guide is entered');
  await p.click('#gdBook .gb-ch[data-i="2"]'); ok(await at(p, 'top.bar', 400) && !(await p.evaluate(() => document.getElementById('gdBook').classList.contains('riffle'))), 'a chapter pressed in the book: the tour, at once, with no leaves turned');
  await next(p); await at(p, 'top.knot'); await sleep(150);
  ok(await p.evaluate(() => { const R = document.getElementById('gtRing'); return !R.hidden && !R.classList.contains('glide') && getComputedStyle(R).animationName === 'none'; }), 'the ring jumps to its part, with no glide');
  await p.click('#gtCard [data-gt="end"]'); await ended(p);
  await p.click('#dispKey'); await sleep(300); await p.click('#mMotion button:has-text("Full")'); await p.keyboard.press('Escape'); await sleep(300);

  // 8. Make Lares yours, from the tour's end: the door opens at You; Mira makes Lares hers
  await toGuide(p); await p.click('.gd-head [data-a="gdTour"]'); await at(p, 'welcome.hello');
  await p.click('#gtCard [data-gt="menu"]'); await sleep(250); await p.click('#gtMenu [data-gtc="7"]'); ok(await at(p, 'you.first'), 'chapter 8, with no one in: Make Lares yours');
  ok(await ringedSoon(p, '#brand'), 'the ring round the knot');
  await next(p); await inter(p); await next(p); await at(p, 'yours.display'); await next(p); await at(p, 'yours.settings'); await next(p); await at(p, 'yours.guide'); await next(p);
  await waitFor(p, () => window.__sg.tour.state().mode === 'end'); await sleep(500);
  await p.click('#gtCard [data-gt="f-make"]');
  ok(await waitFor(p, () => !window.__sg.tour.state().on && !document.getElementById('introDoor').hidden) && await card(p, /Make Lares yours/), 'Make Lares yours: the tour ends, the door opens, and You\'s card asks for a name and a passkey');
  await p.fill('#sgCard [name=name]', 'Mira'); ok(await choose(p, 'cedar-violin-harbor-62') && (await p.evaluate(() => window.__sg.state().in)) === 'owner', 'Mira makes Lares hers: the owner');

  // 9. with someone in: chapter 8 is Who is in; the end offers two steps
  await toGuide(p); const mt = (await guideKeys(p))[0];
  ok(['Take the tour', 'Take the tour again'].includes(mt), 'Mira\'s Guide', mt);
  ok((await contents(p))[7].startsWith('VIII Who is in'), 'with someone in, chapter 8 is Who is in', (await contents(p))[7]);
  await inBook(p, '#gdBook .gb-ch[data-i="7"]'); ok(await at(p, 'you.in'), 'Who is in, pressed in the book');
  await sleep(2300); t = await tourSet(p);
  ok(await p.evaluate(() => document.getElementById('sgMenu').classList.contains('on')) && await ringed(p, '#sgMenu') && t.ov === 0, 'her name\'s menu opens, ringed, the card clear of it', t);
  ok(/^Your name, Mira, in the top bar\./.test(t.body), 'it names her', t.body);
  await shot(p, '07_mira_in');
  await next(p); ok(await inter(p) && !(await p.evaluate(() => document.getElementById('sgMenu').classList.contains('on'))), 'going on closes her menu');
  await next(p); await at(p, 'yours.display'); await next(p); await at(p, 'yours.settings'); await next(p); await at(p, 'yours.guide'); await next(p);
  await waitFor(p, () => window.__sg.tour.state().mode === 'end'); await sleep(500);
  tries = await all(p, '#gtCard .gt-tries .key'); ok(tries.join('|') === 'Choose your look|Read the Guide', 'the end, with someone in: two good first steps', tries);
  await p.click('#gtCard [data-gt="f-guide"]'); ok(await ended(p) && await waitFor(p, () => window.__nx.st.room === 'guide'), 'Read the Guide: the tour ends, and the Guide opens');
  ok((await guideKeys(p))[0] === 'Take the tour again', 'Mira\'s tour, taken');
  // her household: Pip at A little, straight away; Wren at Some, with a passkey of her own
  const five = {};
  const add = async (name, lvl, how) => { await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#room .rhead [data-a="sgAdd"]'); await waitFor(p, () => document.querySelector('#sgCard [name=name]'));
    await p.fill('#sgCard [name=name]', name); await p.click(`#sgCard [data-sg="lvl"][data-v="${lvl}"]`); if (how === 'none') await p.click('#sgCard [data-sg="pw"][data-v="none"]');
    await p.click('#sgCard button[type=submit]'); const done = await card(p, new RegExp(name + ' is on the door now')); five[name] = await words(p); await p.click('#sgCard button[type=submit]'); await doorGone(p); return done; };
  ok(await add('Pip', 'little', 'none') && await add('Wren', 'some', 'own'), 'Mira adds Pip (A little, straight away) and Wren (Some)');

  // 10. Pip, A little: a shorter tour, and the parts beyond her level say so
  ok(await menu(p, 'other'), 'Someone else: the door'); await star(p, 'Pip'); ok(await doorGone(p), 'Pip is in, straight away');
  await toGuide(p);
  const pc = await counts(p); ok(pc[0] === '8chapters in the tour' && pc[2] === '0chapters seen', 'Pip: eight chapters, no Watch, and none seen: her place is her own', pc);
  ok((await contents(p)).map(x => x.replace(/ [Lp]\*?$/, '')).join('|') === 'I Welcome|II Home|III The top bar|IV The side bar|V Keep|VI Join|VII Who is in|VIII Look and help', 'the book\'s contents at her level', await contents(p));
  const ps = await all(p, '#rv-tour .gx-ch small'); ok(/· 2 stops$/.test(ps[4]) && /· 1 stop$/.test(ps[5]), 'Keep, two stops; Join, one', ps);
  const pe = await everyPart(p);
  ok(pe.filter(x => x.lvl).map(x => x.id).join() === 'storage,photos,people,away,services,models,alerts,record,security', 'the parts beyond her level say so', pe.filter(x => x.lvl).map(x => x.id));
  const sto = pe.find(x => x.id === 'storage');
  ok(sto.lvl === 'Your level, A little, does not open this room. The owner gives each person their level.' && !sto.show && !sto.open, 'Storage: no Show me, no key, and why', sto);
  await part(p, 'side'); await p.click('#rv-ga-side [data-a="gdShow"]'); ok(await at(p, 'side.bar'), 'Show me, the side bar'); await sleep(400);
  ok((await tour(p)).body === 'The rooms your level, A little, reaches, in three groups: Keep, Join and Help. Press a room to open it.', 'the side bar, at her level', (await tour(p)).body);
  await sleep(1500); await shot(p, '08_pip_side');
  const af = []; for (let k = 0; k < 40; k++) { const s = await p.evaluate(() => { const T = window.__sg.tour.state(); return { on: T.on, mode: T.mode, k: T.cur && T.cur.k }; }); if (!s.on || s.mode === 'end') break; if (s.mode === 'step') af.push(s.k); await next(p); await sleep(260); }
  ok(af.join() === 'side.bar,keep.backups,keep.files,join.devices,you.in,yours.display,yours.settings,yours.guide', 'her tour from there: only her rooms', af);
  await p.click('#gtCard [data-gt="finish"]'); await ended(p); await sleep(400);

  // 11. Wren, Some, by night: Photos is hers; the Guide and the tour in her night look; her place in the tour her own
  ok(await menu(p, 'other'), 'Someone else: the door'); await star(p, 'Wren'); await card(p, /first-time words/i); await p.fill('#sgCard [name=fw]', five.Wren.join(' ')); await p.click('#sgCard button[type=submit]'); await waitFor(p, () => document.querySelector('#sgCard [name=p1]')); ok(await choose(p, 'olive-comet-river-35'), 'Wren chooses her passkey, and is in');
  await p.evaluate(() => { window.__nx.st.mode = 'night'; window.__nx.apply(); }); await sleep(500);
  await toGuide(p); await sleep(1200);
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-mode')) === 'night', 'the Guide in Wren\'s own look, by night');
  ok((await guideKeys(p))[0] === 'Take the tour' && (await counts(p)).join('|') === '8chapters in the tour|24parts in the Guide|0chapters seen', 'Wren: the tour afresh, her own', await counts(p));
  ok(/· 3 stops$/.test((await all(p, '#rv-tour .gx-ch small'))[4]), 'Keep: three stops, Photos hers');
  await shot(p, '09_wren_guide');
  await p.click('#rv-tour .gx-ch[data-i="4"]'); await at(p, 'keep.backups'); await next(p); await at(p, 'keep.files'); await next(p); await at(p, 'keep.photos');
  await sleep(2300); t = await tourSet(p); ok(t.ov === 0 && await ringed(p, '#rv-years'), 'Photos, ringed, by night', t); await shot(p, '10_wren_photos');
  await p.click('#gtCard [data-gt="end"]'); await ended(p);
  ok(await menu(p, 'other'), 'Someone else: the door'); ok(await passkey(p, 'Mira', 'cedar-violin-harbor-62'), 'Mira again');
  await toGuide(p); ok((await guideKeys(p))[0] === 'Take the tour again', 'Mira\'s own place: the tour taken', await guideKeys(p));
  ok(await menu(p, 'other'), 'Someone else: the door'); ok(await passkey(p, 'Wren', 'olive-comet-river-35'), 'Wren again');
  await toGuide(p); rp = await right(p);
  ok((await guideKeys(p))[0] === 'Carry on the tour' && rp.ti === 'Join' && rp.key === 'Carry on' && rp.seen === '1 of 8 chapters seen', 'Wren\'s own place: Keep taken to its end, so carry on at Join', [await guideKeys(p), rp]);

  // 12. a phone's width: the Guide inside the window; the tour's card at the foot or the top, never over the ring, nothing off the side
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(900);
  await toGuide(p); await p.evaluate(() => scrollTo(0, 0)); await sleep(600);
  ok(await sideways(p) <= 0, 'the Guide on a phone: nothing runs off the side', await sideways(p));
  const bk = await p.$eval('#gdBook', e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right), Math.round(r.width)]; });
  ok(bk[0] >= 8 && bk[1] >= 8, 'the book inside the window', bk);
  const tr = await p.$$eval('#rv-guide [role="tab"]', l => l.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right)]; }));
  ok(tr.every(x => x[0] >= 0 && x[1] >= 0), 'its tabs inside the window, on more than one row', tr);
  await shot(p, '11_phone_guide');
  await p.click('.gd-head [data-a="gdTour"]'); await at(p, 'welcome.hello'); const ph = []; const n0 = (await tour(p)).stops;
  for (let k = 0; k < 40; k++) { const s = await tour(p); if (!s.on || s.mode === 'end') break;
    if (s.mode === 'step') { await sleep(1700); const u = await tourSet(p); const band = u.vh - u.card[3] - 24 - 56, rh = u.ring ? Math.min(u.ring[1] + u.ring[3], u.vh) - Math.max(u.ring[1], 0) : 0;
      ph.push({ k: u.key, ov: u.ov, l: u.card[0], r: u.vw - u.card[0] - u.card[2], sw: await sideways(p), fits: rh <= band + 10, rt: u.ring ? u.ring[1] : null, ct: u.card[1], ring: u.ring });
      if (u.key === 'keep.backups') await shot(p, '12_phone_tour'); }
    await next(p); await sleep(300); }
  const bad = ph.filter(x => x.l < 4 || x.r < 4 || x.sw > 0 || (x.fits ? x.ov > 400 : !(x.rt !== null && x.rt <= 90 && x.ct >= x.rt + 120)));
  ok(ph.length === n0 && n0 === 17 && !bad.length, 'on a phone, every one of her 17 stops: the card inside the window; the part clear of it, or, if taller than the space, starting in view above it', bad.length ? bad : ph.length);
  await p.click('#gtCard [data-gt="finish"]').catch(() => { }); await ended(p);
  await p.setViewportSize({ width: 1440, height: 900 });

  // 13. no errors, and nothing asked of anywhere else
  ok(!errs.length, 'no errors on the page', errs.slice(0, 6));
  const away = asked.filter(u => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:'));
  ok(!away.length, 'nothing asked of anywhere else', away.slice(0, 6));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('STOPPED ' + (e && e.stack || e)); process.exit(2); });
