import Foundation
import Testing
@testable import ApexCore

/// Compares the Swift port with numbers exported from the web CORE (`tools/export-golden.js`).
struct Golden: Decodable {
    struct BotRun: Decodable { let time: Double?; let steps: Int; let splits: [Double]; let respawns: Int; let events: [String: Int] }
    struct TrackData: Decodable {
        let N: Int; let L: Double; let ds: Double; let cps: [Int]; let groundY: Double; let minY: Double; let maxY: Double
        let sprintEnd: Int?; let rings: [[Double]]; let flagSum: Int; let samples: [[Double]]
        let bot: BotRun; let botFormula: BotRun; let trace: [[Double]]
        let pts: [[JSONValue]]
        let hazard: HazardData?
        let hazardDrive: HazardDrive?
    }
    struct HazardData: Decodable { let y: Double; let kind: String; let back: Int; let unsafe: [[Int]]; let safe: [Int] }
    struct HazardDrive: Decodable { let rows: [[Double]]; let events: [String: Int] }
    let carStats: [String: [String: Double]]
    let tracks: [String: TrackData]

    static let shared: Golden = {
        let url = Bundle.module.url(forResource: "golden", withExtension: "json", subdirectory: "Fixtures")!
        return try! JSONDecoder().decode(Golden.self, from: Data(contentsOf: url))
    }()
}

enum JSONValue: Decodable {
    case num(Double), str(String)
    init(from d: Decoder) throws {
        let c = try d.singleValueContainer()
        if let v = try? c.decode(Double.self) { self = .num(v) } else { self = .str(try c.decode(String.self)) }
    }
    var num: Double? { if case .num(let v) = self { v } else { nil } }
    var str: String? { if case .str(let v) = self { v } else { nil } }
}

/// The scripted input used by `export-golden.js` (`script(k)`).
func goldenScript(_ k: Int) -> CarInput {
    let t = Double(k) / 120
    return CarInput(thr: t < 9 || t > 11 ? 1 : 0, brk: t >= 9 && t <= 11 ? 1 : 0,
                    steer: t < 3 ? 0 : JSMath.round(sin(t * 0.9) * 100) / 100, hb: t > 14 && t < 17, rate: 7)
}

let formulaStats = CarRatings(spd: 6, acc: 6, hnd: 6, drf: 6).multipliers

@Suite("Golden: Swift port matches the web CORE")
struct GoldenTests {
    static let ids = Courses.all.map(\.id)
    static let hazardIDs = Courses.all.filter { $0.hazard != nil }.map(\.id)
    let g = Golden.shared

    @Test("every course and car is in the golden file")
    func coverage() {
        #expect(Set(g.tracks.keys) == Set(Self.ids))
        #expect(Set(g.carStats.keys) == Set(CarBuild.all.map(\.id)))
        #expect(Self.ids.count == 19 && CarBuild.all.count == 9)
    }

    @Test("car stat multipliers", arguments: CarBuild.all.map(\.id))
    func stats(_ id: String) throws {
        let r = try #require(CarBuild.byID(id)).ratings.multipliers, want = try #require(g.carStats[id])
        #expect(r.spd == want["spd"]); #expect(r.acc == want["acc"]); #expect(r.hnd == want["hnd"])
        #expect(r.hgrip == want["hgrip"]); #expect(r.drf == want["drf"])
    }

    @Test("control points from the path builder", arguments: ids)
    func controlPoints(_ id: String) throws {
        let want = try #require(g.tracks[id]).pts, got = try #require(Courses.def(id)).pts
        try #require(got.count == want.count)
        for (p, w) in zip(got, want) {
            // Apple's sin/cos and V8's can differ by 1 ulp here (~1e-14 m); it vanishes in the Float samples
            #expect(abs(p.x - w[0].num!) < 1e-9 && abs(p.z - w[1].num!) < 1e-9 && abs(p.h - w[2].num!) < 1e-9, "point \(p) vs \(w)")
            #expect(p.flags == (w.count > 3 ? w[3].str ?? "" : ""))
        }
    }

