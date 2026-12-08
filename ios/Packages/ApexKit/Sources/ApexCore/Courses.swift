import Foundation

/// The ported courses, authored with the same path-builder calls as `src/courses/<id>.js`.
/// Gate anchors are recorded, so any drift in the geometry stops the build in tests.
public enum Courses {
    public static let dragStrip = "practice-straight"
    public static let skidCircle = "practice-circle"
    public static let redRock = "red-rock-2"
    public static let jadeRuins = "jade-ruins-2"
    public static let meridian = "meridian-boulevard-2"

    /// The courses the free lesson worlds race on (three for Physics Fundamentals, one more for each
    /// other course); free without the unlock.
    public static let lessonCourses: Set<String> = [redRock, jadeRuins, meridian, "overclock", "quarry-hollow-2", "orbit-station"]

    /// Every ported course, in menu order: practice, the lesson courses, then the rest of the web
    /// game's current set from easiest to hardest.
    public static let all: [TrackDef] = [
        practiceStraight(), practiceCircle(), redRockCanyon(), jadeRuinsDef(), meridianBoulevard(),
        backyardGrandPrix(), gusLoop(), arcadeOverload(), oceanFloorDrive(), overclock(), midnightMatinee(), quarryHollow(),
        cascadeCaverns(), lavaGorge(), starfallRidge(), skyBazaar(), orbitStation(), neonHelix(), prismRibbon(),
    ]

    public static func def(_ id: String) -> TrackDef? { all.first { $0.id == id } }

    private static let cacheLock = NSLock()
    nonisolated(unsafe) private static var cache: [String: Track] = [:]

    /// Built tracks are cached: building one takes a few tens of milliseconds.
    public static func track(_ id: String) -> Track {
        cacheLock.lock(); defer { cacheLock.unlock() }
        if let t = cache[id] { return t }
        guard let d = def(id) else { fatalError("unknown course \(id)") }
        let t = Track.build(d)
        cache[id] = t
        return t
    }

    // zones: named stretches, recorded as control-point indices while authoring
    private final class Zones {
        var list: [(String, Int)] = []
        func mark(_ k: String, _ p: CourseKit.Path) { list.append((k, p.index)) }
        func build(_ count: Int) -> [String: (Int, Int)] {
            var z: [String: (Int, Int)] = [:]
            for (k, e) in list.enumerated() { z[e.0] = (e.1, k + 1 < list.count ? list[k + 1].1 : count) }
            return z
        }
    }

    /// Practice: Drag Strip. A dead-straight 1.7 km sprint; the race ends at the last gate and the
    /// road loops back underground, out of sight.
    static func practiceStraight() -> TrackDef {
        let P = CourseKit.Path(0, 0, 4, 0)
        P.straight(1700, 0, step: 85)
        let finish = P.index
        P.straight(300).straight(400, -80, step: 50).turn(180, 150).straight(2400, 0, step: 100).straight(400, 80, step: 50).turn(180, 150).straight(400, 0, step: 80)
        let pts = try! P.done()
        return TrackDef(id: dragStrip, name: "Drag Strip", tag: "Practice: one straight line, flat out", diff: 1, laps: 1, width: 26, bank: 0,
                        theme: .canyon, groundY: 3.4, cps: 5, cpAnchors: nil, joins: "2026-10-29", noRings: true, noPillars: true, practice: true,
                        sprintAt: finish, pts: pts)
    }

    /// Practice: Skid Circle. A flat circle of constant 160 m radius.
    static func practiceCircle() -> TrackDef {
        let P = CourseKit.Path(0, 0, 4, 0)
        P.turn(360, 160, 0, step: 24)
        let pts = try! P.done()
        return TrackDef(id: skidCircle, name: "Skid Circle", tag: "Practice: a perfect circle, drift all day", diff: 1, laps: 3, width: 28, bank: 0,
                        theme: .sunset, groundY: 3.4, cps: 6, cpAnchors: nil, joins: "2026-10-29", noRings: true, noPillars: true, practice: true, pts: pts)
    }

