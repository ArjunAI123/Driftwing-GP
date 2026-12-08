import Foundation

/// The web course kit (`src/courses/_kit.js`): the path builder used to author courses, the surface
/// refinement and gate placement applied to every kit course, and the drift boost.
public enum CourseKit {

    // MARK: path builder

    /// Lays a course out as driving instructions. Heading in degrees, 0 = +x; positive turns go
    /// clockwise in plan view.
    public final class Path {
        public private(set) var pts: [ControlPoint]
        private var X: Double, Z: Double, H: Double, A: Double
        private var open = false
        public let start: Double
        public private(set) var residual: (d: Double, dh: Double, turn: Double)?

        public init(_ x: Double, _ z: Double, _ h: Double, _ hdg: Double) {
            pts = [ControlPoint(x, z, h)]; X = x; Z = z; H = h; A = hdg * .pi / 180; start = hdg
        }
        private func push() { pts.append(ControlPoint(X, Z, H, open ? "n" : "")) }
        private func mark(_ f: String) { pts[pts.count - 1].flags += f }

        /// Index of the last point placed.
        public var index: Int { pts.count - 1 }

        @discardableResult public func setOpen(_ on: Bool = true) -> Path { open = on; if open { mark("n") }; return self }

        @discardableResult public func straight(_ len: Double, _ dh: Double = 0, step: Double = 55) -> Path {
            let n = max(1, JSMath.roundInt(len / JSMath.or(step, 55)))
            for _ in 0..<n { X += cos(A) * len / Double(n); Z += sin(A) * len / Double(n); H += dh / Double(n); push() }
            return self
        }

        @discardableResult public func turn(_ deg: Double, _ r: Double, _ dh: Double = 0, step: Double = 32) -> Path {
            let s: Double = deg > 0 ? 1 : -1, rad = deg * .pi / 180
            let n = max(2, JSMath.roundInt(abs(rad) * r / JSMath.or(step, 32)))
            let cx = X + s * r * -sin(A), cz = Z + s * r * cos(A)
            for _ in 0..<n { A += rad / Double(n); X = cx + s * r * sin(A); Z = cz - s * r * cos(A); H += dh / Double(n); push() }
            return self
        }

        @discardableResult public func gap(_ len: Double, _ dh: Double = 0) -> Path { mark("g"); return straight(len, dh, step: len) }
        @discardableResult public func panel(_ len: Double, _ dh: Double = 0) -> Path { mark("p"); return straight(len, dh, step: len) }
        @discardableResult public func glide(_ len: Double, _ dh: Double = 0) -> Path { mark("G"); return straight(len, dh, step: len) }
        @discardableResult public func boost(_ len: Double, _ dh: Double = 0) -> Path { mark("b"); return straight(len, dh, step: len) }

        /// Closes the loop: the last point must land on the first, which is then dropped.
        public func done(tol: Double = 6) throws -> [ControlPoint] {
            let l = pts[pts.count - 1], f = pts[0]
            let d = JSMath.hypot(l.x - f.x, l.z - f.z), dh = abs(l.h - f.h)
            let raw = (A * 180 / .pi - start).truncatingRemainder(dividingBy: 360)
            let turn = ((raw + 540).truncatingRemainder(dividingBy: 360)) - 180
            residual = (d, dh, turn)
            if d > tol || dh > 1.5 || abs(turn) > 4 {
                throw CourseError.notClosed(String(format: "off by %.1f m, %.1f m high, %.1f deg", d, dh, turn))
            }
            pts.removeLast()
            return pts
        }
    }

    public enum CourseError: Error, CustomStringConvertible {
        case notClosed(String), noGate(Int, String), anchorsMoved(String)
        public var description: String {
            switch self {
            case .notClosed(let s): return "path does not close: " + s
            case .noGate(let j, let id): return "no legal position for gate \(j) on \(id)"
            case .anchorsMoved(let id): return "checkpoint anchors moved on \(id)"
            }
        }
    }

    // MARK: build

    static let AVOID: UInt8 = 1 | 2 | 8 | 16

    /// Gate positions too close to a gap, panel, glide gap or boost pad are illegal.
    public static func gateBad(_ T: Track, _ ci: Int) -> Bool {
        let N = T.N, m = JSMath.roundInt(30 / T.ds)
        for o in -m...m where T.flag[(ci + o + N) % N] & AVOID != 0 { return true }
        return false
    }

