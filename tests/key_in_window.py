#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# A hardware key (from 0.14) in the app's own window, on a Mac or on Windows:
# the page, the way between the page and the program, and lares_keys.py, all as
# the app has them. Only the smart card service is stood in for, by the
# software key of tests/virtual_key.py, since no real key can be put into a
# computer in the cloud. An invented person makes Lares theirs, makes a sheet,
# adds the key, locks, goes in with passkey, key and PIN; the key is taken out,
# and Lares must lock; and without the key it must not open.
#   python3 tests/key_in_window.py      (with pywebview and cryptography)
import ctypes
import json
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import lares_app  # noqa: E402
import lares_keys  # noqa: E402
import virtual_key  # noqa: E402
import webview  # noqa: E402

R, SAID = {}, {}


class Soft(lares_keys.Pcsc):
    """The service's functions, with a software key behind them; the types are the real service's own."""

    def __init__(self):
        lares_keys.Pcsc.__init__(self)
        self.key, self.name = None, b"Yubico YubiKey OTP+FIDO+CCID"
        k = lares_keys

        def put(ref, v):
            ref._obj.value = v
            return 0

        def names(h, g, buf, n):
            if not self.key:
                return k.E_NO_READERS
            all_ = self.name + b"\0\0"
            if buf is not None:
                ctypes.memmove(buf, all_, len(all_))
            return put(n, len(all_))

        def connect(h, reader, share, proto, card, got):
            if not self.key or reader != self.name:
                return k.E_UNKNOWN_READER
            put(card, 7)
            return put(got, 2)

        def leave(h, how):
            if self.key and how == k.RESET:
                self.key.reset()
            return 0

        def send(h, pci, cmd, n, none, buf, size):
            if not self.key:
                return k.W_REMOVED
            r = self.key.answer(cmd[:n])
            ctypes.memmove(buf, r, len(r))
            return put(size, len(r))

        def change(h, wait, state, n):
            s, t0 = state._obj, time.time()
            while True:
                now = k.STATE_PRESENT if self.key else k.STATE_UNAVAILABLE
                if s.dwCurrentState & 0xFFFD != now:
                    s.dwEventState = now | 2
                    return 0
                if (time.time() - t0) * 1000 >= wait:
                    s.dwEventState = now
                    return k.E_TIMEOUT
                time.sleep(0.03)
        self.establish, self.release = lambda a, b, c, h: put(h, 5), lambda h: 0
        self.list, self.connect, self.disconnect, self.begin, self.end = names, connect, leave, lambda h: 0, lambda h, how: 0
        self.transmit, self.change = send, change