    /// Banked canyon switchbacks, a ramp onto the mesas, two mesa-to-mesa jumps, the stone arch,
    /// a slot canyon and back along the canyon floor.
    static func redRockCanyon() -> TrackDef {
        let P = CourseKit.Path(0, 0, 0, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(80); Z.mark("switchbacks", P)
        P.turn(70, 70, 1).turn(-140, 60, 1).turn(70, 70, 1); Z.mark("mesa-ramp", P)
        P.straight(220, 30); Z.mark("mesa-tops", P)
        P.straight(80).gap(40, -4).straight(60).gap(40, -4).straight(40); Z.mark("mesa-turn", P)
        P.turn(120, 70); Z.mark("arch", P)
        P.straight(100, -8); Z.mark("slot", P)
        P.turn(-60, 90, -6).straight(150, -6); Z.mark("after-slot", P)
        P.turn(120, 90, -2); Z.mark("canyon-floor", P)
        P.straight(150, -1).turn(-30, 180).turn(60, 180).turn(-30, 180).straight(200, -1).turn(25, 150).turn(-25, 150); Z.mark("west-end", P)
        P.straight(195).turn(90, 80).straight(100).turn(-20, 150).turn(40, 150).turn(-20, 150).straight(53).turn(90, 80, -1).straight(120)
        let pts = try! P.done()
        return TrackDef(id: redRock, name: "Red Rock Canyon", tag: "Canyon switchbacks, mesa jumps, slot canyon", diff: 3, laps: 3, width: 22, bank: 16,
                        theme: .canyon, groundY: nil, cps: 10, cpAnchors: [313, 626, 970, 1253, 1566, 1879, 2192, 2505, 2819, 3132], joins: "2026-10-16",
                        pts: pts, zones: Z.build(pts.count))
    }

    /// The temple court, a spiral up the stepped pyramid, a glide off the summit over the jungle,
    /// the stone-head run, a broken-wall jump and rhythm hops home.
    static func jadeRuinsDef() -> TrackDef {
        let P = CourseKit.Path(0, 0, 2, 0), Z = Zones()
        Z.mark("court", P)
        P.straight(60).boost(50).straight(90); Z.mark("court-end", P)
        P.turn(90, 80, 0); P.straight(120, 1); P.turn(-90, 80, 1); P.straight(140, 1); Z.mark("spiral-in", P)
        P.turn(-90, 140, 8).turn(-90, 125, 9).turn(-90, 110, 9).turn(-90, 95, 9).turn(-90, 80, 8); Z.mark("spiral-top", P)
        P.straight(40); Z.mark("shrine", P); P.panel(30, 4).glide(260, -26); Z.mark("landed", P)
        P.straight(40, -1).turn(-90, 70, -5); Z.mark("canopy", P)
        P.straight(220, -5).turn(25, 120, -1).turn(-50, 120, -2).turn(25, 120, -1); Z.mark("heads", P)
        P.straight(60).straight(30, 2).gap(35, -3).straight(40, -1); Z.mark("wall-jump", P)
        P.gap(16, -1).straight(30).gap(16, -1).straight(40, -2); Z.mark("hops", P)
        P.straight(40, -1); Z.mark("west-end", P)
        P.turn(-90, 80, -1).straight(140, -1).turn(-90, 80, 0); Z.mark("final", P)
        P.straight(220, 0)
        let pts = try! P.done()
        return TrackDef(id: jadeRuins, name: "Jade Ruins", tag: "Pyramid spiral, summit glide, jungle hops", diff: 4, laps: 3, width: 24, bank: 12,
                        theme: .jungle, groundY: nil, cps: 10, cpAnchors: [310, 619, 929, 1238, 1548, 1938, 2167, 2476, 2786, 3095], joins: "2026-10-16",
                        pts: pts, zones: Z.build(pts.count))
    }

    /// Grand Avenue, a chicane, an on-ramp to the rooftops with two roof-to-roof jumps, a 540°
    /// parking-garage helix down to the street, the tower lobby and the harbour.
    static func meridianBoulevard() -> TrackDef {
        let P = CourseKit.Path(0, 0, 0, 0), Z = Zones()
        Z.mark("avenue", P)
        P.straight(50).boost(50).straight(100); Z.mark("market", P)
        P.turn(90, 70).straight(40).turn(-25, 90).turn(50, 90).turn(-25, 90); Z.mark("on-ramp", P)
        P.straight(180, 28); Z.mark("rooftops", P)
        P.straight(70).gap(32, -3).straight(70, -1).gap(32, -3).straight(60, -1); Z.mark("roof-corner", P)
        P.turn(90, 60); Z.mark("garage", P)
        P.straight(40).turn(-540, 55, -19); Z.mark("lobby", P)
        P.straight(140); Z.mark("harbour", P)
        P.turn(-90, 90).straight(500).turn(-20, 200).turn(20, 200).straight(200); Z.mark("north-turn", P)
        P.turn(-90, 75).straight(150).turn(15, 120).turn(-30, 120).turn(15, 120).straight(226).turn(-90, 63).turn(-90, 63).straight(200, -1)
        let pts = try! P.done()
        return TrackDef(id: meridian, name: "Meridian Boulevard", tag: "Rooftop jumps, garage helix, lobby tunnel", diff: 3, laps: 3, width: 26, bank: 10,
                        theme: .metro, groundY: nil, cps: 10, cpAnchors: [340, 680, 1021, 1361, 1701, 2041, 2381, 2721, 3062, 3402], joins: "2026-10-16",
                        smoothBank: true, rolling: true, pts: pts, zones: Z.build(pts.count))
    }

    // MARK: the rest of the current web set (generated from src/courses/*.js, then reviewed)

    /// Grates over the lava, hairpins climbing inside the brick hall, the chandelier tunnel, slatted bridges, a spiral up the great volcano whose exit crosses its own entry, the boost and a dead-straight 219 m glide between twelve volcanoes, bone-ramp hops, the crevice, the plank run and the candle straight. Lava claims anything that falls.
    static func lavaGorge() -> TrackDef {
        let P = CourseKit.Path(0, 0, 4, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(60); Z.mark("grates", P)
        P.setOpen().straight(90).turn(25, 200).straight(60); P.setOpen(false); Z.mark("hall", P)
        P.turn(65, 60, 2).straight(90, 7).turn(-180, 42, 6).straight(90, 7).turn(180, 42, 5); Z.mark("tunnel", P)
        P.straight(150); Z.mark("bridges", P)
        P.turn(-90, 110, -4).straight(150, -2); Z.mark("corridor", P)
        P.turn(30, 100, -1).turn(-30, 100, -1); Z.mark("volcano", P)
        P.turn(-90, 115, 5).turn(-90, 105, 5).turn(-90, 98, 6).turn(-90, 92, 6); Z.mark("runup", P)
        P.boost(50).straight(60, 1).straight(40, 1); Z.mark("ramp", P)
        P.panel(30, 5).glide(219, -14); Z.mark("landing", P)
        P.straight(60, -1); Z.mark("bones", P)
        P.straight(30, 1).gap(18, -2).straight(30).gap(18, -2).straight(40, -2); Z.mark("u-turn", P)
        P.turn(-180, 70, -4).turn(90, 70, -2).straight(230, -4).turn(-90, 70, -2); Z.mark("crevice", P)
        P.straight(60, -3).turn(-35, 140, -3).turn(70, 140, -4).turn(-35, 140, -3).straight(120, -2); Z.mark("planks", P)
        P.setOpen().straight(150, -1).turn(20, 150).turn(-20, 150); P.setOpen(false); Z.mark("cobbles", P)
        P.straight(120).turn(-25, 120).turn(25, 120); Z.mark("candles", P)
        P.straight(335); Z.mark("home-turn", P)
        P.turn(-90, 60, 0).straight(30).turn(-90, 60, 0); Z.mark("final", P)
        let pts = try! P.done()
        return TrackDef(id: "lava-gorge-2", name: "Lava Gorge", tag: "Hall hairpins, volcano spiral, lava glide", diff: 4, laps: 3, width: 24, bank: 12, theme: .lava, groundY: 0, cps: 11, cpAnchors: [404, 808, 1212, 1616, 2009, 2460, 2829, 3233, 3637, 4041, 4445], joins: "2026-10-16", noRings: true, noPillars: true, pts: pts, zones: Z.build(pts.count), hazard: HazardDef(y: 0, kind: .lava, sink: 0.5, runup: 240, jumpRunup: 120))
    }

    /// Island-hopping jumps over the river, an open cliff ledge, a tunnel through the cliff, the run behind the falls, the climb to the head of the cascade and a glide down it, then the rapids and riverbank home. Water swallows anything that falls in.
    static func cascadeCaverns() -> TrackDef {
        let P = CourseKit.Path(0, 0, 10, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(30, -3); Z.mark("islands", P)
        P.straight(40, 1).gap(25, -1.5).straight(45).gap(25, -1.5).straight(45).gap(25, -1).straight(50); Z.mark("ledge", P)
        P.turn(90, 80, 2).setOpen().straight(200, 14); P.setOpen(false); Z.mark("cave", P)
        P.turn(-90, 70, 2).straight(150, 2); Z.mark("falls", P)
        P.turn(90, 80, 1).straight(120, 1); Z.mark("climb", P)
        P.turn(90, 70, 6).straight(150, 8); Z.mark("head", P)
        P.panel(30, 4).glide(260, -30); Z.mark("pool", P)
        P.straight(40, -1).turn(-20, 150, -1).turn(20, 150, -1).straight(200, -1); Z.mark("rapids", P); P.turn(90, 80, -1).setOpen().straight(140, -1).turn(15, 160).turn(-30, 160).turn(15, 160); P.setOpen(false); P.straight(172, 1); Z.mark("bank", P); P.turn(90, 80, 0).straight(88, 1)
        let pts = try! P.done()
        return TrackDef(id: "cascade-caverns-2", name: "Cascade Caverns", tag: "Island hops, cliff tunnel, cascade glide", diff: 4, laps: 3, width: 24, bank: 12, theme: .falls, groundY: 0, cps: 10, cpAnchors: [366, 533, 800, 1066, 1333, 1446, 1866, 2132, 2399, 2665], joins: "2026-10-16", noPillars: true, pts: pts, zones: Z.build(pts.count), hazard: HazardDef(y: 0, kind: .water, sink: 0.5, runup: 240, jumpRunup: 120))
    }

    /// The rim road, down into the quarry, a widening spiral up the spoil heap that crosses its own lead-in, a jump across the pit over the spiral below, the cavern lake and hairpin, and a zig-zag climb on the scaffolds.
    static func quarryHollow() -> TrackDef {
        let P = CourseKit.Path(0, 0, 14, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(60).boost(50).straight(60); Z.mark("rim", P)
        P.turn(90, 100, -5).straight(150, -7); Z.mark("heap", P)
        P.turn(90, 120, 7).turn(90, 130, 7).turn(90, 140, 7).turn(90, 150, 7); Z.mark("heap-top", P)
        P.straight(40).turn(90, 90, 0); Z.mark("pit", P)
        P.straight(70, 3).gap(45, -4).straight(60, -1); Z.mark("cavern", P)
        P.turn(40, 120, -8).straight(120, -12).turn(50, 80, -6); Z.mark("scaffold", P)
        P.turn(30, 70, 3).turn(-60, 70, 4).turn(30, 70, 3); Z.mark("scaffold-top", P)
        P.turn(90, 74, 2).straight(79, 0)
        let pts = try! P.done()
        return TrackDef(id: "quarry-hollow-2", name: "Quarry Hollow", tag: "Heap spiral, pit jump, scaffold zig-zag", diff: 3, laps: 3, width: 30, bank: 14, theme: .depths, groundY: -2, cps: 10, cpAnchors: [209, 418, 627, 836, 1045, 1253, 1462, 1671, 1880, 2089], joins: "2026-10-16", smoothBank: true, rolling: true, pts: pts, zones: Z.build(pts.count))
    }

    /// Out of the lobby, a slalom down the aisle, hops over the seat rows, across the stage, through the screen and backstage, a helix up to the balcony that crosses its own entry, along the balcony and a jump off its end.
    static func midnightMatinee() -> TrackDef {
        let P = CourseKit.Path(0, 0, 2, 0), Z = Zones()
        Z.mark("lobby", P)
        P.straight(50).boost(50).straight(50); Z.mark("aisle", P)
        P.turn(90, 50).straight(30).turn(25, 60).turn(-50, 60).turn(25, 60).straight(40); Z.mark("seat-hops", P)
        P.straight(30, 1).gap(14, -1).straight(25).gap(14, -1).straight(30); Z.mark("stage", P)
        P.turn(-90, 60).straight(140); Z.mark("screen", P)
        P.turn(90, 50).straight(70); Z.mark("backstage", P)
        P.turn(90, 50).straight(220); Z.mark("helix", P)
        P.turn(90, 45, 4).turn(90, 50, 4).turn(90, 55, 4).turn(90, 60, 4); Z.mark("balcony", P)
        P.straight(200, 1); Z.mark("balcony-end", P); P.turn(90, 60).straight(200).straight(40, 1).gap(35, -6).straight(60, -6).straight(129, -3); Z.mark("lobby-turn", P); P.turn(90, 60, -2).straight(20)
        let pts = try! P.done()
        return TrackDef(id: "midnight-matinee-2", name: "Midnight Matinee", tag: "Aisle slalom, seat hops, balcony jump", diff: 3, laps: 3, width: 22, bank: 10, theme: .cinema, groundY: -1.6, cps: 9, cpAnchors: [240, 516, 719, 959, 1199, 1438, 1678, 1918, 2157], joins: "2026-10-16", pts: pts, zones: Z.build(pts.count))
    }

    /// Night switchback hairpins up the mountain, an open knife-edge ridge, a loop round the summit observatory that crosses the ridge road, a long valley glide, a crevasse jump and a winding pine descent.
    static func starfallRidge() -> TrackDef {
        let P = CourseKit.Path(0, 0, 12, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(60); Z.mark("switchbacks", P)
        P.turn(90, 60, 3).straight(100, 9).turn(-180, 42, 4).straight(100, 9).turn(180, 42, 4).straight(100, 9); Z.mark("ridge", P)
        P.turn(-90, 110, 2).setOpen().straight(220, 4); P.setOpen(false); Z.mark("observatory", P)
        P.turn(90, 60, 3).turn(90, 66, 3).turn(90, 72, 3).turn(90, 78, 3); Z.mark("launch", P)
        P.straight(50).panel(30, 5).glide(380, -36); Z.mark("landing", P)
        P.straight(40).straight(30, 1).gap(22, -3).straight(40, -1); Z.mark("u-turn", P)
        P.turn(-180, 200, -8); Z.mark("pines", P)
        P.straight(150, -4).turn(-30, 160, -2).turn(60, 160, -3).turn(-30, 160, -2).straight(200, -4).turn(25, 140, -1).turn(-25, 140, -1); Z.mark("home", P)
        P.straight(200, 1).turn(-20, 200).turn(40, 200).turn(-20, 200).straight(334, 1).turn(-90, 90).turn(-90, 90, 1).straight(286)
        let pts = try! P.done()
        return TrackDef(id: "starfall-ridge-2", name: "Starfall Ridge", tag: "Switchbacks, observatory loop, valley glide", diff: 4, laps: 3, width: 24, bank: 14, theme: .starpeak, groundY: nil, cps: 10, cpAnchors: [460, 919, 1379, 1663, 2298, 2758, 3217, 3677, 4137, 4596], joins: "2026-10-16", pts: pts, zones: Z.build(pts.count))
    }

    /// A double boost, a two-turn helix climbing round the glowing tower, jumps between neon platforms at the top, a descending corkscrew and the neon chicane home.
    static func neonHelix() -> TrackDef {
        let P = CourseKit.Path(0, 0, 0, 0), Z = Zones()
        Z.mark("boosts", P)
        P.straight(40).boost(50).straight(30).boost(50).straight(60); Z.mark("helix", P)
        P.turn(90, 70).turn(720, 85, 40); Z.mark("platforms", P)
        P.straight(60).gap(30, -3).straight(40).gap(30, -3).straight(50); Z.mark("corkscrew", P)
        P.turn(-90, 70, -3).straight(80, -2).turn(-540, 60, -28); Z.mark("after", P)
        P.straight(150, -1).turn(-25, 120).turn(50, 120).turn(-25, 120).straight(195).turn(90, 80).straight(70).turn(90, 80).straight(100)
        let pts = try! P.done()
        return TrackDef(id: "neon-helix-2", name: "Neon Helix", tag: "Tower helix, neon hops, corkscrew", diff: 4, laps: 2, width: 22, bank: 18, theme: .neon, groundY: nil, cps: 10, cpAnchors: [304, 609, 913, 1217, 1599, 1826, 2130, 2434, 2738, 3043], joins: "2026-10-16", noPillars: true, pts: pts, zones: Z.build(pts.count))
    }

    /// A glass ribbon in the sky: a boost, an open sweep under hoops of giant stars, jumps between floating crystal platforms, a widening spiral round the ringed planet that crosses its own entry, a ring glide, and the long drop home.
    static func prismRibbon() -> TrackDef {
        let P = CourseKit.Path(0, 0, 0, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(60); Z.mark("star-ring", P)
        P.setOpen().turn(180, 170, 20); P.setOpen(false); Z.mark("platforms", P)
        P.straight(50, 2).gap(30, -3).straight(45).gap(30, -3).straight(50, 1); Z.mark("planet", P)
        P.turn(-90, 120, 8).turn(-90, 130, 8).turn(-90, 140, 8).turn(-90, 150, 8); Z.mark("launch", P)
        P.straight(60).panel(30, 5).glide(340, -30); Z.mark("landing", P)
        P.straight(40, -2).setOpen().turn(180, 150, -8); P.setOpen(false); Z.mark("drop", P)
        P.straight(120, -6).turn(20, 150, -2).turn(-40, 150, -4).turn(20, 150, -2); Z.mark("final", P)
        P.straight(190, 0)
        let pts = try! P.done()
        return TrackDef(id: "prism-ribbon-2", name: "Prism Ribbon", tag: "Star hoops, crystal hops, planet spiral", diff: 5, laps: 2, width: 26, bank: 16, theme: .rainbow, groundY: -140, cps: 10, cpAnchors: [292, 584, 880, 1168, 1460, 1751, 2211, 2335, 2627, 2919], joins: "2026-10-16", smoothBank: true, rolling: true, noPillars: true, pts: pts, zones: Z.build(pts.count))
    }

    /// Toy-sized in a giant back garden: under the picnic table, a slalom along the garden hose, a jump over the paddling pool, a spiral up round the trampoline, a hairpin round the barbecue and a sprinkler jump past the flowerbed.
    static func backyardGrandPrix() -> TrackDef {
        let P = CourseKit.Path(0, 0, 3, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(40).boost(50).straight(60); Z.mark("hose", P)
        P.turn(30, 90, 1).turn(-60, 90, 1).turn(60, 90, 1).turn(-30, 90, 1); Z.mark("pool", P)
        P.straight(40, 3).gap(36, -3).straight(60, -1); Z.mark("trampoline", P)
        P.turn(90, 70, 4).turn(90, 76, 4).turn(90, 82, 4).turn(90, 88, 4); Z.mark("slide", P)
        P.straight(80, -8).straight(60, -6); Z.mark("barbecue", P)
        P.turn(90, 80, -1).straight(60).turn(-180, 42, 0).straight(60); Z.mark("sandbox", P)
        P.straight(160, -1).turn(-90, 80, -1); Z.mark("flowerbed", P)
        P.straight(120).turn(30, 100).turn(-60, 100).turn(30, 100).straight(80, 2).gap(26, -2).straight(100).turn(-20, 140).turn(40, 140).turn(-20, 140).straight(140, -1); Z.mark("home", P)
        P.turn(-90, 80, -1).turn(-90, 80, 0)
        P.straight(78, 0)
        let pts = try! P.done()
        return TrackDef(id: "backyard-grand-prix", name: "Backyard Grand Prix", tag: "Hose slalom, pool jump, trampoline spiral", diff: 2, laps: 3, width: 26, bank: 12, theme: .backyard, groundY: nil, cps: 10, cpAnchors: [279, 558, 836, 1115, 1394, 1673, 1952, 2231, 2509, 2788], joins: "2026-10-24", pts: pts, zones: Z.build(pts.count))
    }

    /// Under the sea: a reef boost, S-bends through coral, a widening loop around a sunken ship that crosses over its own entry, a climb spiralling up inside a lighthouse foundation, a jump off the top and a long run down a kelp trench.
    static func oceanFloorDrive() -> TrackDef {
        let P = CourseKit.Path(0, 0, 6, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(60); Z.mark("reef", P)
        P.turn(30, 120, 1).turn(-60, 110, 1).turn(30, 120, 1); Z.mark("wreck", P)
        P.turn(90, 110, 2).turn(90, 115, 3).turn(90, 120, 4).turn(90, 128, 5); Z.mark("clam", P)
        P.straight(120, 2); Z.mark("lighthouse", P)
        P.turn(-90, 70, 8).turn(-90, 66, 8).turn(-90, 62, 8).turn(-90, 58, 8).turn(-90, 55, 8); Z.mark("top", P)
        P.straight(40, 1).gap(30, -3).straight(60, -6).straight(120, -12); Z.mark("trench", P)
        P.turn(-90, 90, -2); Z.mark("kelp", P)
        P.straight(120, -6).turn(20, 160, -2).turn(-40, 160, -3).turn(20, 160, -2).straight(150, -5).gap(26, -2).straight(160, -14); Z.mark("seabed", P)
        P.turn(-90, 80, -1).straight(274, -2).turn(-90, 80, 0); Z.mark("home", P)
        P.straight(197, 0)
        let pts = try! P.done()
        return TrackDef(id: "ocean-floor-drive", name: "Ocean Floor Drive", tag: "Reef run, shipwreck loop, lighthouse climb", diff: 3, laps: 3, width: 24, bank: 12, theme: .reef, groundY: nil, cps: 10, cpAnchors: [323, 645, 968, 1290, 1613, 1935, 2258, 2580, 2903, 3225], joins: "2026-10-21", pts: pts, zones: Z.build(pts.count))
    }

    /// Inside a retro arcade cabinet: in through the coin slot, a zig-zag down the pinball table with a jump between the flippers, a drift loop round the giant joystick that crosses over itself, then out along the arcade row and through a pixel city.
    static func arcadeOverload() -> TrackDef {
        let P = CourseKit.Path(0, 0, 4, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(50).boost(50).straight(40); Z.mark("coin-slot", P)
        P.straight(120); Z.mark("pinball", P)
        P.turn(90, 70, 1).turn(-35, 70, 2).turn(70, 70, 3).turn(-70, 70, 3).turn(35, 70, 2).straight(40, 2).gap(28, -3).straight(50, -1); Z.mark("joystick", P)
        P.turn(-90, 58, 5).turn(-90, 62, 5).turn(-90, 67, 5).turn(-90, 72, 5); Z.mark("pixel-city", P)
        P.straight(60, -2).turn(90, 80, -2); Z.mark("west", P)
        P.straight(80, -2).turn(-20, 120, -1).turn(40, 120, -3).turn(-20, 120, -1).straight(80, -4); Z.mark("arcade-row", P)
        P.turn(90, 80, -2).straight(100, -3).turn(25, 110, -2).turn(-50, 110, -2).turn(25, 110, -1).straight(124, -4); Z.mark("home", P)
        P.turn(90, 80, 0).straight(68, 0)
        let pts = try! P.done()
        return TrackDef(id: "arcade-overload", name: "Arcade Overload", tag: "Pinball jump, joystick loop, pixel city", diff: 3, laps: 3, width: 24, bank: 14, theme: .arcade, groundY: nil, cps: 10, cpAnchors: [218, 436, 635, 872, 1090, 1309, 1527, 1745, 1963, 2181], joins: "2026-10-22", pts: pts, zones: Z.build(pts.count), authorAdj: 1)
    }

    /// A floating desert market: a market-street start, a sagging rope bridge with open edges, jumps from island to island, a corkscrew down round a minaret, and the high road back past the hot-air balloons.
    static func skyBazaar() -> TrackDef {
        let P = CourseKit.Path(0, 0, 60, 0), Z = Zones()
        Z.mark("start", P)
        P.straight(40).boost(50).straight(90); Z.mark("rope-bridge", P)
        P.setOpen().straight(70, -3).straight(70, 3); P.setOpen(false); Z.mark("islands", P)
        P.straight(40, 1).gap(32, -3).straight(50).turn(90, 75, -1).straight(30, 1).gap(32, -3).straight(60, -1); Z.mark("minaret", P)
        P.turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5); Z.mark("balloons", P)
        P.straight(277, 6).turn(-90, 80, 3); Z.mark("high-road", P)
        P.straight(150, 5).turn(-25, 140, 2).turn(50, 140, 4).turn(-25, 140, 2).setOpen().straight(140, 3).straight(120, 4); P.setOpen(false); Z.mark("home", P)
        P.turn(-90, 80, 3).turn(-90, 80, 4)
        P.straight(100, 0)
        let pts = try! P.done()
        return TrackDef(id: "sky-bazaar", name: "Sky Bazaar", tag: "Rope bridges, island jumps, minaret corkscrew", diff: 4, laps: 3, width: 24, bank: 12, theme: .bazaar, groundY: -150, cps: 10, cpAnchors: [237, 474, 712, 949, 1186, 1423, 1660, 1897, 2135, 2372], joins: "2026-10-23", noPillars: true, pts: pts, zones: Z.build(pts.count), authorAdj: 1)
    }

    /// Orbit Station: out of the hangar bay, along the solar truss, a climbing spiral round the habitat ring, a jump between modules, an asteroid slalom, a zero-g glide past the Moon, down the elevator tether and home to dock. All of it in open space, with the Earth, the Moon and the planets in view.
    static func orbitStation() -> TrackDef {
        let P = CourseKit.Path(0, 0, 40, 0), Z = Zones()
        Z.mark("hangar", P)
        P.straight(60).boost(50).straight(70); Z.mark("solar-truss", P)
        P.turn(90, 90, 2).straight(170, 4).turn(90, 90, 2); Z.mark("habitat-ring", P)
        P.turn(-90, 70, 5).turn(-90, 74, 5).turn(-90, 78, 5).turn(-90, 82, 5); Z.mark("module-jump", P)
        P.straight(50, 2).gap(34, -3).straight(60, -1); Z.mark("asteroids", P)
        P.turn(40, 100, 1).turn(-80, 100, 1).turn(80, 100, 1).turn(-40, 100, 1).straight(40, 2); Z.mark("zero-g", P)
        P.panel(30, 4).glide(240, -22); Z.mark("tether", P)
        P.straight(60, -2).turn(90, 90, -4).straight(160, -10); Z.mark("docking", P)
        P.turn(90, 90, -2).straight(200, 1).turn(30, 200, 1).turn(-30, 200, 1).straight(320, 1)
        let pts = try! P.done()
        return TrackDef(id: "orbit-station", name: "Orbit Station", tag: "Habitat-ring spiral, module jump, zero-g glide", diff: 4, laps: 3, width: 24, bank: 12, theme: .space, groundY: -400, cps: 10, cpAnchors: [292, 585, 877, 1130, 1462, 1682, 2047, 2339, 2631, 2924], joins: "2026-10-21", noPillars: true, pts: pts, zones: Z.build(pts.count))
    }

    /// Overclock: racing through a giant gaming PC lying on its side, the motherboard for a floor. Down the PCIe slot and through the tunnel under the graphics card, a slalom between towering RGB memory sticks, a climbing spiral round the CPU cooler's pump, a jump over the braided cable bundle, past the fan wall, along the front glass and its stats screen, and home past the VRM heatsinks.
    static func overclock() -> TrackDef {
        let P = CourseKit.Path(0, 0, 4, 0), Z = Zones()
        Z.mark("pcie", P)
        P.straight(60).boost(50).straight(60); Z.mark("gpu-tunnel", P)
        P.straight(220); Z.mark("ram-slalom", P)
        P.turn(-30, 90).turn(60, 90).turn(-60, 90).turn(30, 90); Z.mark("cpu-turn", P)
        P.turn(90, 90); Z.mark("cpu-spiral", P)
        P.turn(90, 62, 6).turn(90, 66, 6).turn(90, 70, 6).turn(90, 74, 6); Z.mark("cable-jump", P)
        P.straight(60, 2).gap(34, -4).straight(60, -6); Z.mark("fan-wall", P)
        P.straight(40, -6).turn(90, 90, -4).straight(300, -1); Z.mark("screen", P)
        P.straight(376, -1).turn(90, 90, -2); Z.mark("heatsink", P)
        P.straight(170, -2); Z.mark("home", P)
        P.turn(90, 90, 0)
        let pts = try! P.done()
        return TrackDef(id: "overclock", name: "Overclock", tag: "GPU tunnel, RAM slalom, CPU cooler spiral", diff: 3, laps: 3, width: 24, bank: 12, theme: .pc, groundY: nil, cps: 10, cpAnchors: [246, 492, 738, 984, 1230, 1476, 1722, 1968, 2214, 2460], joins: "2026-10-23", pts: pts, zones: Z.build(pts.count))
    }

    /// A track in the shape of a face. Starting at the chin, the road runs up the right jaw, round
    /// the right ear, over the top of the head (a jump at the crown), down past the left ear and jaw,
    /// then cuts across the lower face along a big grin and hairpins at the chin.
    /// Authored as raw points from parametric curves rather than with the path builder.
    static func gusLoop() -> TrackDef {
        var pts: [ControlPoint] = [], Z: [(String, Int)] = []
        let RX = 285.0, RZ = 345.0, CZ = 80.0, PI = Double.pi
        func rx(_ t: Double) -> Double { RX + 70 * exp(-pow((t - PI / 2) / 0.22, 2)) + 70 * exp(-pow((t - 3 * PI / 2) / 0.22, 2)) }
        func at(_ t: Double) -> (Double, Double) { (sin(t) * rx(t), CZ - RZ * (1 - cos(t))) }
        func h(_ t: Double) -> Double { 3 + 19 * (1 - cos(t)) / 2 }
        // the outline, anticlockwise on the map: right jaw, right ear, crown, left ear, left jaw
        Z.append(("right-jaw", 0))
        let T0 = 0.2, T1 = 2 * PI - 1.12, step = (T1 - T0) / 44
        for k in 0...44 {
            let t = T0 + Double(k) * step, p = at(t)
            if abs(t - PI / 2) < step / 2 + 0.01 { Z.append(("right-ear", pts.count)) }
            if abs(t - (PI - 0.55)) < step / 2 { Z.append(("crown", pts.count)) }
            if abs(t - 3 * PI / 2) < step / 2 + 0.01 { Z.append(("left-ear", pts.count)) }
            if abs(t - (PI + 0.55)) < step / 2 { Z.append(("left-temple", pts.count)) }
            // the crown jump: a lip and a short gap right over the top of the head
            if abs(t - PI) < step * 0.55 {
                pts.append(ControlPoint(p.0, p.1, h(t) + 1.5, "g"))
                let q = at(t + 0.1); pts.append(ControlPoint(q.0, q.1, h(t) - 1.5))
                continue
            }
            pts.append(ControlPoint(p.0, p.1, h(t), abs(t - (PI / 2 + 0.6)) < step / 2 ? "b" : ""))
        }
        // the grin: in from the left cheek, dipping toward the chin, out to the right cheek
        Z.append(("grin", pts.count))
        pts += [ControlPoint(-190, -115, 4), ControlPoint(-130, -78, 3.5), ControlPoint(-65, -55, 3), ControlPoint(0, -48, 3, "b"),
                ControlPoint(65, -55, 3), ControlPoint(125, -75, 3.5), ControlPoint(175, -100, 4)]
        // down to the chin and the hairpin back onto the jaw
        Z.append(("chin", pts.count))
        pts += [ControlPoint(168, -62, 4), ControlPoint(122, -20, 3.5), ControlPoint(64, 20, 3), ControlPoint(14, 58, 3),
                ControlPoint(-5, 98, 3), ControlPoint(10, 128, 3), ControlPoint(45, 122, 3)]
        // start on the jaw just after the hairpin
        let n = pts.count, s0 = n - 1
        let order = Array(pts[s0...] + pts[..<s0])
        var zones: [String: (Int, Int)] = [:]
        for (i, z) in Z.enumerated() {
            let a = (z.1 - s0 + n) % n
            let b = i + 1 < Z.count ? (Z[i + 1].1 - s0 + n) % n : (n - s0 + 1) % n
            zones[z.0] = (a, b)
        }
        return TrackDef(id: "gus-loop", name: "Gus Loop", tag: "A face-shaped loop through a giant junk-food feast", diff: 3, laps: 3, width: 26, bank: 14,
                        theme: .diner, groundY: nil, cps: 10, cpAnchors: [233, 466, 698, 931, 1164, 1397, 1630, 1863, 2095, 2328], joins: "2026-10-18",
                        pts: order, zones: zones)
    }
}
