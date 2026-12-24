# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
"""0.16: the window opens at the size it was left at (lares_app.py: _window_file, _window_start, _window_keep, Ingenium's recipe as
Lakay carries it), and on a Mac the knot is the Dock's picture and each copy's own icon (show_seal_in_dock, give_bundle_its_seal,
_seal_shortcuts). pywebview's window and screens are stood in for; the icon's AppKit calls run only on a Mac with macOS 26, so here
it is checked that they do nothing elsewhere, and that the program and its Mac build carry what they need. Lares' folder is stood in
for by a folder of the test's own.
    python3 -I tests/window_seal.py"""
import json, os, re, shutil, sys, tempfile, threading, time, types
sys.dont_write_bytecode = True
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
passed = failed = 0


def ok(c, msg):
    global passed, failed
    print(("PASS " if c else "FAIL ") + msg)
    passed += bool(c)
    failed += (not c)


sys.path.insert(0, ROOT)
import lares_app as L

tmp = tempfile.mkdtemp(prefix="lareswin")
L.store_dir = lambda: tmp                 # Lares' own folder, stood in for
WF = os.path.join(tmp, "window.json")


class Screen:
    def __init__(self, w, h):
        self.width, self.height = w, h


def webview_with(*screens):
    m = types.SimpleNamespace()
    m.screens = list(screens)
    return m


class NoScreens:
    @property
    def screens(self):
        raise RuntimeError("no display")


