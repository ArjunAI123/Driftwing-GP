import Foundation

/// One control point: map x, map z, height (all metres) and flag letters
/// (`b` boost pad, `g` gap, `n` no walls, `p` glider panel, `G` glide section).
public struct ControlPoint: Codable, Equatable, Sendable {
    public var x: Double, z: Double, h: Double
    public var flags: String
    public init(_ x: Double, _ z: Double, _ h: Double, _ flags: String = "") { self.x = x; self.z = z; self.h = h; self.flags = flags }
}

public enum TrackTheme: String, Codable, Sendable, CaseIterable {
    case canyon, jungle, metro, sunset, neon, lava
    case arcade, backyard, falls, diner, cinema, reef, space, pc, rainbow, depths, bazaar, starpeak
}

/// What fills the floor of a hazard course.
public enum HazardKind: String, Codable, Sendable { case lava, water }

/// A hazard floor as authored (`def.hazard` in the web course files): fall in and the car sinks,
/// then returns to the road a safe distance back.
public struct HazardDef: Sendable, Equatable {
    public var y: Double
    public var kind: HazardKind
    public var sink = 0.5
    /// Run-up kept clear before a glide gap and before a jump gap, metres.
    public var runup = 240.0, jumpRunup = 140.0
    /// Speed the car is put back on the road at, and how far back it goes after an ordinary fall.
    public var speed = 28.0, back = 12.0
    public init(y: Double, kind: HazardKind, sink: Double = 0.5, runup: Double = 240, jumpRunup: Double = 140) {
        self.y = y; self.kind = kind; self.sink = sink; self.runup = runup; self.jumpRunup = jumpRunup
    }
}

/// The built hazard: unsafe stretches `(from, gapEnd, respawnAt)` before every gap.
public struct HazardInfo: Sendable {
    public var y: Double, kind: HazardKind, sink: Double, speed: Double, back: Int
    public var unsafe: [(Int, Int, Int)]
}

/// A course as authored. Mirrors the fields of a web course definition.
public struct TrackDef: Sendable {
    public var id: String
    public var name: String
    public var tag: String
    public var diff: Int
    public var laps: Int
    public var width: Double
    public var bank: Double
    public var theme: TrackTheme
    public var groundY: Double?
    public var cps: Int
    public var cpAnchors: [Int]?
    public var joins: String
    public var smoothBank = false
    public var rolling = false
    public var noRings = false
    public var noPillars = false
    public var practice = false
    /// Index of the control point where a sprint course ends (it never drives the way back).
    public var sprintAt: Int?
    public var pts: [ControlPoint]
    /// Named stretches of the course, as control-point index ranges.
    public var zones: [String: (Int, Int)] = [:]
    /// Lava or water below the road.
    public var hazard: HazardDef?
    /// Seconds added to the author medal time (a few courses are harder than the bot makes them look).
    public var authorAdj = 0.0

    /// The kit's refined surface applies to every course that joined on or after 2026-10-16.
    var refined: Bool { joins >= "2026-10-16" }
}

/// Bits in `Track.flag`.
public struct TrackFlag {
    public static let gap: UInt8 = 1, boost: UInt8 = 2, noWalls: UInt8 = 4, panel: UInt8 = 8, glide: UInt8 = 16
}

public struct Ring: Sendable {
    public var i: Int
    public var r: Double
    public var x: Double, y: Double, z: Double
    public var nx: Double, ny: Double, nz: Double
}

/// The result of a surface query: nearest centreline sample, interpolated frame and the car's
/// height above (`h`) and lateral offset from (`l`) the centreline.
public struct Surface: Sendable {
    public var valid = false
    public var i = 0
    public var cx = 0.0, cy = 0.0, cz = 0.0
    public var nx = 0.0, ny = 0.0, nz = 0.0
    public var rx = 0.0, ry = 0.0, rz = 0.0
    public var tx = 0.0, ty = 0.0, tz = 0.0
    public var h = 0.0, l = 0.0
    public var flag: UInt8 = 0
    public init() {}
}