    static func gates(_ T: Track, _ K: Int) -> [Int]? {
        let N = T.N
        var out: [Int] = [], prev = 20
        let reach = N / (K + 1)
        for j in 1...K {
            let base = JSMath.roundInt(Double(j * N) / Double(K + 1))
            var ci = -1, d = 0
            while d <= reach && ci < 0 {
                let a = base + d, b = base - d
                if a < N - 20 && a > prev + 20 && !gateBad(T, a) { ci = a }
                else if d != 0 && b > prev + 20 && !gateBad(T, b) { ci = b }
                d += 1
            }
            if ci < 0 { return nil }
            out.append(ci); prev = ci
        }
        return out
    }

    public static func segToIdx(_ T: Track, _ s0: Int) -> Int {
        let n = T.def.pts.count, s = JSMath.wrap(s0, n)
        for i in 0..<T.N where Double(T.seg[i]) >= Double(s) { return i }
        return 0
    }

    /// Heights and bank smoothed so the road has no kinks; jump lips, glider ramps and gaps keep
    /// their exact shape (the smoothing fades out within 40 m of them).
    static func refine(_ T: Track) {
        let def = T.def, N = T.N, W = 70
        var A = T.arrays
        var keep = [Float](repeating: 0, count: N)
        for i in 0..<N where A.flag[i] & (1 | 8 | 16) != 0 {
            for k in -W...W {
                let j = (i + k + N) % N
                let f = max(0, min(1, (Double(abs(k)) - 6) / Double(W - 6))), wgt = 1 - f * f * (3 - 2 * f)
                keep[j] = Float(max(Double(keep[j]), wgt))
            }
        }
        keep = boxSmooth(keep, N, 6)
        let raw = A.py
        let sm = boxSmooth(boxSmooth(boxSmooth(raw, N, 24), N, 24), N, 24)
        for i in 0..<N { A.py[i] = Float(Double(sm[i]) + (Double(raw[i]) - Double(sm[i])) * Double(keep[i])) }
        TrackBuilder.tangents(&A, N)
        A.kc = boxSmooth(boxSmooth(TrackBuilder.curvature(A, N, T.ds), N, 18), N, 18)
        let bs = JSMath.or(def.bank, 12), lim = def.smoothBank ? 0.2 : 0.45
        let w = JSMath.roundInt((def.smoothBank ? 45 : 30) / T.ds)
        var bk = [Float](repeating: 0, count: N)
        for i in 0..<N { bk[i] = Float(JSMath.clamp(Double(A.kc[i]) * bs, -0.45, 0.45)) }
        bk = boxSmooth(boxSmooth(boxSmooth(bk, N, w), N, w), N, w)
        for i in 0..<N {
            let bb = JSMath.clamp(Double(bk[i]), -lim, lim)
            A.bank[i] = Float(bb)
            TrackBuilder.frames(&A, i, bank: bb)
        }
        T.arrays = A
        var lo = 1e9, hi = -1e9
        for i in 0..<N { lo = min(lo, Double(T.py[i])); hi = max(hi, Double(T.py[i])) }
        T.minY = lo; T.maxY = hi
        if def.groundY == nil {
            var low = 1e9
            for i in 0..<N { low = min(low, Double(T.py[i]) - abs(Double(T.ry[i])) * (T.hw + 1)) }
            T.groundY = min(T.groundY, low - 0.6)
        }
    }

    /// The course kit's wrap of `buildTrack`.
    static func finish(_ T: Track) {
        let def = T.def
        if def.refined { refine(T) }
        else { precondition(!def.smoothBank, "smoothBank-only layouts were retired and are not ported") }
        if def.noRings { T.rings = [] }
        guard let g = gates(T, def.cps == 0 ? 10 : def.cps) else { fatalError(CourseError.noGate(0, def.id).description) }
        T.cps = g
        if let sa = def.sprintAt {
            let end = segToIdx(T, sa), K = def.cps == 0 ? 5 : def.cps
            T.sprintEnd = end
            T.cps = (1...K).map { JSMath.roundInt(Double(end * $0) / Double(K)) }
        }
        if let anchors = def.cpAnchors, anchors != T.cps {
            fatalError(CourseError.anchorsMoved(def.id).description + " (expected \(anchors) got \(T.cps))")
        }
        T.zones = def.zones.mapValues { (segToIdx(T, $0.0), segToIdx(T, $0.1)) }
        if let hz = def.hazard { T.hazard = hazardInfo(T, hz) }
        T.kit = true
    }