def kept():
    try:
        with open(WF, encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return None


def put(o):
    with open(WF, "w", encoding="utf-8") as fh:
        fh.write(o if isinstance(o, str) else json.dumps(o))


# 1. The first size, with no size kept yet: most of the screen (86 per cent), never under Lares' first size, never over the screen
ok(L._window_file() == WF, "the size is kept in window.json, in Lares' own folder")
ok(L._window_start(webview_with(Screen(1728, 1117))) == (1486, 960),
   "no size kept: on a 16-inch MacBook Pro's screen (1728 by 1117 points) it opens at 1486 by 960, 86 per cent of it")
ok(L._window_start(webview_with(Screen(1920, 1080))) == (1651, 928), "no size kept: on a 1920 by 1080 screen it opens at 1651 by 928")
ok(L._window_start(webview_with(Screen(1280, 800))) == (1280, 800), "no size kept: on a small screen (1280 by 800) it fills the screen and no more")
ok(L._window_start(NoScreens()) == (1280, 860), "no size kept and no screen known: Lares' first size until 0.15, 1280 by 860")
ok((L.DEFAULT_W, L.DEFAULT_H, L.MIN_W, L.MIN_H) == (1280, 860, 900, 620), "Lares' first size and least size are as until 0.15")

# 2. A size kept: it is the size the window opens at; a size left on a larger display still fits this one
put({"w": 1500, "h": 950})
ok(L._window_start(webview_with(Screen(1728, 1117))) == (1500, 950), "a kept size of 1500 by 950 is the size it opens at")
ok(L._window_start(webview_with(Screen(1440, 900))) == (1440, 900), "a kept size larger than this screen (1500 by 950 on 1440 by 900) is cut to the screen")
put({"w": 600, "h": 950})
ok(L._window_start(webview_with(Screen(1728, 1117))) == (1486, 960), "a kept size under the least size (900 by 620) is not used")
put("{not json")
ok(L._window_start(webview_with(Screen(1728, 1117))) == (1486, 960), "a kept size that cannot be read is not used")
os.remove(WF)


# 3. Keeping the size: a moment after the window last changed, whole, never a window made small, and once more as it closes
class Ev:
    def __init__(self):
        self.handlers, self._set = [], threading.Event()

    def __iadd__(self, fn):
        self.handlers.append(fn)
        return self

    def fire(self, *a):
        for fn in list(self.handlers):
            fn(*a)

    def set(self):
        self._set.set()

    def wait(self, t=None):
        return self._set.wait(t)


class Win:
    def __init__(self, w, h):
        self.width, self.height = w, h
        self.events = types.SimpleNamespace(resized=Ev(), closing=Ev(), shown=Ev(), loaded=Ev())


def settle(s=1.4):
    time.sleep(s)


win = Win(1486, 960 + 28)      # as on a Mac whose web view reported the title bar too (28 points)
L._window_keep(win, (1486, 960))
ok(len(win.events.resized.handlers) == 1 and len(win.events.closing.handlers) == 1, "the window's resizing and closing are each heard once")
win.events.shown.set()
settle(1.0)                    # the title bar is measured 0.6 s after the window shows
win.width, win.height = 1600, 1028
win.events.resized.fire(1600, 1028)
ok(kept() is None, "nothing is written while the window is still changing")
settle()
ok(kept() == {"w": 1600, "h": 1000}, "0.8 s after the last change the size is kept, the title bar taken off: %r" % (kept(),))
ok(L._window_start(webview_with(Screen(1728, 1117))) == (1600, 1000), "and the next start opens at it: no growth from start to start")
win.width, win.height = 160, 28
win.events.resized.fire(160, 28)
settle()
ok(kept() == {"w": 1600, "h": 1000}, "a window made small in the Dock or the taskbar (160 by 28) is never kept")
for w in (1610, 1620, 1630, 1640):
    win.width, win.height = w, 1048
    win.events.resized.fire(w, 1048)
    time.sleep(0.1)
settle()
ok(kept() == {"w": 1640, "h": 1020}, "a drag of many changes keeps only its last size: %r" % (kept(),))
win.width, win.height = 1700, 1078
win.events.resized.fire(1700, 1078)
win.events.closing.fire()      # closed at once, before the 0.8 s are over
ok(kept() == {"w": 1700, "h": 1050}, "a size changed just before the window closes is kept as it closes: %r" % (kept(),))
settle()
ok(kept() == {"w": 1700, "h": 1050}, "and nothing changes it after the window has closed")
ok(not os.path.exists(WF + ".tmp"), "the size is written whole: no half-written file is left beside it")

win2 = Win(1300, 900)           # Windows, and pywebview 6 on a Mac, report the size they were asked for
os.remove(WF)
L._window_keep(win2, (1300, 900))
win2.events.shown.set()
settle(1.0)
win2.width, win2.height = 1350, 910
win2.events.resized.fire(1350, 910)
settle()
ok(kept() == {"w": 1350, "h": 910}, "where the window reports the size it was opened at, the size is kept as it is: %r" % (kept(),))

win3 = Win(1300, 900)           # a title bar measured as more than 80 points is no title bar: nothing is taken off
os.remove(WF)
L._window_keep(win3, (1300, 900))
win3.width, win3.height = 1300, 1000
win3.events.shown.set()
settle(1.0)
win3.events.resized.fire(1300, 1000)
settle()
ok(kept() == {"w": 1300, "h": 1000}, "a difference over 80 points at the first showing is not taken for a title bar: %r" % (kept(),))

r = L.window_selftest()
ok(r.get("ok") is True and not os.path.exists(WF + ".tmp"), "the built app's own check of the window (window_selftest) passes: %r" % (r,))
ok(kept() == {"w": 1300, "h": 1000}, "and it never touches Lares' own window.json")

# 4. The icon: nothing happens away from a Mac with macOS 26; on any computer a failure is written down, never raised
ok(L.show_seal_in_dock() is None and L.give_bundle_its_seal() is None, "away from a Mac the icon's two steps do nothing")
real_platform = sys.platform
try:
    sys.platform = "darwin"
    L.show_seal_in_dock("no-such-picture.icns")
    L.give_bundle_its_seal()        # here os.uname() is not Darwin 25 or later, so it stops at once
    ok(True, "on a Mac without AppKit, a picture or macOS 26, neither step raises")
finally:
    sys.platform = real_platform
ok(L.SEAL == "lares.icns" and os.path.isfile(os.path.join(ROOT, L.SEAL)), "the icon given is the app's own, lares.icns, unchanged")

# 5. What the program and its Mac build carry
src = open(os.path.join(ROOT, "lares_app.py"), encoding="utf-8").read()
win_fn = src[src.index("def window(url):"):src.index("def main():")]
main = src[src.index("def main():"):]
ok("w, h = _window_start(webview)" in win_fn and "width=w, height=h, min_size=(MIN_W, MIN_H)" in win_fn,
   "the window is made at the size _window_start gives, with the least size as until 0.15")
ok("_window_keep(bridge.win, (w, h))" in win_fn, "and its size is kept from its first showing")
i_seal, i_start = main.find("give_bundle_its_seal()"), main.find("webview.start(**kwargs)")
ok(0 < main.find("show_seal_in_dock()") < i_seal < i_start, "on a Mac the Dock and the bundle are given the knot before the window starts")
ok('res["window"]["ok"]' in src and 'res.get("seal_ok", True)' in src, "the built app's own test asks for both")
spec = open(os.path.join(ROOT, "lares.spec"), encoding="utf-8").read()
ok("'lares.png', 'lares.icns'):" in spec, "the Mac build puts lares.icns beside the program, where here() finds it")
ok("ICON = 'lares.icns'" in spec, "and the app's shipped icon is still lares.icns")
ok(json.load(open(os.path.join(ROOT, "app.json"), encoding="utf-8"))["version"] == L.VERSION == "0.16", "app.json and the program say 0.16")

shutil.rmtree(tmp, ignore_errors=True)
print("%d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