/// A built course: the centreline resampled every metre with its frame, bank and flags.
/// Arrays are `Float`, like the web version's `Float32Array`s; arithmetic is done in `Double`.
public final class Track: @unchecked Sendable {
    public let def: TrackDef
    public let N: Int
    public let L: Double
    public let ds: Double
    public let hw: Double
    public internal(set) var px: [Float], py: [Float], pz: [Float]
    public internal(set) var tx: [Float], ty: [Float], tz: [Float]
    public internal(set) var ux: [Float], uy: [Float], uz: [Float]
    public internal(set) var rx: [Float], ry: [Float], rz: [Float]
    public internal(set) var bank: [Float], kc: [Float]
    public internal(set) var flag: [UInt8]
    public internal(set) var dist: [Float], seg: [Float]
    public internal(set) var rings: [Ring]
    public internal(set) var cps: [Int]
    public internal(set) var groundY: Double
    public internal(set) var minY: Double, maxY: Double
    public let bounds: (minX: Double, maxX: Double, minZ: Double, maxZ: Double)
    public internal(set) var sprintEnd: Int?
    public internal(set) var zones: [String: (Int, Int)] = [:]
    /// Courses built through the course kit (all of the ported ones).
    public internal(set) var kit = false
    public internal(set) var hazard: HazardInfo?

    public var isSprint: Bool { sprintEnd != nil }

    init(def: TrackDef, N: Int, L: Double, ds: Double, arrays a: BuildArrays, rings: [Ring], cps: [Int], groundY: Double, minY: Double, maxY: Double, bounds: (Double, Double, Double, Double)) {
        self.def = def; self.N = N; self.L = L; self.ds = ds; self.hw = JSMath.or(def.width, 15) / 2
        px = a.px; py = a.py; pz = a.pz; tx = a.tx; ty = a.ty; tz = a.tz
        ux = a.ux; uy = a.uy; uz = a.uz; rx = a.rx; ry = a.ry; rz = a.rz
        bank = a.bank; kc = a.kc; flag = a.flag; dist = a.dist; seg = a.seg
        self.rings = rings; self.cps = cps; self.groundY = groundY; self.minY = minY; self.maxY = maxY
        self.bounds = (minX: bounds.0, maxX: bounds.1, minZ: bounds.2, maxZ: bounds.3)
    }

    /// Builds a course exactly as the web game does (core build, then the course kit's refinement and gates).
    public static func build(_ def: TrackDef) -> Track {
        let T = TrackBuilder.base(def)
        CourseKit.finish(T)
        return T
    }

    // MARK: surface query

    @inline(__always) func d2(_ i: Int, _ x: Double, _ y: Double, _ z: Double) -> Double {
        let a = Double(px[i]) - x, b = Double(py[i]) - y, c = Double(pz[i]) - z
        return a * a + b * b + c * c
    }

    /// Nearest centreline sample, hill-climbing from `hint`.
    public func nearest(_ x: Double, _ y: Double, _ z: Double, hint: Int) -> Int {
        var best = hint, bd = d2(hint, x, y, z), moved = true, it = 0
        while moved {
            it += 1; if it > 400 { break }
            moved = false
            let f = (best + 1) % N, b = (best - 1 + N) % N, df = d2(f, x, y, z), db = d2(b, x, y, z)
            if df < bd { best = f; bd = df; moved = true } else if db < bd { best = b; bd = db; moved = true }
        }
        for o in -6...6 {
            let q = (hint + o + N) % N, dq = d2(q, x, y, z)
            if dq < bd { bd = dq; best = q }
        }
        return best
    }

    /// Surface frame under a point (`CORE.surf`).
    public func surf(_ x: Double, _ y: Double, _ z: Double, hint: Int, into S: inout Surface) {
        let i = nearest(x, y, z, hint: hint)
        let d = (x - Double(px[i])) * Double(tx[i]) + (y - Double(py[i])) * Double(ty[i]) + (z - Double(pz[i])) * Double(tz[i])
        var a: Int, b: Int, f: Double
        if d >= 0 { a = i; b = (i + 1) % N; f = d / ds } else { a = (i - 1 + N) % N; b = i; f = 1 + d / ds }
        f = max(0, min(1, f))
        let g = 1 - f
        @inline(__always) func lerp(_ arr: [Float]) -> Double { Double(arr[a]) * g + Double(arr[b]) * f }
        let cx = lerp(px), cy = lerp(py), cz = lerp(pz)
        var nx = lerp(ux), ny = lerp(uy), nz = lerp(uz)
        let nl = JSMath.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl
        var rxv = lerp(rx), ryv = lerp(ry), rzv = lerp(rz)
        let rl = JSMath.hypot(rxv, ryv, rzv); rxv /= rl; ryv /= rl; rzv /= rl
        let txv = lerp(tx), tyv = lerp(ty), tzv = lerp(tz), tl = JSMath.hypot(txv, tyv, tzv)
        S.valid = true
        S.i = i; S.cx = cx; S.cy = cy; S.cz = cz; S.nx = nx; S.ny = ny; S.nz = nz; S.rx = rxv; S.ry = ryv; S.rz = rzv
        S.tx = txv / tl; S.ty = tyv / tl; S.tz = tzv / tl
        let ox = x - cx, oy = y - cy, oz = z - cz
        S.h = ox * nx + oy * ny + oz * nz; S.l = ox * rxv + oy * ryv + oz * rzv
        S.flag = flag[i]
    }

