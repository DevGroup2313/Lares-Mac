// Checks Lares' sign-in, its people and their levels (from 0.8): the first start (You: make Lares yours, or look around first); the ten
// words, shown once and two of them asked back; what is kept (neither the passkey nor the words in the clear; the rounds; the sealed data
// key; the household's list signed with the owner's key, checked here with the browser's own WebCrypto); Lock now; a wrong passkey; adding
// people from People, at each level, with a passkey of their own or straight away; each one's first passkey; the rooms each level reaches;
// each person's own look, sealed in their own space; a forgotten passkey and the ten words; switching person; the owner's hand on levels,
// on starting a space again and on removing someone; a list changed outside Lares, and one signed with another key; five wrong passkeys and
// the half minute's wait, and the lock after time away (both with the page's clock run forward); no errors; nothing asked of anywhere else.
// From 0.10: the ten words checked one by one (a count told; a word not among Lares' named by its number, with the nearest; the words
// kept in the field after a refusal; a British spelling read as the list's own), and the Caps Lock note under the passkey fields, by day
// and by night in each of the six palettes, each look its own, its words at 4.5 to 1 or more.
// From 0.12: Argon2id; twelve characters or more, and nothing easily guessed; five first-time words from the owner before a first passkey;
// the ten words spent once used, and ten new ones given; the list with its number and the levels' own keys, and put back as the owner last
// signed it when it is changed, replaced or older. tests/check_keys.js goes further into the keys themselves.
// Its household is invented: Ora (the owner), Bram, Cleo and Ida.
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nxs_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 400))); c ? pass++ : fail++; };
async function waitFor(p, fn, arg, ms = 20000) { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } }
// each sign-out, lock and switch starts the page again: wait for the new page, not the one that was there
async function restarted(p, act, ms = 30000) { await p.evaluate(() => { window.__old = 1; }); await act();
  for (let t = 0; t < ms; t += 100) { try { if (await p.evaluate(() => !window.__old && !!window.__sg && window.__sg.ready)) return true; } catch (e) { } await sleep(100); } return false; }
const ready = p => waitFor(p, () => window.__sg && window.__sg.ready, null, 30000);
const doorGone = p => waitFor(p, () => document.getElementById('introDoor').hidden);
const inNow = p => p.evaluate(() => window.__sg.state().in);
const card = (p, re) => waitFor(p, re => { const c = document.querySelector('#sgCard'); return !!c && new RegExp(re).test(c.textContent); }, re.source);
const said = (p, re) => waitFor(p, re => new RegExp(re).test(document.getElementById('toast').textContent), re.source, 5000);
const refused = (p, re) => waitFor(p, re => new RegExp(re).test((document.querySelector('#sgCard .sg-msg') || {}).textContent || ''), re.source);
const stars = p => p.$$eval('#ndStars .star', l => l.map(b => [b.querySelector('.plate b').textContent, (b.querySelector('.st span:last-child') || {}).textContent || '']));
async function star(p, name) { const i = await p.evaluate(n => [...document.querySelectorAll('#ndStars .star')].findIndex(b => b.querySelector('.plate b').textContent === n), name);
  await p.click(`#ndStars .star[data-i="${i}"]`); }
const ORA = 'quiet-lantern-brook-41', BRAM = 'copper-willow-tide-83', BRAM2 = 'silver-heron-grove-58', CLEO = 'marble-otter-dusk-27';
const words = p => p.$$eval('#sgCard .sg-words li', l => l.map(x => x.textContent.trim()));
async function askBack(p, w) { const ab = await p.evaluate(() => [...document.querySelectorAll('#sgCard .sg-f>span:first-child')].map(e => +e.textContent.replace(/\D/g, '')));
  await p.fill('#sgCard [name=w1]', w[ab[0] - 1]); await p.fill('#sgCard [name=w2]', w[ab[1] - 1]); await p.click('#sgCard button[type=submit]'); }
// a first passkey, chosen twice, then the ten words and two of them asked back
async function choose(p, key) { await p.fill('#sgCard [name=p1]', key); await p.fill('#sgCard [name=p2]', key); await p.click('#sgCard button[type=submit]');
  await waitFor(p, () => document.querySelectorAll('#sgCard .sg-words li').length === 10); const w = await words(p); await p.click('#sgCard button[type=submit]');
  await waitFor(p, () => document.querySelector('#sgCard [name=w1]')); await askBack(p, w); return w; }
// the first time someone goes in (from 0.12): the owner's five words, then a passkey of their own
async function first(p, five, key) { await waitFor(p, () => document.querySelector('#sgCard [name=fw]')); await p.fill('#sgCard [name=fw]', five.join(' ')); await p.click('#sgCard button[type=submit]');
  await waitFor(p, () => document.querySelector('#sgCard [name=p1]')); return choose(p, key); }
async function passkey(p, name, key) { await star(p, name); await waitFor(p, () => document.querySelector('#sgCard [name=p]')); await p.fill('#sgCard [name=p]', key);
  await p.click('#sgCard button[type=submit]'); return doorGone(p); }
