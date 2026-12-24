#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# A hardware key in software, for the tests alone. It is put into the
# computer's real smart card service (pcscd, by the virtual reader vpcd), so
# lares_keys.py speaks with it by the same road it takes to a real one. It is
# written from the standard (NIST SP 800-73) and from Yubico's documents, and
# is itself put to the proof with Yubico's own tool, ykman, and its own library
# (tests/check_card.py). It stands in for a YubiKey: it is not one.
#
#   python3 tests/virtual_key.py --serve 8197     for tests/check_hardware.js: asks and answers over loopback
import json
import os
import socket
import struct
import sys
import threading
import time

from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

try:
    from cryptography.hazmat.decrepit.ciphers.algorithms import TripleDES
except ImportError:
    TripleDES = algorithms.TripleDES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
AID = bytes.fromhex("a000000308")
MGM = bytes.fromhex("010203040506070801020304050607080102030405060708")
ATR = bytes.fromhex("3bfd1300008131fe158073c021c057597562694b657940")


def tl(tag, value):
    n = len(value)
    head = bytes([n]) if n < 128 else bytes([0x81, n]) if n < 256 else bytes([0x82, n >> 8, n & 255])
    return (bytes([tag]) if tag < 256 else tag.to_bytes(2, "big")) + head + value


def parts(data):
    out, i = {}, 0
    while i < len(data):
        t = data[i]
        i += 1
        if t & 0x1F == 0x1F:
            t = t << 8 | data[i]
            i += 1
        n = data[i]
        i += 1
        if n > 128:
            k = n & 127
            n = int.from_bytes(data[i:i + k], "big")
            i += k
        out[t] = data[i:i + n]
        i += n
    return out


class Key:
    """What a YubiKey 5 does with the commands Lares and Yubico's tool send it, for slot 9d on P-256."""

    def __init__(self, serial=20260001, version=(5, 7, 1), pin=b"123456"):
        self.serial, self.version, self.pin, self.first, self.tries, self.total = serial, bytes(version), pin, pin == b"123456", 3, 3
        self.mgm, self.mgmkind, self.slot, self.policy, self.inside, self.kind = MGM, 0x0A if tuple(version) >= (5, 7, 0) else 0x03, None, (2, 1), True, 0x11
        self.objects, self.piv = {}, True
        self.touched, self.patience = True, 2.0       # whether a hand touches it when it blinks, and how long it waits
        self.asked, self.power = [], 0                # every command seen, for the tests
        self.reset()

    def reset(self):
        self.on = self.open = self.boss = False
        self.chain, self.rest, self.witness = b"", b"", None
        self.power += 1

    def make(self, touch=1, pin=2):
        self.slot, self.policy, self.inside, self.kind = ec.generate_private_key(ec.SECP256R1()), (pin, touch), True, 0x11
        return self

    def point(self):
        return self.slot.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)

    def cipher(self, data, back=False):
        c = Cipher(TripleDES(self.mgm) if self.mgmkind == 3 else algorithms.AES(self.mgm), modes.ECB())
        x = c.decryptor() if back else c.encryptor()
        return x.update(data) + x.finalize()

    def answer(self, apdu):
        cla, ins, p1, p2 = apdu[:4]
        body = b""
        if len(apdu) > 5:
            body = apdu[7:7 + (apdu[5] << 8 | apdu[6])] if apdu[4] == 0 and len(apdu) > 7 else apdu[5:5 + apdu[4]]
        self.asked.append((ins, p1, p2))
        if ins == 0xC0:
            return self.give(self.rest, 0x9000)
        if cla & 0x10:
            self.chain += body
            return b"\x90\x00"
        body, self.chain = self.chain + body, b""
        data, sw = self.do(ins, p1, p2, body)
        return self.give(data, sw)

    def give(self, data, sw):
        if sw == 0x9000 and len(data) > 256:
            self.rest = data[256:]
            return data[:256] + bytes([0x61, min(len(self.rest), 255)])
        self.rest = b""
        return data + sw.to_bytes(2, "big")

    def do(self, ins, p1, p2, d):
        if ins == 0xA4:
            self.on = self.open = self.boss = False
            if d.startswith(AID) and self.piv:
                self.on = True
                return bytes.fromhex("61114f0600001000010079074f05a000000308"), 0x9000
            return b"", 0x6A82
        if not self.on:
            return b"", 0x6D00
        if ins == 0xFD:
            return self.version, 0x9000
        if ins == 0xF8:
            return self.serial.to_bytes(4, "big"), 0x9000
        if ins == 0xF7 and tuple(self.version) >= (5, 3, 0):
            return self.about(p2)
        if ins == 0x20 and p2 == 0x80:
            return b"", self.verify(d)
        if ins == 0x24 and p2 == 0x80:
            sw = self.verify(d[:8])
            if sw == 0x9000:
                self.pin, self.first = d[8:16].rstrip(b"\xff"), False
            return b"", sw
        if ins == 0x87 and p2 == 0x9B:
            return self.prove(parts(parts(d)[0x7C]))
        if ins == 0x87 and p2 == 0x9D and p1 == 0x11:
            return self.agree(parts(parts(d)[0x7C]).get(0x85, b""))
        if ins == 0x47 and p2 == 0x9D:
            return self.generate(parts(parts(d)[0xAC]))
        if ins == 0xCB:
            o = self.objects.get(parts(d)[0x5C])
            return (tl(0x53, o), 0x9000) if o else (b"", 0x6A82)
        if ins == 0xDB:
            if not self.boss:
                return b"", 0x6982
            p = parts(d)
            self.objects[p[0x5C]] = p[0x53]
            return b"", 0x9000
        return b"", 0x6D00

    def about(self, what):
        if what == 0x80:
            return tl(1, b"\xff") + tl(5, bytes([self.first])) + tl(6, bytes([self.total, self.tries])), 0x9000
        if what == 0x81:
            return tl(1, b"\xff") + tl(5, b"\x01") + tl(6, b"\x03\x03"), 0x9000
        if what == 0x9B:
            return tl(1, bytes([self.mgmkind])) + tl(2, b"\x00\x01") + tl(5, bytes([self.mgm == MGM])), 0x9000
        if what == 0x9D and self.slot:
            return tl(1, bytes([self.kind])) + tl(2, bytes(self.policy)) + tl(3, b"\x01" if self.inside else b"\x02") + tl(4, tl(0x86, self.point())), 0x9000
        return b"", 0x6A88

    def verify(self, d):
        if not self.tries:
            return 0x6983
        if not d:
            return 0x9000 if self.open else 0x63C0 | self.tries
        if d.rstrip(b"\xff") == self.pin:
            self.tries, self.open = self.total, True
            return 0x9000
        self.tries, self.open = self.tries - 1, False
        return 0x63C0 | self.tries if self.tries else 0x6983

    def prove(self, p):
        n = 8 if self.mgmkind == 3 else 16
        if p.get(0x80) == b"":
            self.witness = os.urandom(n)
            return tl(0x7C, tl(0x80, self.cipher(self.witness))), 0x9000
        if p.get(0x80) and self.witness and p[0x80] == self.witness:
            self.boss, self.witness = True, None
            return tl(0x7C, tl(0x82, self.cipher(p[0x81]))), 0x9000
        return b"", 0x6982

    def generate(self, p):
        if not self.boss:
            return b"", 0x6982
        if p[0x80] != b"\x11":
            return b"", 0x6A80
        self.make((p.get(0xAB) or b"\0")[0] or 1, (p.get(0xAA) or b"\0")[0] or 2)
        return tl(0x7F49, tl(0x86, self.point())), 0x9000

    def agree(self, point):
        if not self.slot or not self.open and self.policy[0] != 1:
            return b"", 0x6982
        if self.policy[1] > 1:
            t0 = time.time()
            while not self.touched and time.time() - t0 < self.patience:
                time.sleep(0.05)
            if not self.touched:
                return b"", 0x6982
        try:
            z = self.slot.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), point))
        except ValueError:
            return b"", 0x6A80
        return tl(0x7C, tl(0x82, z)), 0x9000


