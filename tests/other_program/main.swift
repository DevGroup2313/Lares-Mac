// LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
// NO LICENCE IS GRANTED. See LICENCE.txt.
//
// For tests/enclave_next.py: a program that is not Lares, built with the same
// lares_enclave.swift and signed under another name. It is given what Lares
// sealed (in base64, on its input) and says what the chip opens for it.

import Foundation

let line = (readLine() ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
guard let blob = Data(base64Encoded: line) else { print("NOT READ"); exit(2) }
do { print(try Enclave.open(blob, nil).base64EncodedString()) } catch { print("REFUSED \(error)"); exit(1) }
