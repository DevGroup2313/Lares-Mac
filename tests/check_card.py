#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# Checks lares_keys.py through the computer's real smart card service, with the
# software key of tests/virtual_key.py in a virtual reader (tests/README.txt
# says how to set that up). With --ykman it also puts the software key itself
# to the proof: Yubico's own tool must take it for a key, and prepare it by the
# very steps Lares tells its people. No real hardware key is used here.
import base64
import os
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), HERE]
import lares_keys                                                  # noqa: E402
import virtual_key as v                                            # noqa: E402
from cryptography.hazmat.primitives.asymmetric import ec           # noqa: E402
from cryptography.hazmat.primitives.serialization import load_pem_public_key  # noqa: E402

good = bad = 0


def ok(cond, what, seen=None):
    global good, bad
    good, bad = good + bool(cond), bad + (not cond)
    print(("PASS " if cond else "FAIL ") + what + ("" if cond or seen is None else "  " + repr(seen)[:300]), flush=True)


def b64(b):
    return base64.b64encode(b).decode()


told = []
K = lares_keys.Keys(told.append)
A, B = v.Reader(0x8C7B), v.Reader(0x8C7C)
mine = ec.generate_private_key(ec.SECP256R1())
mypoint = mine.public_key().public_bytes(v.Encoding.X962, v.PublicFormat.UncompressedPoint)


def ask(pin, *keys):
    return K.ask("agree", {"pin": pin, "keys": [{"p": b64(k.point()), "e": b64(mypoint)} for k in keys]})


def right(r, k):
    return r.get("p") == b64(k.point()) and base64.b64decode(r.get("z", "")) == mine.exchange(ec.ECDH(), k.slot.public_key())


def until(f, s=8):
    t = time.time()
    while not f() and time.time() - t < s:
        time.sleep(0.02)
    return f(), round(time.time() - t, 2)


# Yubico's own published answer for a slot (GET METADATA), read as this module reads it
m = lares_keys.tlv(bytes.fromhex("0101110202020103010104438641" + "04C4177F2B968F9C000C4F3D2B88B0AB5B0C3B194263208CA12FEE1CB4D881969FD8C8D08DD1BB665800267D0534A8A330D159DE66010E3F211329C5985607B526"))
ok(m[1] == b"\x11" and m[2] == b"\x02\x01" and m[3] == b"\x01" and len(lares_keys.tlv(m[4])[0x86]) == 65, "Yubico's published answer is read right")
ok(lares_keys.selftest()["service"], "the smart card service answers")
ok(K.ask("look") == {"why": "none"} and ask("314159", v.Key().make()) == {"why": "none"}, "no key in: said so", K.ask("look"))
ok(K.ask("make")["why"] == "ask" and K.ask("agree", {"pin": 1})["why"] == "ask" and K.ask("agree", None)["why"] == "ask", "anything else asked: refused")

k = v.Key(pin=b"314159").make()
A.put(k)
r = K.ask("look")["keys"][0]
ok(r["slot"] == "right" and r["p"] == b64(k.point()) and r["inside"] and r["pinask"] == 2 and r["touch"] == 1 and not r["pindefault"] and r["left"] == 3 and r["serial"] == k.serial, "a key looked at: what it says of itself", r)
ok(not [a for a in k.asked if a[0] in (0x20, 0x87)], "and nothing asked of it that needs its PIN")
r = ask("314159", k)
ok(right(r, k), "the right PIN: what both sides make is the same", r)
ok(until(lambda: not k.open)[0], "and the key is started again after, so that no other program finds it open")
k.asked = []
r = ask("271828", k)
ok(r == {"why": "pin", "left": 2} and sum(a[0] == 0x20 for a in k.asked) == 1, "a wrong PIN: refused, two tries left, given to the key once only", r)
ok(right(ask("314159", k), k) and k.tries == 3, "the right one after it")
k.asked = []
ok(ask("12345", k)["why"] == ask("123456789", k)["why"] == ask("12345é", k)["why"] == "pinform" and not any(a[0] == 0x20 for a in k.asked), "a PIN too short, too long, or not plain letters: never reaches the key")
other = v.Key(serial=20260002, pin=b"161803").make()
k.asked = []
ok(ask("314159", other) == {"why": "other"} and not any(a[0] == 0x20 for a in k.asked), "a key that is not the person's: it is not asked, and the PIN is not given to it")
ok(right(ask("314159", other, k), k), "two keys of the person's, the first in: it answers")
B.put(other)
ok(len(K.ask("look")["keys"]) == 2 and right(ask("161803", other), other) and right(ask("314159", k), k), "two keys in at once: the one asked for answers")
B.out()
ok(K.ask("agree", {"pin": "314159", "keys": [{"p": b64(k.point()), "e": b64(b"\x04" + b"\x01" * 64)}]})["why"] == "answer", "a fresh half that is no point of the curve: refused by the key")
ok(K.ask("agree", {"pin": "314159", "keys": [{"p": b64(k.point()), "e": "AAAA"}]})["why"] == "answer", "and one that is not even a point: refused before the key")
for n in (2, 1, 0):
    r = ask("000000", k)