    public func surf(_ x: Double, _ y: Double, _ z: Double, hint: Int) -> Surface {
        var S = Surface(); surf(x, y, z, hint: hint, into: &S); return S
    }

    /// Distance along the centreline (metres) of sample `i`.
    public func distance(at i: Int) -> Double { Double(i) * ds }

    /// Average 3D turning of the centreline over a sample range, in degrees (signed, + = right).
    public func headingChange(from a: Int, to b: Int) -> Double {
        var total = 0.0, i = a
        while i != b {
            let j = (i + 1) % N
            let h0 = atan2(Double(tz[i]), Double(tx[i])), h1 = atan2(Double(tz[j]), Double(tx[j]))
            var d = h1 - h0
            while d > .pi { d -= 2 * .pi }
            while d < -.pi { d += 2 * .pi }
            total += d; i = j
        }
        return total * 180 / .pi
    }
}

struct BuildArrays {
    var px: [Float], py: [Float], pz: [Float], tx: [Float], ty: [Float], tz: [Float]
    var ux: [Float], uy: [Float], uz: [Float], rx: [Float], ry: [Float], rz: [Float]
    var bank: [Float], kc: [Float], flag: [UInt8], dist: [Float], seg: [Float]
}

/// Running box average over a ring buffer (`smooth` / `boxSmooth` in the web code).
func boxSmooth(_ arr: [Float], _ N: Int, _ w: Int) -> [Float] {
    var out = [Float](repeating: 0, count: N), acc = 0.0
    for q in -w...w { acc += Double(arr[(q + N) % N]) }
    for q in 0..<N {
        out[q] = Float(acc / Double(2 * w + 1))
        acc += Double(arr[(q + w + 1) % N]) - Double(arr[JSMath.wrap(q - w, N)])
    }
    return out
}

enum TrackBuilder {
    static let SUB = 160

    /// Centripetal Catmull-Rom between p1 and p2 (`cm`).
    static func cm(_ p0: [Double], _ p1: [Double], _ p2: [Double], _ p3: [Double], _ t: Double, _ o: inout [Double]) {
        func dist(_ a: [Double], _ b: [Double]) -> Double {
            JSMath.or(pow(JSMath.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0.5), 1e-3)
        }
        let d01 = dist(p0, p1), d12 = dist(p1, p2), d23 = dist(p2, p3)
        let t0 = 0.0, t1 = d01, t2 = t1 + d12, t3 = t2 + d23, tt = t1 + d12 * t
        for k in 0..<3 {
            let A1 = (t1 - tt) / (t1 - t0) * p0[k] + (tt - t0) / (t1 - t0) * p1[k]
            let A2 = (t2 - tt) / (t2 - t1) * p1[k] + (tt - t1) / (t2 - t1) * p2[k]
            let A3 = (t3 - tt) / (t3 - t2) * p2[k] + (tt - t2) / (t3 - t2) * p3[k]
            let B1 = (t2 - tt) / (t2 - t0) * A1 + (tt - t0) / (t2 - t0) * A2
            let B2 = (t3 - tt) / (t3 - t1) * A2 + (tt - t1) / (t3 - t1) * A3
            o[k] = (t2 - tt) / (t2 - t1) * B1 + (tt - t1) / (t2 - t1) * B2
        }
    }

    /// Recomputes up/right from tangent and bank (shared by the core build and the kit's refine).
    static func frames(_ a: inout BuildArrays, _ i: Int, bank bk: Double) {
        let tx = Double(a.tx[i]), ty = Double(a.ty[i]), tz = Double(a.tz[i])
        var u0x = -tx * ty, u0y = 1 - ty * ty, u0z = -tz * ty
        let ul = JSMath.hypot(u0x, u0y, u0z)
        u0x /= ul; u0y /= ul; u0z /= ul
        let r1x = ty * u0z - tz * u0y, r1y = tz * u0x - tx * u0z, r1z = tx * u0y - ty * u0x
        let c = cos(bk), sn = sin(bk)
        a.ux[i] = Float(u0x * c + r1x * sn); a.uy[i] = Float(u0y * c + r1y * sn); a.uz[i] = Float(u0z * c + r1z * sn)
        let ux = Double(a.ux[i]), uy = Double(a.uy[i]), uz = Double(a.uz[i])
        a.rx[i] = Float(ty * uz - tz * uy); a.ry[i] = Float(tz * ux - tx * uz); a.rz[i] = Float(tx * uy - ty * ux)
    }

