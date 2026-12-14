// Checks the sphere as one key: every part of it lifts under a mouse, sinks when pressed, and a press on it opens the next device,
// turning the sphere to bring that device's jewel to the front.
const pw = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2], OUT = process.argv[3] || require('os').tmpdir() + '/nxs_';
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 400))); c ? pass++ : fail++; };
const nextOf = i => (i + 1) % 6;
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto(URL_); await sleep(2200);
  await p.evaluate(() => { const d = document.getElementById('introDoor'); if (d) d.hidden = true; });
  const where = kind => p.evaluate(kind => { const sp = window.__nx.sphere(), c = document.getElementById('sphere').getBoundingClientRect();
    if (kind === 'ring') { for (let x = c.left + 2; x < c.left + c.width / 2; x += 2) { const y = c.top + c.height * 0.40; if (sp.hit(x, y) === 'sphere') return [x + 8, y]; } return null; }
    let best = null, bd = 1e9; const mx = window.__mx || [c.left + c.width / 2, c.top + c.height / 2];
    for (let y = c.top; y < c.bottom; y += 2) for (let x = c.left; x < c.right; x += 2) if (sp.hit(x, y) === kind) { const d = Math.hypot(x - mx[0], y - mx[1]); if (d < bd) { bd = d; best = [x, y]; } }
    return best; }, kind);
  const move = async (x, y, steps) => { await p.mouse.move(x, y, { steps: steps || 3 }); await p.evaluate(([x, y]) => { window.__mx = [x, y]; }, [x, y]); };
  const ring = await where('ring'), rect = await p.evaluate(() => { const c = document.getElementById('sphere').getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; });
  const corner = [rect[0] + 12, rect[1] + rect[3] - 12];
  const kinds = await p.evaluate(([a, b]) => [window.__nx.sphere().hit(a[0], a[1]), window.__nx.sphere().hit(b[0], b[1])], [ring, corner]);
  ok(kinds[0] === 'sphere' && kinds[1] === '', 'the ring at the left is the sphere, the corner is not', { ring, corner, kinds });
  const tf = () => p.evaluate(() => { const c = document.getElementById('sphere'); return { t: c.style.transform, cur: getComputedStyle(c).cursor, hand: window.__nx.sphere().hand(), lab: document.getElementById('lab').className, labT: document.getElementById('lab').textContent }; });
  const st = () => p.evaluate(() => { const S = window.__nx.sphere().state(); return { sel: window.__nx.st.sel, title: document.getElementById('dvTitle').textContent, settle: S.settle ? { a: S.settle.a, b: S.settle.b, d: S.settle.d } : null, theta: S.theta, front: window.__nx.sphere().front() }; });
  // hover
  await move(corner[0], corner[1]); await sleep(200);
  let s0 = await tf(); ok(!s0.hand.over && s0.t === '' && s0.cur === 'grab', 'off the sphere, in the canvas: no lift, the hand to turn it', s0);
  await move(ring[0], ring[1], 4); await sleep(450);
  let s1 = await tf(); const lift = s1.t.match(/translateY\((-?[\d.]+)px\)/);
  ok(s1.hand.over && lift && +lift[1] < -4 && +lift[1] > -20, 'on a ring, the whole sphere lifts (2.5 in a hundred of its breadth)', s1.t);
  ok(s1.cur === 'pointer', 'the pointer shows it can be pressed', s1.cur);
  ok(/on/.test(s1.lab) && /The sphere/.test(s1.labT) && /open the next device/.test(s1.labT), 'its label says what a press does', s1.labT);
  await p.screenshot({ path: OUT + 'hover.png', clip: { x: rect[0] - 20, y: Math.max(0, rect[1] - 10), width: rect[2] + 30, height: rect[3] + 20 } });
  // hold still at the edge: no rising and falling in turn (the places are measured against the sphere at rest)
  const edge = await p.evaluate(([y0]) => { const sp = window.__nx.sphere(), c = document.getElementById('sphere').getBoundingClientRect(); let last = null; for (let y = c.bottom - 2; y > c.top; y -= 1) { const x = c.left + c.width * 0.5; if (sp.hit(x, y)) { last = [x, y - 1]; break; } } return last; }, [0]);
  await move(edge[0], edge[1], 2); await sleep(400);
  const flick = [];
  for (let k = 0; k < 6; k++) { await p.mouse.move(edge[0] + (k % 2), edge[1]); await sleep(120); flick.push((await tf()).hand.over); }
  ok(flick.every(v => v === flick[0]), 'at the very edge of its foot the sphere does not rise and fall in turn', { edge, flick });
  // press: it sinks; let go, the next device opens and the sphere turns to bring its jewel to the front
  await move(ring[0], ring[1], 2); await sleep(400);
  // the sphere leans a little toward a pointer held over it, and a jewel can come under the place found at the start: find the ring again,
  // where it is now (Lares 0.3: the door at the start changes when the sphere first turns, and the old place had come to lie on a jewel)
  let rp = ring;
  for (let k = 0; k < 5 && (await p.evaluate(([x, y]) => window.__nx.sphere().hit(x, y), rp)) !== 'sphere'; k++) { rp = await where('ring'); await move(rp[0], rp[1], 2); await sleep(400); }
  const a0 = await st();
  await p.mouse.down(); await sleep(120);
  let s2 = await tf(); const sink = s2.t.match(/translateY\(([\d.]+)px\) scale\(0\.96\)/);
  ok(s2.hand.down && sink && +sink[1] > 8, 'pressed, it sinks and draws in to 0.96', s2.t);
  await p.mouse.up(); await sleep(60);
  const a1 = await st();
  ok(a1.sel === nextOf(a0.sel) && a1.title !== a0.title, 'let go, the next device in the list opens', { from: a0.sel, to: a1.sel, title: a1.title });
  ok(a1.settle && Math.abs(a1.settle.b - a1.settle.a) > 0.05 && a1.settle.d >= 0.5 && a1.settle.d <= 1.1, 'and the sphere turns, in a turn that can be seen', a1.settle);
  await move(corner[0] - 600, corner[1], 2); await sleep(1100);
  const a2 = await st(); let s3 = await tf();
  ok(!a2.settle && a2.front === a1.sel, 'the turn ends within a second, with that device\'s jewel at the front', { sel: a1.sel, front: a2.front });
  ok(!s3.hand.down && !s3.hand.over && s3.t === '', 'away from it, it comes back down to rest', s3.t);
  await p.screenshot({ path: OUT + 'turned.png', clip: { x: rect[0] - 20, y: Math.max(0, rect[1] - 10), width: rect[2] + 30, height: rect[3] + 20 } });
  // every press goes on to the next device, round the whole list
  const seen = [a1.sel];
  for (let k = 0; k < 6; k++) { await move(ring[0], ring[1], 2); await sleep(150); await p.mouse.down(); await p.mouse.up(); await sleep(80); seen.push((await st()).sel); }
  ok(seen.every((v, k) => k === 0 || v === nextOf(seen[k - 1])), 'press after press it opens each device in turn, round the whole list', seen);
  // a drag turns it and lets it up, and chooses nothing
  await move(ring[0], ring[1], 2); await sleep(150);
  const d0 = await st(); await p.mouse.down(); await sleep(60);
  await p.mouse.move(ring[0] + 30, ring[1], { steps: 5 }); await sleep(60);
  let s4 = await tf(); ok(!s4.hand.down, 'a drag lets the sphere up as it turns', s4.t);
  await p.mouse.move(ring[0] + 70, ring[1], { steps: 5 }); await p.mouse.up(); await sleep(1500);
  const d1 = await st(); ok(d1.sel === d0.sel && Math.abs(d1.theta - d0.theta) > 0.3, 'a drag turns it and opens no device', { d0: d0.sel, d1: d1.sel, turned: d1.theta - d0.theta });
  // leaving
  await move(corner[0], corner[1], 3); await sleep(450);
  let s5 = await tf(); ok(!s5.hand.over && s5.t === '' && !/on/.test(s5.lab), 'off the sphere again: down to rest, the label gone', s5);
  // the jewels and the knot keep their own presses (found near the pointer, again once the sphere has turned toward it)
  let jw = await where('jewel'); await move(jw[0], jw[1]); await sleep(500); jw = await where('jewel'); await move(jw[0], jw[1]); await sleep(400);
  let s6 = await tf(); ok(s6.hand.over && /translateY\(-/.test(s6.t) && !/The sphere/.test(s6.labT) && /press to/.test(s6.labT), 'on a jewel, the sphere lifts and the label names the device', s6.labT);
  const j0 = await st(); await p.mouse.down(); await p.mouse.up(); await sleep(300);
  const j1 = await st(); ok(!j1.settle && j1.title !== '' , 'a jewel pressed opens its own device, without a turn', { j0: j0.sel, j1: j1.sel, settle: j1.settle });
  const centre = () => p.evaluate(() => { const sp = window.__nx.sphere(), c = document.getElementById('sphere').getBoundingClientRect(); let sx = 0, sy = 0, k = 0;
    for (let y = c.top; y < c.bottom; y += 2) for (let x = c.left; x < c.right; x += 2) { const h = sp.hit(x, y); if (h === 'knot' || h === 'gem') { sx += x; sy += y; k++; } } return [sx / k, sy / k]; });
  let kn = await centre(); await move(kn[0], kn[1]); await sleep(500); kn = await centre(); await move(kn[0], kn[1]); await sleep(300);
  const kk = await p.evaluate(([x, y]) => window.__nx.sphere().hit(x, y), kn);
  await p.mouse.down(); await p.mouse.up(); await sleep(300);
  const toast = await p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('on') ? t.textContent : ''; });
  // her words (5 December 2026): "remove the little popup card that appears on the screen when I click on the Nexus logo": from 0.4 the knot plays alone
  ok(!toast && (kk === 'knot' || kk === 'gem'), 'the knot pressed (at its heart, its stone) plays and shows no card', { kk, toast });
  // the keyboard
  await move(corner[0] - 600, corner[1], 2); await sleep(1500);
  await p.focus('#sphere');
  const k0 = await st(); await p.keyboard.press('ArrowRight'); await sleep(60); const kt = await st();
  ok(kt.sel === nextOf(k0.sel) && kt.settle && Math.abs(kt.settle.b - kt.settle.a) > 0.05, 'the right arrow opens the next device, in a turn that can be seen (it jumped before)', { k0: k0.sel, kt });
  await sleep(1000); await p.keyboard.press('ArrowLeft'); await sleep(1000); const k2 = await st();
  ok(k2.sel === k0.sel && k2.front === k0.sel, 'the left arrow goes back to the device before, its jewel at the front', { k0: k0.sel, k2: k2.sel, front: k2.front });
  // Motion: Still
  await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'minimal'));
  await move(ring[0], ring[1], 3); await sleep(300);
  let s7 = await tf(); ok(s7.hand.over && s7.t === '', 'in Motion: Still nothing lifts', s7.t);
  const m0 = await st(); await p.mouse.down(); await sleep(60); let s8 = await tf(); await p.mouse.up(); await sleep(40); const m1 = await st();
  ok(s8.t === '' && !m1.settle && m1.sel === nextOf(m0.sel) && Math.abs(m1.theta - m0.theta) > 0.05, 'in Motion: Still nothing sinks, and a press turns it at once', { t: s8.t, m0: m0.sel, m1: m1.sel, turned: m1.theta - m0.theta });
  const ty = await p.evaluate(async () => { const S = window.__nx.sphere().state(); const a = S.ty; await new Promise(r => setTimeout(r, 600)); return [a, S.ty]; });
  ok(Math.abs(ty[1]) < 0.02, 'in Motion: Still it no longer turns after the pointer', ty);
  await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'full'));
  // a finger
  const tctx = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await tctx.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  const t = await tctx.newPage(); t.on('pageerror', e => errs.push('touch: ' + e.message));
  await t.goto(URL_); await sleep(2000);
  await t.evaluate(() => { const d = document.getElementById('introDoor'); if (d) d.hidden = true; window.__taps = 0; const f = window.NXSound.tap; window.NXSound.tap = function () { window.__taps++; return f.apply(this, arguments); };
    const c = document.getElementById('sphere'); window.__log = []; new MutationObserver(() => window.__log.push([performance.now(), c.style.transform])).observe(c, { attributes: true, attributeFilter: ['style'] }); });
  await t.evaluate(() => document.getElementById('sphere').scrollIntoView({ block: 'center' })); await sleep(600);
  const tp = await t.evaluate(() => { const sp = window.__nx.sphere(), c = document.getElementById('sphere').getBoundingClientRect(); for (let x = c.left + 2; x < c.left + c.width / 2; x += 2) { const y = c.top + c.height * 0.40; if (sp.hit(x, y) === 'sphere') return [x + 8, y]; } return null; });
  const tsel0 = await t.evaluate(() => window.__nx.st.sel);
  const cdp = await tctx.newCDPSession(t);
  await t.evaluate(() => { window.__log = []; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tp[0], y: tp[1] }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400);
  const tl = await t.evaluate(() => ({ log: window.__log.map(x => [Math.round(x[0]), x[1]]), taps: window.__taps, sel: window.__nx.st.sel, hand: window.__nx.sphere().hand() }));
  const dn = tl.log.find(x => /scale\(0\.96\)/.test(x[1])), upE = dn && tl.log.find(x => x[0] > dn[0] && !/scale\(0\.96\)/.test(x[1]));
  ok(dn && tl.taps === 1, 'under a finger it goes down at once and asks the device for its tap', tl);
  ok(dn && upE && upE[0] - dn[0] >= 145 && upE[1] === '' && !tl.hand.down && !tl.hand.over, 'however quick the tap, it stays down at least 0.15 s, then comes back to rest (no lift under a finger)', { down: dn, up: upE });
  ok(tl.sel === nextOf(tsel0), 'a tap opens the next device', { tsel0, sel: tl.sel });
  await t.evaluate(([x, y]) => { const c = document.getElementById('sphere'); const o = { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true, bubbles: true }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointercancel', o)); }, tp);
  await sleep(250);
  const tc = await t.evaluate(() => ({ drag: !!window.__nx.sphere().state().drag, hand: window.__nx.sphere().hand() }));
  ok(!tc.drag && !tc.hand.down, 'a cancelled touch (a finger that starts to scroll) lets the sphere go', tc);
  const ta = await t.evaluate(() => getComputedStyle(document.getElementById('sphere')).touchAction);
  ok(ta === 'pan-y', 'a finger still scrolls the page up and down over the sphere', ta);
  ok(errs.length === 0, 'no errors', errs);
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