ok(r == {"why": "blocked"} and K.ask("look")["keys"][0]["left"] == 0, "three wrong PINs: the key has shut itself", r)
k.asked = []
ok(ask("314159", k) == {"why": "blocked"} and not any(a[0] == 0x20 for a in k.asked), "and it stays shut")

t = v.Key(serial=20260003, pin=b"314159").make(touch=2)
A.put(t)
del told[:]
ok(right(ask("314159", t), t) and told == ["touch"], "a key that asks for a touch: the page is told to say so", told)
t.touched, t.patience = False, 1.5
ok(ask("314159", t) == {"why": "touch"} and t.tries == 3, "not touched in time: said so, and no try is lost")
threading.Timer(0.6, lambda: setattr(t, "touched", True)).start()
t.patience = 5
ok(right(ask("314159", t), t), "touched after a moment: it answers")

for make, want, what in [
        (v.Key(version=(5, 2, 7)).make(), {"slot": "old"}, "a key older than 5.3"),
        (v.Key(), {"slot": "empty", "p": ""}, "a key with nothing in slot 9d"),
        (v.Key().make(pin=1), {"pinask": 1, "pindefault": True}, "a key that needs no PIN, with the PIN it was sold with")]:
    A.put(make)
    r = K.ask("look")["keys"][0]
    ok(all(r[n] == want[n] for n in want), what + ": seen for what it is", r)
o = v.Key().make()
o.kind = 0x14
A.put(o)
ok(K.ask("look")["keys"][0]["slot"] == "kind", "a slot of another kind of key: seen")
o.kind, o.inside = 0x11, False
ok(K.ask("look")["keys"][0]["inside"] is False, "a pair brought in from outside: seen")
o.piv = False
ok(K.ask("look") == {"why": "nopiv"}, "a key with no smart card part: said so", K.ask("look"))

k = v.Key(pin=b"314159").make()
A.put(k)
del told[:]
ok(K.ask("watch", {"p": b64(k.point())}) == {"here": True}, "the key watched")
ok(right(ask("314159", k), k) and len(K.ask("look")["keys"]) == 1, "it still answers while it is watched")
time.sleep(1.5)
ok(told == [], "and nothing is said while it stays in", told)
B.put(other)
B.out()
ok(told == [], "nor when another key comes and goes", told)
A.out()
seen, after = until(lambda: told)
ok(told == ["gone"] and after < 2, "taken out: the page is told at once (%.2f s)" % after, told)
A.put(k)
del told[:]
K.ask("watch", {"p": b64(k.point())})
K.ask("rest")
A.out()
time.sleep(1.5)
ok(told == [], "no longer watched: nothing is said", told)
ok(K.ask("watch", {"p": b64(k.point())}) == {"why": "none"}, "a key that is not in cannot be watched")

if "--ykman" in sys.argv:
    tool = sys.argv[sys.argv.index("--ykman") + 1]

    def yk(*a):
        r = subprocess.run([tool, "--reader", "CCID 00 00"] + list(a), capture_output=True, text=True, timeout=40)
        return r.returncode, r.stdout + r.stderr
    for version in ((5, 7, 1), (5, 4, 3)):
        k = v.Key(serial=20260009, version=version)
        A.put(k)
        name = "Yubico's own tool, version %d.%d.%d of the key: " % version
        ok(yk("piv", "info")[0] == 0 and K.ask("look")["keys"][0]["slot"] == "empty", name + "takes it for a key")
        ok(yk("piv", "access", "change-pin", "--pin", "123456", "--new-pin", "314159")[0] == 0, name + "changes its PIN")
        c, t = yk("piv", "keys", "generate", "--algorithm", "ECCP256", "--pin-policy", "ONCE", "--touch-policy", "ALWAYS", "--management-key", v.MGM.hex(), "9d", "-")
        r = K.ask("look")["keys"][0]
        ok(c == 0 and r["slot"] == "right" and r["inside"] and r["pinask"] == 2 and r["touch"] == 2 and not r["pindefault"], name + "makes a pair in slot 9d, and Lares reads it", (t[-200:], r))
        ok(c == 0 and b64(load_pem_public_key(t[t.index("-----BEGIN"):].encode()).public_bytes(v.Encoding.X962, v.PublicFormat.UncompressedPoint)) == r["p"], name + "both read the same open half")
        ok(right(ask("314159", k), k), name + "then Lares asks it, and it answers")
        A.out()
print("%d passed, %d failed" % (good, bad))
sys.exit(1 if bad else 0)
