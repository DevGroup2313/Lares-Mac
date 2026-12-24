// Checks the recovery sheet (from 0.13), and the new data key given whenever a way in changes: the sheet made, shown once and kept nowhere; the
// ten words opening nothing without it; a slip named by its row; another sheet, or its open code in the key's place, refused; one sheet used on
// two devices; the two papers tried; a passkey forgotten, twice; an older copy of the record put back, which opens nothing kept since; Lares
// stopped after each single writing of a change, and still whole; the seal opened again by Node's own cryptography, from the paper alone; the
// printed page, by Day and by Night; and those of the household who are not the owner.
// Every person is invented: Ora (the owner), Ida, Bram and Cleo.
// The parts run side by side, each in a browser context of its own: node tests/check_sheet.js <url> [part ...]
const pw = require('playwright'), nc = require('crypto');
const URL_ = process.argv[2], ONLY = process.argv.slice(3), sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ORA = 'quiet-lantern-brook-41', ORA2 = 'harbour-violet-stone-58', BRAM = 'copper-willow-tide-83', CLEO = 'marble-otter-dusk-27', REC = 'nexus-signin-lock@owner', DESK = 'nexus-signin-desk@owner';
const w = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const sel = (p, s) => w(p, s => !!document.querySelector(s), s);
const gone = p => w(p, () => document.getElementById('introDoor').hidden);
const st = p => p.evaluate(() => { const s = window.__sg.state(); return { in: s.in, held: s.held.join(), bad: s.bad, sheet: s.sheet, n: s.list && s.list.n }; });
const toast = (p, re) => w(p, re => new RegExp(re).test(document.getElementById('toast').textContent), re.source, 8000);
const says = p => p.evaluate(() => (document.querySelector('#sgCard .sg-msg') || {}).textContent || '');
const saysIt = (p, re) => w(p, re => new RegExp(re).test((document.querySelector('#sgCard .sg-msg') || {}).textContent || ''), re.source);
const star = async (p, n) => { const i = await p.evaluate(n => [...document.querySelectorAll('#ndStars .star')].findIndex(b => b.querySelector('.plate b').textContent === n), n); await p.click(`#ndStars .star[data-i="${i}"]`); };
const go = p => p.click('#sgCard button[type=submit]');
const words = p => p.$$eval('#sgCard .sg-words li', l => l.map(x => x.textContent.trim()));
const rowsOn = p => p.$$eval('#sgCard .sg-code li', l => l.map(x => x.textContent.replace(/\s/g, '')));
const store = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const put = (p, o) => p.evaluate(o => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.clear(); }, o);
const again = async p => { await p.reload(); await w(p, () => window.__sg && window.__sg.ready); await sleep(400); };
const out = async p => { await p.evaluate(() => { window.__old = 1; window.__sg.leave('out'); }); await w(p, () => !window.__old && window.__sg && window.__sg.ready); await sleep(400); };
async function ten(p) { await w(p, () => document.querySelectorAll('#sgCard .sg-words li').length === 10); const l = await words(p); await go(p); await sel(p, '#sgCard [name=w1]');
  const ab = await p.evaluate(() => [...document.querySelectorAll('#sgCard .sg-f>span:first-child')].map(e => +e.textContent.replace(/\D/g, ''))); await p.fill('#sgCard [name=w1]', l[ab[0] - 1]); await p.fill('#sgCard [name=w2]', l[ab[1] - 1]); await go(p); return l; }
