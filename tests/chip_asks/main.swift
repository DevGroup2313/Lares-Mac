// LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
// NO LICENCE IS GRANTED. See LICENCE.txt.
//
// For tests/enclave_asks.py: a real chip, and the keys that ask, made by the
// same lares_enclave.swift as in the iPhone and iPad app. Nobody is there to
// answer, and the system is told not to ask: so nothing may open.

import Foundation
import LocalAuthentication

func why(_ e: Error) -> String {
    if let e = e as? Enclave.Why { return "Lares: " + e.code }
    let n = e as NSError
    return "\(n.domain) \(n.code), \(n.localizedDescription)".replacingOccurrences(of: "\n", with: " ")
}
func silent() -> LAContext {
    let c = LAContext()
    c.interactionNotAllowed = true
    return c
}

guard Enclave.works else { print("NONE this Mac has no chip that answers"); exit(0) }
let bytes = Data((0..<32).map { _ in UInt8.random(in: 0...255) })
var bad = false
do {
    let same = try Enclave.open(Enclave.seal(bytes, .quiet), silent()) == bytes
    print(same ? "GOOD a quiet key opens with the same silent context" : "BAD a quiet key gave other bytes")
    bad = !same
} catch { print("BAD a quiet key did not open: \(why(error))"); bad = true }
for (name, way) in [("the device's code", Enclave.Way.code), ("a face or finger", Enclave.Way.own)] {
    let blob: Data
    do { blob = try Enclave.seal(bytes, way) } catch { print("NOT MADE a key that asks for \(name): \(why(error))"); continue }
    print("GOOD a key that asks for \(name) is made, and seals")
    do { _ = try Enclave.open(blob, silent()); print("BAD it opened without an answer"); bad = true } catch { print("GOOD without an answer it stays shut: \(why(error))") }
    var lied = blob
    lied[1] = Enclave.Way.quiet.rawValue
    do { _ = try Enclave.open(lied, silent()); print("BAD marked as quiet, it opened"); bad = true } catch { print("GOOD marked as quiet by another hand, it stays shut: \(why(error))") }
}
exit(bad ? 1 : 0)
