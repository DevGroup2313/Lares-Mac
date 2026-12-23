// Checks Lares' keys (from 0.12), by attacking them as one who can write the app's own store would, and by moving an older household over:
// Argon2id against the reference implementation's answers; which passkeys are refused; a level as a key (what a room keeps is sealed, and
// a list or a page that says more opens nothing); a stranger's list put in the household's place; an older list put back, by itself and with
// everything that marks it; a list taken away; a passkey changed; a household Lares 0.11 made (tests/household_0_11.json), moved over; Lares
// where Argon2id cannot run; and the page's own rules (no other script runs, and nothing is asked of any address).
// What it also shows, so that no one is misled: one who puts a whole earlier day back opens what they could open that day, and no more.
// Every person is invented: Ora (the owner), Ida, Bram, Cleo, and a stranger who calls himself Ora too.
// The parts run side by side, each in a browser context of its own: node tests/check_keys.js <url> [part ...]
const pw = require('playwright'), fs = require('fs'), path = require('path');
const URL_ = process.argv[2], ONLY = process.argv.slice(3), sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ORA = 'quiet-lantern-brook-41', BRAM = 'copper-willow-tide-83', CLEO = 'marble-otter-dusk-27', FOE = 'velvet-anchor-storm-90';
// made by the reference implementation (argon2-cffi): passkey, salt, passes, memory in KB, lanes, the answer
const VEC = [["quiet-lantern-brook-41", "000102030405060708090a0b0c0d0e0f", 2, 19456, 1, "c3cbcc0ab1c53ceb44c4683dc10d42adb860a08455cf426c6afd93079eaea4e2"], ["été à Çà", "ffffffffffffffffffffffffffffffff", 3, 65536, 1, "c49464508896c9bd9ee4e270ecdf7b5287bd5f4408a95285787ea4237a4dc26c"], ["pppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppp", "6465666768696a6b6c6d6e6f70717273", 1, 8, 1, "415d6b5d45b1e3e241f6e95fd458f04f68b5f80f107d7d59cce839c271919c2d"], ["chapel dawn lotus latch canoe", "30313233343536373839616263646566", 2, 47104, 1, "7c08f4354853a6e204ee67393e0bb3cdcce489979f6317a62016a6726f01070c"], ["four lanes", "00000000000000000000000000000000", 3, 1024, 4, "a0f17c0167af5439c6ccbfe685d1fd8fe58d154e2b10d05327509620f04031eb"]];
const w = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const sel = (p, s) => w(p, s => !!document.querySelector(s), s);
const gone = p => w(p, () => document.getElementById('introDoor').hidden);
const st = p => p.evaluate(() => { const s = window.__sg.state(); return { in: s.in, held: s.held, bad: s.bad, kdf: s.kdf, v: s.list && s.list.v, n: s.list && s.list.n, who: s.list && s.list.list.map(q => q.name) }; });
const toast = (p, re) => w(p, re => new RegExp(re).test(document.getElementById('toast').textContent), re.source, 8000);
const cardSays = (p, re) => w(p, re => new RegExp(re).test((document.querySelector('#sgCard') || {}).textContent || ''), re.source);
const stars = p => p.$$eval('#ndStars .star', l => l.map(b => [b.querySelector('.plate b').textContent, (b.querySelector('.st span:last-child') || {}).textContent || '']));
const star = async (p, n) => { const i = await p.evaluate(n => [...document.querySelectorAll('#ndStars .star')].findIndex(b => b.querySelector('.plate b').textContent === n), n); await p.click(`#ndStars .star[data-i="${i}"]`); };
const go = p => p.click('#sgCard button[type=submit]');
const words = p => p.$$eval('#sgCard .sg-words li', l => l.map(x => x.textContent.trim()));
const store = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const put = (p, o, only) => p.evaluate(([o, only]) => { if (!only) localStorage.clear(); for (const k in o) { if (o[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, o[k]); } sessionStorage.clear(); }, [o, only]);
const again = async p => { await p.reload(); await w(p, () => window.__sg && window.__sg.ready); await sleep(500); };
const out = async p => { await p.evaluate(() => { window.__old = 1; window.__sg.leave('out'); }); await w(p, () => !window.__old && window.__sg && window.__sg.ready); await sleep(500); };
async function choose(p, key) { await p.fill('#sgCard [name=p1]', key); await p.fill('#sgCard [name=p2]', key); await go(p); return ten(p); }
async function ten(p) { await w(p, () => document.querySelectorAll('#sgCard .sg-words li').length === 10); const l = await words(p); await go(p); await sel(p, '#sgCard [name=w1]');
  const ab = await p.evaluate(() => [...document.querySelectorAll('#sgCard .sg-f>span:first-child')].map(e => +e.textContent.replace(/\D/g, ''))); await p.fill('#sgCard [name=w1]', l[ab[0] - 1]); await p.fill('#sgCard [name=w2]', l[ab[1] - 1]); await go(p); return l; }
async function make(p, name, key) { await star(p, 'You'); await sel(p, '#sgCard [name=p1]'); await p.fill('#sgCard [name=name]', name); await choose(p, key); return gone(p); }
async function add(p, name, lvl, none) { await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#room .rhead [data-a="sgAdd"]'); await sel(p, '#sgCard [name=name]'); await p.fill('#sgCard [name=name]', name);
  await p.click(`#sgCard [data-sg="lvl"][data-v="${lvl}"]`); if (none) await p.click('#sgCard [data-sg="pw"][data-v="none"]'); await go(p); await cardSays(p, new RegExp(name + ' is on the door now')); const five = await words(p); await go(p); await gone(p); return five; }
async function first(p, name, five, key) { await star(p, name); await sel(p, '#sgCard [name=fw]'); await p.fill('#sgCard [name=fw]', five.join(' ')); await go(p); await sel(p, '#sgCard [name=p1]'); await choose(p, key); return gone(p); }
async function passkey(p, name, key) { await star(p, name); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', key); await go(p); return gone(p); }
const roomPut = (p, r, o) => p.evaluate(([r, o]) => window.__sg.room.put(r, o).then(() => 'kept', e => 'refused: ' + e.message), [r, o]);
const roomGet = (p, r) => p.evaluate(r => window.__sg.room.get(r).then(o => o, e => 'refused: ' + (e.message || e.name)), r);
const pickOf = async (p, name) => { await p.evaluate(() => window.__nx.room('people')); await sleep(300); const i = await p.evaluate(n => window.__sg.state().list.list.findIndex(q => q.name === n), name); await p.click(`#rv-household [data-a="sgPick"][data-i="${i}"]`); await sleep(250); };
const quiet = async p => { await sleep(300); await w(p, () => !document.querySelector('#sgCard .sg-busy')); await sleep(200); };

// one household, made once and copied into each part that needs it: Ora, Bram (all), Cleo (some) and Ida (a little, straight away), each of
// whom has been in, with something kept in a room of each level
let HOUSE = null;
const house = P => HOUSE || (HOUSE = (async () => { const p = await P.page(), ok = P.ok; ok(await make(p, 'Ora', ORA), 'Ora makes Lares hers'); const fb = await add(p, 'Bram', 'all'), fc = await add(p, 'Cleo', 'some'); await add(p, 'Ida', 'little', 1);
  ok((await roomPut(p, 'storage', { note: 'the winter ledger' })) === 'kept' && (await roomPut(p, 'photos', { note: 'the lake' })) === 'kept' && (await roomPut(p, 'home', { note: 'the hall' })) === 'kept', 'Ora keeps something in a room of each level');
  await out(p); ok(await first(p, 'Cleo', fc, CLEO), 'Cleo goes in, at Some'); await out(p); ok(await first(p, 'Bram', fb, BRAM), 'Bram goes in, at All of it'); await out(p); const s = await store(p); await p.context().close(); return s; })());
const moved = async P => { const s = await house(P), p = await P.page(); await put(p, s); await again(p); return p; };

const PARTS = {
  // ---------- Argon2id, and what a passkey may be ----------
  async argon(P) { const p = await P.page(), ok = P.ok;
    for (const [s, salt, t, m, l, want] of VEC) { const got = await p.evaluate(([s, salt, t, m, l]) => { const u = Uint8Array.from(salt.match(/../g), x => parseInt(x, 16)); return Array.from(LaresArgon2()(new TextEncoder().encode(s), u, t, m, l, 32)).map(x => x.toString(16).padStart(2, '0')).join(''); }, [s, salt, t, m, l]);
      ok(got === want, 'Argon2id gives the reference implementation\'s answer: ' + m + ' KB, ' + t + ' passes, ' + l + (l === 1 ? ' lane' : ' lanes')); }
    await star(p, 'You'); await sel(p, '#sgCard [name=p1]'); await p.fill('#sgCard [name=name]', 'Ora');
    const says = async v => { await p.fill('#sgCard [name=p1]', v); return p.textContent('#sgCard .sg-msg'); };
    for (const v of ['aaaaaaaa', 'elevenchars', 'aaaaaaaaaaaa', 'abababababab', 'password1234', 'P@ssw0rd2026', 'qwertyuiop123', 'letmeinletme1', 'ora ora ora 12', 'iloveyou2026!', 'azertyuiop99', 'abcdefghijkl', '123456789012', 'Lares-household', 'December1984!'])
      { const s = await says(v); ok(s !== 'A good passkey.' && /Suggest five words$/.test(s), 'refused, and five words offered: ' + v, s); }
    for (const v of ['quiet-lantern-brook-41', 'my dog ate nine pears', 'Tr0ub4dor&3xyzK', 'vq8#Lm2!xTz9', 'le chat gris dort encore'])
      { const s = await says(v); ok(s === 'A good passkey.', 'taken: ' + v, s); }
    await p.fill('#sgCard [name=p1]', ''); const five = new Set(); for (let i = 0; i < 30; i++) { await p.evaluate(() => document.querySelector('#sgCard [data-sg="suggest"]').click()); five.add(await p.inputValue('#sgCard [name=p1]')); }
    ok(five.size === 30 && [...five].every(x => x.split('-').length === 5), 'thirty suggestions: thirty different sets of five words'); },

  // ---------- a level is a key ----------
  async level(P) { const p = await moved(P), ok = P.ok;
    const s = await store(p); ok(!/winter ledger|the lake|the hall/.test(JSON.stringify(s)), 'none of it is in the clear');
    await passkey(p, 'Cleo', CLEO); let now = await st(p);
    ok(now.held.join() === 'little,some', 'and holds the keys of A little and Some, not of All of it', now.held);
    ok((await roomGet(p, 'photos')).note === 'the lake' && (await roomGet(p, 'home')).note === 'the hall', 'Photos and Home open to her');
    ok(/^refused/.test(await roomGet(p, 'storage')) && /^refused/.test(await roomPut(p, 'storage', { a: 1 })), 'Storage does not, neither to read nor to write');
    const forged = await p.evaluate(async () => { const l = window.__sg.state().list; const c = l.list.find(q => q.name === 'Cleo'), was = c.lvl; c.lvl = 'all'; window.__nx.room('storage'); const r = { room: window.__nx.st.room, got: await window.__sg.room.get('storage').then(() => 'opened', e => 'refused') }; c.lvl = was; return r; });
    ok(forged.room !== 'storage' && forged.got === 'refused', 'the page made to say she is at All of it: the room stays shut, and what it keeps stays sealed', forged);
    await out(p); await star(p, 'Ida'); await gone(p); now = await st(p); ok(now.held.join() === 'little' && /^refused/.test(await roomGet(p, 'photos')), 'Ida, straight away: the key of A little alone', now.held);
    await out(p); ok(await passkey(p, 'Bram', BRAM) && (await roomGet(p, 'storage')).note === 'the winter ledger', 'Bram, at All of it: Storage opens to him');
    await out(p); await passkey(p, 'Ora', ORA); 
    // raised, and brought down
    await pickOf(p, 'Cleo'); await p.click('#rv-household [data-a="sgLvl"][data-v="all"]'); await w(p, () => window.__sg.state().list.list[2].lvl === 'all'); await sleep(300); await out(p); await passkey(p, 'Cleo', CLEO);
    ok((await st(p)).held.length === 3 && (await roomGet(p, 'storage')).note === 'the winter ledger', 'Cleo raised to All of it: Storage opens to her, with no new words needed'); await out(p);
    await passkey(p, 'Ora', ORA); await pickOf(p, 'Cleo'); await p.click('#rv-household [data-a="sgLvl"][data-v="little"]'); await w(p, () => window.__sg.state().list.list[2].lvl === 'little'); await sleep(300); await out(p); await passkey(p, 'Cleo', CLEO);
    ok((await st(p)).held.join() === 'little' && /^refused/.test(await roomGet(p, 'storage')) && /^refused/.test(await roomGet(p, 'photos')), 'brought down to A little: Storage and Photos are shut to her'); await out(p); },

  // ---------- a stranger's list in the household's place, and no list at all ----------
  async stranger(P) { const p = await moved(P), ok = P.ok; let now, s; const before = await store(p);
    // a stranger makes a Lares of his own elsewhere, calls himself Ora, and puts his list, his mark and his man's record in the household's place
    const f = await P.page(); await make(f, 'Ora', FOE); const ff = await add(f, 'Stranger', 'all'); await out(f); await first(f, 'Stranger', ff, FOE); await out(f); const foe = await store(f); await f.context().close();
    const sid = JSON.parse(foe['nexus-signin-people']).list[1].id;
    await put(p, { 'nexus-signin-people': foe['nexus-signin-people'] }, 1); await again(p);
    ok((await st(p)).bad === 'other' && JSON.stringify((await stars(p)).map(x => x[0])) === '["Ora","Someone else"]', 'his list alone: found at the door, and only Ora can go in', await stars(p));
    await star(p, 'Someone else'); ok(await toast(p, /owner goes in first/), 'and no one can be added until it is put right');
    await put(p, { 'nexus-signin-mark': foe['nexus-signin-mark'], ['nexus-signin-lock@' + sid]: foe['nexus-signin-lock@' + sid] }, 1); await again(p);
    ok((await stars(p)).some(x => x[0] === 'Stranger'), 'his list with its mark and his man\'s record: the door alone cannot tell');
    ok(await passkey(p, 'Stranger', FOE), 'his man goes in, to an empty Lares of the stranger\'s own');
    ok(/^refused/.test(await roomGet(p, 'storage')) && /^refused/.test(await roomGet(p, 'home')), 'and nothing the household keeps opens to him, in any room');
    await out(p); await passkey(p, 'Ora', ORA); await sleep(500); now = await st(p); ok(now.bad === 'other' && now.in === 'owner', 'Ora goes in, and is told the list is not hers', now.bad);
    ok(await toast(p, /put there by someone else/), 'in those words'); ok((await roomGet(p, 'storage')).note === 'the winter ledger', 'her own keys still open what she kept');
    await p.evaluate(() => window.__nx.room('people')); await sleep(300); const n0 = JSON.parse(before['nexus-signin-people']).n; await p.click('#rv-household [data-a="sgBack"]'); await w(p, () => !window.__sg.state().bad); await sleep(300);
    now = await st(p); s = await store(p); ok(now.who.join() === 'Ora,Bram,Cleo,Ida' && now.n > n0 && !s['nexus-signin-lock@' + sid], 'she puts her list back: the stranger is gone, with his record, and the number has grown', [n0, now.n]);
    ok((await roomGet(p, 'storage')).note === 'the winter ledger', 'and what the rooms keep opens under the new keys');
    await out(p); ok(await passkey(p, 'Cleo', CLEO) && (await st(p)).held.join() === 'little,some' && (await roomGet(p, 'photos')).note === 'the lake', 'Cleo goes in as before');
    await out(p);
    // the list taken away: not taken for a first start
    await put(p, { 'nexus-signin-people': null, 'nexus-signin-mark': null }, 1); await again(p); ok((await st(p)).bad === 'gone' && (await stars(p))[0][0] === 'The owner', 'the list taken away: Lares does not begin anew, and asks for the owner', await stars(p));
    await passkey(p, 'The owner', ORA); await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#rv-household [data-a="sgBack"]'); await w(p, () => !window.__sg.state().bad); await sleep(300);
    ok((await st(p)).who.join() === 'Ora,Bram,Cleo,Ida', 'and Ora puts it back from her own space'); },

  // ---------- an older list ----------
  async older(P) { const p = await moved(P), ok = P.ok;
    // Bram is removed; then the list of the day before is put back
    const day1 = await store(p); await passkey(p, 'Ora', ORA); await pickOf(p, 'Bram'); await p.click('#rv-household [data-a="sgDrop"]'); await sleep(200); await p.click('#rv-household [data-a="sgDrop"]'); await w(p, () => window.__sg.state().list.list.length === 3); await sleep(500);
    await roomPut(p, 'storage', { note: 'the spring ledger' }); await out(p); await passkey(p, 'Cleo', CLEO); await out(p); const day2 = await store(p), bid = JSON.parse(day1['nexus-signin-people']).list[1].id;
    ok(!day2['nexus-signin-lock@' + bid] && Object.keys(JSON.parse(day2['nexus-signin-room@storage']).w).length === 1, 'Bram removed: his record is gone, and the rooms\' old seals with it');
    await put(p, { 'nexus-signin-people': day1['nexus-signin-people'], ['nexus-signin-lock@' + bid]: day1['nexus-signin-lock@' + bid] }, 1); await again(p);
    ok((await st(p)).bad === 'older' && !(await stars(p)).some(x => x[0] === 'Bram'), 'yesterday\'s list put back, with Bram\'s record: found at the door, and Bram does not stand on it');
    await put(p, { 'nexus-signin-mark': day1['nexus-signin-mark'] }, 1); await again(p);
    await star(p, 'Cleo'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', CLEO); await go(p); ok(await toast(p, /older list of the household was put back/) && (await st(p)).in === null, 'with its mark as well: Cleo\'s own record knows better, and she is told');
    await put(p, { 'nexus-signin-mark': day1['nexus-signin-mark'] }, 1); await again(p); ok(await passkey(p, 'Bram', BRAM), 'Bram, with his record of that day, can go in to that day\'s Lares');
    ok(/^refused/.test(await roomGet(p, 'storage')), 'but nothing kept since he was removed opens to him');
    await out(p); await passkey(p, 'Ora', ORA); ok((await st(p)).bad === 'older', 'Ora is told an older list was put back'); await p.evaluate(() => window.__nx.room('people')); await sleep(300); await p.click('#rv-household [data-a="sgBack"]'); await w(p, () => !window.__sg.state().bad); await sleep(300);
    ok((await st(p)).who.join() === 'Ora,Cleo,Ida' && (await roomGet(p, 'storage')).note === 'the spring ledger', 'she puts hers back: Bram is out again, and the rooms open to her'); await out(p); },

  // ---------- a household Lares 0.11 made, moved over ----------
  async move(P) { const p = await P.page(), ok = P.ok, F = JSON.parse(fs.readFileSync(path.join(__dirname, 'household_0_11.json'), 'utf8')), id = n => JSON.parse(F.store['nexus-signin-people']).list.find(q => q.name === n).id;
    await put(p, F.store); await again(p); ok(!(await st(p)).bad && JSON.stringify(await stars(p)) === JSON.stringify([['Ora', 'Asks for a passkey'], ['Ida', 'Waits for the owner'], ['Bram', 'Waits for the owner'], ['Cleo', 'Waits for the owner'], ['Someone else', 'Add their profile']].map(x => x[0] === 'Ida' ? ['Ida', 'Opens straight away'] : x)), 'a household of 0.11: the owner goes in first', await stars(p));
    await star(p, 'Ida'); ok(await toast(p, /Ora goes in first, once/) && (await st(p)).in === null, 'Ida, straight away: not before the owner'); await star(p, 'Cleo'); ok(await toast(p, /Ora goes in first, once/), 'nor Cleo');
    await star(p, 'Ora'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', F.passkeys.Ora); await go(p); ok(await cardSays(p, /A stronger passkey/), 'Ora\'s old passkey opens her space, and she is asked for a stronger one', await p.textContent('#sgCard .sg-lede'));
    await p.fill('#sgCard [name=p1]', 'ora-passkey-2'); await p.fill('#sgCard [name=p2]', 'ora-passkey-2'); await go(p); ok(await w(p, () => /easily guessed/.test(document.querySelector('#sgCard .sg-msg').textContent)), 'one as weak is refused');
    await p.fill('#sgCard [name=p1]', ORA); await p.fill('#sgCard [name=p2]', ORA); await go(p); ok(await gone(p), 'and with a good one she is in'); ok(await toast(p, /Bram, Cleo need first-time words from you, once/), 'and told who needs first-time words');
    let now = await st(p), s = await store(p); ok(now.v === 2 && now.n === 1 && !now.bad && now.held.length === 3, 'the household is signed again in the new way', now);
    let r = JSON.parse(s['nexus-signin-lock@owner']); ok(r.kdf.name === 'Argon2id' && r.rec.kdf.name === 'Argon2id' && !r.rec.iter, 'her record is sealed with Argon2id, the ten words too');
    ok((await p.evaluate(() => window.__nx.st.pal)) !== undefined && !!s['nexus-signin-desk@owner'], 'her own look is kept');
    await pickOf(p, 'Cleo'); await p.click('#rv-household [data-a="sgWords"]'); await sel(p, '#rv-household .sg-words'); const five = await p.$$eval('#rv-household .sg-words li', l => l.map(x => x.textContent.trim())); ok(five.length === 5, 'Ora makes five first-time words for Cleo, under People');
    await p.evaluate(() => window.__nx.room('home')); await p.evaluate(() => window.__nx.room('people')); await sleep(300); ok(!(await p.$('#rv-household .sg-words')), 'shown once: another room, and they are gone');
    await pickOf(p, 'Bram'); await p.click('#rv-household [data-a="sgWords"]'); await sel(p, '#rv-household .sg-words'); const fb = await p.$$eval('#rv-household .sg-words li', l => l.map(x => x.textContent.trim()));
    await out(p); await star(p, 'Ida'); ok(await gone(p) && (await st(p)).held.join() === 'little', 'Ida opens straight away again, with the key of A little'); await out(p);
    const desk = (await store(p))['nexus-signin-desk@' + id('Cleo')]; await star(p, 'Cleo'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', F.passkeys.Cleo); await go(p);
    ok(await cardSays(p, /Lares now keeps a key for each level/), 'Cleo gives her own passkey, then her five words'); await sel(p, '#sgCard [name=fw]'); await p.fill('#sgCard [name=fw]', five.join(' ')); await go(p); ok(await gone(p) && (await st(p)).held.join() === 'little,some', 'and is in, with her keys');
    s = await store(p); r = JSON.parse(s['nexus-signin-lock@' + id('Cleo')]); ok(r.kdf.name === 'Argon2id' && r.v === 2 && !s['nexus-signin-first@' + id('Cleo')] && !!desk, 'her record too is sealed with Argon2id, and her five words are spent'); await out(p);
    ok(await passkey(p, 'Cleo', F.passkeys.Cleo), 'the next time, her passkey alone'); await out(p);
    await star(p, 'Bram'); await sel(p, '#sgCard [name=p]'); await p.click('#sgCard [data-sg="forgot"]'); await sel(p, '#sgCard [name=ph]'); await p.fill('#sgCard [name=ph]', F.words.Bram); await go(p); ok(await sel(p, '#sgCard [name=p1]'), 'Bram has forgotten his: the ten words 0.11 gave him still open his space');
    await choose(p, 'silver-heron-grove-58'); await sel(p, '#sgCard [name=fw]'); await p.fill('#sgCard [name=fw]', fb.join(' ')); await go(p); ok(await gone(p) && (await st(p)).held.length === 3, 'a new passkey, ten new words, his five words, and he is in'); await out(p); },

  // ---------- a passkey changed, from the person key ----------
  async change(P) { const p = await P.page(), ok = P.ok; await make(p, 'Ora', ORA); await roomPut(p, 'storage', { note: 'kept' });
    await p.click('#sgKey'); await sleep(250); await p.click('#sgMenu [data-sgm="pass"]'); await sel(p, '#sgCard [name=p1]'); const NEW = 'amber-fiddle-meadow-19';
    await p.fill('#sgCard [name=p]', 'not-the-passkey-now'); await p.fill('#sgCard [name=p1]', NEW); await p.fill('#sgCard [name=p2]', NEW); await go(p); ok(await w(p, () => /not your passkey now/.test((document.querySelector('#sgCard .sg-msg') || {}).textContent || '')), 'changing a passkey asks for the one in use');
    await p.fill('#sgCard [name=p]', ORA); await p.fill('#sgCard [name=p1]', NEW); await p.fill('#sgCard [name=p2]', NEW); await go(p); const ws = await ten(p); ok(await gone(p) && await toast(p, /new passkey and your new ten words are in place/), 'then gives ten new words, and Ora is in');
    ok((await roomGet(p, 'storage')).note === 'kept', 'what she kept still opens'); await out(p); await star(p, 'Ora'); await sel(p, '#sgCard [name=p]'); await p.fill('#sgCard [name=p]', ORA); await go(p); ok(await w(p, () => /does not open/.test((document.querySelector('#sgCard .sg-msg') || {}).textContent || '')), 'her old passkey no longer opens Lares');
    await p.click('#sgCard [data-sg="forgot"]'); await sel(p, '#sgCard [name=ph]'); await p.fill('#sgCard [name=ph]', ws.join(' ')); await go(p); ok(await sel(p, '#sgCard [name=p1]'), 'her new ten words do, once'); },

  // ---------- where Argon2id cannot run, and where no worker can be made ----------
  async without(P) { const ok = P.ok, a = await P.page(() => { window.Worker = undefined; }); ok(await make(a, 'Ora', ORA) && (await st(a)).kdf.name === 'Argon2id', 'no worker: Argon2id runs in the page');
    await out(a); ok(await passkey(a, 'Ora', ORA), 'and opens again'); await a.context().close();
    const b = await P.page(() => { window.WebAssembly = undefined; const T = window.Worker; window.Worker = function () { throw new Error('no'); }; Object.defineProperty(window, 'Uint32Array', { value: new Proxy(Uint32Array, { construct(t, x) { if (x[0] > 1e6) throw new RangeError('no memory'); return Reflect.construct(t, x); } }) }); });
    ok(await make(b, 'Ora', ORA) && (await st(b)).kdf.name === 'PBKDF2' && (await st(b)).kdf.iter >= 600000, 'no memory for Argon2id: PBKDF2, 600,000 rounds or more, as before', (await st(b)).kdf); await out(b); ok(await passkey(b, 'Ora', ORA), 'and opens again'); },

  // ---------- the page's own rules ----------
  async rules(P) { const p = await P.page(null, 1), ok = P.ok; const r = await p.evaluate(async () => { const o = {}; window.__ran = 0; const s = document.createElement('script'); s.textContent = 'window.__ran=1'; document.body.appendChild(s); o.inline = window.__ran;
      const d = document.createElement('div'); d.innerHTML = '<img src="data:," onerror="window.__ran=2">'; document.body.appendChild(d); await new Promise(r => setTimeout(r, 300)); o.handler = window.__ran; try { o.ev = (0, eval)('1+1'); } catch (e) { o.ev = 'refused'; } try { o.fn = new Function('return 2')(); } catch (e) { o.fn = 'refused'; }
      try { await fetch('/lares.html'); o.fetch = 'sent'; } catch (e) { o.fetch = 'refused'; } const i = new Image(); o.img = await new Promise(r => { i.onload = () => r('loaded'); i.onerror = () => r('refused'); i.src = '/art/logo/128/knot-day.png'; });
      o.beacon = await new Promise(r => { document.addEventListener('securitypolicyviolation', e => r('refused: ' + e.effectiveDirective), { once: true }); try { navigator.sendBeacon('/x', 'y'); } catch (e) { r('refused'); } setTimeout(() => r('sent'), 800); });
      o.frame = await new Promise(r => { document.addEventListener('securitypolicyviolation', e => r('refused'), { once: true }); const f = document.createElement('iframe'); f.src = '/lares.html'; document.body.appendChild(f); setTimeout(() => r('opened'), 800); });
      o.worker = await new Promise(r => { try { const w = new Worker('/lares.html'); w.onerror = () => r('refused'); setTimeout(() => r('started'), 800); } catch (e) { r('refused'); } }); return o; });
    ok(r.inline === 0, 'a script put into the page does not run'); ok(r.handler === 0, 'nor a handler written into its markup'); ok(r.ev === 'refused' && r.fn === 'refused', 'nor words turned into code');
    ok(r.fetch === 'refused' && /^refused/.test(r.beacon), 'nothing can be sent, even to its own address', r.beacon); ok(r.img === 'refused' && r.frame === 'refused' && r.worker === 'refused', 'no picture, page or worker is loaded from any address', r); } };

(async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), names = ONLY.length ? ONLY : Object.keys(PARTS), t0 = Date.now();
  await Promise.all(names.map(async name => { const lines = [], errs = []; const P = {
      ok: (c, m, d) => { lines.push((c ? 'PASS ' : 'FAIL ') + '[' + name + '] ' + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 300))); c ? pass++ : fail++; },
      page: async (init, noisy) => { const c = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await c.newPage(); if (init) await p.addInitScript(init);
        // the drawings are checked elsewhere: here the still pictures stand in their place, so that the parts can run side by side
        await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments); }; });
        if (!noisy) { p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); }); p.on('request', q => { const u = q.url(); if (!u.startsWith(new URL(URL_).origin) && !/^(data|blob):/.test(u)) errs.push('asked for ' + u); }); }
        await p.goto(URL_); await w(p, () => window.__sg && window.__sg.ready); await sleep(500); return p; } };
    try { await PARTS[name](P); } catch (e) { P.ok(false, 'the part stopped: ' + String(e.message).split('\n')[0] + ' ' + ((e.stack || '').match(/check_keys\.js:\d+/) || '')); }
    P.ok(!errs.length, 'no errors on the page, and nothing asked of any other address', errs.length ? errs.slice(0, 3) : undefined); console.log(lines.join('\n')); }));
  console.log(pass + ' passed, ' + fail + ' failed  (' + Math.round((Date.now() - t0) / 1000) + ' s)'); await b.close(); process.exit(fail ? 1 : 0);
})();
