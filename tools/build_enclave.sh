#!/bin/bash
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# Makes liblares_enclave.dylib, the way from Lares to the Mac's security chip
# (from 0.15), out of the two Swift files, with Apple's own compiler. Run by the
# cloud build, before the app is put together. It runs on macOS 11 or newer.
set -euo pipefail
cd "$(dirname "$0")/.."
swiftc -O -whole-module-optimization -parse-as-library -emit-library -module-name LaresEnclave \
  -target "$(uname -m)-apple-macosx11.0" -Xlinker -install_name -Xlinker "@rpath/liblares_enclave.dylib" \
  -o liblares_enclave.dylib lares_enclave.swift lares_enclave_door.swift
codesign --force --sign - --timestamp=none liblares_enclave.dylib
otool -L liblares_enclave.dylib | tail -n +2
python3 -c "import lares_vault,json;print(json.dumps(lares_vault.selftest()))"
