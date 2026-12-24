#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# For a while only: what in Lares' own window or server takes the web view's
# own way out (chrome.webview) from its page on Windows. Each case has a
# program of its own.
import http.server
import json
import os
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import lares_app  # noqa: E402

BIG = open(os.path.join(os.path.dirname(HERE), "lares.html"), "rb").read()
SMALL = b"<!doctype html><title>small</title><p>small"
STORE = {"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache", "Expires": "0"}


def serve(body, heads):
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            for k, v in dict(heads, **{"Content-Type": "text/html; charset=utf-8", "Content-Length": str(len(body))}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/lares.html" % s.server_address[1]


def lares():
    return "http://127.0.0.1:%d/lares.html" % lares_app.serve()[1]


class Api:
    def hello(self):
        return 1


def plain(url, **k):
    import webview
    return webview.create_window("t", url, **k)


def joined(url):
    b = lares_app.Bridge(url)
    b.join(plain(url))
    return b.win


SIZE = dict(width=1280, height=860, min_size=(900, 620))
CASES = {
    "Lares' server, a plain window": lambda: plain(lares()),
    "a plain server, Lares' window": lambda: lares_app.window(serve(BIG, lares_app.GUARD)),
    "a plain server, Lares' window, a small page": lambda: lares_app.window(serve(SMALL, {})),
    "no-store, a plain window": lambda: plain(serve(BIG, STORE)),
    "nosniff, a plain window": lambda: plain(serve(BIG, {"X-Content-Type-Options": "nosniff"})),
    "sizes": lambda: plain(serve(BIG, {}), **SIZE),
    "colour": lambda: plain(serve(BIG, {}), background_color=lares_app.PAPER),
    "text_select": lambda: plain(serve(BIG, {}), text_select=True),
    "an ordinary js_api": lambda: plain(serve(BIG, {}), js_api=Api()),
    "Lares' js_api": lambda: plain(serve(BIG, {}), js_api=lares_app.Bridge("").api),
    "joined to the bridge, no js_api": lambda: joined(serve(BIG, {})),
    "Lares' server and window": lambda: lares_app.window(lares()),
}


def one(name):
    import webview
    w = CASES[name]()

    def go():
        out = []
        for t in (0.0, 3.0):
            time.sleep(t)
            out.append(w.run_js("typeof (window.chrome||{}).webview+', '+document.title"))
        print("RESULT " + json.dumps(out))
        sys.stdout.flush()
        os._exit(0)
    webview.start(go, private_mode=True)


if len(sys.argv) > 1:
    one(sys.argv[1])
else:
    for n in CASES:
        try:
            r = subprocess.run([sys.executable, __file__, n], capture_output=True, text=True, timeout=40)
            t = r.stdout if "RESULT" in r.stdout else "RESULT " + r.stderr[-300:].replace("\n", " / ")
        except subprocess.TimeoutExpired:
            t = "RESULT out of time"
        print("* %s: %s" % (n, t.split("RESULT ", 1)[1].strip()))
        sys.stdout.flush()