    // MARK: hazard floors

    /// Unsafe run-up zones before every gap: a fall there goes back 40 m before the run-up, so the
    /// car has room to reach jump speed again.
    static func hazardInfo(_ T: Track, _ hz: HazardDef) -> HazardInfo {
        let N = T.N, ds = T.ds
        var unsafe: [(Int, Int, Int)] = []
        for i in 0..<N where T.flag[i] & 1 != 0 && T.flag[(i - 1 + N) % N] & 1 == 0 {
            var e = i; while T.flag[(e + 1) % N] & 1 != 0 { e = (e + 1) % N }
            let glide = T.flag[i] & 16 != 0, run = glide ? hz.runup : hz.jumpRunup
            let a = (i - JSMath.roundInt(run / ds) + N) % N
            var r = (i - JSMath.roundInt((run + 40) / ds) + N) % N
            while T.flag[r] & 1 != 0 { r = (r - 1 + N) % N }
            unsafe.append((a, e, r))
        }
        return HazardInfo(y: hz.y, kind: hz.kind, sink: hz.sink, speed: hz.speed, back: JSMath.roundInt(hz.back / ds), unsafe: unsafe)
    }

    static func inRange(_ i: Int, _ a: Int, _ b: Int) -> Bool { a <= b ? i >= a && i <= b : i >= a || i <= b }

    /// Where a car that fell into the hazard goes back onto the road.
    public static func safeIndex(_ T: Track, _ last: Int) -> Int {
        guard let H = T.hazard else { return last }
        let N = T.N
        // in a run of hops, go back before the whole run so the run-up covers every gap
        var best = -1, back = -1
        for (k, u) in H.unsafe.enumerated() where inRange(last, u.0, u.1) {
            let d = (last - u.2 + N) % N
            if d > back { back = d; best = k }
        }
        if best >= 0 { return H.unsafe[best].2 }
        var i = (last - H.back + N) % N, g = 0
        while T.flag[i] & 1 != 0 && g < N { g += 1; i = (i - 1 + N) % N }
        return i
    }

    // MARK: drift boost

    /// Hold drift while steering into a corner to charge three tiers; letting go on the ground fires a boost.
    public static let tierAt = [0.7, 1.6, 2.8]
    public static let tierBoost = [0.5, 0.9, 1.5]

    static func driftReset(_ c: inout Car) { c.driftOn = false; c.driftT = 0; c.driftTier = 0; c.driftAir = 0 }

    public static func drift(_ T: Track, _ c: inout Car, _ inp: CarInput) {
        if c.gliding || c.sinkT > 0 || !c.started || c.finished { if c.driftOn { driftReset(&c) }; return }
        let hold = inp.hb && c.speed > 15
        if hold {
            if !c.driftOn {
                if !(c.ground && abs(c.steerS) > 0.3) { return }
                c.driftOn = true; c.driftDir = c.steerS > 0 ? 1 : -1; c.driftT = 0; c.driftTier = 0; c.driftAir = 0
            }
            if c.ground {
                c.driftAir = 0
                let st = abs(c.steerS), into = (c.steerS > 0 ? 1 : -1) == c.driftDir ? 1.0 : 0.35
                if st > 0.15 { c.driftT += Sim.DT * into * (0.55 + 0.45 * min(1, st)) }
                let tier = c.driftT >= tierAt[2] ? 3 : c.driftT >= tierAt[1] ? 2 : c.driftT >= tierAt[0] ? 1 : 0
                if tier > c.driftTier { c.driftTier = tier; c.events.append(.driftTier) }
            } else {
                c.driftAir += Sim.DT
                if c.driftAir > 0.6 { driftReset(&c) }
            }
            if c.events.contains(.wall) && c.wallImpact > 12 { driftReset(&c) }
        } else if c.driftOn {
            if c.driftTier > 0 && c.ground {
                c.boostT = max(c.boostT, tierBoost[c.driftTier - 1] * (c.st?.drf ?? 1))
                c.dboost = c.driftTier; c.events.append(.driftBoost)
            }
            driftReset(&c)
        }
    }
}
