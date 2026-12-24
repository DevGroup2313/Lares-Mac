#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# The computer's own protected store (from 0.15) in the app's own window, on a
# Mac or on Windows: the page, the way between the page and the program,
# lares_vault.py and the system's real store, all as the app has them. An
# invented person makes Lares theirs and adds someone who opens straight away;
# Lares starts again, and that person goes in. Where the computer has no such
# store, the key must lie beside the records, as before, and still open.
#   python3 tests/store_in_window.py      (with pywebview and cryptography)
import json
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import key_in_window as K  # noqa: E402
import lares_app  # noqa: E402
import lares_vault  # noqa: E402
import webview  # noqa: E402

R, SAID = K.R, K.SAID
FIRST = """var words;until(function(){return window.__sg&&window.__sg.ready&&q('#ndStars .star');}).then(function(e){e.click();return until(function(){return q('#sgCard [name=p1]');});}).then(function(){put('name','Ora');put('p1',pw);put('p2',pw);next();
return until(function(){return all('#sgCard .sg-words li').length===10;});}).then(function(){words=all('#sgCard .sg-words li').map(function(l){return l.textContent.trim();});next();return until(function(){return q('#sgCard [name=w1]');});}).then(function(){
var a=all('#sgCard .sg-f>span:first-child').map(function(e){return parseInt(e.textContent.replace(/[^0-9]/g,''),10);});put('w1',words[a[0]-1]);put('w2',words[a[1]-1]);next();return until(gone);}).then(function(){o.at='someone';o.store=window.__sg.state().store;window.__nx.room('people');return until(function(){return q('#room .rhead [data-a=sgAdd]');});}).then(function(e){e.click();return until(function(){return q('#sgCard [name=name]');});}).then(function(){
put('name','Cleo');q('#sgCard [data-sg=lvl][data-v=little]').click();q('#sgCard [data-sg=pw][data-v=none]').click();next();return until(function(){return /is on the door now/.test(q('#sgCard').textContent);});}).then(function(){next();return until(gone);}).then(function(){
var k=Object.keys(localStorage).filter(function(x){return /^nexus-signin-lock@/.test(x)&&!/@owner$/.test(x);})[0],r=JSON.parse(localStorage.getItem(k));o.sealed=!!r.dev.b;o.beside=!!localStorage.getItem('nexus-signin-device');end();}).catch(end);"""
OPEN = """until(function(){return window.__sg&&window.__sg.ready&&all('#ndStars .star').filter(function(b){return /Cleo/.test(b.textContent);})[0];}).then(function(e){e.click();return until(function(){return gone()&&window.__sg.state()['in'];});}).then(function(){o.held=window.__sg.state().held.join();end();}).catch(end);"""


def drive(w):
    try:
        t0 = time.time()
        while time.time() - t0 < 60 and K.page(w, K.READY) != {"ok": True}:
            time.sleep(0.2)
        time.sleep(1.5)
        here = lares_vault.selftest()
        SAID["this computer's store"] = here
        t = K.act(w, "made", FIRST)
        s = t.get("store") or {}
        R["the page has found what the computer has"] = s.get("on") is here["on"] and s.get("by", "none") == "none"
        R["the key of one who opens straight away is where it should be"] = not t.get("error") and t.get("sealed") is here["on"] and t.get("beside") is not here["on"]
        R["signed out, and the page starts again"] = K.anew(w, lambda: w.run_js("window.__sg.leave('out');")) is not None
        t = K.act(w, "Cleo", OPEN)
        R["they go straight in, at their level"] = t.get("held") == "little" and not t.get("error")
    except Exception as e:
        SAID["error"] = "%s: %s" % (type(e).__name__, e)
    done()


def done():
    here = SAID.get("this computer's store") or {}
    ok = len(R) == 4 and all(R.values()) and bool(here.get("ok"))
    print("### The computer's own store in the app's own window (%s): %s" % (sys.platform, "passed" if ok else "FAILED"))
    print("* This computer has one that Lares can use: %s%s" % ("yes" if here.get("on") else "NO, so the older way was tried", " (%s; it seals, opens, and refuses what was changed)" % here.get("kind") if here.get("on") else ""))
    for k, v in R.items():
        print("* %s: %s" % (k, "yes" if v else "NO"))
    if not ok:
        print("* What was seen: %s" % json.dumps(SAID)[:3000])
    sys.stdout.flush()
    os._exit(0 if ok else 1)


def main():
    httpd, port = lares_app.serve()
    lares_app.Bridge = K.Kept
    w = lares_app.window("http://127.0.0.1:%d/%s" % (port, lares_app.PAGE))

    def late():
        SAID["error"] = "out of time"
        done()
    threading.Timer(200, late).start()
    webview.start(drive, (w,), private_mode=True)


if __name__ == "__main__":
    main()