async function choose(p, key) { await p.fill('#sgCard [name=p1]', key); await p.fill('#sgCard [name=p2]', key); await go(p); return ten(p); }
async function make(p, name, key) { await star(p, 'You'); await sel(p, '#sgCard [name=p1]'); await p.fill('#sgCard [name=name]', name); const l = await choose(p, key); await gone(p); return l; }
async function passkey(p, name, key) { await star(p, name); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', key); await go(p); return gone(p); }
async function add(p, name, lvl, none) { await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#room .rhead [data-a="sgAdd"]'); await sel(p, '#sgCard [name=name]'); await p.fill('#sgCard [name=name]', name);
  await p.click(`#sgCard [data-sg="lvl"][data-v="${lvl}"]`); if (none) await p.click('#sgCard [data-sg="pw"][data-v="none"]'); await go(p); await w(p, n => document.querySelector('#sgCard').textContent.includes(n + ' is on the door now'), name); const five = await words(p); await go(p); await gone(p); return five; }
async function first(p, name, five, key) { await star(p, name); await sel(p, '#sgCard [name=fw]'); await p.fill('#sgCard [name=fw]', five.join(' ')); await go(p); await sel(p, '#sgCard [name=p1]'); const l = await choose(p, key); await gone(p); return l; }
const roomPut = (p, r, o) => p.evaluate(([r, o]) => window.__sg.room.put(r, o).then(() => 'kept', e => 'refused'), [r, o]);
const roomGet = (p, r) => p.evaluate(r => window.__sg.room.get(r).then(o => o && o.note, e => 'refused'), r);
const menu = async (p, a) => { if (!await p.evaluate(() => document.getElementById('sgMenu').classList.contains('on'))) await p.click('#sgKey'); await sleep(250); if (a) await p.click(`#sgMenu [data-sgm="${a}"]`); await sleep(250); };
// the sheet made, from the menu: what stood on it
async function sheet(p, key) { await menu(p, 'sheet'); if (await p.$('#sgCard [data-sg="sheetagain"]')) await p.click('#sgCard [data-sg="sheetagain"]'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', key); await go(p); await sel(p, '#sgCard .sg-code'); const rows = await rowsOn(p), mark = await p.textContent('#sgCard .sg-ph span'); await go(p);
  await sel(p, '#sgCard [name=rw]'); const n = +(await p.textContent('#sgCard h3 + p')).replace(/\D/g, ''); await p.fill('#sgCard [name=rw]', rows[n - 1]); await go(p); await gone(p); return { rows, mark: mark.replace('Marked ', '') }; }
async function openCode(p) { await menu(p, 'sheet'); await p.click('#sgCard [data-sg="sheetcode"]'); await sel(p, '#sgCard .sg-paper.open'); const r = await rowsOn(p); await go(p); await p.click('#sgCard [data-sg="back"]'); await gone(p); return r; }
async function forgot(p, name) { await star(p, name); await sel(p, '#sgCard [name=p]'); await p.click('#sgCard [data-sg="forgot"]'); await sel(p, '#sgCard [name=ph]'); }
async function both(p, l, rows) { await p.fill('#sgCard [name=ph]', l.join(' ')); if (rows) await p.fill('#sgCard [name=sk]', rows.join('\n')); await go(p); }
const slip = s => (s[4] === '7' ? s.slice(0, 4) + '8' : s.slice(0, 4) + '7') + s.slice(5);

const PARTS = {
  // ---------- made, shown once, and kept nowhere ----------
  async made(P) { const p = await P.page(), ok = P.ok, l = await make(p, 'Ora', ORA);
    ok(await toast(p, /ten words still open your space alone/), 'Ora goes in at All of it: she is told that her ten words still open her space alone');
    ok(await roomPut(p, 'storage', { note: 'the winter ledger' }) === 'kept', 'she keeps something in Storage');
    await menu(p); ok(/My recovery sheet\s*not made yet/.test(await p.textContent('#sgMenu [data-sgm="sheet"]')), 'her menu: My recovery sheet, not made yet'); const s0 = await store(p);
    await menu(p, 'sheet'); await sel(p, '#sgCard [name=p]'); await go(p); ok(/Your passkey, please/.test(await says(p)), 'no passkey: asked for');
    await p.fill('#sgCard [name=p]', ORA2); await go(p); ok(await saysIt(p, /does not open Ora's space/), 'a wrong passkey: refused'); await p.fill('#sgCard [name=p]', ORA); await go(p); await sel(p, '#sgCard .sg-code');
    const rows = await rowsOn(p), mark = (await p.textContent('#sgCard .sg-ph span')).replace('Marked ', ''); ok(rows.length === 4 && rows.every(r => /^[0-9A-HJKMNP-TV-Z]{16}$/.test(r)) && /^[0-9A-Z]{4}$/.test(mark), 'the sheet: four rows of sixteen letters and numbers, and its mark');
    ok(JSON.stringify(await store(p)) === JSON.stringify(s0), 'until a row is typed back, nothing in the store has changed');
    await go(p); await sel(p, '#sgCard [name=rw]'); const n = +(await p.textContent('#sgCard h3 + p')).replace(/\D/g, ''); await p.fill('#sgCard [name=rw]', rows[n - 1].slice(1)); await go(p); ok(/sixteen letters and numbers: that is 15/.test(await says(p)), 'a row one letter short: told by its count');
    await p.fill('#sgCard [name=rw]', slip(rows[n - 1])); await go(p); ok(/not row \d as it was shown/.test(await says(p)), 'a row with a slip: refused');
    await p.fill('#sgCard [name=rw]', rows[n - 1].toLowerCase().replace(/(.{4})/g, '$1 ').replace(/0/g, 'o').replace(/1/g, 'l')); await go(p); await gone(p);
    ok(await toast(p, /only together with it/), 'the row in small letters, with o for 0 and l for 1: taken, and the sheet is in place'); const now = await st(p); ok(now.sheet && now.held === 'little,some,all' && now.bad === '', 'Ora is in, with every level, and with her sheet', now);
    ok(await roomGet(p, 'storage') === 'the winter ledger', 'what Storage kept opens still');
    const s1 = await store(p), all = JSON.stringify(s1), d = unrows(rows); ok(![d.toString('base64'), d.toString('base64url'), d.toString('hex'), ...rows, ...rows.map(r => r.match(/.{4}/g).join(' '))].some(x => all.toUpperCase().includes(x.toUpperCase())), 'the sheet\'s key is nowhere in what the device keeps');
    const a = JSON.parse(s0[REC]), b = JSON.parse(s1[REC]); ok(['dek', 'rec', 'phr', 'check', 'sk', 'pk', 'eks', 'pin'].every(k => a[k].ct !== b[k].ct) && s0[DESK] !== s1[DESK] && !b.old && !b.nxt && !b.turn, 'the whole record, and her own space, are sealed anew');
    ok(await p.evaluate(([a, b]) => a.list.find(q => q.id === 'owner').ek !== b.list.find(q => q.id === 'owner').ek && a.g !== b.g && a.pub === b.pub, [JSON.parse(s0['nexus-signin-people']), JSON.parse(s1['nexus-signin-people'])]), 'her pair and every level\'s key are new; the list is still signed by her');
    await menu(p); ok((await p.textContent('#sgMenu [data-sgm="sheet"]')).includes('marked ' + mark), 'her menu names the sheet by its mark'); await p.keyboard.press('Escape');
    await p.evaluate(() => window.__nx.room('people')); await sleep(300); ok((await p.textContent('#rv-private')).includes('marked ' + mark), 'People, her own space: the sheet and its mark');
    await p.evaluate(() => window.__nx.room('security')); await sleep(300); ok((await p.textContent('#rv-sign')).includes('marked ' + mark), 'Security says so too');
    // the seal, opened from the paper alone by Node's own cryptography (Argon2id by the page's, which check_keys.js holds against the reference)
    const r = b.rec, k1 = Buffer.from(await p.evaluate(([s, k]) => Array.from(LaresArgon2()(new TextEncoder().encode(s), Uint8Array.from(atob(k.salt), c => c.charCodeAt(0)), k.t, k.m, k.p, 32)), [l.join(' '), r.kdf])), e = nc.createECDH('prime256v1'); e.setPrivateKey(d);
    const spki = nc.createPublicKey({ key: Buffer.from(r.sh.epk, 'base64'), format: 'der', type: 'spki' }).export({ format: 'jwk' }), z = e.computeSecret(Buffer.concat([Buffer.from([4]), Buffer.from(spki.x, 'base64url'), Buffer.from(spki.y, 'base64url')]));
    const open = (key, aad, o) => { const c = Buffer.from(o.ct, 'base64'), g = nc.createDecipheriv('aes-256-gcm', key, Buffer.from(o.iv, 'base64')); g.setAAD(Buffer.from(aad)); g.setAuthTag(c.subarray(-16)); return Buffer.concat([g.update(c.subarray(0, -16)), g.final()]); };
    const two = (a, b) => Buffer.from(nc.hkdfSync('sha256', Buffer.concat([a, b]), Buffer.alloc(32), 'nexus-two @owner ' + r.sh.epk + ' ' + r.sh.x, 32)), refused = f => { try { f(); return false; } catch (x) { return true; } };
    const dek = open(two(k1, z), 'nexus-lock recovery2 @owner', r); ok(open(dek, 'nexus-lock check @owner', b.check).toString().split('\n')[0] === 'nexus-lock-check v1', 'Node\'s own cryptography opens the space from the two papers, by the way described');
    ok(refused(() => open(k1, 'nexus-lock recovery @owner', r)) && refused(() => open(two(k1, Buffer.alloc(32)), 'nexus-lock recovery2 @owner', r)) && refused(() => open(two(Buffer.alloc(32), z), 'nexus-lock recovery2 @owner', r)), 'and with the words alone, or the sheet alone, it does not');
    ok(e.getPublicKey().subarray(1, 33).toString('base64') === r.sh.x && (e.getPublicKey()[64] & 1) === 0, 'the open half kept is the sheet\'s own'); },

  // ---------- a passkey forgotten ----------
  async forgotten(P) { const p = await P.page(), ok = P.ok, l = await make(p, 'Ora', ORA), s = await sheet(p, ORA), code = await openCode(p), other = await fresh(p); await out(p);
    await forgot(p, 'Ora'); ok((await p.textContent('#sgCard')).includes('marked ' + s.mark), 'Forgot your passkey asks for both papers, and names the sheet by its mark');
    await both(p, l); ok(/Type the four rows/.test(await says(p)), 'the ten words alone: the four rows are asked for');
    const bad = s.rows.slice(); bad[2] = slip(bad[2]); await both(p, l, bad); ok(await saysIt(p, /^Row 3 is not as on the sheet/), 'a slip in the third row: named', await says(p));
    bad[0] = slip(bad[0]); await both(p, l, bad); ok(await saysIt(p, /^Rows 1 and 3 are not/), 'two slips: both rows named'); await both(p, l, [s.rows[0], s.rows[1].slice(2), s.rows[2], s.rows[3]]); ok(await saysIt(p, /^Row 2 has 14/), 'a row too short: named, with its count');
    await both(p, l, s.rows.slice(0, 3)); ok(await saysIt(p, /That is 48 letters and numbers/), 'three rows of the four: told by the count'); await both(p, l, [s.rows[0].slice(0, 15) + 'U', ...s.rows.slice(1)]); ok(await saysIt(p, /There is a U in row 1/), 'a U, which no sheet has: said');
    await both(p, l, code); ok(await saysIt(p, /That is the sheet's open code/), 'the open code in the key\'s place: said, and refused');
    await both(p, l, other); ok(await saysIt(p, /do not open Ora's space together. The sheet asked for is marked/), 'the right words with another true sheet: refused'); ok((await p.inputValue('#sgCard [name=sk]')).length > 60, 'and what was typed stays, to be put right');
    const wrong = l.slice(); [wrong[0], wrong[1]] = [wrong[1], wrong[0]]; await both(p, wrong, s.rows); ok(await saysIt(p, /do not open/), 'the right sheet with two words changed about: refused');
    await both(p, l, [s.rows.join('')]); ok(await sel(p, '#sgCard [name=p1]'), 'both papers, the rows run together: they open'); const l2 = await choose(p, ORA2); await gone(p); const now = await st(p); ok(now.in === 'owner' && now.sheet && now.held === 'little,some,all' && !now.bad, 'a new passkey and ten new words; the same sheet stays', now);
    await out(p); await forgot(p, 'Ora'); await both(p, l, s.rows); ok(await saysIt(p, /do not open/), 'the old ten words, with the sheet: spent'); await both(p, l2, s.rows); ok(await sel(p, '#sgCard [name=p1]'), 'the new ten, with the same sheet: they open');
    await again(p); ok(await passkey(p, 'Ora', ORA2), 'left there, nothing has changed: the passkey opens'); await menu(p, 'sheet'); await go(p); await sel(p, '#sgCard [name=sk]'); const s0 = await store(p); await both(p, l2, bad); await saysIt(p, /not as on the sheet/); await both(p, l2, s.rows);
    ok(await saysIt(p, /Both papers are right/) && JSON.stringify(await store(p)) === JSON.stringify(s0), 'Try my two papers: both right, and nothing changed'); await p.click('#sgCard [data-sg="back"]'); ok(await gone(p), 'Back, from a card opened inside, goes back inside');
    const s2 = await sheet(p, ORA2); ok(s2.mark !== s.mark || s2.rows[0] !== s.rows[0], 'a new sheet made'); await out(p); await forgot(p, 'Ora'); await both(p, l2, s.rows); ok(await saysIt(p, /do not open/), 'the sheet it replaced opens nothing'); await both(p, l2, s2.rows); ok(await sel(p, '#sgCard [name=p1]'), 'the new one does'); },

  // ---------- an older copy of the record, put back ----------
  async older(P) { const p = await P.page(), ok = P.ok, l = await make(p, 'Ora', ORA); await roomPut(p, 'storage', { note: 'before' }); await p.evaluate(() => { window.__nx.st.gold = 'rose'; window.__nx.apply(); }); const s0 = await store(p); const s = await sheet(p, ORA); await roomPut(p, 'storage', { note: 'since then' }); await sleep(500); const s1 = await store(p); await out(p);
    await put(p, { ...s1, [REC]: s0[REC] }); await again(p); await forgot(p, 'Ora'); ok(!await p.$('#sgCard [name=sk]'), 'the record as it was before the sheet, put back: it asks for the ten words alone'); await both(p, l); await sel(p, '#sgCard [name=p1]'); await choose(p, 'thief-in-the-night-66'); await gone(p);
    ok(await roomGet(p, 'storage') === 'refused', 'the ten words open that old record, and nothing kept since: Storage stays sealed'); ok((await st(p)).bad !== '', 'and Lares says that the list is not as it was signed');
    await put(p, s1); await again(p); await passkey(p, 'Ora', ORA); await menu(p, 'pass'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', ORA); await choose(p, ORA2); await gone(p); await roomPut(p, 'storage', { note: 'later still' }); await sleep(400); const s2 = await store(p);
    ok(await toast(p, /new passkey and your new ten words/) && (await st(p)).sheet, 'the passkey changed: the sheet stays in place'); await out(p); await put(p, { ...s2, [REC]: s1[REC] }); await again(p); await passkey(p, 'Ora', ORA); ok(await roomGet(p, 'storage') === 'refused', 'the record of before, with the old passkey: nothing kept since opens');
    await put(p, s2); await again(p); ok(await passkey(p, 'Ora', ORA2) && await roomGet(p, 'storage') === 'later still' && !(await st(p)).bad, 'put right again: the new passkey opens it all'); },

  // ---------- Lares stopped after each single writing ----------
  async stopped(P) { const p = await P.page(), ok = P.ok; await make(p, 'Ora', ORA); await roomPut(p, 'storage', { note: 'the winter ledger' }); await p.evaluate(() => { window.__nx.st.gold = 'rose'; window.__nx.st.navCollapsed = true; window.__nx.apply(); }); await menu(p); await p.click('#sgMenu [data-sgm="idle"][data-v="30"]'); await p.keyboard.press('Escape'); await sleep(600);
    const watch = () => p.evaluate(() => { const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }; window.__snaps = []; if (window.__set) return; window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { window.__set.call(this, k, v); if (this === localStorage && /^nexus-signin/.test(k)) window.__snaps.push([k, snap()]); }; });
    const look = p => p.evaluate(() => { const s = window.__nx.st; return [s.gold, s.navCollapsed].join(); }), want = await look(p);
    const tryAll = async (what, snaps, key) => { let good = 0, bad = []; const q = await Promise.all([0, 1, 2].map(() => P.page())); await Promise.all(q.map(async (g, j) => { for (let i = j; i < snaps.length; i += 3) { await put(g, snaps[i][1]); await again(g); const inn = await passkey(g, 'Ora', key), s = await st(g), room = await roomGet(g, 'storage'), l = await look(g);
        const right = inn && s.held === 'little,some,all' && !s.bad && room === 'the winter ledger' && l === want, r = JSON.parse((await store(g))[REC]); if (right && !r.old && !r.nxt && !r.turn && r.idle === 30) good++; else bad.push([snaps[i][0], inn, s, room, l, Object.keys(r).join()]); } }));
      ok(snaps.length > 3 && !bad.length, what + ': stopped after each of its ' + snaps.length + ' writings, everything still opens, with her look, and the change is finished', bad); };
    await watch(); await sheet(p, ORA); await sleep(500); const a = await p.evaluate(() => window.__snaps); await watch(); await menu(p, 'pass'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', ORA); await choose(p, ORA2); await gone(p); await sleep(500); const b = await p.evaluate(() => window.__snaps);
    await Promise.all([tryAll('a sheet made', a, ORA), tryAll('a passkey changed', b, ORA2)]); },

  // ---------- one sheet for two devices ----------
  async devices(P) { const ok = P.ok, a = await P.page(), b = await P.page(); await make(a, 'Ora', ORA); const s = await sheet(a, ORA), code = await openCode(a), l = await make(b, 'Ora', ORA2);
    await menu(b, 'sheet'); await b.click('#sgCard [data-sg="sheethave"]'); await sel(b, '#sgCard [name=oc]'); const use = async (rows, key) => { await b.fill('#sgCard [name=oc]', rows.join('\n')); await b.fill('#sgCard [name=p]', key); await go(b); };
    await use(s.rows, ORA2); ok(await saysIt(b, /That is the sheet's key: keep it on paper/), 'another device: the key typed in the open code\'s place is refused, and said'); await use([slip(code[0]), ...code.slice(1)], ORA2); ok(await saysIt(b, /^Row 1 is not/), 'a slip in the open code: its row named');
    await use(code, ORA); ok(await saysIt(b, /That passkey does not open/) && (await b.inputValue('#sgCard [name=oc]')).length > 60, 'a wrong passkey: refused, and the code typed stays'); await use(code, ORA2); await gone(b); ok((await st(b)).sheet && await toast(b, /only together with it/), 'the open code and the passkey: the same sheet serves here');
    await out(b); await forgot(b, 'Ora'); ok((await b.textContent('#sgCard')).includes('marked ' + s.mark), 'the same mark'); await both(b, l, s.rows); ok(await sel(b, '#sgCard [name=p1]'), 'this device\'s ten words with the one sheet: they open'); },

  // ---------- the others of the household ----------
  async others(P) { const p = await P.page(), ok = P.ok; await make(p, 'Ora', ORA); const fb = await add(p, 'Bram', 'all'), fc = await add(p, 'Cleo', 'some'); await add(p, 'Ida', 'little', 1); await roomPut(p, 'storage', { note: 'the winter ledger' }); await sheet(p, ORA); await out(p);
    const lb = await first(p, 'Bram', fb, BRAM); ok(await toast(p, /ten words still open your space alone/) && await roomGet(p, 'storage') === 'the winter ledger', 'Bram, at All of it, goes in after Ora\'s sheet: the levels\' new keys reach him, and he is told of the sheet');
    const s = await sheet(p, BRAM); ok((await st(p)).sheet && (await st(p)).held === 'little,some,all' && await roomGet(p, 'storage') === 'the winter ledger', 'he makes his own'); await out(p); await forgot(p, 'Bram'); await both(p, lb, s.rows); ok(await sel(p, '#sgCard [name=p1]'), 'his ten words and his sheet open his space'); await again(p);
    await first(p, 'Cleo', fc, CLEO); ok(await toast(p, /Cleo/) && !/still open your space alone/.test(await p.textContent('#toast')), 'Cleo, at Some, goes in and is not pressed'); await menu(p); ok(!!await p.$('#sgMenu [data-sgm="sheet"]'), 'but may make one, from her menu'); await out(p);
    await star(p, 'Ida'); await gone(p); await menu(p); ok(!await p.$('#sgMenu [data-sgm="sheet"]'), 'Ida opens straight away: she has no words, and no sheet'); await out(p); ok(await passkey(p, 'Ora', ORA) && !(await st(p)).bad, 'Ora goes in still');
    await menu(p, 'sheet'); await p.click('#sgCard [data-sg="sheetagain"]'); for (let i = 0; i < 5; i++) { await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', CLEO); await go(p); await w(p, () => !document.querySelector('#sgCard .sg-busy')); }
    ok(/Five wrong passkeys/.test(await p.textContent('#sgCard')), 'five wrong passkeys at the sheet: the wait'); await go(p); ok(/Not yet/.test(await says(p)), 'and it holds'); },

  // ---------- the paper ----------
  async paper(P) { const p = await P.page(), ok = P.ok; await make(p, 'Ora', ORA); await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
    for (const mode of ['day', 'night']) { await p.evaluate(m => { window.__nx.st.mode = m; window.__nx.apply(); }, mode); await menu(p, 'sheet'); await p.fill('#sgCard [name=p]', ORA); await go(p); await sel(p, '#sgCard .sg-code'); const rows = await rowsOn(p); await p.click('#sgCard [data-sg="print"]'); await sleep(250);
      await p.emulateMedia({ media: 'print' }); const v = await p.evaluate(() => { const e = document.getElementById('sgPaper'), c = getComputedStyle(e.querySelector('h1')), seen = [...document.body.children].filter(x => getComputedStyle(x).display !== 'none' && !/^(SCRIPT|STYLE)$/.test(x.tagName)).map(x => x.id); return { seen, col: c.color, bg: getComputedStyle(document.body).backgroundColor + getComputedStyle(e).backgroundColor, code: [...e.querySelectorAll('.sg-code')].map(o => [...o.querySelectorAll('li')].map(l => l.textContent.replace(/\s/g, ''))) }; });
      const pdf = await p.pdf({ format: 'A4' }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; if (process.env.PICS) require('fs').writeFileSync(process.env.PICS + '/sheet_' + mode + '.pdf', pdf); await p.emulateMedia({ media: null });
      ok(v.seen.join() === 'sgPaper' && v.code[0].join() === rows.join() && v.code[1].length === 4 && pages === 1, mode + ': printed, the sheet alone, on one page, with its key and its open code', [v.seen, pages]); P[mode] = v; ok(/255, 255, 255/.test(v.bg), mode + ': on white paper', v.bg);
      await p.click('#sgCard [data-sg="sheetmake"]'); ok(!await p.$('#sgPaper') && !await p.evaluate(() => document.documentElement.classList.contains('sg-print')), mode + ': Back, and nothing of it is left in the page'); await p.click('#sgCard [data-sg="back"]'); await gone(p); }
    ok(P.day.col !== P.night.col && await p.evaluate(() => window.__printed) === 2, 'the inks of Day and of Night are their own', [P.day.col, P.night.col]);
    const f = await P.page({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15', viewport: { width: 390, height: 844 } }); await make(f, 'Ora', ORA); await menu(f, 'sheet'); await f.fill('#sgCard [name=p]', ORA); await go(f); await sel(f, '#sgCard .sg-code'); ok(!await f.$('#sgCard [data-sg="print"]') && /make it on a computer/.test(await f.textContent('#sgCard')), 'a telephone: no Print key; to write by hand, or by a computer\'s sheet');
    ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#sgCard .sg-code li')].every(l => l.scrollWidth <= l.clientWidth)), 'and the rows fit its width'); }
};
// another true sheet, made in the page by its own functions' rules, without the page's help
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function unrows(rows) { return Buffer.concat(rows.map(r => { let v = 0n; for (const c of r) v = v * 32n + BigInt(B32.indexOf(c)); return Buffer.from(v.toString(16).padStart(20, '0'), 'hex').subarray(0, 8); })); }
async function fresh() { let e; do { e = nc.createECDH('prime256v1'); e.generateKeys(); } while (e.getPublicKey()[64] & 1); const d = Buffer.concat([Buffer.alloc(32), e.getPrivateKey()]).subarray(-32);
  return [1, 2, 3, 4].map(n => { const u = d.subarray(n * 8 - 8, n * 8), h = nc.createHash('sha256').update('lares-sheet key ' + n + ' ').update(u).digest().subarray(0, 2); let v = BigInt('0x' + Buffer.concat([u, h]).toString('hex')), s = ''; for (let i = 0; i < 16; i++) { s = B32[Number(v % 32n)] + s; v /= 32n; } return s; }); }

(async () => { const t0 = Date.now(), b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(Object.keys(PARTS).filter(k => !ONLY.length || ONLY.includes(k)).map(async k => { const errs = [], ctxs = [];
    const P = { ok: (c, m, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + '[' + k + '] ' + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); },
      page: async o => { const c = await b.newContext({ viewport: { width: 1280, height: 860 }, ...(o || {}) }), p = await c.newPage(); ctxs.push(c);
        // the drawings are checked elsewhere: here the still pictures stand in their place, so that the parts can run side by side
        await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments); }; }); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', r => { if (!r.url().startsWith(URL_.replace(/\/[^/]*$/, '')) && !/^(data|blob):/.test(r.url())) errs.push('asked ' + r.url()); });
        await p.goto(URL_); await w(p, () => window.__sg && window.__sg.ready); await sleep(400); return p; } };
    try { await PARTS[k](P); } catch (e) { P.ok(false, 'the part ran to its end', String(e).slice(0, 400)); }
    P.ok(!errs.filter(e => !/favicon/.test(e)).length, 'no errors on the page, and nothing asked of any other address', errs.slice(0, 3)); for (const c of ctxs) await c.close(); }));
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed  (' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(fail ? 1 : 0); })();