    @Test("built geometry: length, samples, gates, rings", arguments: ids)
    func geometry(_ id: String) throws {
        let w = try #require(g.tracks[id]), T = Courses.track(id)
        #expect(T.N == w.N)
        #expect(abs(T.L - w.L) < 1e-9)
        #expect(T.cps == w.cps)
        #expect(T.sprintEnd == w.sprintEnd)
        #expect(T.groundY == w.groundY)
        #expect(T.minY == w.minY && T.maxY == w.maxY)
        var flagSum = 0
        for i in 0..<T.N { flagSum += Int(T.flag[i]) * ((i % 7) + 1) }
        #expect(flagSum == w.flagSum)
        #expect(T.rings.count == w.rings.count)
        for (r, wr) in zip(T.rings, w.rings) { #expect(Double(r.i) == wr[0] && r.x == wr[1] && r.y == wr[2] && r.z == wr[3]) }
        var worst = 0.0
        for s in w.samples {
            let i = Int(s[0])
            let got: [Float] = [T.px[i], T.py[i], T.pz[i], T.tx[i], T.ty[i], T.tz[i], T.ux[i], T.uy[i], T.uz[i], T.rx[i], T.ry[i], T.rz[i], T.bank[i], T.kc[i]]
            for k in 0..<got.count { worst = max(worst, abs(Double(got[k]) - s[k + 1])) }
            #expect(Double(T.flag[i]) == s[15])
        }
        #expect(worst == 0, "largest sample difference \(worst)")
    }

    @Test("bot lap: time, splits, events", arguments: ids)
    func botLap(_ id: String) throws {
        let w = try #require(g.tracks[id]), T = Courses.track(id)
        for (run, stats) in [(w.bot, nil as StatMultipliers?), (w.botFormula, formulaStats)] {
            var events: [String: Int] = [:]
            let c = Bot.lap(T, stats: stats) { car in for e in car.events { events[e.rawValue, default: 0] += 1 } }
            let t = try #require(run.time)
            #expect(c.isDone(on: T, laps: 1))
            #expect(abs(c.time - t) < 1e-6, "bot time \(c.time) vs web \(t)")
            #expect(c.respawns == run.respawns)
            #expect(events == run.events)
            #expect(c.splits.count == run.splits.count)
            for (a, b) in zip(c.splits, run.splits) { #expect(abs(a - b) < 1e-5) }
        }
    }

    @Test("scripted 30 s drive: launch, weave, brake, drift", arguments: ids)
    func scriptedTrace(_ id: String) throws {
        let w = try #require(g.tracks[id]), T = Courses.track(id)
        var c = Car(track: T, stats: formulaStats); c.started = true
        var worst = 0.0, row = 0
        for k in 0..<(120 * 30) {
            Sim.step(T, &c, goldenScript(k)); c.events.removeAll()
            if k % 60 == 59 {
                let want = w.trace[row]; row += 1
                let got = [c.x, c.y, c.z, c.vx, c.vy, c.vz]
                for j in 0..<6 { worst = max(worst, abs(got[j] - want[j])) }
                #expect(Double(c.idx) == want[6] && Double(c.lap) == want[7] && Double(c.nextCp) == want[8], "row \(row)")
                #expect(Double(c.driftTier) == want[10] && (c.gliding ? 1.0 : 0) == want[11])
            }
        }
        #expect(worst < 1e-4, "largest position/velocity difference \(worst)")
    }

    @Test("hazard floors: unsafe run-ups and where a fall comes back", arguments: hazardIDs)
    func hazardZones(_ id: String) throws {
        let td = try #require(g.tracks[id]), w = try #require(td.hazard), H = try #require(Courses.track(id).hazard)
        #expect(H.y == w.y && H.kind.rawValue == w.kind && H.back == w.back)
        #expect(H.unsafe.map { [$0.0, $0.1, $0.2] } == w.unsafe)
        let T = Courses.track(id)
        let probes = [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000].filter { $0 < T.N }
        #expect(probes.map { CourseKit.safeIndex(T, $0) } == w.safe)
    }

    @Test("hazard floors: driving off the edge sinks the car and brings it back", arguments: hazardIDs)
    func hazardDrive(_ id: String) throws {
        let td = try #require(g.tracks[id]), w = try #require(td.hazardDrive), T = Courses.track(id)
        var c = Car(track: T, stats: formulaStats); c.started = true
        var events: [String: Int] = [:], row = 0, worst = 0.0
        for k in 0..<(120 * 25) {
            let t = Double(k) / 120
            Sim.step(T, &c, CarInput(thr: 1, brk: 0, steer: t > 2 ? (Int(floor(t / 4)) % 2 != 0 ? -1 : 1) : 0, hb: false, rate: 7))
            for e in c.events { events[e.rawValue, default: 0] += 1 }; c.events.removeAll()
            if k % 60 == 59 {
                let want = w.rows[row]; row += 1
                for j in 0..<3 { worst = max(worst, abs([c.x, c.y, c.z][j] - want[j])) }
                #expect(Double(c.idx) == want[3] && Double(c.respawns) == want[5] && Double(c.lastRoad) == want[6], "row \(row)")
                #expect(abs(c.sinkT - want[4]) < 1e-6 && abs(c.time - want[7]) < 1e-6)
            }
        }
        #expect(events == w.events)
        #expect(events["lava", default: 0] + events["water", default: 0] > 0, "the drive should fall in at least once")
        #expect(worst < 1e-4, "largest position difference \(worst)")
    }
}