async function menu(p, a) { await p.click('#sgKey'); await sleep(250); return restarted(p, () => p.click(`#sgMenu [data-sgm="${a}"]`)); }
const navRooms = p => p.$$eval('#nav button[data-room]', l => l.map(b => b.getAttribute('data-room')));
const kept = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
// from 0.10: the card settled (no longer opening), the message said, and the words in the field
const settled = p => waitFor(p, () => document.querySelector('#sgCard') && !document.querySelector('#sgCard .sg-busy'));
const said2 = p => p.evaluate(() => ((document.querySelector('#sgCard .sg-msg') || {}).textContent || ''));
// Caps Lock pressed and let go in a field: the note while it is on, where it stands, and after
const capsNote = (p, sel) => p.evaluate(sel => {
  const i = document.querySelector(sel); if (!i) return { err: 'no field ' + sel };
  i.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', bubbles: true, modifierCapsLock: true }));
  const n = document.querySelector('#sgCard .sg-caps'); const on = !!(n && !n.hidden && n.getClientRects().length);
  const box = i.closest('.sg-two') || i.closest('.sg-f'); const after = !!(n && box && n.previousElementSibling === box);
  const text = n ? n.textContent : '';
  i.dispatchEvent(new KeyboardEvent('keyup', { key: 'A', bubbles: true, modifierCapsLock: false }));
  return { on, off: !!(n && n.hidden), after, text, notes: document.querySelectorAll('#sgCard .sg-caps').length };
}, sel);
// the note's look in each palette, by day and by night: its ink, its wash, the contrast of the two, and its rim; the look put back after
const capsLooks = (p, sel) => p.evaluate(sel => {
  const nx = window.__nx, st = nx.st, was = [st.pal, st.mode], out = [];
  // a colour as the browser gives it: rgb() or rgba(), or color(srgb ...) for a mixed colour (color-mix), whose parts run from 0 to 1
  const rgb = s => { let m = /color\(srgb ([^)]+)\)/.exec(s || ''); if (m) { const v = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: v.length > 3 ? v[3] : 1 }; }
    m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const L = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const i = document.querySelector(sel);
  for (const pal of ['lapis', 'sapphire', 'amethyst', 'rose', 'garnet', 'onyx']) for (const mode of ['day', 'night']) {
    st.pal = pal; st.mode = mode; nx.apply();
    i.dispatchEvent(new KeyboardEvent('keydown', { key: 'A', bubbles: true, modifierCapsLock: true }));
    const n = document.querySelector('#sgCard .sg-caps'), cs = getComputedStyle(n), fg = rgb(cs.color), bg = rgb(cs.backgroundColor);
    const a = L(fg), b = L(bg), ratio = Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100;
    out.push({ pal, mode, attr: document.documentElement.getAttribute('data-mode'), ink: cs.color, wash: cs.backgroundColor, solid: bg.a === 1, ratio,
      rim: /\/ 0\.34\) 0px 0px 0px 1px inset/.test(cs.boxShadow), arrow: getComputedStyle(n.querySelector('svg')).stroke });
    i.dispatchEvent(new KeyboardEvent('keyup', { key: 'A', bubbles: true, modifierCapsLock: false }));
  }
  st.pal = was[0]; st.mode = was[1]; nx.apply(); return out;
}, sel);
const ALL = ['home', 'backups', 'files', 'storage', 'photos', 'devices', 'people', 'away', 'services', 'models', 'alerts', 'record', 'security', 'guide', 'settings'];
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [], asked = [], origin = new URL(URL_).origin;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('request', r => asked.push(r.url()));
  await p.goto(URL_); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await ready(p); await sleep(600);

  // 1. the first start: one star, You, to make Lares yours; or a look around first, with no one in and nothing sealed
  ok(JSON.stringify(await stars(p)) === '[["You","Make Lares yours"]]', 'the first start: one star, You, make Lares yours', await stars(p));
  ok(await p.evaluate(() => window.isSecureContext && !!(window.crypto && crypto.subtle)), 'the page is a secure context, with the browser\'s WebCrypto');
  await star(p, 'You'); ok(await card(p, /Make Lares yours/), 'You: the first card stands in the door, in the place of its keys');
  await p.click('#sgCard [data-sg="later"]'); ok(await doorGone(p) && (await inNow(p)) === null, 'Not now: look around first. In, with no one signed in');
  ok(!Object.keys(await kept(p)).some(k => k.startsWith('nexus-signin')), 'nothing of the sign-in is kept before a household is made');
  await p.reload(); await ready(p); await sleep(500);
  ok(!(await p.evaluate(() => document.getElementById('introDoor').hidden)), 'the next start, the door again');

  // 2. making Lares hers: the name, the passkey twice, the ten words, two of them asked back
  await star(p, 'You'); await card(p, /Make Lares yours/);
  await p.fill('#sgCard [name=name]', 'Ora'); await p.fill('#sgCard [name=p1]', 'short'); await p.fill('#sgCard [name=p2]', 'short'); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /twelve characters or more/), 'a passkey under twelve characters is refused');
  for (const [w, re] of [['aaaaaaaaaaaa', /too few different/], ['abcxyzabcxyz', /repeats itself/], ['Password12345!', /easily guessed/], ['ora-passkey-1', /easily guessed/], ['qwertyuiop1990', /easily guessed/]]) {
    await p.fill('#sgCard [name=p1]', w); await p.fill('#sgCard [name=p2]', w); await p.click('#sgCard button[type=submit]'); ok(await refused(p, re), 'refused: ' + w, await said2(p)); }
  await p.click('#sgCard [data-sg="suggest"]'); const sug = await p.evaluate(() => { const i = document.querySelector('#sgCard [name=p1]'); return { v: i.value, type: i.type, p2: document.querySelector('#sgCard [name=p2]').value, said: document.querySelector('#sgCard .sg-msg').textContent }; });
  ok(/^[a-z]+(-[a-z]+){4}$/.test(sug.v) && sug.type === 'text' && sug.p2 === '' && /Write it down/.test(sug.said), 'suggest five words: shown, to be written down and typed again', sug);
  await p.fill('#sgCard [name=p1]', ORA); ok((await said2(p)) === 'A good passkey.', 'as a passkey is typed, Lares says what it makes of it');
  await p.fill('#sgCard [name=p1]', ORA); await p.fill('#sgCard [name=p2]', ORA + 'x'); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /not the same/), 'two passkeys that differ are refused');
  await p.fill('#sgCard [name=p2]', ORA); await p.click('#sgCard button[type=submit]');
  ok(await waitFor(p, () => document.querySelectorAll('#sgCard .sg-words li').length === 10), 'the ten words are shown, once');
  const oraWords = await words(p);
  ok(new Set(oraWords).size === 10 && oraWords.every(w => /^[a-z]+$/.test(w)), 'ten different words', oraWords.join(' '));
  await p.screenshot({ path: OUT + 'words.png' });
  await p.click('#sgCard button[type=submit]'); await waitFor(p, () => document.querySelector('#sgCard [name=w1]'));
  const ab = await p.evaluate(() => [...document.querySelectorAll('#sgCard .sg-f>span:first-child')].map(e => +e.textContent.replace(/\D/g, '')));
  await p.fill('#sgCard [name=w1]', 'wrong'); await p.fill('#sgCard [name=w2]', oraWords[ab[1] - 1]); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /is not the word shown/), 'a wrong word is refused');
  await p.fill('#sgCard [name=w1]', oraWords[ab[0] - 1].toUpperCase() + ' '); await p.click('#sgCard button[type=submit]');
  ok(await doorGone(p) && (await inNow(p)) === 'owner', 'sealed, and in: Ora is the owner');
  ok(JSON.stringify(await navRooms(p)) === JSON.stringify(ALL), 'the owner has every room', await navRooms(p));
  const pk = await p.evaluate(() => { const k = document.getElementById('sgKey'); return { shown: !k.hidden, text: k.textContent, h: Math.round(k.getBoundingClientRect().height) }; });
  ok(pk.shown && /Ora/.test(pk.text) && pk.h === 21, 'the person key in the top bar shows Ora, as tall as the keys beside it', pk);

  // 3. what is kept: nothing in the clear; the rounds; the sealed data key; the list, signed with her own key
  let all = await kept(p); const blob = JSON.stringify(all);
  ok(!blob.includes(ORA) && !blob.includes(oraWords.join(' ')) && !oraWords.some(w => blob.includes('"' + w + '"')), 'neither the passkey nor the ten words are kept in the clear');
  const rec = JSON.parse(all['nexus-signin-lock@owner']);
  ok([rec.kdf, rec.rec.kdf].every(k => k.name === 'Argon2id' && k.m >= 19456 && k.t >= 2 && k.p === 1 && atob(k.salt).length === 16) && rec.kdf.salt !== rec.rec.kdf.salt, 'Argon2id for the passkey and for the words: 19 MB or more, twice or more, each with a salt of its own', rec.kdf);
  ok(atob(rec.dek.ct).length === 48 && atob(rec.dek.iv).length === 12 && atob(rec.rec.ct).length === 48, 'the data key sealed twice (passkey, words): 32 bytes and a 16 byte tag, a 12 byte nonce');
  ok(!!all['nexus-signin-desk@owner'] && !!rec.sk && !!rec.pk && !!rec.eks && !!rec.pin && !!rec.last, 'her own space is sealed, and with it her signing key, her keys, the pin and her last list');
  const sig = await p.evaluate(async () => { const o = JSON.parse(localStorage.getItem('nexus-signin-people')), s = crypto.subtle, d = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
    const c = JSON.stringify({ v: 2, n: o.n, g: o.g, pub: o.pub, ck: ['little', 'some', 'all'].map(l => [o.ck[l].iv, o.ck[l].ct]), list: o.list.map(q => [q.id, q.name, q.lvl, q.pw, q.added, q.ek || '', q.gr ? [q.gr.epk, q.gr.iv, q.gr.ct] : 0]) });
    const k = await s.importKey('spki', d(o.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return { good: await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, d(o.sig), new TextEncoder().encode(c)), n: o.list.length, who: o.list[0].name + ':' + o.list[0].lvl }; });
  ok(sig.good && sig.n === 1 && sig.who === 'Ora:all', 'the household\'s list is signed (ECDSA P-256), and the signature checks', sig);

  // 4. Lock now; a wrong passkey; F1 does not pass the door; her passkey
  ok(await menu(p, 'lock'), 'Lock now starts the page again');
  ok(await waitFor(p, () => document.querySelector('#sgCard [name=p]')) && (await inNow(p)) === null, 'no one is in, and the door asks Ora for her passkey');
  await p.keyboard.press('F1'); await sleep(600);
  ok(!(await p.evaluate(() => document.getElementById('introDoor').hidden)), 'Help (F1) at the door does not pass it');
  await p.fill('#sgCard [name=p]', 'not-her-passkey'); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /does not open/), 'a wrong passkey is refused');
  await p.fill('#sgCard [name=p]', ORA); await p.keyboard.press('Enter');
  ok(await doorGone(p) && (await inNow(p)) === 'owner', 'her passkey opens Lares');

  // 5. the switch that opened straight to Home: with a household the door stands at every start, and the switch is gone from Settings
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('nexus-preview-2') || '{}'); s.doorSkip = true; localStorage.setItem('nexus-preview-2', JSON.stringify(s)); });
  // a watch on the door from before the page's first line: was it ever hidden while the page started?
  await p.addInitScript(() => { window.__doorHid = 0; new MutationObserver(ms => { for (const m of ms) if (m.target.id === 'introDoor' && m.target.hidden) window.__doorHid++; })
    .observe(document, { attributes: true, subtree: true, attributeFilter: ['hidden'] }); });
  await p.reload(); await ready(p);
  const hid = await p.evaluate(() => ({ hid: window.__doorHid, shown: !document.getElementById('introDoor').hidden }));
  ok(hid.shown && hid.hid === 0, 'a household: the door stands from the first picture, never hidden, though the switch was on', hid);
  await ready(p); await passkey(p, 'Ora', ORA);
  await p.evaluate(() => window.__nx.room('settings')); await sleep(400);
  const set0 = await p.evaluate(() => ({ door: !!document.querySelector('#room [data-k="door"]'), skip: !!document.querySelector('#room [data-k="doorSkip"]'), forget: !!document.querySelector('#room [data-a="forget"]') }));
  ok(set0.door && !set0.skip && set0.forget, 'Settings, for the owner: the door\'s design and Forget, and no switch past the door', set0);

  // 6. People: adding Ida (a little, straight away), Bram (all of it) and Cleo (some), each with the owner's signature
  await p.evaluate(() => window.__nx.room('people')); await sleep(400);
  ok(/Ora \(in now\)/.test(await p.textContent('#rv-household')), 'People: the household, Ora in now');
  const five = {};
  const add = async (name, lvl, how) => { await p.click('#room .rhead [data-a="sgAdd"]'); await waitFor(p, () => document.querySelector('#sgCard [name=name]'));
    await p.fill('#sgCard [name=name]', name); await p.click(`#sgCard [data-sg="lvl"][data-v="${lvl}"]`);
    const off = await p.evaluate(() => document.querySelector('#sgCard [data-sg="pw"][data-v="none"]').disabled); const kept1 = await p.inputValue('#sgCard [name=name]');
    if (how === 'none') await p.click('#sgCard [data-sg="pw"][data-v="none"]');
    await p.click('#sgCard button[type=submit]'); const done = await card(p, new RegExp(name + ' is on the door now')); five[name] = await words(p);
    await p.click('#sgCard button[type=submit]'); await doorGone(p); await p.evaluate(() => window.__nx.room('people')); await sleep(300); return { off, kept1, done }; };
  const a1 = await add('Ida', 'little', 'none');
  ok(!a1.off && a1.kept1 === 'Ida' && a1.done, 'Ida, at A little, opening straight away (offered at A little alone)', a1);
  const a2 = await add('Bram', 'all', 'own');
  ok(a2.off && a2.done, 'Bram, at All of it, with a passkey of his own (straight away not offered)', a2);
  const a3 = await add('Cleo', 'some', 'own');
  ok(a3.off && a3.done, 'Cleo, at Some, with a passkey of her own', a3);
  ok(five.Ida.length === 0 && five.Bram.length === 5 && five.Cleo.length === 5, 'the owner is given five first-time words for Bram and for Cleo, and none for Ida', [five.Bram.join(' '), five.Cleo.join(' ')]);
  const L1 = await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-signin-people')));
  ok(L1.list.map(q => q.name + ':' + q.lvl + ':' + q.pw).join() === 'Ora:all:always,Ida:little:none,Bram:all:own,Cleo:some:own' && !!L1.sig, 'the list, signed again: Ora, Ida, Bram, Cleo', L1.list.map(q => q.name));
  const nameTwice = await (async () => { await p.click('#room .rhead [data-a="sgAdd"]'); await waitFor(p, () => document.querySelector('#sgCard [name=name]'));
    await p.fill('#sgCard [name=name]', 'cleo'); await p.click('#sgCard button[type=submit]'); const r = await refused(p, /on the door already/); await p.click('#sgCard [data-sg="back"]'); return r; })();
  ok(nameTwice, 'a name already on the door is refused, whatever its letters\' case');
  await p.evaluate(() => window.__nx.door.close()); await doorGone(p);
  const a4 = await add('Eli', 'little', 'none');
  ok(a4.done, 'Eli, at A little, opening straight away: five on the door');
  await p.click('#room .rhead [data-a="sgAdd"]'); ok(await said(p, /room for five people/), 'a sixth: the door has room for five people');
  ok(!(await p.$('#rv-household [data-a="sgAdd"]')), 'and the household offers no row to add another');

  // 7. Ida opens straight away, at A little: six rooms, no Lock now, and People out of reach
  ok(await menu(p, 'out') && (await inNow(p)) === null, 'Sign out: no one in');
  const st1 = await stars(p);
  ok(JSON.stringify(st1) === JSON.stringify([['Ora', 'Asks for a passkey'], ['Ida', 'Opens straight away'], ['Bram', 'First-time words'], ['Cleo', 'First-time words'], ['Eli', 'Opens straight away'], ['Someone else', 'Add their profile']]), 'the door: each person and how they open', st1);
  await p.screenshot({ path: OUT + 'door.png' });
  await star(p, 'Ida'); ok(await doorGone(p) && (await inNow(p)) !== 'owner', 'Ida goes in straight away');
  ok(JSON.stringify(await navRooms(p)) === JSON.stringify(['home', 'backups', 'files', 'devices', 'guide', 'settings']), 'A little: Home, Backups, Files, Devices, Guide, Settings', await navRooms(p));
  await p.evaluate(() => window.__nx.room('photos')); ok(await said(p, /does not reach Photos/) && (await p.evaluate(() => window.__nx.st.room)) !== 'photos', 'Photos is out of her reach, and she is told so');
  await p.click('#sgKey'); await sleep(250);
  ok(!(await p.$('#sgMenu [data-sgm="lock"]')) && !(await p.$('#sgMenu [data-sgm="idle"]')) && !(await p.$('#sgMenu [data-sgm="people"]')), 'one who opens straight away has no Lock now, no lock after time away, and no Manage people');
  await p.keyboard.press('Escape');
  all = await kept(p); const idaId = L1.list[1].id, idaRec = JSON.parse(all['nexus-signin-lock@' + idaId]);
  ok(!!idaRec.dev && !idaRec.dek && atob(all['nexus-signin-device']).length === 32, 'her data key is sealed with the device\'s own key (32 bytes in the app\'s own store)');

  // 8. Bram's first time: his own passkey and words; All of it, not the owner
  ok(await menu(p, 'out'), 'Sign out');
  await star(p, 'Bram'); ok(await card(p, /five first-time words for you/), 'Bram is asked for the five words the owner gave him');
  await p.fill('#sgCard [name=fw]', five.Bram.slice(0, 4).join(' ')); await p.click('#sgCard button[type=submit]'); ok(await refused(p, /That is 4 words: the owner gives five/), 'four words: told by their count');
  await p.fill('#sgCard [name=fw]', five.Cleo.join(' ')); await p.click('#sgCard button[type=submit]'); ok(await refused(p, /not Bram's first-time words/), 'Cleo\'s words do not let anyone in as Bram');
  ok((await p.inputValue('#sgCard [name=fw]')) === five.Cleo.join(' '), 'and they stay in the field');
  const bramWords = await first(p, five.Bram, BRAM); ok(await doorGone(p), 'Bram is in with his own passkey');
  ok((await navRooms(p)).length === ALL.length, 'All of it: every room');
  ok(!(await kept(p))['nexus-signin-first@' + L1.list[2].id], 'his first-time words are spent');
  await p.evaluate(() => window.__nx.room('people')); await sleep(400);
  const pp = await p.evaluate(() => ({ add: !!document.querySelector('#room [data-a="sgAdd"]'), lvl: !!document.querySelector('#room [data-a="sgLvl"]'), txt: document.getElementById('rv-household').textContent }));
  ok(!pp.add && !pp.lvl && /Bram \(in now\)/.test(pp.txt), 'in People he sees the household, but cannot add anyone or change a level', pp.txt.slice(0, 120));
  await p.evaluate(() => window.__nx.room('settings')); await sleep(400);
  const set1 = await p.evaluate(() => ({ door: !!document.querySelector('#room [data-k="door"]'), skip: !!document.querySelector('#room [data-k="doorSkip"]'), forget: !!document.querySelector('#room [data-a="forget"]') }));
  ok(!set1.door && !set1.skip && !set1.forget, 'Settings: the door\'s design and Forget are the owner\'s alone', set1);
  // his own look, sealed in his space; the device's own choices untouched
  const deskOf = id => p.evaluate(id => localStorage.getItem('nexus-signin-desk@' + id), id);
  const bramId = L1.list[2].id, before = [await p.evaluate(() => localStorage.getItem('nexus-preview-2')), await deskOf(bramId)];
  await p.evaluate(() => { window.__nx.st.pal = 'garnet'; window.__nx.apply(); }); await sleep(900);
  const after = [await p.evaluate(() => localStorage.getItem('nexus-preview-2')), await deskOf(bramId)];
  ok(after[0] === before[0] && after[1] !== before[1] && !/garnet/.test(after[1]), 'his palette is sealed in his own space; the device\'s own choices are untouched');
  // the door while he is in: Someone else is the owner's to add; Cleo waits until he signs out
  await p.evaluate(() => window.__nx.door.open(true)); await sleep(700);
  await star(p, 'Someone else'); ok(await card(p, /Only the owner adds someone/), 'Someone else, while Bram is in: only the owner adds someone');
  await p.click('#sgCard button[type=submit]'); await sleep(300);
  await star(p, 'Cleo'); ok(await card(p, /signs out first/), 'Cleo, while Bram is in: Bram signs out first');
  ok(await restarted(p, () => p.click('#sgCard button[type=submit]')), 'Sign out and go on');
  ok(await card(p, /five first-time words for you/) && /Cleo/.test(await p.textContent('#sgCard .sg-head b')), 'the door asks Cleo for her five words');
  ok((await p.evaluate(() => document.documentElement.getAttribute('data-pal'))) !== 'garnet', 'signed out, the door wears the owner\'s look, not Bram\'s');
  const cleoWords = await first(p, five.Cleo, CLEO); ok(await doorGone(p), 'Cleo is in');
  ok(JSON.stringify(await navRooms(p)) === JSON.stringify(['home', 'backups', 'files', 'photos', 'devices', 'guide', 'settings']), 'Some: Home, Backups, Files, Photos, Devices, Guide, Settings', await navRooms(p));

  // 9. Bram forgets his passkey: his ten words open his space, and he chooses another
  ok(await menu(p, 'out'), 'Sign out');
  await star(p, 'Bram'); await waitFor(p, () => document.querySelector('#sgCard [name=p]')); await p.click('#sgCard [data-sg="forgot"]');
  ok(await waitFor(p, () => document.querySelector('#sgCard [name=ph]')), 'Forgot your passkey? asks for the ten words');
  // from 0.10: the ten words checked one by one
  const phNow = () => p.inputValue('#sgCard [name=ph]');
  await p.fill('#sgCard [name=ph]', bramWords.slice(0, 9).join(' ')); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /^That is 9 words: the phrase has ten\.$/), 'nine words: told by their count', await said2(p));
  ok((await phNow()) === bramWords.slice(0, 9).join(' '), 'and the words stay in the field');
  await p.fill('#sgCard [name=ph]', bramWords.join(' ') + ' ' + cleoWords[0]); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /^That is 11 words: the phrase has ten\.$/), 'eleven words: told by their count', await said2(p));
  const mis = bramWords[3].slice(0, -1) + 'q', typedMis = bramWords.map((w, i) => i === 3 ? mis : w).join(' ');
  await p.fill('#sgCard [name=ph]', typedMis); await p.click('#sgCard button[type=submit]'); await settled(p);
  ok(new RegExp('^Word 4, \u201c' + mis + '\u201d, is not one of the words Lares gives \\(did you mean \u201c[a-z]+\u201d\\?\\)\\. Nothing was changed\\.$').test(await said2(p)),
    'a misspelt word: named by its number, with the nearest word, and nothing changed', await said2(p));
  ok((await phNow()) === typedMis, 'the words stay in the field after the refusal, so that one word can be put right');
  ok(/bad/.test(await p.getAttribute('#sgCard .sg-msg', 'class')), 'said as a refusal, in its garnet ink');
  const brit = bramWords[9] === 'harbor' ? 'armour' : 'harbour';
  await p.fill('#sgCard [name=ph]', bramWords.slice(0, 9).join(' ') + ' ' + brit); await p.click('#sgCard button[type=submit]'); await settled(p);
  ok(/^Those words do not open Bram's space\.$/.test(await said2(p)), 'a British spelling ("' + brit + '") is read as the list\'s own: it is not named as a wrong word', await said2(p));
  await p.fill('#sgCard [name=ph]', bramWords.slice(0, 9).join(' ') + ' ' + cleoWords[0]); await p.click('#sgCard button[type=submit]'); await settled(p);
  ok(await refused(p, /do not open/), 'wrong words are refused');
  ok((await phNow()) === bramWords.slice(0, 9).join(' ') + ' ' + cleoWords[0], 'and stay in the field');
  await p.fill('#sgCard [name=ph]', bramWords.join('  ').toUpperCase()); await p.click('#sgCard button[type=submit]');
  ok(await waitFor(p, () => document.querySelector('#sgCard [name=p1]')), 'his words open his space; he chooses a new passkey');
  // from 0.10: Caps Lock, told under the two passkey fields while it is on
  let cn = await capsNote(p, '#sgCard [name=p2]');
  ok(cn.on && cn.off && cn.after && cn.notes === 1, 'Caps Lock on: a note under the two passkey fields; off: gone', cn);
  ok(cn.text === 'Caps Lock is on. A passkey is told apart by its capital letters.', 'its words: "' + cn.text + '"');
  cn = await capsNote(p, '#sgCard [name=p1]'); ok(cn.on && cn.off && cn.notes === 1, 'the first field tells it too, with the same one note', cn);
  const looks = await capsLooks(p, '#sgCard [name=p1]');
  ok(looks.every(l => l.attr === l.mode && l.solid && l.ratio >= 4.5), 'the note in each of the six palettes, by day and by night: its words at 4.5 to 1 or more',
    looks.map(l => l.pal + ' ' + l.mode + ' ' + l.ratio));
  ok(['lapis', 'sapphire', 'amethyst', 'rose', 'garnet', 'onyx'].every(pal => { const d = looks.find(l => l.pal === pal && l.mode === 'day'), n = looks.find(l => l.pal === pal && l.mode === 'night');
    return d.ink !== n.ink && d.wash !== n.wash && !d.rim && n.rim; }), 'each palette: a Day look and a Night look of its own (the ink, the wash, and by night a fine gold rim)',
    looks.map(l => l.pal + ' ' + l.mode + ' ' + l.ink + ' on ' + l.wash + (l.rim ? ' rim' : '')));
  console.log('  the Caps Lock note: ' + looks.map(l => l.pal + ' ' + l.mode + ' ' + l.ratio + ':1').join(', '));
  const bramNew = await choose(p, BRAM2);
  ok(await doorGone(p), 'in with the new passkey, after ten new words');
  ok(bramNew.length === 10 && bramNew.join() !== bramWords.join(), 'the ten new words are not the old ones');
  ok((await p.evaluate(() => document.documentElement.getAttribute('data-pal'))) === 'garnet', 'his own look came back from his space');
  ok(await menu(p, 'lock'), 'Lock now');
  await waitFor(p, () => document.querySelector('#sgCard [name=p]'));
  cn = await capsNote(p, '#sgCard [name=p]'); ok(cn.on && cn.off && cn.after && cn.notes === 1, 'Caps Lock: told under the one passkey field of the door', cn);
  await p.fill('#sgCard [name=p]', BRAM); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /does not open/), 'his old passkey no longer opens it');
  await p.click('#sgCard [data-sg="forgot"]'); await waitFor(p, () => document.querySelector('#sgCard [name=ph]')); await p.fill('#sgCard [name=ph]', bramWords.join(' ')); await p.click('#sgCard button[type=submit]');
  ok(await refused(p, /Those words do not open/), 'and his old ten words are spent');
  await p.click('#sgCard [data-sg="pass"]'); await p.click('#sgCard [data-sg="back"]');
  ok(await passkey(p, 'Bram', BRAM2), 'his new one does');
  // Sign out and go on, to one who opens straight away: they go in
  await p.evaluate(() => window.__nx.door.open(true)); await sleep(700);
  await star(p, 'Eli'); ok(await card(p, /signs out first/), 'Eli, while Bram is in: Bram signs out first');
  ok(await restarted(p, () => p.click('#sgCard button[type=submit]')), 'Sign out and go on');
  ok(await doorGone(p) && (await p.evaluate(() => { const s = window.__sg.state(); return s.in && s.list.list.find(x => x.id === s.in).name; })) === 'Eli', 'and Eli, who opens straight away, is in');
  ok(await menu(p, 'out'), 'Sign out');

  // 10. the owner's hand: Cleo to All of it and back; Bram's space started again; Ida removed
  await passkey(p, 'Ora', ORA); await p.evaluate(() => window.__nx.room('people')); await sleep(400);
  await p.click('#rv-household [data-a="sgPick"][data-i="3"]'); await sleep(300);
  await p.click('#rv-household [data-a="sgLvl"][data-v="all"]'); await sleep(1500);
  let L2 = await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-signin-people')));
  ok(L2.list[3].name === 'Cleo' && L2.list[3].lvl === 'all', 'Cleo raised to All of it, signed by the owner');
  await p.click('#rv-household [data-a="sgLvl"][data-v="some"]'); await sleep(1500);
  await p.click('#rv-household [data-a="sgPick"][data-i="2"]'); await sleep(300);
  await p.click('#rv-household [data-a="sgReset"]'); await sleep(200);
  ok(/Press again/.test(await p.textContent('#rv-household')), 'starting a space again asks for a second press');
  await p.click('#rv-household [data-a="sgReset"]'); await sleep(1500);
  all = await kept(p);
  ok(!all['nexus-signin-lock@' + bramId] && !all['nexus-signin-desk@' + bramId], 'Bram\'s space starts again, empty: his record and his space are gone');
  ok((await p.$$eval('#rv-household .sg-words li', l => l.length)) === 5 && !!all['nexus-signin-first@' + bramId], 'and the owner is shown five new first-time words for him');
  await p.click('#rv-household [data-a="sgPick"][data-i="1"]'); await sleep(300);
  ok(!(await p.$('#rv-household .sg-words')), 'the words are shown until another person is chosen, and kept nowhere');
  await p.click('#rv-household [data-a="sgDrop"]'); await sleep(200); await p.click('#rv-household [data-a="sgDrop"]'); await sleep(1500);
  L2 = await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-signin-people'))); all = await kept(p);
  ok(L2.list.map(q => q.name).join() === 'Ora,Bram,Cleo,Eli' && !all['nexus-signin-lock@' + idaId], 'Ida removed, with what her space held', L2.list.map(q => q.name));

  // 11. a list changed outside Lares; then one signed with another key
  await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('nexus-signin-people')); o.list[2].lvl = 'all'; localStorage.setItem('nexus-signin-people', JSON.stringify(o)); sessionStorage.clear(); });
  await p.reload(); await ready(p); await sleep(800);
  ok(JSON.stringify((await stars(p)).map(x => x[0])) === '["Ora","Someone else"]', 'a list changed outside Lares: only the owner stands on the door', await stars(p));
  await passkey(p, 'Ora', ORA); await p.evaluate(() => window.__nx.room('people')); await sleep(400);
  ok(/changed outside Lares/.test(await p.textContent('#rv-household')), 'People tells the owner, with a key to put her own list back');
  await p.click('#rv-household [data-a="sgBack"]'); await sleep(1500);
  ok((await stars(p)).length === 5 && !(await p.evaluate(() => window.__sg.state().bad)), 'put back by her: Bram, Cleo and Eli are on the door again');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('nexus-signin-people')).list[2].lvl)) === 'some', 'and Cleo has the level the owner gave her, not the one written in');
  await p.evaluate(async () => { const o = JSON.parse(localStorage.getItem('nexus-signin-people')), s = crypto.subtle;
    const kp = await s.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); o.pub = btoa(String.fromCharCode(...new Uint8Array(await s.exportKey('spki', kp.publicKey))));
    o.list[2].lvl = 'some'; const c = JSON.stringify({ v: 2, n: o.n, g: o.g, pub: o.pub, ck: ['little', 'some', 'all'].map(l => [o.ck[l].iv, o.ck[l].ct]), list: o.list.map(q => [q.id, q.name, q.lvl, q.pw, q.added, q.ek || '', q.gr ? [q.gr.epk, q.gr.iv, q.gr.ct] : 0]) });
    o.sig = btoa(String.fromCharCode(...new Uint8Array(await s.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, new TextEncoder().encode(c)))));
    localStorage.setItem('nexus-signin-people', JSON.stringify(o)); sessionStorage.clear(); });
  await p.reload(); await ready(p); await sleep(800);
  ok(JSON.stringify((await stars(p)).map(x => x[0])) === '["Ora","Someone else"]', 'a list signed with another key: found at the door, before anyone is in (from 0.12)', await stars(p));
  await passkey(p, 'Ora', ORA); await sleep(1000);
  ok((await p.evaluate(() => window.__sg.state().bad)) === 'other', 'and the owner\'s sign-in says it is someone else\'s');
  await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#rv-household [data-a="sgBack"]'); await sleep(1500);
  ok(!(await p.evaluate(() => window.__sg.state().bad)), 'her own list put back');
  ok(await menu(p, 'out') && (await stars(p)).length === 5, 'a new start: the list checks out, and everyone is back on the door');
  ok(!errs.length, 'no errors on the page', errs.slice(0, 5));
  const away = asked.filter(u => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank');
  ok(!away.length, 'only the page itself is asked for', away.slice(0, 5));

  // 12. time, with the page's clock run forward (the same household, in a browser of its own): five wrong passkeys bring half a minute's
  // wait, for that person alone, and a new start of the page does not end it; the lock after time away, at 15 minutes and at 5; one who
  // opens straight away is never locked
  // the first browser's work is done: it is closed, so that its door, drawn in software, does not slow this one
  const kept12 = await ctx.storageState(); await ctx.close();
  const c2 = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, storageState: kept12 });
  await c2.clock.install(); const q = await c2.newPage(); const errs2 = [];
  q.on('pageerror', e => errs2.push(e.message)); q.on('console', m => { if (m.type() === 'error') errs2.push('console: ' + m.text()); });
  await q.goto(URL_); await ready(q); await sleep(600);
  await star(q, 'Cleo'); await waitFor(q, () => document.querySelector('#sgCard [name=p]'));
  for (let k = 0; k < 5; k++) { await q.fill('#sgCard [name=p]', 'wrong-' + k + '-passkey'); await q.click('#sgCard button[type=submit]');
    await waitFor(q, () => document.querySelector('#sgCard') && !document.querySelector('#sgCard .sg-busy')); await sleep(150); }
  ok(/Five wrong passkeys/.test(await q.textContent('#sgCard')), 'five wrong passkeys: half a minute\'s wait');
  await q.click('#sgCard button[type=submit]'); ok(await refused(q, /Not yet: \d+ seconds more/), 'trying again too soon is refused, with the seconds left');
  // what is checked is the new start, not this machine's speed: a page drawn in software can take longer than the half minute to start
  // again, so its clock is set to five seconds into the wait (the page itself drops a wait that would end more than half a minute from
  // its now, as after a clock set back; five seconds in, 25 are left)
  const until = await q.evaluate(() => { const k = Object.keys(localStorage).find(k => k.startsWith('nexus-signin-tries@'));
    const f = k && JSON.parse(localStorage.getItem(k)); return f && typeof f.until === 'number' ? f.until : 0; });
  ok(until > 0, 'the wait is kept in the app\'s own store, with when it ends');
  await q.reload(); await ready(q); await q.clock.setSystemTime(until - 25000); await sleep(600);
  await star(q, 'Cleo'); await waitFor(q, () => document.querySelector('#sgCard [name=p]')); await q.fill('#sgCard [name=p]', CLEO); await q.click('#sgCard button[type=submit]');
  ok(await card(q, /Five wrong passkeys/), 'a new start of the page does not end the wait: even her own passkey waits');
  await q.click('#sgCard [data-sg="back"]'); await sleep(200);
  ok(await passkey(q, 'Ora', ORA), 'meanwhile Ora goes in: the wait is Cleo\'s alone');
  await q.clock.fastForward(14 * 60 * 1000); await sleep(2500);
  ok((await inNow(q)) === 'owner', 'after 14 minutes away, Ora is still in');
  ok(await restarted(q, () => q.clock.fastForward(2 * 60 * 1000)), 'after 16 minutes away, Lares locks itself (the page starts again)');
  ok((await inNow(q)) === null && await waitFor(q, () => document.querySelector('#sgCard [name=p]') && /Ora/.test(document.querySelector('#sgCard .sg-head b').textContent)), 'no one is in, and the door asks Ora for her passkey');
  ok(await said(q, /locked itself after time away/), 'and says Lares locked itself after time away');
  await q.fill('#sgCard [name=p]', ORA); await q.click('#sgCard button[type=submit]'); await doorGone(q);
  await q.click('#sgKey'); await sleep(250); await q.click('#sgMenu [data-sgm="idle"][data-v="5"]'); await sleep(300); await q.keyboard.press('Escape');
  ok(await restarted(q, () => q.clock.fastForward(6 * 60 * 1000)), 'with 5 minutes chosen, she is locked out after 6 minutes away');
  await q.click('#sgCard [data-sg="back"]'); await sleep(200);
  await star(q, 'Eli'); await doorGone(q); await q.clock.fastForward(40 * 60 * 1000); await sleep(2500);
  ok(await q.evaluate(() => { const s = window.__sg.state(); return !!s.in && s.list.list.find(x => x.id === s.in).name === 'Eli'; }), 'Eli, who opens straight away, is still in after 40 minutes away');
  ok(await menu(q, 'out'), 'Sign out');
  await star(q, 'Cleo'); await waitFor(q, () => document.querySelector('#sgCard [name=p]')); await q.fill('#sgCard [name=p]', CLEO); await q.click('#sgCard button[type=submit]');
  ok(await doorGone(q) && (await inNow(q)) !== null, 'after the half minute, Cleo\'s own passkey opens her space');
  ok(!(await q.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('nexus-signin-tries@')))), 'and her count of wrong passkeys is cleared');
  ok(!errs2.length, 'no errors on the page, with its clock run forward', errs2.slice(0, 5));
  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
