// Checks Lares' rooms (from 0.5): each of the fourteen opens, names itself in the window's title and opens at its top; every key in
// it answers (a notice, a change of what it shows, a move to its part, another room, the door, Display or About); nothing spills
// sideways at four widths, by day and by night; Home's keys lead to their rooms; Settings' choices are real and kept; Display stays
// open while its choices are pressed; a switch's name turns it (from 0.6); the Guide's parts under their divider tabs (from 0.9);
// the keyboard keeps its place; no errors. It uses the page's example home only (invented devices) and reads nothing of anyone's.
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nx_rooms_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 400))); c ? pass++ : fail++; };
const ROOMS = ['backups', 'files', 'storage', 'photos', 'devices', 'people', 'away', 'services', 'models', 'alerts', 'record', 'security', 'guide', 'settings'];
const NAMES = { backups: 'Backups', files: 'Files and sync', storage: 'Storage', photos: 'Photos', devices: 'Devices', people: 'People', away: 'Away', services: 'Services',
  models: 'Models', alerts: 'Alerts', record: 'Record', security: 'Security', guide: 'Guide', settings: 'Settings' };
(async () => {
  const b = await pw.chromium.launch(); const errs = [];
  // the widths (7) run beside the rest, two at a time, each in a browser context of its own
  const widths = Promise.all(['day', 'night'].map(async mode => { for (const w of [1440, 1000, 760, 390]) await spill(b, mode, w, errs); }));
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  // the door stands over the page at each start; these checks are of the page behind it (tests/check_door.js checks the door)
  const noDoor = async () => { await p.evaluate(() => { const d = document.getElementById('introDoor'); if (d) d.hidden = true; }); await sleep(300); };
  const fresh = async (o) => { await p.evaluate((o) => { localStorage.clear(); if (o) localStorage.setItem('nexus-preview-2', JSON.stringify(o)); }, o || null); await p.reload(); await sleep(1800); await noDoor(); };
  await p.goto(URL_); await sleep(2000); await fresh({ motion: 'still' });
  const go = (r) => p.evaluate((r) => window.__nx.room(r), r);
  const state = () => p.evaluate(() => ({ room: window.__nx.st.room, title: document.title, y: Math.round(scrollY), shown: !document.getElementById('room').hidden,
    h1: (document.querySelector('#rvH') || {}).textContent || '' }));

  // 1. each room opens, at its top, with its name in the window's title, its mark of the example (Guide and Settings are real), and a way home
  for (const r of ROOMS) {
    await p.evaluate(() => window.scrollTo(0, 600)); await go(r); await sleep(150);
    const s = await state();
    const has = await p.evaluate(() => ({ ex: !!document.querySelector('#room [data-a="ex"]'), back: !!document.querySelector('#room .rv-back [data-a="home"]'),
      panels: document.querySelectorAll('#room .panel').length }));
    ok(s.room === r && s.shown && s.h1 === NAMES[r] && s.title === NAMES[r] + ' · Lares' && s.y === 0, 'room ' + r + ' opens at its top, its name in the title', s);
    ok(has.back && has.panels >= 1 && (r === 'guide' || r === 'settings' ? !has.ex : has.ex), 'room ' + r + ': ' + has.panels + ' panels, a way home' + (r === 'guide' || r === 'settings' ? ', no mark (real)' : ', the mark Example home'), has);
  }
  await go('home'); await sleep(150);
  ok((await state()).title === 'Lares', 'Home: the title is the name alone');
  ok(await p.evaluate(() => { const t = document.getElementById('toast'); return t.getAttribute('role') === 'status' && t.getAttribute('aria-live') === 'polite'; }), 'the notice is read out (role status, polite)');

  // 2. every key in every room answers
  const sig = () => p.evaluate(() => {
    const t = document.getElementById('toast'), d = document.getElementById('introDoor'), m = document.getElementById('menu'), a = document.getElementById('about');
    let h = 0; const s = document.getElementById('room').innerHTML; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    const tour = !!(window.__sg && window.__sg.tour && window.__sg.tour.state().on);
    return { toast: t.classList.contains('on') ? t.textContent : '', room: window.__nx.st.room, y: Math.round(scrollY), html: h, door: !!d && !d.hidden, menu: m.classList.contains('on'), about: !a.hidden, tour };
  });
  const clean = () => p.evaluate(() => { const t = document.getElementById('toast'); t.classList.remove('on'); t.textContent = ''; document.getElementById('menu').classList.remove('on'); });
  let pressed = 0; const silent = [];
  for (const r of ROOMS) {
    await go(r); await sleep(120);
    const keys = await p.evaluate(() => [...document.querySelectorAll('#room [data-a],#room [data-go],#room [data-say]')].map(e => {
      const q = ['data-a', 'data-k', 'data-v', 'data-i', 'data-go'].filter(n => e.hasAttribute(n)).map(n => '[' + n + '="' + e.getAttribute(n).replace(/"/g, '\\"') + '"]').join('');
      return { sel: q || '[data-say="' + e.getAttribute('data-say').replace(/"/g, '\\"') + '"]', a: e.getAttribute('data-a') || '', go: e.getAttribute('data-go') || '', text: e.textContent.trim().slice(0, 30) }; }));
    let quiet = 0;
    for (const k of keys) {
      if (k.a === 'forget') continue;  // pressed twice it forgets every choice: checked by itself below
      await p.evaluate(() => window.scrollTo(0, 0)); await clean();
      const el = await p.$('#room ' + k.sel); if (!el) { continue; }
      await el.scrollIntoViewIfNeeded(); await clean(); const b0 = await sig();
      try { await el.click({ timeout: 5000 }); } catch (e) { quiet++; silent.push(r + ': ' + k.text + ' could not be pressed'); continue; }
      await sleep(k.a === 'display' ? 120 : 60); pressed++;
      const after = await sig();
      let answered = !!after.toast || after.room !== b0.room || after.html !== b0.html || Math.abs(after.y - b0.y) > 4 || after.door || after.menu || after.about || after.tour;
      if ((k.a === 'st' || k.a === 'pick') && !answered) answered = await p.evaluate((s) => { const e = document.querySelector('#room ' + s); return !!e && e.getAttribute('aria-pressed') === 'true'; }, k.sel);  // already the choice
      if (!answered) { quiet++; silent.push(r + ': ' + k.text + ' ' + k.sel); }
      if (after.tour) { await p.evaluate(() => window.__sg.tour.end(false, 'quiet')); await sleep(150); }  // a Show me, or the book's plaque, starts the tour (from 0.9)
      if (after.door) { await p.evaluate(() => window.__nx.door.close()); await sleep(200); await noDoor(); }
      if (after.about) { await p.click('#abClose'); await sleep(60); }
      if (after.room !== r) { await go(r); await sleep(80); }
    }
    ok(quiet === 0, 'room ' + r + ': all ' + keys.length + ' keys answer');
  }
  ok(silent.length === 0, pressed + ' keys pressed in the rooms; none silent', silent.slice(0, 8));
  await fresh({ motion: 'still' });

  // 3. the keys that keep a place: choosing changes what the room shows
  await go('files'); await sleep(100);
  const cnt = () => p.evaluate(() => document.querySelector('#rv-folder .big p').textContent);
  const c0 = await cnt(); await p.click('#room [data-a="fdev"][data-i="5"]'); await sleep(80); const c1 = await cnt();
  ok(/on 5 devices/.test(c0) && /on 6 devices/.test(c1), 'Files: a device pressed keeps the folder on it too', [c0, c1]);
  await go('record'); await sleep(80); await p.click('#room [data-a="pick"][data-k="rec"][data-v="refused"]'); await sleep(80);
  ok(await p.evaluate(() => document.querySelectorAll('#rv-log .log .svc').length) === 2, 'Record: Refused shows the two refused knocks');
  // the Guide (from 0.9): a divider tab for each group of the side bar; the tab pressed comes forward with its group's parts, and the
  // part pressed shows its words beside them; every part has its words; the arrows, Home and End move along the tabs
  await go('guide'); await sleep(80);
  const gx = () => p.evaluate(() => {
    const ts = [...document.querySelectorAll('#rv-guide [role="tab"]')], on = ts.filter(t => t.getAttribute('aria-selected') === 'true'), pg = document.getElementById('gx-page'),
      sl = pg && pg.querySelector('.gx-slip'), pr = pg ? [...pg.querySelectorAll('.gx-it[aria-pressed="true"]')] : [];
    return { tabs: ts.length, one: on.length, on: on[0] ? on[0].querySelector('span').textContent : '', focus: on[0] ? on[0].tabIndex : -9,
      parts: pg ? pg.querySelectorAll('.gx-it').length : 0, read: sl ? sl.querySelector('h4').textContent : '', words: sl ? sl.textContent.length : 0,
      pressed: pr.map(b => b.getAttribute('data-v')), joined: !!pg && !!on[0] && pg.getAttribute('aria-labelledby') === on[0].id,
      active: document.activeElement ? document.activeElement.getAttribute('data-v') : '' }; });
  const g0 = await gx();
  ok(g0.tabs === 7 && g0.one === 1 && g0.on === 'Getting about' && g0.focus === 0 && g0.parts === 5 && g0.read === 'The door' && g0.pressed.join() === 'door' && g0.joined,
    'the Guide: seven divider tabs, Getting about in front with its five parts, The door read beside them', g0);
  await p.click('#rv-guide [role="tab"][data-v="3"]'); await sleep(80); const g1 = await gx();
  ok(g1.on === 'Watch' && g1.one === 1 && g1.parts === 3 && g1.read === 'Alerts' && g1.joined, 'the Guide: the tab Watch comes forward with its three parts', g1);
  await p.click('#gx-page .gx-it[data-v="security"]'); await sleep(80); const g2 = await gx();
  ok(g2.read === 'Security' && g2.pressed.join() === 'security' && g2.words > 120 && g2.active === 'security', 'the Guide: a part pressed shows its words, its name kept in hand', g2);
  const every = await p.evaluate(async () => { const out = [];
    for (const t of [...document.querySelectorAll('#rv-guide [role="tab"]')]) { t.click(); await new Promise(r => setTimeout(r, 30));
      for (const v of [...document.querySelectorAll('#gx-page .gx-it')].map(e => e.getAttribute('data-v'))) {  // each press draws the sheet again: find each part afresh
        const it = () => document.querySelector('#gx-page .gx-it[data-v="' + v + '"]'); it().click(); await new Promise(r => setTimeout(r, 20));
        const sl = document.querySelector('#gx-page .gx-slip'), h = sl && sl.querySelector('h4'), b = it();
        out.push({ v, ok: !!sl && !!b && sl.id === 'rv-ga-' + v && !!h && h.textContent === b.querySelector('b').textContent && b.getAttribute('aria-pressed') === 'true' && sl.textContent.length > 80 }); } }
    return out; });
  ok(every.length === 24 && every.every(x => x.ok), 'the Guide: all 24 parts, each with its words', every.filter(x => !x.ok));
  await p.focus('#rv-guide [role="tab"][aria-selected="true"]'); const kb = [];
  for (const k of ['Home', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'End']) { await p.keyboard.press(k); await sleep(60); const g = await gx(); kb.push(g.on + (g.active === String(['Getting about', 'Keep', 'Join', 'Watch', 'Help', 'Your look', 'Good to know'].indexOf(g.on)) ? '' : ' (focus lost)')); }
  ok(kb.join() === 'Getting about,Keep,Getting about,Good to know,Good to know', 'the Guide: Home, the arrows and End move along the tabs, the focus with them', kb);
  await go('backups'); await sleep(80); await p.click('#room [data-a="seldev"][data-i="5"]'); await sleep(100);
  ok(await p.evaluate(() => window.__nx.st.sel === 5 && document.querySelector('#rv-device .title').textContent === 'Fire tablet'), 'Backups: the device chosen is Home\'s own (the Fire tablet)');
  await go('devices'); await sleep(80);
  ok(await p.evaluate(() => document.querySelector('#rv-done .title').textContent === 'Fire tablet'), 'Devices shows the same device');
  await go('home'); await sleep(150);
  ok(await p.evaluate(() => document.getElementById('dvTitle').textContent === 'Fire tablet'), 'and so does Home');

  // the name of a switch under Alerts turns it, as a label does; the device a restore comes from leads to the list of devices (from 0.6)
  await go('alerts'); await sleep(100);
  const lab = '#room .tlab[data-k="earn.copy"]';
  const swv = () => p.evaluate(() => (document.querySelector('#room .seg[aria-label="A copy that fails"] [aria-pressed="true"]') || {}).textContent);
  const s0 = await swv(); await p.click(lab); await sleep(120); const s1 = await swv(); await p.click(lab); await sleep(120); const s2 = await swv();
  ok(['On', 'Off'].includes(s0) && s1 !== s0 && s2 === s0, 'Alerts: the name of a switch turns it, as a label does', [s0, s1, s2]);
  await go('backups'); await sleep(100); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sleep(80);
  await p.click('#room .fromk'); await sleep(300);
  const ftop = await p.evaluate(() => Math.round(document.getElementById('rv-devices').getBoundingClientRect().top));
  ok(ftop >= 0 && ftop < 300, 'Backups: the device a restore comes from leads to the list of devices', ftop);

  // 4. Home's keys lead to their rooms
  const homeKey = async (sel, room, part, name) => { await go('home'); await sleep(100); await p.evaluate(() => window.scrollTo(0, 0)); await p.click(sel); await sleep(250);
    // the part is brought near the top; a part at the end of a room, which the page cannot scroll that far, need only be in full view
    const s = await p.evaluate((part) => { const e = part ? document.getElementById('rv-' + part) : null, r = e ? e.getBoundingClientRect() : null,
        end = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2;
      return { room: window.__nx.st.room, part: r ? Math.round(r.top) : null, bottom: r ? Math.round(r.bottom) : null, end, h: window.innerHeight }; }, part);
    const placed = s.part !== null && s.part >= 0 && (s.part < 300 || (s.end && s.bottom <= s.h));
    ok(s.room === room && (!part || placed), name, part ? { room: s.room, part: s.part, end: s.end } : { room: s.room }); };
  await homeKey('#home .chev.go[data-go="devices"]', 'devices', '', 'Home: the round key of Your devices opens Devices');
  await homeKey('#home .chev.go[aria-label="Open its backups"]', 'backups', '', 'Home: the round key of The device opens Backups');
  await homeKey('#home .chev.go[data-jump="copies"]', 'backups', 'copies', 'Home: the round key of The family home opens Backups at the three copies');
  await homeKey('#home .hc[data-go="services"] .hgo', 'services', '', 'Home: the Services card opens Services');
  await homeKey('#home .hc[data-go="storage"] p', 'storage', '', 'Home: the Used card, pressed on its words, opens Storage');
  await homeKey('#home .hc[data-go="alerts"] .eyebrow', 'alerts', '', 'Home: the Watch card, pressed on its name, opens Alerts');
  await homeKey('#home .hc[data-go="security"]', 'security', '', 'Home: the Guard card opens Security');
  await homeKey('#home .key[data-jump="join"]', 'devices', 'join', 'Home: Add a device opens Devices at Join');
  await homeKey('#restore', 'backups', 'season', 'Home: Try a restore opens Backups at the whole restore');
  await homeKey('#dvRestore', 'backups', 'restore', 'Home: Restore a file opens Backups at Restore');
  await homeKey('#home .count[data-go="devices"]', 'devices', '', 'Home: the reading of devices opens Devices');
  await homeKey('#home .word[data-go="backups"]', 'backups', 'copies', 'Home: the word on the copy away opens the three copies');
  await go('home'); await sleep(100); await clean(); await p.click('#exHome'); await sleep(100);
  ok(/example home/i.test((await sig()).toast), 'Home: the mark Example home says what is invented', (await sig()).toast);
  await clean(); await p.focus('#homes'); await p.keyboard.press('Enter'); await sleep(100);
  ok(/sealed copy/.test((await sig()).toast), 'Home: Enter on the family home\'s picture does what the mouse does', (await sig()).toast);
  await clean(); await p.click('#dv .copy'); await sleep(80);
  ok(!!(await sig()).toast, 'Home: a copy of the device answers a press');
  ok(await p.evaluate(() => { const m = [...document.querySelectorAll('#meter i')].map(i => parseFloat(i.style.flexGrow)); return m[0] + m[1] + m[2] === 60 && m[3] === 40; }), 'Home: the meter shows 1.2 of 2 TB, as its words say');

  // 5. the keyboard keeps its place: in the side, on the room's own key; from Home's keys, on the room's name; back home, on Home's head
  await go('home'); await sleep(100);
  await p.focus('#nav button[data-room="photos"]'); await p.keyboard.press('Enter'); await sleep(150);
  ok(await p.evaluate(() => window.__nx.st.room === 'photos' && document.activeElement && document.activeElement.getAttribute('data-room') === 'photos'), 'a room chosen in the side by the keyboard keeps the focus on its key');
  await go('home'); await sleep(100); await p.focus('#home .chev.go[data-go="devices"]'); await p.keyboard.press('Enter'); await sleep(150);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'rvH'), 'a room opened by the keyboard from Home puts the focus on its name');
  await p.focus('#room .rv-back [data-a="home"]'); await p.keyboard.press('Enter'); await sleep(150);
  ok(await p.evaluate(() => window.__nx.st.room === 'home' && document.activeElement && document.activeElement.matches('.hero h1')), 'Back to Home by the keyboard puts the focus on Home\'s head');
  await go('people'); await sleep(80); await clean(); await p.focus('#room .word[data-a="door"]'); await p.keyboard.press('Enter'); await sleep(200);
  ok((await sig()).door, 'a word drawn as a key answers Enter (People: Each person on the door)');
  await p.evaluate(() => window.__nx.door.close()); await sleep(300); await noDoor();

  // 6. Settings is real: its choices are the app's own, kept from one start to the next, and it can forget them
  await go('settings'); await sleep(100);
  // 0.11: the app has one name, Lares (her words, 14 December 2026): no name to choose, in Settings or in Display
  ok(await p.evaluate(() => !document.querySelector('#room [data-k="name"], #mName, #pvName') && document.title === 'Settings · Lares' && document.getElementById('word').textContent === 'LARES' && !/Arx/.test(document.getElementById('menu').textContent + document.getElementById('room').textContent)), 'one name, Lares: none to choose in Settings or in Display');
  await p.click('#room [data-a="st"][data-k="mode"][data-v="night"]'); await sleep(80);
  await p.click('#room [data-a="st"][data-k="door"][data-v="vault"]'); await sleep(80);
  await p.click('#room #sPal .sw[data-v="garnet"]'); await sleep(80);
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-preview-2') || '{}'));
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-mode') === 'night' && document.documentElement.getAttribute('data-pal') === 'garnet'), 'Settings: Night and Garnet take effect at once');
  ok(kept.mode === 'night' && kept.door === 'vault' && kept.name === undefined && kept.pal === 'garnet', 'Settings: the choices are kept on this device', kept);
  ok(await p.evaluate(() => document.title === 'Settings · Lares' && document.querySelector('#room [data-a="st"][data-k="door"][data-v="vault"]').getAttribute('aria-pressed') === 'true'), 'Settings stays current (its keys, and the title)');
  await p.click('#room [data-snd-on="0"]'); await sleep(80);
  ok(await p.evaluate(() => document.querySelector('#room [data-snd-on="0"]').getAttribute('aria-pressed') === 'true' && JSON.parse(localStorage.getItem('nexus_sound_2') || '{}').on === false), 'Settings: Sound Off is the sound module\'s own');
  await p.click('#room [data-a="display"]'); await sleep(150);
  ok(await p.evaluate(() => document.getElementById('menu').classList.contains('on')), 'Settings: More in Display opens Display');
  // Display stays open while its choices are pressed (in 0.4, 26 of its 31 choices closed it); the keyboard keeps its place on the choice;
  // a press outside it closes it
  const dsel = await p.evaluate(() => Array.from(document.querySelectorAll('#menu button[data-v]')).filter((e) => e.offsetWidth && e.parentNode.id).map((e) => '#' + e.parentNode.id + ' button[data-v="' + e.getAttribute('data-v') + '"]'));
  const shut = [];
  for (const s of dsel) { await p.click(s, { timeout: 5000 }).catch(() => shut.push('could not press ' + s)); await sleep(60);
    if (!(await p.evaluate(() => document.getElementById('menu').classList.contains('on')))) { shut.push(s); await p.evaluate(() => document.getElementById('menu').classList.add('on')); } }
  // 0.11: 23 choices, since the three names (Nexus, Arx, Lares) left Display with the one name, Lares
  ok(dsel.length >= 23 && !shut.length, 'Display: stays open while each of its ' + dsel.length + ' choices is pressed', shut);
  await p.focus('#mMode button[data-v="day"]'); await p.keyboard.press('Enter'); await sleep(150);
  ok(await p.evaluate(() => { const a = document.activeElement; return document.getElementById('menu').classList.contains('on') && !!a && a.parentNode.id === 'mMode' && a.getAttribute('data-v') === 'day' && window.__nx.st.mode === 'day'; }), 'Display: a choice pressed by the keyboard keeps the focus');
  await p.click('#rvH'); await sleep(120);
  ok(await p.evaluate(() => !document.getElementById('menu').classList.contains('on')), 'Display: a press outside it closes it');
  await p.evaluate(() => document.getElementById('menu').classList.remove('on'));
  await p.click('#room [data-a="forget"]'); await sleep(80);
  ok(await p.evaluate(() => /Press again/.test(document.querySelector('#room [data-a="forget"]').textContent) && !!localStorage.getItem('nexus-preview-2')), 'Settings: Forget asks to be pressed again, and forgets nothing yet');
  await Promise.all([p.waitForEvent('load', { timeout: 8000 }).catch(() => null), p.click('#room [data-a="forget"]')]); await sleep(1800); await noDoor();
  const after = await p.evaluate(() => ({ pal: window.__nx.st.pal, mode: window.__nx.st.mode, title: document.title, snd: localStorage.getItem('nexus_sound_2') }));
  ok(after.pal === 'lapis' && after.mode === 'day' && after.title === 'Lares', 'Settings: pressed again, every choice kept here is forgotten and Lares starts as it first was', after);

  await widths;
  ok(errs.length === 0, 'no errors', errs.slice(0, 5));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();

// 7. nothing spills sideways, at four widths, by day and by night: not the page, and nothing out of its panel
async function spill(b, mode, w, errs) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto(URL_); await p.evaluate(m => localStorage.setItem('nexus-preview-2', JSON.stringify({ motion: 'still', mode: m })), mode); await p.reload(); await sleep(1800); await p.evaluate(() => { const d = document.getElementById('introDoor'); if (d) d.hidden = true; }); await sleep(300);
  const bad = [];
  for (const r of ROOMS.concat(['home'])) {
    await p.evaluate(r => window.__nx.room(r), r); await sleep(120);
    const s = await p.evaluate(() => { const W = innerWidth, out = [];
      if (document.documentElement.scrollWidth > W + 1) out.push('page ' + document.documentElement.scrollWidth);
      document.querySelectorAll('#main .slab').forEach(sl => { const R = sl.getBoundingClientRect(); if (!R.width) return;
        sl.querySelectorAll('*').forEach(e => { if (e.closest('.bar em,.sw em,.label')) return; const r = e.getBoundingClientRect(); if (!r.width) return;
          if (r.right > R.right + 1 || r.left < R.left - 1) out.push((e.className && typeof e.className === 'string' ? e.className : e.tagName) + ' ' + Math.round(r.right - R.right)); }); });
      return out.slice(0, 3); });
    if (s.length) bad.push(r + ': ' + s.join(', '));
  }
  ok(bad.length === 0, 'nothing spills at ' + w + ' pixels by ' + mode, bad.slice(0, 5));
  await p.evaluate(() => window.__nx.room('backups')); await sleep(120); await p.screenshot({ path: OUT + 'backups_' + w + '_' + mode + '.png', fullPage: true });
  await c.close();
}
