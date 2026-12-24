#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# For a while only: at which moment the web view's own way out
# (chrome.webview) goes from Lares' page on Windows. The headers are not the
# cause (the run before this one tried each).
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import key_in_window as K  # noqa: E402
import lares_app  # noqa: E402
import lares_keys  # noqa: E402
import virtual_key  # noqa: E402
import webview  # noqa: E402

SEE = """JSON.stringify([typeof (window.chrome||{}).webview, window.chrome===window.__c0, Object.getOwnPropertyNames(window.chrome||{}).join(), (window.__t||{}).at||'', ((document.querySelector('#sgCard')||{}).textContent||'').slice(0,60), frames.length, document.querySelectorAll('iframe,object,embed').length])"""


def go(w, soft):
    t0, last = time.time(), [None]
    say = lambda x: (print("* %.1f s: %s" % (time.time() - t0, x)), sys.stdout.flush())  # noqa: E731

    def look():
        while True:
            try:
                v = K.page(w, SEE)
            except Exception as e:
                v = type(e).__name__
            key = (v[0], v[1], v[2], v[3]) if isinstance(v, list) else v
            if key != last[0]:
                last[0] = key
                say(v)
            time.sleep(0.12)
    w.events.loaded.wait(20)
    w.run_js("window.__c0=window.chrome;")
    threading.Thread(target=look, daemon=True).start()
    time.sleep(3)
    soft.key = virtual_key.Key(pin=b"314159").make(touch=2)
    say("the story begins")
    K.act(w, "a key added", K.FIRST, 32)
    say(K.SAID)
    os._exit(0)


if "plain" in sys.argv:
    lares_app.Bridge.join = lambda self, win: setattr(self, "win", win)
soft = lares_keys._LIB = K.Soft()
httpd, port = lares_app.serve()
threading.Timer(60, lambda: os._exit(0)).start()
webview.start(go, (lares_app.window("http://127.0.0.1:%d/%s" % (port, lares_app.PAGE)), soft), private_mode=True)
