// Checks Lares' door: the constellation by default, the sphere and the vault as its alternates, chosen under Display alone (from 0.4 the door
// has no chooser of its own); going in; the knot in the top bar opening it again; the light at its corner; the switch that opens straight to the
// app; the Guide; the sound for entering Lares; the keyboard; Still motion; the narrow widths; the sphere and the vault whole in the window
// (from 0.7); no errors. From 0.8 the door is the sign-in's: before Lares is made yours it has one star, You, whose card makes Lares yours or,
// with Not now, lets you look around first; this check goes in that way, and tests/check_signin.js checks the sign-in itself.
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nxd_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 400))); c ? pass++ : fail++; };
(async () => {
  // the knots and the sphere are drawn with WebGL: these two switches let a computer without a graphics chip draw them too
  // (and the third lets the page's sounds play in a browser no one listens to, so the check can count them)
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [], asked = [], origin = new URL(URL_).origin;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('request', r => asked.push(r.url()));
  await p.goto(URL_); await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(2500);
  const door = () => p.evaluate(() => { const d = document.getElementById('introDoor');
    return { shown: !d.hidden, design: d.getAttribute('data-design'), on: document.documentElement.classList.contains('door-on'), inert: document.querySelector('.app').hasAttribute('inert'), room: window.__nx.st.room }; });
  const toast = () => p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('on') ? t.textContent : ''; });
  // going in takes under a second; a computer drawing the sphere without a graphics chip can be slower, so wait up to two and a half seconds
  const shut = async () => { for (let t = 0; t < 2500; t += 100) { if (!(await door()).shown) return true; await sleep(100); } return !(await door()).shown; };
  // the first card, in the door: before Lares is made yours, You (or Enter) shows it, and Not now goes in to look around
  const firstCard = () => p.waitForFunction(() => { const c = document.getElementById('sgCard'); return !!c && document.getElementById('introDoor').contains(c) && /Make Lares yours/.test(c.textContent); }, null, { timeout: 5000 }).then(() => true, () => false);
  const notNow = async () => { await p.click('#sgCard [data-sg="later"]'); };
  // the sounds played since a moment: going in through any door sounds Entering Lares once (the sound module keeps the last 24 it played)
  const played = () => p.evaluate(() => window.NXSound.count());
  const rooms = c0 => p.evaluate(c0 => { const n = window.NXSound.count() - c0, h = window.NXSound.history(); return h.slice(Math.max(0, h.length - n)).filter(x => x.role === 'room').length; }, c0);
  const counts = async ms => { await p.evaluate(() => { window.__cnt = {}; });
    for (let i = 0; i < ms / 50; i++) { await p.mouse.move(700 + (i % 20) * 20, 300 + (i % 7) * 30); await sleep(50); }
    return p.evaluate(() => window.__cnt); };

  // 1. at the start: the constellation fills the window, and nothing of the app behind it can be reached
  const s0 = await p.evaluate(() => { const d = document.getElementById('introDoor'), r = d.getBoundingClientRect();
    const pts = [[4, 4], [innerWidth - 4, 4], [4, innerHeight - 4], [innerWidth - 4, innerHeight - 4], [innerWidth / 2, innerHeight / 2]];
    return { full: r.left === 0 && r.top === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, over: pts.every(([x, y]) => d.contains(document.elementFromPoint(x, y))),
      design: d.getAttribute('data-design'), shown: [1, 2, 3].filter(n => !document.getElementById('ndD' + n).hidden),
      stars: [...document.querySelectorAll('#ndStars .star .plate b')].map(e => e.textContent), date: document.querySelector('#ndD3 [data-nd-date]').textContent,
      enter: document.querySelector('#ndD3 [data-nd-enter]').textContent, ver: document.getElementById('ndVer').textContent, foot: document.getElementById('ndFoot').textContent.replace(/\s+/g, ' ').trim(),
      page: document.querySelector('meta[name="version"]').content,
      // her words (5 December 2026): "remove the different design for the introduction door setting from the introduction door header and fold it
      // into the Display panel inside of the app instead"
      chooser: [...d.querySelectorAll('button')].filter(k => /^(Constellation|Stars|Sphere|Vault)$/.test(k.textContent.trim()) || k.hasAttribute('data-v')).map(k => k.textContent),
      inert: ['.app', '#menu', '#about'].every(s => document.querySelector(s).hasAttribute('inert')), bar: getComputedStyle(d).scrollbarWidth }; });
  ok(s0.full && s0.over, 'the door fills the window and covers the app', s0);
  ok(s0.design === '3' && s0.shown.join() === '3', 'the constellation is the door at the start', s0.shown);
  ok(!s0.chooser.length, 'the door carries no chooser of designs of its own (it is under Display)', s0.chooser);
  ok(s0.stars.join() === 'You', 'its one star, before Lares is made yours: You', s0.stars);
  ok(/^[IVXLCDM]+ · [A-Z]+ · M+[CDLXVI]*$/.test(s0.date), 'the date in Latin', s0.date);
  ok(s0.enter === 'Make Lares yours' && s0.ver && s0.ver === s0.page && /Designed and built by/.test(s0.foot), 'its Enter offers to make Lares yours; the page\'s version and the credit line at its foot', { enter: s0.enter, ver: s0.ver, page: s0.page, foot: s0.foot });
  ok(s0.inert && s0.bar === 'none', 'the app behind it cannot be reached; no scroll bar is shown', s0);
  await p.screenshot({ path: OUT + 'stars.png' });

  // 2. while the door stands, the drawings behind it rest and the door's knot draws; once in, the door's knot rests
  await p.evaluate(() => { const G = window.NX3.Gpu, d = G.drew; G.drew = function (gl) { const id = (gl && gl.canvas && gl.canvas.id) || '?'; if (window.__cnt) window.__cnt[id] = (window.__cnt[id] || 0) + 1; return d.apply(this, arguments); }; });
  const c1 = await counts(2000);
  ok(!c1.sphere && !c1.logoBar && c1.ndKnot3 > 0, 'with the door open, Home\'s sphere and the bar\'s knot rest, and the door\'s knot draws', c1);

  // 3. You: the first card stands in the door, in the place of its keys, and Back puts the keys back. The knot at its heart plays its
  // flourish and opens nothing. The date says the whole day
  await p.click('#ndStars .star:not(.add)');
  const fc = await firstCard(); const fk = await p.evaluate(() => getComputedStyle(document.querySelector('#ndD3 .nd-keys')).display);
  ok(fc && fk === 'none' && (await door()).shown, 'You: the card to make Lares yours stands in the door, in the place of its keys', { fc, fk });
  await p.screenshot({ path: OUT + 'first_card.png' });
  await p.click('#sgCard [data-sg="back"]'); await sleep(300);
  ok(!(await p.$('#sgCard')) && (await p.evaluate(() => getComputedStyle(document.querySelector('#ndD3 .nd-keys')).display)) !== 'none', 'Back: the card goes, and the door\'s keys come back');
  await p.click('#ndKnot3'); await sleep(900);
  ok((await door()).shown, 'the knot at the door\'s heart opens nothing');
  await p.click('#ndD3 [data-nd-date]'); await sleep(300);
  ok(/\b20\d\d\.$/.test(await toast()), 'the date, pressed, says the whole day', await toast());

  // 4. your star, then Not now: look around first, lets you in: the door goes, and the app comes back whole
  let c0 = await played();
  await p.click('#ndStars .star:not(.add)'); await firstCard(); await notNow(); await shut(); await sleep(150);
  let d1 = await door();
  ok(!d1.shown && !d1.on && !d1.inert, 'your star, then Not now, lets you in, and the app comes back whole', d1);
  ok(await rooms(c0) === 1, 'going in sounds Entering Lares, once', await rooms(c0));
  const c2 = await counts(1500);
  ok(!c2.ndKnot3, 'once in, the door\'s knot rests', c2);

  // 5. the knot in the top bar opens the door again; Enter lets you in
  await p.click('#brand'); await sleep(1200);
  ok((await door()).shown, 'the knot in the top bar opens the door again');
  await p.click('#ndD3 [data-nd-enter]'); ok(await firstCard(), 'Enter shows the first card too');
  await notNow();
  ok(await shut(), 'and Not now lets you in');

  // 6. the sphere, chosen under Display, opened by the knot in the top bar, kept across a new start and shown from the first picture
  const underDisplay = async v => { await p.click('#dispKey'); await sleep(400); await p.click('#mDoor button[data-v="' + v + '"]'); await sleep(300);
    const got = await p.evaluate(() => [window.__nx.st.door, document.querySelector('#mDoor [aria-pressed="true"]').getAttribute('data-v')]);
    await p.keyboard.press('Escape'); await sleep(300); return got; };
  const chose = await underDisplay('sphere');
  ok(chose.join() === 'sphere,sphere', 'Display: Door, the sphere chosen', chose);
  await p.click('#brand'); await sleep(1500);
  const sp = await p.evaluate(() => ({ design: document.getElementById('introDoor').getAttribute('data-design'), shown: [1, 2, 3].filter(n => !document.getElementById('ndD' + n).hidden), door: window.__nx.st.door,
    who: [...document.querySelectorAll('#ndWho button')].map(e => e.textContent), cv: !!document.querySelector('#ndD1 canvas#ndSph'), foot: !!document.querySelector('#ndD1 #ndFoot') }));
  ok(sp.design === '1' && sp.shown.join() === '1' && sp.door === 'sphere' && sp.foot, 'the knot in the top bar opens the sphere door, with the credit line at its foot', sp);
  ok(sp.cv && sp.who.length === 1 && sp.who[0] === 'You', 'Lares\' sphere, and a key for its one person: You', sp.who);
  await p.screenshot({ path: OUT + 'sphere.png' });
  const sp1 = await p.evaluate(() => ({ front: window.__nx.door.state().front, enter: document.querySelector('#ndD1 [data-nd-enter]').textContent }));
  ok(sp1.front === 0 && sp1.enter === 'Make Lares yours', 'on the sphere, Enter offers to make Lares yours', sp1);
  await p.click('#ndD1 [data-nd-enter]');
  const spc = await p.evaluate(() => { const c = document.getElementById('sgCard'), k = document.querySelector('#ndD1 .nd-keys'); return !!c && !!k && c.nextElementSibling === k; });
  ok(await firstCard() && spc, 'and its card stands just above the sphere\'s keys', spc);
  await p.click('#sgCard [data-sg="back"]'); await sleep(300);
  await p.goto('about:blank'); await p.goto(URL_);
  const sp2 = await p.evaluate(() => { const d = document.getElementById('introDoor'); return { shown: !d.hidden, design: d.getAttribute('data-design'), d1: !document.getElementById('ndD1').hidden, d3: !document.getElementById('ndD3').hidden }; });
  ok(sp2.shown && sp2.design === '1' && sp2.d1 && !sp2.d3, 'kept across a new start: the sphere door from the first picture', sp2);
  await sleep(2200);
  c0 = await played();
  await p.click('#ndD1 [data-nd-enter]'); await firstCard(); await notNow();
  ok(await shut(), 'on the sphere, Enter, then Not now, lets you in');
  await sleep(150); ok(await rooms(c0) === 1, 'and sounds Entering Lares, once', await rooms(c0));

  // 7. the vault, chosen under Display: its bolts draw back for you, then the door opens
  const chv = await underDisplay('vault');
  ok(chv.join() === 'vault,vault', 'Display: Door, the vault chosen', chv);
  await p.click('#brand'); await sleep(1500);
  const va = await p.evaluate(() => ({ design: document.getElementById('introDoor').getAttribute('data-design'), bolts: document.querySelectorAll('#ndBolts .v-bolt').length,
    who: [...document.querySelectorAll('#ndVwho .v-who')].map(e => e.getAttribute('aria-label')), read: document.getElementById('ndVread').textContent }));
  ok(va.design === '2' && va.bolts === 6 && va.who.length === 1 && /You: make Lares yours/.test(va.read), 'the vault door: six bolts, a medallion for its one person, the reading under the dial', va);
  await p.screenshot({ path: OUT + 'vault.png' });
  c0 = await played();
  await p.click('#ndVwho .v-who:not(.add)'); await firstCard(); await notNow(); await sleep(250);
  const vo = await p.evaluate(() => document.getElementById('ndVault').classList.contains('open'));
  await p.screenshot({ path: OUT + 'vault_open.png' });
  await sleep(700); await p.screenshot({ path: OUT + 'vault_opening.png' });
  await sleep(700); const vs = await shut();
  ok(vo && vs, 'your medallion, then Not now, draws the bolts back, then the door opens', { open: vo, shut: vs });
  await sleep(150); ok(await rooms(c0) === 1, 'and the vault sounds Entering Lares, once, though its bolts take longer than the sound waits for a press', await rooms(c0));

  // 8. Display: Door, with the three and a line on what it does; the constellation chosen again
  const md0 = await p.evaluate(() => ({ keys: [...document.querySelectorAll('#mDoor button')].map(e => e.textContent + ':' + e.getAttribute('data-v')),
    hint: (document.querySelector('#mDoor + .mhint') || {}).textContent || '' }));
  const md1 = await underDisplay('stars');
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-preview-2')).door);
  ok(md0.keys.join() === 'Constellation:stars,Sphere:sphere,Vault:vault' && /knot in the top bar/.test(md0.hint) && md1.join() === 'stars,stars' && kept === 'stars',
    'Display: Door, with the three, a line on what it does, and the choice kept', { md0, md1, kept });

  // 9. the light at the door's corner: night, follow the system, light
  await p.click('#brand'); await sleep(1200);
  await p.click('#ndTheme button[data-m="night"]'); await sleep(700);
  const n1 = await p.evaluate(() => document.documentElement.getAttribute('data-mode'));
  await p.screenshot({ path: OUT + 'stars_night.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.click('#ndTheme button[data-m="auto"]'); await sleep(500);
  const n2 = await p.evaluate(() => document.documentElement.getAttribute('data-mode'));
  await p.emulateMedia({ colorScheme: 'light' }); await sleep(500);
  const n3 = await p.evaluate(() => document.documentElement.getAttribute('data-mode'));
  await p.click('#ndTheme button[data-m="day"]'); await sleep(500);
  const n4 = await p.evaluate(() => [document.documentElement.getAttribute('data-mode'), document.querySelector('#ndTheme [aria-pressed="true"]').getAttribute('data-m')]);
  ok(n1 === 'night' && n2 === 'night' && n3 === 'day' && n4.join() === 'day,day', 'the corner\'s light: night; following the system, dark then light; light', { n1, n2, n3, n4 });

  // 10. the switch to open straight to the app: kept across a new start; the knot in the bar still opens the door
  await p.click('#ndD3 label:has([data-nd-straight])'); await sleep(300);
  const sw = await p.evaluate(() => ({ skip: window.__nx.st.doorSkip, kept: JSON.parse(localStorage.getItem('nexus-preview-2')).doorSkip }));
  ok(sw.skip === true && sw.kept === true && /straight to Home/.test(await toast()), 'the switch: Lares opens straight to Home from now on', sw);
  await p.goto('about:blank'); await p.goto(URL_);
  const sk = await door();
  ok(!sk.shown && !sk.on && !sk.inert, 'a new start: straight to the app, the door not shown at all', sk);
  await sleep(2000);
  await p.click('#brand'); await sleep(1200);
  ok((await door()).shown, 'the knot in the top bar still opens the door');
  await p.click('#ndD3 label:has([data-nd-straight])'); await sleep(300);
  await p.goto('about:blank'); await p.goto(URL_); await sleep(1500);
  ok((await door()).shown, 'the switch off: the door at the start again');

  // 11. the Guide key, and Help (F1), go in, to the Guide
  await p.click('#ndD3 [data-nd-guide]'); await sleep(900);
  let g1 = await door();
  ok(!g1.shown && g1.room === 'guide', 'Read the Guide goes in, to the Guide', g1);
  await p.evaluate(() => window.__nx.room('home')); await p.click('#brand'); await sleep(1200);
  await p.keyboard.press('F1'); await sleep(900);
  g1 = await door();
  ok(!g1.shown && g1.room === 'guide', 'Help (F1) at the door goes in, to the Guide', g1);
  await p.evaluate(() => window.__nx.room('home')); await sleep(300);

  // 12. the keyboard: the knot in the bar opens the door with Enter in hand; Tab never reaches the app behind it (past the door's last key it
  // rests once on the page itself, the browser's own stop, before the door's first key again); going in gives the knot back the focus
  await p.focus('#brand'); await p.keyboard.press('Enter'); await sleep(1200);
  const k0 = await p.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-nd-enter'));
  const inDoor = [];
  for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); inDoor.push(await p.evaluate(() => { const a = document.activeElement;
    return document.getElementById('introDoor').contains(a) ? 'door' : !a || a === document.body ? 'page' : (a.id || a.className || a.tagName); })); }
  ok(k0 && inDoor.every(w => w === 'door' || w === 'page') && inDoor.filter(w => w === 'door').length >= 12, 'by the keyboard: Enter in hand, and Tab never reaches the app behind the door', { k0, inDoor });
  await p.focus('#ndD3 [data-nd-enter]'); await p.keyboard.press('Enter'); await firstCard(); await sleep(200);
  const kc = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
  ok(kc === 'name', 'Enter shows the first card, with its first field in hand', kc);
  await p.focus('#sgCard [data-sg="later"]'); await p.keyboard.press('Enter'); await shut(); await sleep(100);
  const k1 = await p.evaluate(() => [document.getElementById('introDoor').hidden, document.activeElement && document.activeElement.id]);
  ok(k1[0] && k1[1] === 'brand', 'Not now, by the keyboard, lets you in, and the knot in the bar has the focus back', k1);

  // 13. Motion: Still. The door goes at once
  await p.evaluate(() => { window.__nx.st.motion = 'still'; window.__nx.apply(); });
  await p.click('#brand'); await sleep(200);
  const m0 = (await door()).shown;
  await p.click('#ndD3 [data-nd-enter]'); await firstCard(); await notNow(); await sleep(120);
  ok(m0 && !(await door()).shown, 'Motion: Still. The door comes and goes at once');
  await p.evaluate(() => { window.__nx.st.motion = 'full'; window.__nx.apply(); });

  // 14. the narrow widths, each door: nothing spills sideways, and the light's keys at the corner cover nothing. While the door stands Display
  // cannot be reached, so the check sets each door as Display's Door key does
  const setDoor = v => p.evaluate(v => { window.__nx.st.door = v; window.__nx.apply(); }, v);
  const sizes = [[1280, 800], [1024, 768], [900, 760], [760, 1000], [600, 900], [390, 844], [844, 390], [360, 740]];
  await p.click('#brand'); await sleep(1200);
  for (const [w, h] of sizes) {
    await p.setViewportSize({ width: w, height: h });
    for (const v of ['stars', 'sphere', 'vault']) {
      await setDoor(v); await sleep(900);
      const m = await p.evaluate(() => { const d = document.getElementById('introDoor'); d.scrollTop = 0;
        const R = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const keys = [R(document.getElementById('ndTheme'))], sec = document.getElementById('ndD' + d.getAttribute('data-design'));
        const parts = [...sec.querySelectorAll('h1,[data-nd-date],.nd-sub,.nd-lede,.nd-keys,.nd-tour,.nd-straight,.plate,canvas,.v-frame,.cart')].filter(e => e.offsetParent && R(e).width > 0);
        const under = parts.filter(e => keys.some(k => hit(k, R(e)))).map(e => e.className || e.tagName);
        return { sw: d.scrollWidth, iw: innerWidth, under, keysIn: keys.every(k => k.left >= 0 && k.right <= innerWidth) }; });
      ok(m.sw <= m.iw && m.keysIn && !m.under.length, `${w}x${h}, ${v}: nothing spills sideways, the corner keys cover nothing`, m);
      if (v === 'stars' || w <= 600) await p.screenshot({ path: OUT + v + '_' + w + 'x' + h + '.png' });
    }
  }

  // 15. the sphere and the vault stand whole in the window (from 0.7): at a computer's usual window sizes the door needs no scrolling, and its
  // Enter and its foot are in view; and a shorter window never shows a larger figure
  const fitSizes = [[1920, 1080], [1536, 864], [1440, 900], [1366, 768], [1280, 800], [1024, 768]];
  for (const v of ['sphere', 'vault']) {
    await setDoor(v);
    for (const [w, h] of fitSizes) {
      await p.setViewportSize({ width: w, height: h }); await sleep(700);
      const f = await p.evaluate(() => { const d = document.getElementById('introDoor'), sec = document.getElementById('ndD' + d.getAttribute('data-design'));
        d.scrollTop = 0; const k = sec.querySelector('[data-nd-enter]').getBoundingClientRect(), ft = document.getElementById('ndFoot').getBoundingClientRect();
        return { over: d.scrollHeight - d.clientHeight, enter: Math.round(k.bottom), foot: Math.round(ft.bottom), ih: innerHeight }; });
      ok(f.over <= 0 && f.enter <= f.ih && f.foot <= f.ih, `${w}x${h}, ${v}: the door stands whole in the window, without scrolling`, f);
    }
    const figs = [];
    for (const h of [1000, 900, 820, 768, 700]) {
      await p.setViewportSize({ width: 1440, height: h }); await sleep(700);
      figs.push(await p.evaluate(v => document.getElementById(v === 'sphere' ? 'ndSphBox' : 'ndVault').offsetHeight, v));
    }
    ok(figs.every((x, i) => !i || x <= figs[i - 1]), `${v}: a shorter window never shows a larger figure`, figs);
  }
  await setDoor('stars'); await sleep(400);

  ok(!errs.length, 'no errors on the page', errs.slice(0, 5));
  const away = asked.filter(u => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank');
  ok(!away.length, 'only the page itself is asked for', away.slice(0, 5));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