HELP = """var o=window.__t={at:'start'},pw='quiet-lantern-brook-41';function q(x){return document.querySelector(x);}function all(x){return Array.from(document.querySelectorAll(x));}
function until(f){return new Promise(function(yes,no){var n=300;(function go(){var v;try{v=f();}catch(e){v=null;}if(v)yes(v);else if(n--<1)no(new Error(String(f).slice(0,90)));else setTimeout(go,150);})();});}
function put(n,v){q('#sgCard [name='+n+']').value=v;}function next(){q('#sgCard button[type=submit]').click();}function said(){return (q('#sgCard .sg-msg')||{}).textContent||'';}function gone(){return document.getElementById('introDoor').hidden;}
function rows(x){return all(x).map(function(l){return l.textContent.replace(/[^0-9A-Z]/g,'');});}function end(e){if(e)o.error=String(e)+' '+said();var s=window.__sg.state();o.st={'in':s['in'],keys:s.keys,sheet:s.sheet,bad:s.bad};o.done=true;}
function menu(a){q('#sgKey').click();return until(function(){return q('#sgMenu [data-sgm='+a+']');}).then(function(e){e.click();});}"""
FIRST = """var words;until(function(){return window.__sg&&window.__sg.ready&&q('#ndStars .star');}).then(function(e){e.click();return until(function(){return q('#sgCard [name=p1]');});}).then(function(){put('name','Ora');put('p1',pw);put('p2',pw);next();
return until(function(){return all('#sgCard .sg-words li').length===10;});}).then(function(){words=all('#sgCard .sg-words li').map(function(l){return l.textContent.trim();});next();return until(function(){return q('#sgCard [name=w1]');});}).then(function(){
var a=all('#sgCard .sg-f>span:first-child').map(function(e){return parseInt(e.textContent.replace(/[^0-9]/g,''),10);});put('w1',words[a[0]-1]);put('w2',words[a[1]-1]);next();return until(gone);}).then(function(){o.at='the sheet';return menu('sheet');}).then(function(){return until(function(){return q('#sgCard [name=p]');});}).then(function(){put('p',pw);next();return until(function(){return q('#sgCard .sg-code');});}).then(function(){
var r=rows('#sgCard .sg-code li');next();return until(function(){return q('#sgCard [name=rw]');}).then(function(){var n=parseInt(q('#sgCard h3 + p').textContent.replace(/[^0-9]/g,''),10);put('rw',r[n-1]);next();return until(gone);});}).then(function(){o.at='the key';return menu('keys');}).then(function(){return until(function(){return /yours to choose/.test(q('#sgCard').textContent)&&q('#sgCard button[type=submit]');});}).then(function(){next();return until(function(){return q('#sgCard [name=p]');});}).then(function(){
put('p',pw);next();return until(function(){return q('#sgCard [name=kn]');});}).then(function(){put('kn','The test key');put('pin','271828');next();return until(function(){return /not the key/.test(said());});}).then(function(){o.wrong=said();put('pin','314159');next();return until(function(){return gone()||/./.test(said())&&!q('#sgCard .sg-busy');});}).then(function(){
o.api=Object.keys((window.pywebview&&window.pywebview.api)||{}).length;end();}).catch(end);"""
OPEN = """until(function(){return window.__sg&&window.__sg.ready&&q('#ndStars .star');}).then(function(){return until(function(){var c=q('#sgCard [name=pin]');if(!c&&!o.pressed){o.pressed=1;q('#ndStars .star').click();}return c;});}).then(function(){put('p',pw);put('pin','314159');next();
return until(function(){return gone()||said()&&!q('#sgCard .sg-busy');});}).then(function(){o.said=said();end();}).catch(end);"""


# for a failure: what the page sees of the way to the program, and what a call says (0.5 is no number of a question, so nothing answers it)
PROBE = """(function(){var v=window.pywebview,c=window.chrome,r={pywebview:typeof v,platform:v&&v.platform,call:v&&typeof v._jsApiCallback,stringify:v&&typeof v.stringify,chrome:typeof c,webview:c&&typeof c.webview,again:window.__sg&&!!window.__sg.keyReader};
try{v._jsApiCallback('_key',['look',{},0.5],'x');r.tried='no error';}catch(e){r.tried=String(e)+' '+String(e.stack).slice(0,400);}return JSON.stringify(r);})()"""


READY = """JSON.stringify({ok:!!(window.__sg&&window.__sg.ready&&window.pywebview&&(window.pywebview.platform!=='edgechromium'||(window.chrome&&window.chrome.webview)))})"""
BRIDGES = []


class Kept(lares_app.Bridge):
    """The app's own bridge, kept where the test can ask how it went."""

    def __init__(self, url):
        super().__init__(url)
        BRIDGES.append(self)


def page(w, js):
    got = w.run_js(js)
    for _ in range(3):
        if isinstance(got, str):
            try:
                got = json.loads(got)
            except ValueError:
                break
    return got


def act(w, what, js, limit=100):
    w.run_js("(function(){" + HELP + js + "})();")
    t = {}
    for _ in range(limit * 3):
        time.sleep(0.33)
        t = page(w, "JSON.stringify(window.__t||{})") or {}
        if isinstance(t, dict) and t.get("done"):
            break
    SAID[what] = t
    return t if isinstance(t, dict) else {}


