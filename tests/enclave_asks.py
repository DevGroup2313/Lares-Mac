#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# The keys that ask for a face, a finger or the device's code (from 0.15, on
# iPhone and iPad). Apple's simulator makes none, so they are tried here on a
# Mac's own chip, with the same file: made, and shut while nobody answers.
# Nobody can answer here, so that they open for the right person is shown by a
# real device alone.
#   python3 tests/enclave_asks.py      (on a Mac)
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, "asks")
    subprocess.run(["swiftc", "-O", "-o", p, os.path.join(ROOT, "lares_enclave.swift"), os.path.join(HERE, "chip_asks", "main.swift")], check=True)
    subprocess.run(["codesign", "--force", "--sign", "-", "--identifier", "org.example.asks", p], check=True)
    try:
        r = subprocess.run([p], capture_output=True, text=True, timeout=90)
        said, code = r.stdout.strip(), r.returncode
    except subprocess.TimeoutExpired as e:
        said, code = (e.stdout or b"").decode("utf-8", "replace") + "\nBAD the chip did not answer in 90 seconds", 1
print("### Keys that ask, on this Mac's chip, with nobody to answer: %s" % ("NOT AS THEY SHOULD BE" if code else "as they should be"))
for line in said.splitlines():
    print("* " + line)
sys.exit(1 if code else 0)