    static func tangents(_ a: inout BuildArrays, _ N: Int) {
        for i in 0..<N {
            let ip = (i + 1) % N, im = (i - 1 + N) % N
            let x = Double(a.px[ip]) - Double(a.px[im]), y = Double(a.py[ip]) - Double(a.py[im]), z = Double(a.pz[ip]) - Double(a.pz[im])
            let l = JSMath.hypot(x, y, z)
            a.tx[i] = Float(x / l); a.ty[i] = Float(y / l); a.tz[i] = Float(z / l)
        }
    }

    static func curvature(_ a: BuildArrays, _ N: Int, _ ds: Double) -> [Float] {
        var kc = [Float](repeating: 0, count: N)
        for i in 0..<N {
            let ip = (i + 1) % N, im = (i - 1 + N) % N
            let r0x = -Double(a.tz[i]), r0z = Double(a.tx[i])
            let rl = JSMath.or(JSMath.hypot(r0x, r0z), 1)
            kc[i] = Float(((Double(a.tx[ip]) - Double(a.tx[im])) * r0x + (Double(a.tz[ip]) - Double(a.tz[im])) * r0z) / rl / (2 * ds))
        }
        return kc
    }

    /// `CORE.buildTrack`.
    static func base(_ def: TrackDef) -> Track {
        let raw = def.pts, n = raw.count
        let P3 = raw.map { [$0.x, $0.h, $0.z] }
        var dense: [Double] = [], dseg: [Double] = []
        dense.reserveCapacity(n * SUB * 3); dseg.reserveCapacity(n * SUB)
        var tmp = [0.0, 0.0, 0.0]
        for i in 0..<n {
            for j in 0..<SUB {
                cm(P3[(i - 1 + n) % n], P3[i], P3[(i + 1) % n], P3[(i + 2) % n], Double(j) / Double(SUB), &tmp)
                dense.append(tmp[0]); dense.append(tmp[1]); dense.append(tmp[2])
                dseg.append(Double(i) + Double(j) / Double(SUB))
            }
        }
        let M = dseg.count
        var cum = [Double](repeating: 0, count: M + 1)
        for i in 1...M {
            let a = (i - 1) * 3, b = (i % M) * 3
            cum[i] = cum[i - 1] + JSMath.hypot(dense[b] - dense[a], dense[b + 1] - dense[a + 1], dense[b + 2] - dense[a + 2])
        }
        let L = cum[M], N = JSMath.roundInt(L / Sim.DS), ds = L / Double(N)
        let zf = [Float](repeating: 0, count: N)
        var A = BuildArrays(px: zf, py: zf, pz: zf, tx: zf, ty: zf, tz: zf, ux: zf, uy: zf, uz: zf, rx: zf, ry: zf, rz: zf,
                            bank: zf, kc: zf, flag: [UInt8](repeating: 0, count: N), dist: zf, seg: zf)
        var k2 = 0
        for i in 0..<N {
            let s = Double(i) * ds
            while cum[k2 + 1] < s { k2 += 1 }
            let f = (s - cum[k2]) / JSMath.or(cum[k2 + 1] - cum[k2], 1), a2 = k2 * 3, b2 = ((k2 + 1) % M) * 3
            A.px[i] = Float(dense[a2] + (dense[b2] - dense[a2]) * f)
            A.py[i] = Float(dense[a2 + 1] + (dense[b2 + 1] - dense[a2 + 1]) * f)
            A.pz[i] = Float(dense[a2 + 2] + (dense[b2 + 2] - dense[a2 + 2]) * f)
            A.seg[i] = Float(dseg[k2]); A.dist[i] = Float(s)
        }
        tangents(&A, N)
        A.kc = boxSmooth(boxSmooth(curvature(A, N, ds), N, 18), N, 18)
        let bs = JSMath.or(def.bank, 12)
        for i in 0..<N {
            let bk = JSMath.clamp(Double(A.kc[i]) * bs, -0.45, 0.45)
            A.bank[i] = Float(bk)
            frames(&A, i, bank: bk)
        }
        // flags
        var segStart = [Int: Double]()
        for i in 0..<N { let sg = Int(Double(A.seg[i]).rounded(.down)); if segStart[sg] == nil { segStart[sg] = Double(A.dist[i]) } }
        for i in 0..<N {
            let sg = Int(Double(A.seg[i]).rounded(.down)), fl = raw[sg].flags
            if fl.contains("g") { A.flag[i] |= 1 }
            let into = Double(A.dist[i]) - segStart[sg]!
            if fl.contains("b") && into > 10 && into < 34 { A.flag[i] |= 2 }
            if fl.contains("n") { A.flag[i] |= 4 }
            if fl.contains("G") { A.flag[i] |= 1 | 16 }
            if fl.contains("p") { A.flag[i] |= 8 }
        }
        // checkpoints (the course kit replaces these on every kit course)
        let K = max(3, JSMath.roundInt(L / 380))
        var cps: [Int] = []
        for j in 1...K {
            var ci = JSMath.roundInt(Double(j * N) / Double(K + 1)), guardN = 0
            while guardN < N && (A.flag[ci] & 1 != 0 || A.flag[(ci + N - 14) % N] & 1 != 0 || A.flag[(ci + 14) % N] & 1 != 0 || A.flag[ci] & 2 != 0) {
                guardN += 1; ci = (ci + 1) % N
            }
            cps.append(ci)
        }
        var minY = 1e9, maxY = -1e9, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
        for i in 0..<N {
            minY = min(minY, Double(A.py[i])); maxY = max(maxY, Double(A.py[i]))
            minX = min(minX, Double(A.px[i])); maxX = max(maxX, Double(A.px[i]))
            minZ = min(minZ, Double(A.pz[i])); maxZ = max(maxZ, Double(A.pz[i]))
        }
        let groundY = def.groundY ?? (minY - 0.6)
        // boost rings through each glide section, offset left/right and up/down
        var rings: [Ring] = []
        let LAT = [-0.62, 0.58, -0.2, 0.72, -0.72, 0.3, -0.45], UP = [3.5, 7.5, 4.5, 9, 3, 6.5, 8], hwR = JSMath.or(def.width, 15) / 2
        var i = 0
        while i < N {
            if A.flag[i] & 16 != 0 && A.flag[(i - 1 + N) % N] & 16 == 0 {
                var len = 0
                while len < N && A.flag[(i + len) % N] & 16 != 0 { len += 1 }
                var dR = 48.0, kR = 0
                while dR < Double(len) * ds - 30 {
                    let ri = (i + JSMath.roundInt(dR / ds)) % N
                    let lat = LAT[(rings.count + kR) % LAT.count] * hwR, up = UP[(rings.count + kR) % UP.count]
                    func v(_ a: [Float]) -> Double { Double(a[ri]) }
                    rings.append(Ring(i: ri, r: 3.6,
                                      x: v(A.px) + v(A.rx) * lat + v(A.ux) * up,
                                      y: v(A.py) + v(A.ry) * lat + v(A.uy) * up,
                                      z: v(A.pz) + v(A.rz) * lat + v(A.uz) * up,
                                      nx: v(A.tx), ny: v(A.ty), nz: v(A.tz)))
                    dR += 58; kR += 1
                }
                i += len
            }
            i += 1
        }
        return Track(def: def, N: N, L: L, ds: ds, arrays: A, rings: rings, cps: cps, groundY: groundY, minY: minY, maxY: maxY,
                     bounds: (minX, maxX, minZ, maxZ))
    }
}

extension Track {
    var arrays: BuildArrays {
        get { BuildArrays(px: px, py: py, pz: pz, tx: tx, ty: ty, tz: tz, ux: ux, uy: uy, uz: uz, rx: rx, ry: ry, rz: rz, bank: bank, kc: kc, flag: flag, dist: dist, seg: seg) }
        set { px = newValue.px; py = newValue.py; pz = newValue.pz; tx = newValue.tx; ty = newValue.ty; tz = newValue.tz
              ux = newValue.ux; uy = newValue.uy; uz = newValue.uz; rx = newValue.rx; ry = newValue.ry; rz = newValue.rz
              bank = newValue.bank; kc = newValue.kc; flag = newValue.flag; dist = newValue.dist; seg = newValue.seg }
    }
}
