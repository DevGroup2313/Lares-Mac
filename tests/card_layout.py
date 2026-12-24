#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# lares_keys.py speaks with the computer's smart card service without any
# library between them, so it must lay out what it gives that service exactly
# as the system's own header does. This asks the header itself: a few lines of
# C, compiled here against it, say each size and each place, and they are held
# against lares_keys' own.
#   python3 tests/card_layout.py        (on a Mac, on Windows, or on Linux)
import ctypes
import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import lares_keys  # noqa: E402

C = r"""
#include <stddef.h>
#include <stdio.h>
#ifdef _WIN32
#include <windows.h>
#include <winscard.h>
typedef SCARD_READERSTATEA RS;
typedef LONG R;
#elif defined(__APPLE__)
#include <PCSC/winscard.h>
#include <PCSC/wintypes.h>
typedef SCARD_READERSTATE RS;
typedef int32_t R;
#else
#include <winscard.h>
typedef SCARD_READERSTATE RS;
typedef LONG R;
#endif
#define P(n, v) printf("%s\"%s\":%lu", first++ ? "," : "{", n, (unsigned long)(v))
int main(void) { int first = 0;
  P("state", sizeof(RS)); P("szReader", offsetof(RS, szReader)); P("pvUserData", offsetof(RS, pvUserData)); P("dwCurrentState", offsetof(RS, dwCurrentState));
  P("dwEventState", offsetof(RS, dwEventState)); P("cbAtr", offsetof(RS, cbAtr)); P("rgbAtr", offsetof(RS, rgbAtr)); P("atr", sizeof(((RS *)0)->rgbAtr));
  P("pci", sizeof(SCARD_IO_REQUEST)); P("cbPciLength", offsetof(SCARD_IO_REQUEST, cbPciLength)); P("context", sizeof(SCARDCONTEXT)); P("handle", sizeof(SCARDHANDLE));
  P("dword", sizeof(((SCARD_IO_REQUEST *)0)->dwProtocol)); P("long", sizeof(R)); P("removed", SCARD_W_REMOVED_CARD & 0xffffffffUL); P("timeout", SCARD_E_TIMEOUT & 0xffffffffUL);
  P("noreaders", SCARD_E_NO_READERS_AVAILABLE & 0xffffffffUL); P("nocard", SCARD_E_NO_SMARTCARD & 0xffffffffUL); P("sharing", SCARD_E_SHARING_VIOLATION & 0xffffffffUL);
  P("reset", SCARD_W_RESET_CARD & 0xffffffffUL); P("unpowered", SCARD_W_UNPOWERED_CARD & 0xffffffffUL); P("mute", SCARD_W_UNRESPONSIVE_CARD & 0xffffffffUL);
  P("readergone", SCARD_E_READER_UNAVAILABLE & 0xffffffffUL); P("unknownreader", SCARD_E_UNKNOWN_READER & 0xffffffffUL); P("present", SCARD_STATE_PRESENT); P("empty", SCARD_STATE_EMPTY);
  P("unavailable", SCARD_STATE_UNAVAILABLE); P("unknown", SCARD_STATE_UNKNOWN); P("shared", SCARD_SHARE_SHARED); P("user", SCARD_SCOPE_USER); P("t0", SCARD_PROTOCOL_T0); P("t1", SCARD_PROTOCOL_T1);
  P("leave", SCARD_LEAVE_CARD); P("resetcard", SCARD_RESET_CARD); printf("}\n"); return 0; }
"""


def main():
    d = tempfile.mkdtemp()
    src, exe = os.path.join(d, "layout.c"), os.path.join(d, "layout.exe")
    with open(src, "w") as fh:
        fh.write(C)
    cc = shutil.which("clang") or shutil.which("gcc") or shutil.which("cc")
    extra = [] if sys.platform == "darwin" or os.name == "nt" else ["-I/usr/include/PCSC"]
    subprocess.run([cc, src, "-o", exe] + extra, check=True)
    says = json.loads(subprocess.run([exe], check=True, capture_output=True, text=True).stdout)
    k, p = lares_keys, lares_keys.Pcsc()
    S, I = p.State, p.Pci
    mine = {"state": ctypes.sizeof(S), "atr": S.rgbAtr.size, "pci": ctypes.sizeof(I), "cbPciLength": I.cbPciLength.offset, "context": ctypes.sizeof(p.CTX), "handle": ctypes.sizeof(p.CARD),
            "dword": ctypes.sizeof(p.DWORD), "long": ctypes.sizeof(ctypes.c_int32 if sys.platform == "darwin" else ctypes.c_long),
            "removed": k.W_REMOVED, "timeout": k.E_TIMEOUT, "noreaders": k.E_NO_READERS, "nocard": k.E_NO_CARD, "sharing": k.E_SHARING, "reset": k.W_RESET, "unpowered": k.W_UNPOWERED, "mute": k.W_MUTE,
            "readergone": k.E_READER_GONE, "unknownreader": k.E_UNKNOWN_READER, "present": k.STATE_PRESENT, "empty": k.STATE_EMPTY, "unavailable": k.STATE_UNAVAILABLE, "unknown": k.STATE_UNKNOWN,
            "shared": k.SHARED, "user": k.SCOPE_USER, "t0": k.T0, "t1": k.T1, "leave": k.LEAVE, "resetcard": k.RESET}
    for f in ("szReader", "pvUserData", "dwCurrentState", "dwEventState", "cbAtr", "rgbAtr"):
        mine[f] = getattr(S, f).offset
    odd = {n: (says[n], mine.get(n)) for n in says if says[n] != mine.get(n)}
    print("### The smart card service's own header (%s): %s" % (sys.platform, "every size, place and number is lares_keys' own (%d)" % len(says) if not odd else "DIFFERS %r" % odd))
    print("* the service, asked as the app asks it: %s" % json.dumps(k.selftest()))
    return 1 if odd or not k.selftest()["service"] else 0


if __name__ == "__main__":
    sys.exit(main())