def anew(w, do, limit=60):
    """Something that makes the page start again, and its new start waited for."""
    w.run_js("window.__old=1;")
    t0 = time.time()
    do()
    while time.time() - t0 < limit:
        time.sleep(0.2)
        if page(w, "JSON.stringify({ok:!window.__old&&!!window.__sg&&!!window.__sg.ready})") == {"ok": True}:
            time.sleep(1)
            return time.time() - t0
    return None


def drive(w, soft):
    try:
        # the page at its door, with its way to the program (which Lares brings back by a new start where Windows' web view opened without it)
        t0 = time.time()
        while time.time() - t0 < 60 and page(w, READY) != {"ok": True}:
            time.sleep(0.2)
        time.sleep(1.5)
        R["the page has its way to the program"] = page(w, READY) == {"ok": True}
        SAID["new starts it took"] = BRIDGES[0].anew
        key = virtual_key.Key(pin=b"314159").make(touch=2)
        soft.key = key
        t = act(w, "a key added", FIRST)
        R["a wrong PIN is told, with the tries left"] = "2 tries are left" in str(t.get("wrong"))
        R["the key is added, from the window, by its PIN"] = (t.get("st") or {}).get("keys") == 1 and not t.get("error")
        R["the page holds no copy of what it may call"] = t.get("api") == 0
        if t.get("error"):
            SAID["the way to the program"] = page(w, PROBE)
            return done()
        R["locked"] = anew(w, lambda: w.run_js("window.__sg.leave('lock','owner');")) is not None
        t = act(w, "with the key", OPEN)
        R["passkey, key and PIN open the space"] = (t.get("st") or {}).get("in") == "owner" and not t.get("error")
        time.sleep(2)
        R["it stays open while the key is in"] = page(w, "JSON.stringify({i:window.__sg.state().in})") == {"i": "owner"}

        def out():
            soft.key = None
        took = anew(w, out)
        SAID["locked after"] = took
        a = page(w, "JSON.stringify({i:window.__sg.state().in||'',t:document.getElementById('toast').textContent})") or {}
        R["the key taken out: Lares locks by itself, and says why"] = took is not None and a.get("i") == "" and "taken out" in str(a.get("t"))
        t = act(w, "without the key", OPEN)
        R["without the key, the same passkey and PIN open nothing"] = not (t.get("st") or {}).get("in") and "No hardware key" in str(t.get("said"))
        soft.key = key
        t = act(w, "the key again", OPEN)
        R["the key put in again: open"] = (t.get("st") or {}).get("in") == "owner"
        w.run_js("window.__w=0;try{window.pywebview._jsApiCallback('win.destroy',[],'x');window.pywebview._jsApiCallback('_key.__globals__.clear',[],'x');}catch(e){}")
        time.sleep(1)
        R["nothing else can be called through the way in"] = page(w, "JSON.stringify({i:window.__sg.state().in})") == {"i": "owner"} and bool(lares_app.PAGE)
    except Exception as e:
        SAID["error"] = "%s: %s" % (type(e).__name__, e)
    done()


def done():
    ok = len(R) == 11 and all(R.values())
    print("### A hardware key in the app's own window (%s): %s" % (sys.platform, "passed" if ok else "FAILED"))
    for k, v in R.items():
        print("* %s: %s" % (k, "yes" if v else "NO"))
    print("* new starts the page needed for it: %s" % SAID.get("new starts it took"))
    if not ok:
        print("* What was seen: %s" % json.dumps(SAID)[:3000])
    sys.stdout.flush()
    os._exit(0 if ok else 1)


def main():
    soft = lares_keys._LIB = Soft()
    httpd, port = lares_app.serve()
    lares_app.Bridge = Kept
    w = lares_app.window("http://127.0.0.1:%d/%s" % (port, lares_app.PAGE))

    def late():
        SAID["error"] = "out of time"
        done()
    threading.Timer(270, late).start()
    webview.start(drive, (w, soft), private_mode=True)


if __name__ == "__main__":
    main()
