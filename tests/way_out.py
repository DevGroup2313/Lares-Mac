#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# For a while only: which of the headers Lares sends takes the web view's own
# way out (chrome.webview) from its page on Windows. Each case has a window
# and a program of its own.
import http.server
import json
import os
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import lares_app  # noqa: E402

G, COOP = lares_app.GUARD, "Cross-Origin-Opener-Policy"
SMALL = b"<!doctype html><title>small</title><p>small"
BIG = open(os.path.join(os.path.dirname(HERE), "lares.html"), "rb").read()
CASES = {"small, no header": (SMALL, {}), "small, every header": (SMALL, G), "Lares, no header": (BIG, {}), "Lares, every header": (BIG, G),
         "Lares, every header but COOP": (BIG, {k: v for k, v in G.items() if k != COOP}),
         "Lares, COOP same-origin-allow-popups": (BIG, dict(G, **{COOP: "same-origin-allow-popups"}))}
CASES.update(("small, %s alone" % k, (SMALL, {k: v})) for k, v in G.items())


def one(name):
    import webview
    body, heads = CASES[name]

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
    w = webview.create_window("t", "http://127.0.0.1:%d/x.html" % s.server_address[1])

    def go():
        out = []
        for again in (0, 1):
            time.sleep(3)
            out.append(w.run_js("typeof (window.chrome||{}).webview+', '+document.title"))
            if not again:
                w.run_js("location.reload()")
        print("RESULT " + json.dumps(out))
        sys.stdout.flush()
        os._exit(0)
    webview.start(go, private_mode=True)


if len(sys.argv) > 1:
    one(sys.argv[1])
else:
    for n in CASES:
        try:
            t = subprocess.run([sys.executable, __file__, n], capture_output=True, text=True, timeout=45).stdout
        except subprocess.TimeoutExpired:
            t = "RESULT out of time"
        print("* %s: %s" % (n, (t.split("RESULT ", 1) + ["nothing said"])[1].strip()))
        sys.stdout.flush()
