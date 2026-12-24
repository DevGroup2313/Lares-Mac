#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# A Mac's security chip (from 0.15), and the next version of Lares. To the Mac,
# each version is another program with another signature. What this one seals
# must open for the next, or whoever opens straight away would lose their space
# at each update. So another program, signed under another name, is given what
# Lares sealed. It opening it says both things: an update is safe, and any
# program that runs on that Mac and can read Lares' files can ask the chip too.
#   python3 tests/enclave_next.py      (on a Mac, after tools/build_enclave.sh)
import base64
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
import lares_vault  # noqa: E402

v = lares_vault.Vault()
if not v.ask("look").get("on"):
    print("### What one version of Lares seals, and the next: not tried, for this Mac has no chip that answers")
    sys.exit(0)
d = base64.b64encode(os.urandom(32)).decode("ascii")
b = v.ask("seal", {"d": d})["b"]
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, "other")
    subprocess.run(["swiftc", "-O", "-o", p, os.path.join(ROOT, "lares_enclave.swift"), os.path.join(HERE, "other_program", "main.swift")], check=True)
    subprocess.run(["codesign", "--force", "--sign", "-", "--identifier", "org.example.other", p], check=True)
    said = subprocess.run([p], input=b, capture_output=True, text=True).stdout.strip()
ok = said == d
print("### What one version of Lares seals, and the next: %s" % ("opened, by a program with another name and another signature" if ok else "NOT OPENED: " + said[:300]))
sys.exit(0 if ok else 1)
