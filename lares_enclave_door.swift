// LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
// NO LICENCE IS GRANTED. See LICENCE.txt.
//
// Lares for Mac: the way from its program (lares_vault.py, which is Python) to
// the Mac's security chip (lares_enclave.swift). The cloud build makes the two
// files into liblares_enclave.dylib, which travels inside the app. Three plain
// functions, and nothing kept. A Mac without the chip (some with an Intel
// processor) answers no, and Lares does without.

import Foundation

/// 1 if the chip is there and does what is asked of it, else 0
@_cdecl("lares_enclave_works")
public func laresEnclaveWorks() -> Int32 { Enclave.works ? 1 : 0 }

private func hand(_ out: UnsafeMutablePointer<UInt8>, _ room: Int32, _ work: () throws -> Data) -> Int32 {
    guard let d = try? work(), d.count <= Int(room) else { return -1 }
    d.copyBytes(to: out, count: d.count)
    return Int32(d.count)
}

/// seals n bytes so that this Mac alone opens them; the length of what was written to out, or -1
@_cdecl("lares_enclave_seal")
public func laresEnclaveSeal(_ bytes: UnsafePointer<UInt8>, _ n: Int32, _ out: UnsafeMutablePointer<UInt8>, _ room: Int32) -> Int32 {
    hand(out, room) { try Enclave.seal(Data(bytes: bytes, count: Int(n)), .quiet) }
}

/// opens them again; the length of what was written to out, or -1
@_cdecl("lares_enclave_open")
public func laresEnclaveOpen(_ bytes: UnsafePointer<UInt8>, _ n: Int32, _ out: UnsafeMutablePointer<UInt8>, _ room: Int32) -> Int32 {
    hand(out, room) { try Enclave.open(Data(bytes: bytes, count: Int(n)), nil) }
}