class Reader:
    """The virtual reader's side: a key put in, and taken out (vpcd's own protocol: a length of two bytes, then what is said)."""

    def __init__(self, port=0x8C7B):
        self.port, self.sock, self.key = port, None, None

    def put(self, key):
        self.out()
        self.key, self.sock = key, socket.create_connection(("127.0.0.1", self.port), timeout=5)
        self.sock.settimeout(None)
        threading.Thread(target=self._run, args=(self.sock, key), daemon=True).start()
        time.sleep(1.2)

    def out(self):
        s, self.sock = self.sock, None
        if s:
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            s.close()

    @staticmethod
    def _run(s, key):
        def take(n):
            b = b""
            while len(b) < n:
                x = s.recv(n - len(b))
                if not x:
                    raise OSError
                b += x
            return b
        try:
            while True:
                m = take(struct.unpack("!H", take(2))[0])
                if len(m) == 1:
                    if m[0] in (0, 1, 2):
                        key.reset()
                    elif m[0] == 4:
                        s.sendall(struct.pack("!H", len(ATR)) + ATR)
                    continue
                r = key.answer(m)
                s.sendall(struct.pack("!H", len(r)) + r)
        except OSError:
            pass


def serve(port):
    """For a page under test: POST /ask {op, arg} to lares_keys, POST /hand {do, ...} to the keys on the table, GET /told what the page is to be told."""
    import http.server
    import lares_keys
    told, readers, table = [], [Reader(0x8C7B), Reader(0x8C7C)], {}
    keys = lares_keys.Keys(told.append)

    def hand(o):
        do = o["do"]
        if do == "make":
            k = table[o["key"]] = Key(o.get("serial", 20260001 + len(table)), tuple(o.get("version", (5, 7, 1))), o.get("pin", "314159").encode())
            if not o.get("bare"):
                k.make(o.get("touch", 1), o.get("pinask", 2))
            k.inside, k.kind = o.get("inside", True), o.get("kind", 0x11)
        elif do == "in":
            readers[o.get("port", 0)].put(table[o["key"]])
        elif do == "out":
            readers[o.get("port", 0)].out()
            time.sleep(0.3)
        elif do == "set":
            for n in ("touched", "patience", "tries", "piv"):
                if n in o:
                    setattr(table[o["key"]], n, o[n])
        elif do == "seen":
            k = table[o["key"]]
            r = {"verifies": sum(1 for a in k.asked if a[0] == 0x20), "changes": sum(1 for a in k.asked if a[0] in (0x24, 0x2C, 0x47, 0xDB, 0xF6, 0xFA, 0xFB, 0xFE, 0xFF)), "tries": k.tries, "open": k.open}
            k.asked = []
            return r
        return {}

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_POST(self):
            o = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.reply(keys.ask(o["op"], o.get("arg")) if self.path == "/ask" else hand(o))

        def do_GET(self):
            out = list(told)
            del told[:]
            self.reply(out)

        def reply(self, o):
            b = json.dumps(o).encode()
            self.send_response(200)
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()


if __name__ == "__main__":
    serve(int(sys.argv[sys.argv.index("--serve") + 1]))
