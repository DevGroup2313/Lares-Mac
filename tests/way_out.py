#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# For a while only: how often the web view's own way out (chrome.webview) is
# missing when Lares opens on Windows, and whether starting the page again
# brings it back. Each opening is a program of its own.
import json
import os
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import lares_app  # noqa: E402


def one(kind, store):
    import webview
    t0 = time.time()
    w = lares_app.window("http://127.0.0.1:%d/lares.html" % lares_app.serve()[1])
    at = []
    w.events.loaded += lambda: at.append(round(time.time() - t0, 1))

    def go():
        out = []
        w.events.loaded.wait(30)
        for i in range(4):
            time.sleep(0.8)
            v = w.run_js("typeof (window.chrome||{}).webview+(window.__been?' (same page)':'')+(document.title==='Lares'?'':' '+document.title)")
            out.append(v)
            w.run_js("window.__been=1;location.reload()")
            n, t = len(at), time.time()
            while len(at) == n and time.time() - t < 8:
                time.sleep(0.05)
        print("RESULT " + json.dumps({"opened after": at[0], "at the start and after each new start": out}))
        sys.stdout.flush()
        os._exit(0)
    webview.start(go, **(dict(private_mode=True) if kind == "private" else dict(private_mode=False, storage_path=store)))


if len(sys.argv) > 1:
    one(sys.argv[1], sys.argv[2])
else:
    kept = tempfile.mkdtemp()
    for n, (kind, store) in enumerate([("kept", kept)] * 3 + [("private", "-")] * 3 + [("kept", None)] * 4 + [("private", "-")] * 2):
        try:
            r = subprocess.run([sys.executable, __file__, kind, store or tempfile.mkdtemp()], capture_output=True, text=True, timeout=45)
            t = r.stdout if "RESULT" in r.stdout else "RESULT " + r.stderr[-300:].replace("\n", " / ")
        except subprocess.TimeoutExpired:
            t = "RESULT out of time"
        print("* %d, %s%s: %s" % (n + 1, kind, "" if store else ", a new folder", t.split("RESULT ", 1)[1].strip()))
        sys.stdout.flush()
