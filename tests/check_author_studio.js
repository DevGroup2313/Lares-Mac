// LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
// Lares' own Author Studio (from 0.17): its key beside Display; the three rooms; the room making way; a key of the top bar chosen, its menu
// shut; Rewrite; a count and a device of the household left alone; Add after; the look in Lares' gold, clear of the bar and the part; a key
// moved; Around it; Delete; Copy and Paste; Undo; another room with its own change; a part of the side list chosen from the studio's list;
// Changes; Versions; every change taken back; kept over a reload; by Night; the version 0.17; no page error.
//   node tests/check_author_studio.js http://127.0.0.1:8195/lares.html [where the pictures go]
const PAGE = process.argv[2], OUT = process.argv[3] ? process.argv[3] + "/" : null;
const { chromium } = require("playwright");
const R = {}; let pass = 0, fail = 0; const bad = [];
function ok(c, what) { if (c) pass++; else { fail++; bad.push(what); } console.log((c ? "PASS " : "FAIL ") + what); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  const W = ms => p.waitForTimeout(ms);
  const shot = n => OUT ? p.screenshot({ path: OUT + n + ".png" }) : Promise.resolve();
  const enter = async () => {
    await p.goto(PAGE, { timeout: 120000 }); await W(2500);
    if (await p.locator("#introDoor").isVisible().catch(() => false) && await p.locator("button:visible", { hasText: "Make Lares yours" }).count()) {
      await p.locator("button:visible", { hasText: "Make Lares yours" }).first().click(); await W(900);
      await p.locator(":visible", { hasText: /^Not now: look around first$/ }).last().click(); await W(2500);
    }
  };
  const mark = (name, fn) => p.evaluate(({ name, src }) => { document.querySelectorAll('[data-test="' + name + '"]').forEach(x => x.removeAttribute("data-test")); const e = (new Function("return (" + src + ")()"))(); if (e) e.setAttribute("data-test", name); return !!e; }, { name, src: fn.toString() });
  const pick = async sel => { await p.locator(sel).first().scrollIntoViewIfNeeded(); await W(200); const bx = await p.locator(sel).first().boundingBox(); const x = bx.x + Math.min(bx.width / 2, 60), y = bx.y + Math.min(bx.height / 2, 12); await p.mouse.move(x, y); await W(250); const up = await p.evaluate(s => !!document.querySelector(s + ".lr-au-up, " + s + " .lr-au-up") || !!(document.querySelector(".lr-au-up") && document.querySelector(".lr-au-up").contains(document.querySelector(s))), sel); await p.mouse.click(x, y); await W(450); return up; };
  const key = async a => { await p.click('#lrAuBar .lr-au-k[data-a="' + a + '"]'); await W(450); };
  const chosen = () => p.evaluate(() => { const c = document.querySelector(".lr-au-ch"); return c ? c.tagName.toLowerCase() + "." + String(c.className).split(" ")[0] + (c.id ? "#" + c.id : "") : null; });
  const vis = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const out = []; (function w(n) { for (let c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) out.push(c.nodeValue); else if (c.nodeType === 1 && getComputedStyle(c).display !== "none") w(c); } })(e); return out.join("").replace(/\s+/g, " ").trim(); }, sel);
  const goldOf = () => p.evaluate(() => { const t = document.createElement("span"); t.style.color = "var(--gold)"; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; });
  await enter(); await p.evaluate(() => localStorage.removeItem("lares_author_v1"));
  R.version = await p.evaluate(() => [(document.querySelector('meta[name="version"]') || {}).content, (document.getElementById("footVer") || {}).textContent, (document.getElementById("ndVer") || {}).textContent].join(" "));
  ok(R.version === "0.17 0.17 0.17", "Lares 0.17: the page's version and its two feet: " + R.version);
  // the key in Lares' top bar, beside Display
  R.key = await p.evaluate(() => { const k = document.getElementById("lrAuKey"); return k ? { text: k.textContent.trim(), next: k.nextElementSibling && k.nextElementSibling.id, cls: k.className } : null; });
  ok(R.key && /Author Studio/.test(R.key.text) && R.key.next === "dispKey" && /cl-key/.test(R.key.cls), "Lares' top bar holds the studio's own key, beside Display: " + JSON.stringify(R.key));
  await shot("lr01_day_key");
  await p.click("#lrAuKey"); await W(900);
  R.tabs = await p.$$eval("#lrAu .lr-au-tab", ns => ns.map(n => n.textContent).join(","));
  ok(R.tabs === "The page,Changes,Versions", "three rooms: " + R.tabs);
  R.clear = await p.evaluate(() => document.getElementById("main").getBoundingClientRect().right <= document.getElementById("lrAu").getBoundingClientRect().left + 1);
  ok(R.clear, "the room makes way for the panel");
  R.blocks = await p.$$eval("#lrAu .lr-au-blk h3", ns => ns.map(n => n.textContent).join(" | "));
  ok(/Parts of the room “Home”/.test(R.blocks) && /Parts of the top bar/.test(R.blocks) && /Parts of the side list/.test(R.blocks), "the panel lists the room on show, the top bar and the side list: " + R.blocks);
  R.keyNotPart = await p.evaluate(() => ![...document.querySelectorAll("#lrAu .lr-au-name")].some(n => /Author Studio/.test(n.textContent)));
  ok(R.keyNotPart, "the studio's own key is never one of the parts it can change");
  // a key of the top bar pressed is chosen, and its menu stays shut
  R.liftKey = await pick("#dispKey");
  R.noMenu = await p.evaluate(() => !document.getElementById("menu").classList.contains("on") && /Display/.test((document.querySelector("#lrAuBar .lr-au-what") || {}).textContent || ""));
  ok(R.liftKey && R.noMenu, "Display lifts under the pointer; pressing it chooses it, and its menu stays shut");
  await p.keyboard.press("Escape"); await W(200);
  // Lares' own words, rewritten where they stand
  await mark("head", () => document.querySelector("#home h1"));
  await pick('[data-test="head"]'); await key("rewrite"); await p.keyboard.type("Everything is safe at home"); await p.keyboard.press("Enter"); await W(600);
  R.rw = await vis('[data-test="head"]');
  ok(R.rw === "Everything is safe at home", "Rewrite: Lares' own heading, where it stands (" + R.rw + ")");
  // the household's own records and the readings of the moment are left alone
  await mark("count", () => document.getElementById("cDev").closest("button"));
  await pick('[data-test="count"]'); await key("rewrite");
  R.guard = await p.evaluate(() => !document.querySelector(".lr-au-editing") && /your household or from the moment/.test((document.querySelector(".lr-au-toast") || {}).textContent || ""));
  ok(R.guard, "a count of the household's devices is not rewritten, and the studio says why");
  await p.keyboard.press("Escape"); await W(200);
  await mark("dev", () => document.querySelector("#devList .dev"));
  await pick('[data-test="dev"]'); R.devPick = await chosen();
  ok(R.devPick && !/^\w+\.dev\b/.test(R.devPick), "a device of the household is never chosen itself: the studio goes around it, to " + R.devPick);
  await p.keyboard.press("Escape"); await W(200);
  // her own words after a part
  await pick('[data-test="head"]'); await key("add"); await p.keyboard.type("Checked each evening."); await p.keyboard.press("Enter"); await W(600);
  R.added = await p.evaluate(() => { const a = document.querySelector("#main .lr-au-add"); return a ? a.textContent : null; });
  ok(R.added === "Checked each evening.", "Add after: your own words after the heading");
  // the look in Lares' gold; the look panel clear of the bar and of the part
  await pick('[data-test="head"]'); await key("look");
  R.place = await p.evaluate(() => { const b = document.getElementById("lrAuBar").getBoundingClientRect(), k = document.getElementById("lrAuLook").getBoundingClientRect(), c = document.querySelector(".lr-au-ch").getBoundingClientRect(); const ov = (x, y) => !(x.right <= y.left || y.right <= x.left || x.bottom <= y.top || y.bottom <= x.top); return { overBar: ov(k, b), overPart: ov(k, c) }; });
  ok(!R.place.overBar && !R.place.overPart, "the look panel covers neither the bar nor the part: " + JSON.stringify(R.place));
  const s0 = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-test="head"]')).fontSize));
  await p.click('#lrAuLook .lr-au-k[data-k="size"][data-v="0.85"]'); await W(500); await p.click('#lrAuLook .lr-au-k[data-k="color"][data-v="gold"]'); await W(500);
  R.look = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector('[data-test="head"]')); return { size: parseFloat(cs.fontSize), color: cs.color }; });
  R.gold = await goldOf();
  ok(Math.abs(R.look.size - s0 * 0.85) < 0.7 && R.look.color === R.gold, "Look: smaller, in Lares' gold by day: " + JSON.stringify(R.look) + " from " + s0 + ", gold " + R.gold);
  await shot("lr04_day_look");
  await p.keyboard.press("Escape"); await W(150); await p.keyboard.press("Escape"); await W(150);
  // move About before Display in the top bar
  await pick("#aboutKey"); await key("up");
  R.moved = await p.evaluate(() => { const a = document.getElementById("aboutKey"), d = document.getElementById("dispKey"); return !!(a && d && (a.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok(R.moved, "↑: About moves before Display in the top bar");
  await p.keyboard.press("Escape"); await W(150);
  // Around it: from the Back up now key to the part that holds it
  await pick("#backup"); const kin = await chosen(); await key("around"); R.around = await chosen();
  ok(/^button/.test(kin || "") && R.around && R.around !== kin, "Around it: from the key to the part that holds it (" + kin + " to " + R.around + ")");
  await p.keyboard.press("Escape"); await W(150);
  // Delete: the line under the sphere, alone
  R.hint = await mark("hint", () => [...document.querySelectorAll("#home p")].find(e => /Point at the sphere/.test(e.textContent)));
  if (R.hint) { await pick('[data-test="hint"]'); await key("delete");
    R.hidden = await p.evaluate(() => document.querySelectorAll("#main [data-lr-hidden]").length);
    R.backupStill = await p.evaluate(() => document.getElementById("backup").getBoundingClientRect().height > 4);
    ok(R.hidden === 1 && R.backupStill, "Delete: the line under the sphere alone is gone"); } else ok(false, "the line under the sphere was found");
  // copy and paste, then Undo
  await pick('[data-test="head"]'); await key("copy");
  await mark("devhead", () => [...document.querySelectorAll("#home *")].find(e => e.children.length === 0 && /^Your devices$/.test(e.textContent.trim()) && e.getBoundingClientRect().height > 4));
  await pick('[data-test="devhead"]'); await key("paste");
  R.pasted = await p.evaluate(() => { const c = document.querySelector("#main .lr-au-copy"); return c ? c.textContent.trim().slice(0, 30) : null; });
  ok(!!R.pasted, "Copy and Paste: a copy of the heading after Your devices (" + R.pasted + ")");
  await p.keyboard.press("Escape"); await W(150); await p.click("#lrAuUndo"); await W(700);
  R.undo = await p.evaluate(() => document.querySelectorAll("#main .lr-au-copy").length);
  ok(R.undo === 0, "Undo takes back the last change");
  await p.mouse.move(700, 880); await W(200); await shot("lr05_day_changed");
  // another room: a press on the side list still opens it, and the room keeps its own changes
  await p.locator('#nav button[data-room="devices"]').click(); await W(1300);
  R.devRoom = await p.evaluate(() => ({ cur: (document.querySelector('#nav button[aria-current="page"]') || {}).getAttribute ? document.querySelector('#nav button[aria-current="page"]').getAttribute("data-room") : null, block: [...document.querySelectorAll("#lrAu .lr-au-blk h3")].map(n => n.textContent)[0], homeRw: [...document.querySelectorAll("#main .lr-au-rw")].some(e => e.getClientRects().length > 0) }));
  ok(R.devRoom.cur === "devices" && /“Devices”/.test(R.devRoom.block || "") && !R.devRoom.homeRw, "a press on the side list opens Devices; the panel lists its parts; Home's changes stay in Home: " + JSON.stringify(R.devRoom));
  await mark("rvh", () => document.getElementById("rvH"));
  await pick('[data-test="rvh"]'); await key("rewrite"); await p.keyboard.type("Our devices"); await p.keyboard.press("Enter"); await W(600);
  R.devRw = await vis('[data-test="rvh"]');
  ok(R.devRw === "Our devices", "Rewrite in the room Devices: " + R.devRw);
  await p.mouse.move(700, 880); await W(200); await shot("lr10_day_room");
  // a part of the side list, chosen from the panel's list: Photos deleted
  await p.locator("#lrAu .lr-au-blk", { hasText: "Parts of the side list" }).locator(".lr-au-name", { hasText: "Photos" }).first().click(); await W(500);
  R.sideChosen = await p.evaluate(() => { const c = document.querySelector(".lr-au-ch"); return c ? c.textContent.trim().slice(0, 20) : null; });
  await key("delete");
  R.photos = await p.evaluate(() => { const b = document.querySelector('#nav button[data-room="photos"]'); return b ? getComputedStyle(b).display : "gone"; });
  ok(/Photos/.test(R.sideChosen || "") && R.photos === "none", "a part of the side list chosen from the panel's list, and deleted: " + R.sideChosen + " / " + R.photos);
  await p.locator('#nav button[data-room="home"]').click(); await W(1300);
  R.backHome = await p.evaluate(() => { const h = document.querySelector("#home h1"); return h ? (h.querySelector(".lr-au-rw") || {}).textContent : null; });
  ok(R.backHome === "Everything is safe at home", "back in Home, its own change is there: " + R.backHome);
  R.ops = await p.evaluate(() => LaresAuthor.store().page.map(o => o.t + "@" + o.pg).join(","));
  ok(/text@home/.test(R.ops) && /add@home/.test(R.ops) && /look@home/.test(R.ops) && /move@top/.test(R.ops) && /text@devices/.test(R.ops) && /hide@side/.test(R.ops), "the studio keeps the changes as data, room by room: " + R.ops);
  // Changes and Versions
  await p.click('#lrAu .lr-au-tab[data-r="changes"]'); await W(400);
  R.changes = await p.evaluate(() => document.querySelectorAll("#lrAu .lr-au-log li .lr-au-lw").length);
  ok(R.changes >= 6, "Changes lists every change (" + R.changes + ")"); await p.mouse.move(700, 880); await W(200); await shot("lr06_day_changes");
  await p.click('#lrAu .lr-au-tab[data-r="versions"]'); await W(300); await p.click("#lrAuKeepV"); await W(400);
  await p.click('#lrAu .lr-au-tab[data-r="changes"]'); await W(300); p.once("dialog", d => d.accept()); await p.click("#lrAuTakeAll"); await W(900);
  R.afterAll = await p.evaluate(() => ({ ops: LaresAuthor.store().page.length, added: document.querySelectorAll("#main .lr-au-add").length, hidden: document.querySelectorAll("[data-lr-hidden]").length, head: document.querySelector("#home h1").textContent.trim() }));
  ok(R.afterAll.ops === 0 && R.afterAll.added === 0 && R.afterAll.hidden === 0 && R.afterAll.head === "All is well at home", "every change taken back; Lares is its own again: " + JSON.stringify(R.afterAll));
  await p.click('#lrAu .lr-au-tab[data-r="versions"]'); await W(300); await p.mouse.move(700, 880); await W(200); await shot("lr07_day_versions");
  await p.click('#lrAuVersions .lr-au-k:has-text("Come back to it")'); await W(900);
  R.back = await p.evaluate(() => ({ ops: LaresAuthor.store().page.length, added: !!document.querySelector("#main .lr-au-add") }));
  ok(R.back.ops >= 6 && R.back.added, "Come back to it: the version's changes, laid again: " + JSON.stringify(R.back));
  // kept over a reload
  await p.evaluate(() => LaresAuthor.stop()); await enter(); await W(1200);
  R.reload = await p.evaluate(() => { const h = document.querySelector("#home h1"), a = document.getElementById("aboutKey"), d = document.getElementById("dispKey"), t = document.createElement("span"); t.style.color = "var(--gold)"; document.body.appendChild(t); const g = getComputedStyle(t).color; t.remove();
    return { rw: h ? (h.querySelector(".lr-au-rw") || {}).textContent : null, gold: h ? getComputedStyle(h).color === g : null, added: !!document.querySelector("#main .lr-au-add"), moved: !!(a && d && (a.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING)), photos: getComputedStyle(document.querySelector('#nav button[data-room="photos"]')).display }; });
  ok(R.reload.rw === "Everything is safe at home" && R.reload.gold && R.reload.added && R.reload.moved && R.reload.photos === "none", "kept on this device over a reload, and laid as Lares draws itself: " + JSON.stringify(R.reload));
  // by Night, through Lares' own Display menu
  await p.click("#dispKey"); await W(500); await p.click('#mMode [data-v="night"]'); await W(900); await p.keyboard.press("Escape"); await W(300);
  if (await p.evaluate(() => document.getElementById("menu").classList.contains("on"))) { await p.click("#dispKey"); await W(400); }
  await p.click("#lrAuKey"); await W(900);
  await mark("head", () => document.querySelector("#home h1"));
  await pick('[data-test="head"]'); await key("look"); await p.mouse.move(700, 880); await W(300);
  R.night = await p.evaluate(() => { const t = document.createElement("span"); t.style.color = "var(--gold)"; document.body.appendChild(t); const g = getComputedStyle(t).color; t.style.color = "var(--hi)"; const hi = getComputedStyle(t).color; t.remove();
    return { mode: document.documentElement.getAttribute("data-mode"), panel: getComputedStyle(document.getElementById("lrAu")).backgroundColor, bar: getComputedStyle(document.getElementById("lrAuBar")).backgroundColor, ring: getComputedStyle(document.querySelector(".lr-au-ch")).outlineColor, gold: g, hi: hi, head: getComputedStyle(document.querySelector("#home h1")).color, ink: getComputedStyle(document.querySelector("#lrAu h2")).color }; });
  const dark = c => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(c || ""); return !!m && (+m[1] + +m[2] + +m[3]) < 200; };
  ok(R.night.mode === "night" && dark(R.night.panel) && R.night.panel === R.night.hi && R.night.panel === R.night.bar && R.night.ring === R.night.gold && R.night.head === R.night.gold && !dark(R.night.ink), "by Night: Lares' deep navy panel and bar, the night's gold ring, the heading in the night's gold, light ink: " + JSON.stringify(R.night));
  await shot("lr08_night_look");
  await p.keyboard.press("Escape"); await W(150); await p.keyboard.press("Escape"); await W(150);
  await p.click('#lrAu .lr-au-tab[data-r="changes"]'); await W(300); await p.mouse.move(700, 880); await W(200); await shot("lr09_night_changes");
  // back to Day: the lift and the bar
  await p.evaluate(() => LaresAuthor.stop()); await p.click("#dispKey"); await W(500); await p.click('#mMode [data-v="day"]'); await W(900); await p.keyboard.press("Escape"); await W(300);
  if (await p.evaluate(() => document.getElementById("menu").classList.contains("on"))) { await p.click("#dispKey"); await W(400); }
  await p.click("#lrAuKey"); await W(700); await p.click('#lrAu .lr-au-tab[data-r="page"]'); await W(300);
  const hb = await p.locator("#lede").boundingBox(); await p.mouse.move(hb.x + 60, hb.y + 12); await W(300); await shot("lr02_day_lift");
  await p.mouse.click(hb.x + 60, hb.y + 12); await W(400); await p.mouse.move(700, 880); await W(200); await shot("lr03_day_bar");
  await p.evaluate(() => LaresAuthor.stop());
  R.errors = errs; ok(errs.length === 0, "no page error: " + JSON.stringify(errs));
  console.log((fail ? "FAILED: " : "PASSED: ") + pass + " passed, " + fail + " failed" + (bad.length ? "\n  FAILED: " + bad.join("\n  FAILED: ") : ""));
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
